// src/lib/firebase-admin.ts
import * as admin from 'firebase-admin';

// This function ensures we only initialize the admin app once,
// which is a requirement for Firebase Admin SDK.
export function initializeAdminApp() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  // Environment variables must be set for this to work.
  // In Firebase Studio, these are automatically provided.
  const credential = admin.credential.applicationDefault();

  return admin.initializeApp({
    credential,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}
