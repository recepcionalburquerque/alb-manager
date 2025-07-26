// src/lib/firestore-actions.ts
'use server';

import { db as clientDb } from '@/lib/firebase';
import {
  collection,
  doc,
  writeBatch,
  query,
  where,
  getDocs,
  getDoc,
} from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from './firebase-admin';

/**
 * Deletes an OT and all its associated tasks in a single atomic operation using admin privileges.
 * @param otId The ID of the OT to delete.
 */
export async function deleteOtWithTasks(otId: string): Promise<void> {
  if (!otId) {
    throw new Error('OT ID is required for deletion.');
  }

  try {
    // Initialize the admin app to get privileged access
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);

    const batch = db.batch();
    const otRef = db.collection('ots').doc(otId);

    // 1. Find all tasks associated with the OT
    const tasksCollection = db.collection('tasks');
    const q = tasksCollection.where('details.id', '==', otId);
    const tasksSnapshot = await q.get();

    // 2. Add deletion of each task to the batch
    if (!tasksSnapshot.empty) {
      tasksSnapshot.forEach((taskDoc) => {
        batch.delete(taskDoc.ref);
      });
    }

    // 3. Add deletion of the OT itself to the batch
    batch.delete(otRef);

    // 4. Commit the batch
    await batch.commit();
  } catch (error) {
    console.error('Error deleting OT with tasks (admin):', error);
    // Re-throw the error to be handled by the client if necessary
    throw new Error('Failed to delete OT and associated tasks.');
  }
}
