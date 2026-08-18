'use server';

import { getFirebaseAdmin } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { z } from 'zod';
import mammoth from 'mammoth';
import crypto from 'crypto';
import { getPlansAndPricingConfig } from '@/lib/plans';

const ConsentSchema = z.object({
  readTerms: z.literal(true),
  acceptTerms: z.literal(true),
});

type Consents = z.infer<typeof ConsentSchema>;

async function generateContractHash(contractText: string): Promise<string> {
    return crypto.createHash('sha256').update(contractText).digest('hex');
}

/**
 * Activates a free trial by accepting terms.
 * CPF is intentionally skipped/hardcoded as "Não informado" for trials.
 */
export async function signContractForTrial(
  userId: string,
  formData: Consents
): Promise<{ success: boolean; error?: string }> {

  const validation = ConsentSchema.safeParse(formData);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }
  
  if (!userId) {
    return { success: false, error: 'ID do usuário ausente.' };
  }

  const effectiveCpf = "Não informado";
  
  try {
    const { app: adminApp, db: adminDb } = await getFirebaseAdmin();
    
    // Fetch user data from Auth to get name/email
    const userRecord = await adminApp.auth().getUser(userId);
    if (!userRecord) {
        throw new Error('Usuário não encontrado na autenticação.');
    }
    const { email, displayName } = userRecord;

    const [freePlanSnap, infoPlanosSnap, contractsSnap] = await Promise.all([
      adminDb.ref(`usersfree/${userId}/plano`).once('value'),
      adminDb.ref('InfoPlanos').once('value'),
      adminDb.ref(`contratos/${userId}`).once('value'),
    ]);
    
    if (!freePlanSnap.exists()) {
        return { success: false, error: 'Nenhum plano de teste encontrado para este usuário. Não é possível assinar o contrato.' };
    }
    
    const headersList = headers();
    const ipAddress = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'IP não detectado';
    const signedAt = new Date();
    const { pricingConfig } = await getPlansAndPricingConfig();
    const infoPlanosData = infoPlanosSnap.val();
    const contractVersion = (infoPlanosData && infoPlanosData['versao-termos']) ? infoPlanosData['versao-termos'] : "2.1";
    
    const contractObjectForDb = {
      'versao-termos': contractVersion,
      'data-hora-aceite': signedAt.toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' }),
      'ip': ipAddress,
      'codigo-plano': 'TESTE',
      'periodo-plano': '7 dias',
      'email': email,
      'nome': displayName || email || '',
      'cpf': effectiveCpf,
      'hash-termos': '', // Placeholder, will be generated below
    };

    // --- Hash Generation ---
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
    const templateResponse = await fetch(`${appUrl}/contrato_termos_de_uso.docx`);
    if (!templateResponse.ok) {
        throw new Error('Failed to fetch contract template for hashing.');
    }
    const templateBuffer = await templateResponse.arrayBuffer();

    const { value: rawText } = await mammoth.extractRawText({ buffer: Buffer.from(templateBuffer) });

    const contractTextForHashing = rawText
        .replace(/{nome-licenciante}/g, process.env.LICENSOR_NAME || 'AUTOZAPPLUS LTDA')
        .replace(/{cpf-licenciante}/g, process.env.LICENSOR_CPF || 'XX.XXX.XXX/0001-XX')
        .replace(/{cidade-licenciante}/g, process.env.LICENSOR_ADDRESS || 'Brasil')
        .replace(/{cidade-licenciante}/g, process.env.LICENSOR_CITY || 'Cidade Padrão')
        .replace(/{link-pagina}/g, pricingConfig.pageLink || appUrl)
        .replace(/{data-geracao}/g, signedAt.toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' }))
        .replace(/{nome-usuario}/g, `${contractObjectForDb.nome}\nCPF: ${effectiveCpf}`)
        .replace(/{email-usuario}/g, contractObjectForDb.email)
        .replace(/{uid-usuario}/g, userId)
        .replace(/{ip-usuario}/g, contractObjectForDb.ip)
        .replace(/{codigo-plano}/g, contractObjectForDb['codigo-plano'])
        .replace(/{data-aceite}/g, contractObjectForDb['data-hora-aceite'])
        .replace(/{hash-termos}/g, '');
    
    const termsHash = await generateContractHash(contractTextForHashing);
    contractObjectForDb['hash-termos'] = termsHash;
    // --- End Hash Generation ---

    const updates: { [key: string]: any } = {};

    const existingContractsCount = contractsSnap.exists() ? contractsSnap.numChildren() : 0;
    const newContractId = `hash-${existingContractsCount + 1}`;
    
    updates[`contratos/${userId}/${newContractId}`] = contractObjectForDb;
    updates[`/users/${userId}/acesso_autorizado`] = true;
    updates[`/usersfree/${userId}/acesso_autorizado`] = true;
    updates[`/users/${userId}/cpf`] = effectiveCpf;

    await adminDb.ref().update(updates);
    
    console.log(`Termos de Uso para TESTE aceitos (CPF: ${effectiveCpf}) e acesso liberado para usuário ${userId}. Contrato ID: ${newContractId}`);
    return { success: true };

  } catch (error: any) {
    console.error(`Erro ao registrar aceite dos termos para trial do usuário ${userId}:`, error);
    return { success: false, error: error.message || 'Um erro inesperado ocorreu durante o aceite dos termos.' };
  }
}
