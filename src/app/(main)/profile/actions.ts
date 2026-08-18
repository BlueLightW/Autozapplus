
'use server';

import { getFirebaseAdmin } from '@/lib/firebase-admin';
import { z } from 'zod';
import * as mammoth from 'mammoth';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { getPlansAndPricingConfig } from '@/lib/plans';

export async function getPlansAndPricing() {
  return await getPlansAndPricingConfig();
}

const UpdateNameSchema = z.object({
  uid: z.string().min(1, 'UID do usuário é obrigatório.'),
  newName: z.string().min(1, 'O novo nome é obrigatório.').max(100, 'O nome não pode exceder 100 caracteres.'),
});

export async function updateUserName(uid: string, newName: string): Promise<{ success: boolean; error?: string }> {
  const validation = UpdateNameSchema.safeParse({ uid, newName });
  if (!validation.success) {
    return { success: false, error: validation.error.errors.map(e => e.message).join(', ') };
  }

  const { uid: validatedUid, newName: validatedName } = validation.data;

  try {
    const { app: adminApp, db: adminDb } = await getFirebaseAdmin();
    const adminAuth = adminApp.auth();

    await adminAuth.updateUser(validatedUid, { displayName: validatedName });
    console.log(`Nome do usuário ${validatedUid} atualizado na Autenticação para: ${validatedName}`);

    const updates: { [key: string]: string | null } = {};
    updates[`/users/${validatedUid}/name`] = validatedName;
    
    const userFreeRef = adminDb.ref(`usersfree/${validatedUid}`);
    const freeSnapshot = await userFreeRef.once('value');
    if (freeSnapshot.exists()) {
      updates[`/usersfree/${validatedUid}/name`] = validatedName;
      console.log(`Nome do usuário ${validatedUid} também será atualizado em /usersfree.`);
    }

    await adminDb.ref().update(updates);
    console.log(`Nome do usuário ${validatedUid} atualizado no Realtime Database.`);

    return { success: true };
  } catch (error: any) {
    console.error(`Erro ao atualizar o nome do usuário ${validatedUid}:`, error);
    let errorMessage = 'Um erro inesperado ocorreu.';
    if (error.code === 'auth/user-not-found') {
        errorMessage = 'Usuário não encontrado no sistema de autenticação.';
    }
    return { success: false, error: error.message || errorMessage };
  }
}

const getPlanNameFromCode = (code: string | undefined): string => {
    if (!code) return "Plano Desconhecido";
    switch (code.toUpperCase()) {
      case "PM": return "Mensal";
      case "PT": return "Trimestral";
      case "PS": return "Semestral";
      case "PA": return "Anual";
      case "TESTE": return "Plano de Teste Gratuito";
      default: return "Plano Personalizado (" + code + ")";
    }
};

