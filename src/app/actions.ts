
"use server";

import type { UserPlanData, MachineInfo } from '@/services/rtdb';
import { createMercadoPagoPreference, type CreateMercadoPagoPreferenceParams } from '@/services/mercado-pago';
import { getFirebaseAdmin, getFirebaseAdminDb } from '@/lib/firebase-admin';
import type { Database as AdminDatabaseType } from 'firebase-admin/database';
import { z } from 'zod';
import { headers } from 'next/headers';
import * as mammoth from 'mammoth';
import crypto from 'crypto';
import { getPlansAndPricingConfig } from '@/lib/plans';


async function generateContractHash(contractText: string): Promise<string> {
    return crypto.createHash('sha256').update(contractText).digest('hex');
}

export async function getPlansAndPricing() {
  return await getPlansAndPricingConfig();
}

export async function handlePayment(
  userId: string,
  basePlanId: string,
  finalDescriptivePlanName: string,
  finalPriceToPay: number,
  numMachines: number,
  numAccounts: number,
  basePlanOriginalPrice: number,
  basePlanOriginalName: string,
  finalMaqsArrayString: string,
  userCpf: string,
  userEmail?: string | null,
  userName?: string | null
): Promise<
  { success: true; checkoutId?: string; paymentUrl?: string } |
  { success: false; error: string }
