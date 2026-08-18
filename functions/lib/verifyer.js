"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAndExpirePlans = checkAndExpirePlans;
const admin = __importStar(require("firebase-admin"));
let adminApp = null;
let adminDb = null;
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
        }
        else {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Attempting initialization.`);
            const databaseURLFromEnv = process.env.DATABASE_URL;
            if (!databaseURLFromEnv) {
                // For a Cloud Function, DATABASE_URL should ideally be discoverable by ADC if the project is set up,
                // or explicitly provided via environment variables.
                console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): CRITICAL - DATABASE_URL environment variable is not set or not accessible. This is required.`);
                // Attempt to initialize with ADC only, hoping it can find the project and default DB.
                // This might still fail if the service account permissions are insufficient or no default DB exists.
                adminApp = admin.initializeApp(undefined, ADMIN_APP_NAME_VERIFYER); // Pass undefined for default options
                console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Initialized with ADC, hoping to infer Database URL.`);
            }
            else {
                const appOptions = { databaseURL: databaseURLFromEnv };
                // In a deployed Cloud Function, GOOGLE_APPLICATION_CREDENTIALS is usually not needed
                // as the function runs with a service account identity (ADC).
                // If GOOGLE_APPLICATION_CREDENTIALS is set (e.g. for local emulation pointing to a key file), SDK uses it.
                if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
                    console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): GOOGLE_APPLICATION_CREDENTIALS env var is set. SDK will use it.`);
                }
                else {
                    console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): GOOGLE_APPLICATION_CREDENTIALS not set. Relying on Application Default Credentials (ADC).`);
                }
                adminApp = admin.initializeApp(appOptions, ADMIN_APP_NAME_VERIFYER);
                console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Initialized successfully. Database URL: ${appOptions.databaseURL}`);
            }
            adminDb = admin.database(adminApp); // This might throw if databaseURL was not determined
            adminAppInitialized = true; // If it reaches here, db should be good.
        }
    }
    catch (error) {
        console.error(`CRITICAL: Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Top-level initialization FAILED. Error: ${error.message || 'Unknown error'}. Detail:`, error.stack);
        adminApp = null;
        adminDb = null;
        adminAppInitialized = false;
    }
})();
async function checkAndExpirePlans() {
    if (!adminAppInitialized || !adminDb) {
        const errorMessage = `Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Not properly initialized. Cannot check plans. DB Host: ${adminDb?.app?.options?.databaseURL || 'Unavailable'}`;
        console.error(errorMessage);
        // Depending on policy, you might want to throw an error to make the function execution fail clearly
        // or just return if it's a non-critical background task that can retry.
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
        const updates = {};
        if (usersData) {
            for (const userId in usersData) {
                const user = usersData[userId];
                const plano = user.plano;
                if (plano && plano.status === 'ativo' && plano.dtlimite && plano.codigo) {
                    const expirationDate = new Date(plano.dtlimite);
                    expirationDate.setHours(23, 59, 59, 999);
                    if (currentDate > expirationDate) {
                        updates[`users/${userId}/plano/status`] = 'expirado';
                        console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} plan expired. Marking as 'expirado'.`);
                    }
                }
                else if (user.plano && user.plano.status === 'teste' && user.plano.dtlimite) {
                    const expirationDate = new Date(user.plano.dtlimite);
                    expirationDate.setHours(23, 59, 59, 999);
                    if (currentDate > expirationDate) {
                        updates[`users/${userId}/plano/status`] = 'expirado';
                        updates[`users/${userId}/acesso_autorizado`] = false;
                        if (!updates[`usersfree/${userId}`]) {
                            updates[`usersfree/${userId}`] = null;
                            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} trial plan in /users expired. Also removing from /usersfree.`);
                        }
                        else {
                            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} trial plan in /users expired. /usersfree entry already handled.`);
                        }
                    }
                }
            }
        }
        const usersFreeRef = adminDb.ref('usersfree');
        const freeSnapshot = await usersFreeRef.once('value');
        const usersFreeData = freeSnapshot.val();
        if (usersFreeData) {
            for (const userId in usersFreeData) {
                const freePlan = usersFreeData[userId]?.plano;
                if (freePlan && freePlan.status === 'teste' && freePlan.dtlimite) {
                    const expirationDate = new Date(freePlan.dtlimite);
                    expirationDate.setHours(23, 59, 59, 999);
                    if (currentDate > expirationDate && updates[`usersfree/${userId}`] !== null) {
                        updates[`usersfree/${userId}`] = null;
                        console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): User ${userId} free trial in /usersfree expired. Removing.`);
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
        }
        else {
            console.log(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): No plans to expire at this time.`);
        }
    }
    catch (error) {
        console.error(`Admin SDK (${ADMIN_APP_NAME_VERIFYER}): Error checking and expiring plans:`, error);
        throw error;
    }
}
//# sourceMappingURL=verifyer.js.map