// src/lib/firestore-actions.ts
'use server';

import { db } from '@/lib/firebase';
import {
  collection,
  doc,
  writeBatch,
  query,
  where,
  getDocs,
} from 'firebase/firestore';

/**
 * Deletes an OT and all its associated tasks in a single atomic operation.
 * @param otId The ID of the OT to delete.
 */
export async function deleteOtWithTasks(otId: string): Promise<void> {
  if (!otId) {
    throw new Error('OT ID is required for deletion.');
  }

  const batch = writeBatch(db);

  // 1. Find all tasks associated with the OT
  const tasksCollection = collection(db, 'tasks');
  const q = query(tasksCollection, where('details.id', '==', otId));
  const tasksSnapshot = await getDocs(q);

  // 2. Add deletion of each task to the batch
  tasksSnapshot.forEach((taskDoc) => {
    batch.delete(taskDoc.ref);
  });

  // 3. Add deletion of the OT itself to the batch
  const otRef = doc(db, 'ots', otId);
  batch.delete(otRef);

  // 4. Commit the batch
  await batch.commit();
}
