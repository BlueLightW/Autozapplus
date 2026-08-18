
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database"; 
import { getAuth, type Auth } from "firebase/auth"; 
import { getStorage, type FirebaseStorage } from "firebase/storage"; 

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBFFZt0Gluo3mPoi03bLL9PF5KqE3lRYac",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "autozapplus-d186c.firebaseapp.com",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://autozapplus-d186c-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "autozapplus-d186c",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "autozapplus-d186c.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "800664610683",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:800664610683:web:64a2a0cc72d701053f7fde",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-3M0TZ7H6ZJ",
};

// --- Configuration Validation ---
const requiredConfigKeys: (keyof typeof firebaseConfig)[] = [
    'apiKey',
    'authDomain',
    'projectId',
    'databaseURL',
    'storageBucket',
];

const missingKeys = requiredConfigKeys.filter(key => !firebaseConfig[key]);

if (missingKeys.length > 0) {
    console.error(`Firebase configuration is missing required environment variables for: ${missingKeys.join(', ')}. Please check your .env.local file.`);
}

// --- App Initialization ---
let app: FirebaseApp;
if (!getApps().length) {
    try {
        app = initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully with Project ID:", firebaseConfig.projectId);
    } catch (error) {
        console.error("Firebase initialization failed:", error);
        // In a real app, you might want to handle this more gracefully
        // For now, we'll let it throw, as the app is unusable without Firebase
        throw error;
    }
} else {
    app = getApp();
}

// --- Service Getters ---
// These functions ensure that you get an initialized service instance.
const auth: Auth = getAuth(app);
const rtdb: Database = getDatabase(app);
const storage: FirebaseStorage = getStorage(app);


export { app, auth, rtdb, storage, type FirebaseApp, type Database, type FirebaseStorage };