export async function generateContractPdf(userId: string): Promise<{ success: boolean; fileBase64?: string; fileName: string; error?: string }> {
    if (!userId) {
        return { success: false, fileName: '', error: 'User ID is required.' };
    }

    try {
        const { db: adminDb } = await getFirebaseAdmin();
        const { pricingConfig } = await getPlansAndPricingConfig();
        
        const [contractSnapshot, userPlanSnapshot] = await Promise.all([
            adminDb.ref(`contratos/${userId}`).once('value'),
            adminDb.ref(`users/${userId}/plano`).once('value'),
        ]);

        if (!contractSnapshot.exists()) {
            return { success: false, fileName: '', error: 'Dados do contrato não encontrados para este usuário.' };
        }
        
        const contractData = contractSnapshot.val();
        const latestContractKey = Object.keys(contractData).sort((a, b) => {
            const numA = parseInt(a.split('-')[1] || '0', 10);
            const numB = parseInt(b.split('-')[1] || '0', '10');
            return numB - numA;
        })[0];
        const latestContract = contractData[latestContractKey];

        if (!latestContract) {
            return { success: false, fileName: '', error: 'Nenhum contrato válido encontrado para este usuário.' };
        }
        
        const userPlan = userPlanSnapshot.val();

        const getPlanPeriod = (codigo: string) => {
            if (!codigo) return 'N/A';
            const normalizedCodigo = (userPlan?.originalPlanName || getPlanNameFromCode(codigo)).toLowerCase();
            if (normalizedCodigo.includes('mensal')) return '30 dias';
            if (normalizedCodigo.includes('trimestral')) return '90 dias';
            if (normalizedCodigo.includes('semestral')) return '180 dias';
            if (normalizedCodigo.includes('anual')) return '365 dias';
            if (normalizedCodigo.includes('teste')) return '7 dias';
            return 'N/A';
        };

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
        const templateResponse = await fetch(`${appUrl}/contrato_termos_de_uso.docx`);
        if (!templateResponse.ok) {
            throw new Error(`Failed to fetch contract template. Status: ${templateResponse.status}`);
        }
        const templateBuffer = await templateResponse.arrayBuffer();

        const { value: rawText } = await mammoth.extractRawText({ buffer: Buffer.from(templateBuffer) });
        
        let filledText = rawText
            .replace(/{nome-licenciante}/g, process.env.LICENSOR_NAME || 'AUTOZAPPLUS LTDA')
            .replace(/{cpf-licenciante}/g, process.env.LICENSOR_CPF || 'XX.XXX.XXX/0001-XX')
            .replace(/{cidade-licenciante}/g, process.env.LICENSOR_ADDRESS || 'Brasil')
            .replace(/{cidade-licenciante}/g, process.env.LICENSOR_CITY || 'Cidade Padrão')
            .replace(/{link-pagina}/g, pricingConfig.pageLink || appUrl)
            .replace(/{data-geracao}/g, new Date().toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' }))
            .replace(/{nome-usuario}/g, latestContract.nome || 'N/A')
            .replace(/{email-usuario}/g, latestContract.email || 'N/A')
            .replace(/{uid-usuario}/g, userId || 'N/A')
            .replace(/{ip-usuario}/g, latestContract.ip || 'N/A')
            .replace(/{codigo-plano}/g, userPlan?.originalPlanName || getPlanNameFromCode(latestContract['codigo-plano']) || 'N/A')
            .replace(/{duracao-plano}/g, getPlanPeriod(latestContract['codigo-plano'] || ''))
            .replace(/{data-aceite}/g, latestContract['data-hora-aceite'] || 'N/A')
            .replace(/{hash-termos}/g, latestContract['hash-termos'] || 'N/A');

        // Add CPF directly below name if name exists in text
        if (latestContract.nome) {
            filledText = filledText.replace(latestContract.nome, `${latestContract.nome}\nCPF: ${latestContract.cpf || 'Não informado'}`);
        }

        // Create a new PDF document
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontSize = 10;
        const margin = 50;
        let page = pdfDoc.addPage();
        let { width, height } = page.getSize();
        
        const textWidth = width - 2 * margin;
        let y = height - margin;

        const lines = filledText.split('\n');

        for (const line of lines) {
            if (y < margin + 15) { // Check if space is left for at least one line
                page = pdfDoc.addPage();
                y = page.getSize().height - margin;
            }

            const words = line.split(' ');
            let currentLine = '';

            for (const word of words) {
                const testLine = currentLine + (currentLine ? ' ' : '') + word;
                const currentWidth = font.widthOfTextAtSize(testLine, fontSize);

                if (currentWidth > textWidth && currentLine !== '') {
                    page.drawText(currentLine, { x: margin, y, font, size: fontSize, color: rgb(0, 0, 0) });
                    y -= 15; // Move to the next line
                    currentLine = word;
                    if (y < margin + 15) { // Check again after moving y
                        page = pdfDoc.addPage();
                        y = page.getSize().height - margin;
                    }
                } else {
                    currentLine = testLine;
                }
            }
            
            page.drawText(currentLine, { x: margin, y, font, size: fontSize, color: rgb(0, 0, 0) });
            y -= 15;
        }

        const pdfBytes = await pdfDoc.save();
        
        const fileBase64 = Buffer.from(pdfBytes).toString('base64');
        const safeName = (latestContract.nome || 'usuario').replace(/[^a-z0-9]/gi, '_');
        const fileName = `Contrato_Autozapplus_${safeName}.pdf`;

        return { success: true, fileBase64, fileName };

    } catch (error: any) {
        console.error('Error generating contract PDF:', error);
        return { success: false, fileName: '', error: error.message || 'An unexpected error occurred while generating the PDF.' };
    }
}
