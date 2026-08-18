
import type { Database as AdminDatabaseType } from 'firebase-admin/database';
import type { App as AdminAppType } from 'firebase-admin/app';
import path from 'path'; // For constructing path to local key
import fs from 'fs/promises'; // For reading local key asynchronously

interface AdminInstances {
  app: AdminAppType;
  db: AdminDatabaseType;
}

let adminInstance: AdminInstances | null = null;
let adminInitializationPromise: Promise<AdminInstances> | null = null;

const ADMIN_APP_NAME_SINGLETON = 'nextjs-firebase-admin-global-singleton-app';

async function initializeAdminApp(): Promise<AdminInstances> {
  // Dynamically import firebase-admin only when needed.
  const admin = await import('firebase-admin');

  // Re-use existing app if already initialized (e.g., during hot-reloads)
  const existingApp = admin.apps.find(app => app?.name === ADMIN_APP_NAME_SINGLETON);
  if (existingApp) {
      console.log(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Re-using existing instance.`);
      return { app: existingApp, db: admin.database(existingApp) };
  }


  let appOptions: admin.AppOptions = {};
  let initializedWithMsg = "Application Default Credentials (ADC)";

  let databaseURL = process.env.DATABASE_URL;
  const publicDatabaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
  const envProjectId = process.env.FIREBASE_PROJECT_ID; // From apphosting.yaml

  if (!databaseURL && publicDatabaseURL) {
    console.warn(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): DATABASE_URL not set, using NEXT_PUBLIC_FIREBASE_DATABASE_URL as fallback: ${publicDatabaseURL}`);
    databaseURL = publicDatabaseURL;
  }

  if (!databaseURL && envProjectId) {
    databaseURL = `https://${envProjectId}-default-rtdb.firebaseio.com`;
    console.warn(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): DATABASE_URL also not set from public/env, constructing from FIREBASE_PROJECT_ID (env): ${databaseURL}`);
  }

  if (!databaseURL) {
    const errorMsg = `Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): DATABASE_URL is not configured. 
      Checked process.env.DATABASE_URL, 
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL, 
      and tried constructing from process.env.FIREBASE_PROJECT_ID. 
      Cannot initialize.`;
    console.error(errorMsg);
    throw new Error("Firebase Admin SDK: Database URL is not configured for server-side admin.");
  }
  appOptions.databaseURL = databaseURL;

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    initializedWithMsg = "GOOGLE_APPLICATION_CREDENTIALS env var";
    console.log(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): ${initializedWithMsg} is set. Admin SDK will use it.`);
  } else if (process.env.NODE_ENV === 'development') {
    try {
      const keyPath = path.resolve(process.cwd(), 'src', 'lib', 'firebasekey.json');
      await fs.access(keyPath); 
      const serviceAccount = JSON.parse(await fs.readFile(keyPath, 'utf8'));
      appOptions.credential = admin.credential.cert(serviceAccount);
      initializedWithMsg = "local firebasekey.json (src/lib/firebasekey.json)";
      console.log(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Development env. Initializing with ${initializedWithMsg}.`);
    } catch (devKeyError: any) {
      console.warn(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Dev env. Failed to load local firebasekey.json from src/lib. Error: ${devKeyError.message}. Falling back to ADC if available.`);
      initializedWithMsg = "default ADC (dev fallback after key error)";
    }
  } else {
     console.log(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Production/Deployed env. GOOGLE_APPLICATION_CREDENTIALS not set. Relying on ${initializedWithMsg}. Ensure service account has permissions or GCE metadata server is available.`);
  }
  
  const app = admin.initializeApp(appOptions, ADMIN_APP_NAME_SINGLETON);
  const db = admin.database(app);
  console.log(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Initialized app '${ADMIN_APP_NAME_SINGLETON}' successfully with ${initializedWithMsg}. DB URL used: ${appOptions.databaseURL}`);
  
  return { app, db };
}

export async function getFirebaseAdmin(): Promise<AdminInstances> {
  if (adminInstance) {
    return adminInstance;
  }

  if (!adminInitializationPromise) {
    adminInitializationPromise = initializeAdminApp()
      .then(instance => {
        adminInstance = instance; 
        return instance;
      })
      .catch(err => {
        adminInitializationPromise = null; 
        console.error(`Firebase Admin SDK (${ADMIN_APP_NAME_SINGLETON}): Critical error during initialization promise: ${err.message}`, err.stack);
        throw new Error(`Failed to initialize Firebase Admin SDK: ${err.message}`);
      });
  }
  return adminInitializationPromise;
}


export async function getFirebaseAdminDb(): Promise<AdminDatabaseType | null> {
  try {
    const { db } = await getFirebaseAdmin();
    return db;
  } catch (error: any) {
    return null;
  }
}
