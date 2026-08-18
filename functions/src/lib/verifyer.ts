
import * as admin from 'firebase-admin';
import type { App as AdminApp } from 'firebase-admin/app';
import type { Database as AdminDatabase } from 'firebase-admin/database';

let adminApp: AdminApp | null = null;
let adminDb: AdminDatabase | null = null;
let adminAppInitialized = false;
const ADMIN_APP_NAME_VERIFYER = 'firebase-admin-app-verifyer-scheduled-tasks';

// Initialization logic for the scheduled function environment
(async () => {
  try {
    const existingApp = admin.apps.find(app => app?.name === ADMIN_APP_NAME_VERIFYER);
    if (existingApp) {
      adminApp = existingApp;
      adminDb = admin.database(adminApp);
      adminAppInitialized = true;
      console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Re-using existing instance.`);
    } else {
      console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Attempting initialization.`);
      const databaseURLFromEnv = process.env.DATABASE_URL;

      if (!databaseURLFromEnv) {
        console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): CRITICAL - DATABASE_URL environment variable is not set or not accessible. This is required.`);
        adminApp = admin.initializeApp(undefined, ADMIN_APP_NAME_VERIFYER);
        console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Initialized with ADC, hoping to infer Database URL.`);
      } else {
         const appOptions: admin.AppOptions = { databaseURL: databaseURLFromEnv };
        if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): GOOGLE_APPLICATION_CREDENTIALS env var is set. SDK will use it.`);
        } else {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): GOOGLE_APPLICATION_CREDENTIALS not set. Relying on Application Default Credentials (ADC).`);
        }
        adminApp = admin.initializeApp(appOptions, ADMIN_APP_NAME_VERIFYER);
        console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Initialized successfully. Database URL: ${appOptions.databaseURL}`);
      }
      adminDb = admin.database(adminApp);
      adminAppInitialized = true;
    }
  } catch (error: any) {
    console.error(`CRITICAL: Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Top-level initialization FAILED. Error: ${error.message || 'Unknown error'}. Detail:`, error.stack);
    adminApp = null;
    adminDb = null;
    adminAppInitialized = false;
  }
})();

export async function checkAndExpirePlans() {
  if (!adminAppInitialized || !adminDb) {
    const errorMessage = `Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Not properly initialized. Cannot check plans. DB Host: ${adminDb?.app?.options?.databaseURL || 'Unavailable'}`;
    console.error(errorMessage);
    throw new Error(errorMessage);
  }

  console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Starting plan check. DB host: ${adminDb.app.options.databaseURL}`);
  try {
    const usersRef = adminDb.ref('users');
    const snapshot = await usersRef.once('value');
    const usersData = snapshot.val();

    if (!usersData) {
      console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): No users found in 'users' node.`);
    }
    
    const currentDate = new Date();
    const updates: { [key: string]: any } = {};

    if (usersData) {
        for (const userId in usersData) {
            const user = usersData[userId];
            const plano = user.plano;

            // Check paid plans in /users
            if (plano && plano.status === 'ativo' && plano.dtlimite && plano.codigo) {
                const expirationDate = new Date(plano.dtlimite);
                expirationDate.setHours(23, 59, 59, 999); // Ensure it expires at the end of the day
                if (currentDate > expirationDate) {
                    updates[`users/${userId}/plano/status`] = 'expirado';
                    console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} plan expired. Marking as 'expirado'.`);
                }
            } 
            // Check for trial plans that might exist in /users (legacy or admin-created)
            else if (user.plano && user.plano.status === 'teste' && user.plano.dtlimite) {
                const expirationDate = new Date(user.plano.dtlimite);
                expirationDate.setHours(23, 59, 59, 999);
                if (currentDate > expirationDate) {
                    updates[`users/${userId}/plano/status`] = 'expirado';
                    updates[`users/${userId}/acesso_autorizado`] = false;

                    // Also schedule removal of the corresponding /usersfree entry if it exists and hasn't been handled
                    if (!updates[`usersfree/${userId}`]) {
                       updates[`usersfree/${userId}`] = null;
                       console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} trial plan in /users expired. Also removing from /usersfree.`);
                    } else {
                       console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} trial plan in /users expired. /usersfree entry already handled.`);
                    }
                }
            }
        }
    }

    // Now, iterate through /usersfree to catch any trials that might not have a corresponding /users entry or need cleanup
    const usersFreeRef = adminDb.ref('usersfree');
    const freeSnapshot = await usersFreeRef.once('value');
    const usersFreeData = freeSnapshot.val();

    if (usersFreeData) {
        for (const userId in usersFreeData) {
            const freePlan = usersFreeData[userId]?.plano;
            if (freePlan && freePlan.status === 'teste' && freePlan.dtlimite) {
                const expirationDate = new Date(freePlan.dtlimite);
                expirationDate.setHours(23, 59, 59, 999);

                // Check if expired AND not already scheduled for removal
                if (currentDate > expirationDate && updates[`usersfree/${userId}`] !== null) { 
                    updates[`usersfree/${userId}`] = null; // Mark for removal
                    console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} free trial in /usersfree expired. Removing.`);

                    // If a corresponding trial exists in /users, ensure it's also marked as expired
                    if (usersData && usersData[userId]?.plano?.status === 'teste' && !updates[`users/${userId}/plano/status`]) {
                        updates[`users/${userId}/plano/status`] = 'expirado';
                        updates[`users/${userId}/acesso_autorizado`] = false;
                        console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Also updating status for ${userId} in /users to expirado from teste (triggered by /usersfree check).`);
                    }
                }
            }
        }
    }


    if (Object.keys(updates).length > 0) {
      await adminDb.ref().update(updates);
      console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Plan expiration updates applied:`, JSON.stringify(updates, null, 2));
    } else {
      console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): No plans to expire at this time.`);
    }

  } catch (error) {
    console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Error checking and expiring plans:`, error);
    throw error; 
  }
}

export async function cleanupOldPayments() {
    if (!adminAppInitialized || !adminDb) {
        const errorMessage = `Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Not properly initialized. Cannot clean up payments.`;
        console.error(errorMessage);
        throw new Error(errorMessage);
    }

    console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Starting old payments cleanup.`);
    const paymentsRef = adminDb.ref('pagamentos_processados');
    
    try {
        const snapshot = await paymentsRef.once('value');
        const paymentsData = snapshot.val();

        if (!paymentsData) {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): No payments found in 'pagamentos_processados'. Cleanup finished.`);
            return;
        }

        const now = new Date();
        const updates: { [key: string]: null } = {};
        let count = 0;

        for (const paymentId in paymentsData) {
            const payment = paymentsData[paymentId];
            if (payment && payment.startedAt) {
                // Timestamps are stored as 'YYYY-MM-DD HH:mm:ss' in São Paulo time.
                // We need to parse this correctly.
                try {
                    // Create a Date object assuming the string is in São Paulo time.
                    // This is a bit tricky as JS Date parsing can be inconsistent.
                    // A safer way is to use a library like date-fns-tz, but for now, we'll try this.
                    // We'll append a timezone hint if it's not there.
                    const paymentDate = new Date(payment.startedAt.replace(' ', 'T') + '-03:00');
                    const hoursDifference = (now.getTime() - paymentDate.getTime()) / (1000 * 60 * 60);

                    if (hoursDifference > 24) {
                        updates[paymentId] = null;
                        count++;
                    }
                } catch(e) {
                     console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Could not parse date for payment ${paymentId}: ${payment.startedAt}. Skipping.`);
                }
            }
        }

        if (Object.keys(updates).length > 0) {
            await paymentsRef.update(updates);
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Cleaned up ${count} old payment records.`);
        } else {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): No old payment records to clean up.`);
        }

    } catch (error) {
        console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Error cleaning up old payments:`, error);
        throw error;
    }
}
