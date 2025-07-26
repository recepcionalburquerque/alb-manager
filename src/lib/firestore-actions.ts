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
  getDoc,
} from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';

/**
 * Deletes an OT and all its associated tasks in a single atomic operation.
 * @param otId The ID of the OT to delete.
 */
export async function deleteOtWithTasks(otId: string): Promise<void> {
  if (!otId) {
    throw new Error('OT ID is required for deletion.');
  }

  const batch = writeBatch(db);
  const otRef = doc(db, 'ots', otId);

  // Get OT data to check for mecanizado tasks
  const otDoc = await getDoc(otRef);
  if (!otDoc.exists()) {
    console.warn(`OT ${otId} not found for deletion.`);
    return; // Or throw an error
  }
  const otData = otDoc.data() as OT;

  // 1. Find all standard tasks associated with the OT
  const tasksCollection = collection(db, 'tasks');
  const q = query(tasksCollection, where('details.id', '==', otId));
  const tasksSnapshot = await getDocs(q);

  // 2. Add deletion of each task to the batch
  tasksSnapshot.forEach((taskDoc) => {
    batch.delete(taskDoc.ref);
  });
  
  // 3. If there are mecanizado subtasks, find and delete them
  if (otData.mecanizadoSubTasks && otData.mecanizadoSubTasks.length > 0) {
      const mecanizadoTaskQuery = query(
          tasksCollection, 
          where('details.id', '==', otId), 
          where('details.task', '==', 'mecanizado_torneria')
      );
      const mecanizadoTasksSnapshot = await getDocs(mecanizadoTaskQuery);
      mecanizadoTasksSnapshot.forEach((taskDoc) => {
          batch.delete(taskDoc.ref);
      });
  }

  // 4. Add deletion of the OT itself to the batch
  batch.delete(otRef);

  // 5. Commit the batch
  await batch.commit();
}
