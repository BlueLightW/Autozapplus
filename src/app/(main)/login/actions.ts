
'use server';

import { getFirebaseAdmin } from '@/lib/firebase-admin';
import { headers } from 'next/headers';
import { z } from 'zod';
import { verifyRecaptchaToken } from '@/lib/recaptcha-server';

export async function registerUserAndCreateContract(
  userId: string,
  name: string,
  email: string,
  createTrial: boolean,
  planName: string, // This is just 'Trial' or 'Paid' for now
  recaptchaToken: string
): Promise<{ success: boolean; error?: string }> {

  const recaptchaResult = await verifyRecaptchaToken(recaptchaToken, 'REGISTER');
  if (!recaptchaResult.success) {
    console.error("reCAPTCHA verification failed for registration:", recaptchaResult.error);
    return { success: false, error: 'Falha na verificação reCAPTCHA. Tente novamente.' };
  }

  if (!userId || !name || !email) {
    return { success: false, error: 'Dados do usuário ausentes.' };
  }
  
  try {
    const { db: adminDb } = await getFirebaseAdmin();
    
    // Server action no longer handles the contract, just user creation and trial plan setup if requested
    const updates: { [key: string]: any } = {};

    const userObject = {
      name,
      email,
      photoURL: "x",
      acesso_autorizado: false, // Access is NOT authorized until terms are signed on download page
    };

    updates[`/users/${userId}`] = userObject;

    if (createTrial) {
        const purchaseDate = new Date();
        const expirationDate = new Date(purchaseDate);
        expirationDate.setDate(purchaseDate.getDate() + 7);

        const trialPlanData = {
            codigo: "TESTE",
            contas: "1",
            dtcompra: purchaseDate.toISOString().split('T')[0],
            dtlimite: expirationDate.toISOString().split('T')[0],
            maqs: [{ install: false, registro: "maq1", serial: "x" }],
            qtmaq: 1,
            status: "teste",
        };
        
        // This object is now just for the free trial node
        const userFreeData = {
            email: email,
            name: name,
            photoURL: "x",
            acesso_autorizado: false, // Also false until terms are signed
            plano: trialPlanData,
        };
        
        updates[`/usersfree/${userId}`] = userFreeData;
        console.log(`Free trial data prepared for user ${userId}. Awaiting terms acceptance.`);
    }
    
    await adminDb.ref().update(updates);
    
    console.log(`User ${userId} created. Access will be granted upon terms acceptance. Trial created: ${createTrial}.`);
    return { success: true };

  } catch (error: any) {
    console.error(`Error registering user for ${userId}:`, error);
    return { success: false, error: error.message || 'Um erro inesperado ocorreu durante o registro.' };
  }
}

    
