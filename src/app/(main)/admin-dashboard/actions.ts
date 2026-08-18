
'use server';

import { getFirebaseAdmin } from '@/lib/firebase-admin';
import type { UserPlanData, MachineInfo } from '@/services/rtdb';
import { z } from 'zod';

const CreateTestUserInputSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório.'),
  email: z.string().email('Email inválido.'),
  durationDays: z.number().int().positive('Duração deve ser um número positivo.'),
  numMachines: z.number().int().positive('Número de máquinas deve ser positivo.'),
  numAccounts: z.number().int().positive('Número de contas deve ser positivo.'),
});

type CreateTestUserInput = z.infer<typeof CreateTestUserInputSchema>;

export async function createTestUser(
  idToken: string,
  userData: CreateTestUserInput
): Promise<{ success: boolean; error?: string }> {
  const validation = CreateTestUserInputSchema.safeParse(userData);
  if (!validation.success) {
    return { success: false, error: validation.error.errors.map(e => e.message).join(', ') };
  }

  const { name, email, durationDays, numMachines, numAccounts } = validation.data;

  try {
    const { app: adminApp, db: adminDb } = await getFirebaseAdmin();
    const adminAuth = adminApp.auth();

    // 1. Verify the admin's token
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const adminUid = decodedToken.uid;
    const adminCheckRef = adminDb.ref(`admin/uids/${adminUid}`);
    const adminSnapshot = await adminCheckRef.once('value');

    if (!adminSnapshot.exists()) {
      return { success: false, error: 'Ação não autorizada. Somente administradores podem criar usuários.' };
    }

    // 2. Check if a user with this email already exists in Auth, or create them
    let userRecord;
    try {
        userRecord = await adminAuth.getUserByEmail(email);
        console.log('Usuário existente encontrado na autenticação:', userRecord.uid);
    } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
            console.log('Usuário não encontrado na autenticação, criando um novo...');
            userRecord = await adminAuth.createUser({
                email,
                displayName: name,
                photoURL: 'x', // Set a default placeholder
            });
            console.log('Novo usuário criado na autenticação:', userRecord.uid);
        } else {
            console.error('Erro inesperado ao buscar/criar usuário na autenticação:', error);
            throw error;
        }
    }

    const userId = userRecord.uid;
    const photoURL = userRecord.photoURL || 'x'; // Ensure photoURL is never undefined

    // 3. Check for existing plans in RTDB
    const userPaidPlanRef = adminDb.ref(`users/${userId}/plano`);
    const paidSnapshot = await userPaidPlanRef.once('value');
    if (paidSnapshot.exists()) {
      return { success: false, error: 'Este usuário já possui um plano pago.' };
    }
    const userFreeTrialRef = adminDb.ref(`usersfree/${userId}`);
    const freeSnapshot = await userFreeTrialRef.once('value');
    if (freeSnapshot.exists()) {
      return { success: false, error: 'Este usuário já utilizou um período de teste.' };
    }

    // 4. Create the test plan data using dates
    const purchaseDate = new Date();
    const expirationDate = new Date(purchaseDate);
    expirationDate.setDate(purchaseDate.getDate() + durationDays);

    const maqs: MachineInfo[] = Array.from({ length: numMachines }, (_, i) => ({
      install: false,
      registro: `maq${i + 1}`,
      serial: 'x',
    }));

    const trialPlan: UserPlanData = {
      codigo: 'TESTE',
      contas: numAccounts.toString(),
      dtcompra: purchaseDate.toISOString().split('T')[0],
      dtlimite: expirationDate.toISOString().split('T')[0],
      maqs: maqs,
      qtmaq: numMachines,
      status: 'teste',
    };
    
    // 5. Create user entries in RTDB using an atomic update
    const updates: { [key: string]: any } = {};
    
    const userObject = {
        name,
        email,
        cpf: '',
        photoURL,
        acesso_autorizado: true,
    };

    updates[`/users/${userId}`] = { ...userObject, plano: trialPlan };
    updates[`/usersfree/${userId}`] = { ...userObject, plano: trialPlan };

    await adminDb.ref().update(updates);
    console.log(`Usuário de teste ${userId} criado com sucesso no RTDB.`);

    return { success: true };

  } catch (error: any) {
    console.error('Erro ao criar usuário de teste:', error);
    return { success: false, error: error.message || 'Um erro inesperado ocorreu.' };
  }
}