> {
  console.log(`Server Action (handlePayment): Initiating payment for base plan ID: ${basePlanId}, user: ${userId}, total: ${finalPriceToPay}`);
  
  const adminDb = await getFirebaseAdminDb();
  if (!adminDb) {
    const errorMsg = "Erro interno do servidor (SA-DB-UNAVAIL-HP). Tente novamente mais tarde.";
    console.error(`Server Action (handlePayment): Firebase Admin DB not available. ${errorMsg}`);
    return { success: false, error: errorMsg };
  }
  
  let contractInfoForMP: { version: string; hash: string; ip: string; } | null = null;
  try {
      const { app: adminApp } = await getFirebaseAdmin();
      const userRecord = await adminApp.auth().getUser(userId);

      const headersList = headers();
      const ipAddress = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'IP não detectado';
      
      const { pricingConfig } = await getPlansAndPricingConfig();
      const infoPlanosSnap = await adminDb.ref('InfoPlanos').once('value');
      const infoPlanosData = infoPlanosSnap.val();
      const contractVersion = (infoPlanosData && infoPlanosData['versao-termos']) ? infoPlanosData['versao-termos'] : "2.1";

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
      const templateResponse = await fetch(`${appUrl}/contrato_termos_de_uso.docx`);
      if (!templateResponse.ok) {
          throw new Error('Failed to fetch contract template for hashing.');
      }
      const templateBuffer = await templateResponse.arrayBuffer();
      const { value: rawText } = await mammoth.extractRawText({ buffer: Buffer.from(templateBuffer) });
      
      const userNameForHash = userRecord.displayName || userEmail || '';

      const contractTextForHashing = rawText
          .replace(/{nome-licenciante}/g, process.env.LICENSOR_NAME || 'AUTOZAPPLUS LTDA')
          .replace(/{cpf-licenciante}/g, process.env.LICENSOR_CPF || 'XX.XXX.XXX/0001-XX')
          .replace(/{cidade-licenciante}/g, process.env.LICENSOR_ADDRESS || 'Brasil')
          .replace(/{cidade-licenciante}/g, process.env.LICENSOR_CITY || 'Cidade Padrão')
          .replace(/{link-pagina}/g, pricingConfig.pageLink || appUrl)
          .replace(/{data-geracao}/g, new Date().toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' }))
          .replace(/{nome-usuario}/g, `${userNameForHash}\nCPF: ${userCpf}`)
          .replace(/{email-usuario}/g, userRecord.email || '')
          .replace(/{uid-usuario}/g, userId)
          .replace(/{ip-usuario}/g, ipAddress)
          .replace(/{codigo-plano}/g, basePlanOriginalName)
          .replace(/{duracao-plano}/g, '') // Placeholder for hash consistency
          .replace(/{data-aceite}/g, new Date().toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' })) 
          .replace(/{hash-termos}/g, '');

      const termsHash = await generateContractHash(contractTextForHashing);
      
      contractInfoForMP = {
          version: contractVersion,
          hash: termsHash,
          ip: ipAddress,
      };

  } catch (hashError: any) {
      console.error("Server Action (handlePayment): CRITICAL - Failed to generate contract hash before sending to MP. Error:", hashError.message);
      return { success: false, error: "Falha ao preparar os dados do contrato para o pagamento. Tente novamente." };
  }

  if (!contractInfoForMP) {
      return { success: false, error: "Falha ao gerar informações do contrato. Não é possível continuar." };
  }

  try {
    const effectiveBasePlanOriginalPrice = basePlanOriginalPrice ?? 0;
    const effectiveBasePlanOriginalName = basePlanOriginalName ?? "Plano Base";
    const effectiveFinalMaqsArrayString = finalMaqsArrayString ?? "[]";

    const mercadoPagoParams: CreateMercadoPagoPreferenceParams = {
      userId,
      basePlanId,
      planName: finalDescriptivePlanName,
      totalPrice: finalPriceToPay,
      numMachines: numMachines,
      numAccounts: numAccounts,
      userEmail,
      userName,
      userCpf,
      basePlanOriginalPrice: effectiveBasePlanOriginalPrice,
      basePlanOriginalName: effectiveBasePlanOriginalName,
      finalMaqsArrayString: effectiveFinalMaqsArrayString,
      contractInfo: contractInfoForMP, 
    };

    const mercadoPagoResult = await createMercadoPagoPreference(mercadoPagoParams);

    if (mercadoPagoResult.paymentUrl) {
      console.log(`Server Action (handlePayment): Mercado Pago preference created: Preference ID ${mercadoPagoResult.paymentId}`);
      return {
        success: true,
        checkoutId: mercadoPagoResult.paymentId,
        paymentUrl: mercadoPagoResult.paymentUrl,
      };
    } else {
      const errorMsg = `Falha na criação da preferência de pagamento (MP). ID: ${mercadoPagoResult.paymentId || 'N/A'}`;
      console.error(`Server Action (handlePayment): ${errorMsg}`);
      return { success: false, error: errorMsg };
    }
  } catch (error: any) {
    const errorMsg = error.message || 'Ocorreu um erro inesperado durante a criação da preferência de pagamento (MP).';
    console.error('Server Action (handlePayment): Error during Mercado Pago preference creation:', errorMsg, error.stack);
    return { success: false, error: errorMsg };
  }
}


export async function handleInternalPlanModification(
  userId: string,
  basePlanId: string,
  numMachines: number,
  numAccounts: number,
  basePlanOriginalPrice: number,
  basePlanOriginalName: string,
  finalMaqsArrayString: string
): Promise<{ success: true, message?: string } | { success: false; error: string }> {
  console.log(`Server Action (handleInternalPlanModification): Processing for user ${userId}, target basePlanId: ${basePlanId}`);

  const adminDb = await getFirebaseAdminDb();
  if (!adminDb) {
    return { success: false, error: "Erro interno do servidor (SA-DB-UNAVAIL-HIPM)." };
  }

  try {
    const userPlanRef = adminDb.ref(`users/${userId}/plano`);
    const currentPlanSnapshot = await userPlanRef.once('value');
    const currentDbPlan = currentPlanSnapshot.val() as UserPlanData | null;

    if (!currentDbPlan) {
      throw new Error("Plano atual não encontrado para modificação interna.");
    }

    const newPlanCode =
        basePlanId.includes('mensal') ? 'PM' :
        basePlanId.includes('trimestral') ? 'PT' :
        basePlanId.includes('semestral') ? 'PS' :
        basePlanId.includes('anual') ? 'PA' : basePlanId;

    const isPlanTypeChanging = newPlanCode !== currentDbPlan.codigo;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    let effectivePurchaseDate = currentDbPlan.dtcompra;
    let effectiveExpirationDate = currentDbPlan.dtlimite;

    if (isPlanTypeChanging) {
        effectivePurchaseDate = todayStr;
        const newExpiry = new Date(today);
        if (newPlanCode === 'PM') newExpiry.setMonth(newExpiry.getMonth() + 1);
        else if (newPlanCode === 'PT') newExpiry.setMonth(newExpiry.getMonth() + 3);
        else if (newPlanCode === 'PS') newExpiry.setMonth(newExpiry.getMonth() + 6);
        else if (newPlanCode === 'PA') newExpiry.setFullYear(newExpiry.getFullYear() + 1);
        effectiveExpirationDate = newExpiry.toISOString().split('T')[0];
    }
    
    if (!effectivePurchaseDate || !effectiveExpirationDate) {
      effectivePurchaseDate = isPlanTypeChanging ? todayStr : (currentDbPlan.dtcompra || todayStr);
      if (!currentDbPlan.dtlimite || isPlanTypeChanging) {
        const newExpiry = new Date(today);
        if (newPlanCode === 'PM') newExpiry.setMonth(newExpiry.getMonth() + 1);
        else if (newPlanCode === 'PT') newExpiry.setMonth(newExpiry.getMonth() + 3);
        else if (newPlanCode === 'PS') newExpiry.setMonth(newExpiry.getMonth() + 6);
        else if (newPlanCode === 'PA') newExpiry.setFullYear(newExpiry.getFullYear() + 1);
        effectiveExpirationDate = newExpiry.toISOString().split('T')[0];
      } else {
        effectiveExpirationDate = currentDbPlan.dtlimite;
      }
    }
    
    let finalMaqs: MachineInfo[];
    try {
        finalMaqs = JSON.parse(finalMaqsArrayString);
        if (!Array.isArray(finalMaqs)) throw new Error("Parsed maqs is not an array.");
    } catch (e:any) {
        console.error("Server Action (handleInternalPlanModification): Failed to parse finalMaqsArrayString", e.message);
        return { success: false, error: "Erro ao processar dados da máquina." };
    }
    
    const updatedPlanDetails: UserPlanData = {
      ...currentDbPlan,
      codigo: newPlanCode,
      contas: numAccounts.toString(),
      qtmaq: numMachines,
      maqs: finalMaqs,
      dtcompra: effectivePurchaseDate,
      dtlimite: effectiveExpirationDate,
      originalPrice: isPlanTypeChanging ? basePlanOriginalPrice : currentDbPlan.originalPrice,
      originalPlanName: isPlanTypeChanging ? basePlanOriginalName : currentDbPlan.originalPlanName,
    };

    const updates: { [key: string]: any } = {
      [`users/${userId}/plano`]: updatedPlanDetails
    };
    
    await adminDb.ref().update(updates);
    console.log(`Server Action (handleInternalPlanModification): Plan for user ${userId} internally modified. DB updates:`, JSON.stringify(updates, null, 2));
    return { success: true, message: "Plano atualizado com sucesso." };

  } catch (error: any) {
    const errorMsg = error.message || "Ocorreu um erro interno durante a modificação do plano.";
    console.error('Server Action (handleInternalPlanModification): Error:', errorMsg, error.stack);
    return { success: false, error: errorMsg };
  }
}


const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  subject: z.string().min(3),
  message: z.string().min(10),
});

