// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, browserSessionPersistence, setPersistence } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Blindaje preventivo para evitar errores durante la fase de Build en la nube (Static Site Generation)
const isConfigValid = !!firebaseConfig.apiKey;

// Initialize Firebase solo si la configuración es válida, de lo contrario devolvemos null temporalmente
const app = !getApps().length 
  ? (isConfigValid ? initializeApp(firebaseConfig) : null) 
  : getApp();

// Solo inicializar servicios si la app se pudo crear correctamente
const db = app ? getFirestore(app) : (null as any);
const auth = app ? getAuth(app) : (null as any);

// Set persistence to SESSION for this tab only.
if (typeof window !== 'undefined' && auth) {
  setPersistence(auth, browserSessionPersistence)
    .catch((error) => {
      console.error("Firebase persistence error:", error);
    });
}

export { app, db, auth };