type ContactFormData = z.infer<typeof contactSchema>;

export async function sendContactMessage(formData: ContactFormData): Promise<
  { success: true } | { success: false; error: string }
> {
  try {
    await getFirebaseAdminDb(); 
  } catch (initError: any) {
    console.warn(`Server Action (sendContactMessage): Admin SDK Init Failed, but not critical for current mock. ${initError.message}`);
  }

  try {
    const validatedData = contactSchema.safeParse(formData);
    if (!validatedData.success) {
      const errorMsg = 'Invalid form data provided.';
      console.error('Server Action (sendContactMessage): Server-side validation failed:', validatedData.error);
      return { success: false, error: errorMsg };
    }
    const { name, email, subject, message } = validatedData.data;
    console.log('Server Action (sendContactMessage): Received contact message:');
    console.log(`Name: ${name}`);
    console.log(`Email: ${email}`);
    console.log(`Subject: ${subject}`);
    console.log(`Message: ${message}`);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('Server Action (sendContactMessage): Simulated email sending successful.');
    return { success: true };
  } catch (error: any) {
    const errorMsg = 'An unexpected error occurred while sending the message.';
    console.error('Server Action (sendContactMessage): Error processing contact message:', errorMsg, error.stack);
    return {
      success: false,
      error: errorMsg,
    };
  }
}
