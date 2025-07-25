// src/lib/firestore.ts
'use server';

import { db } from '@/lib/firebase';
import {
  collection,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';
import type { CurrentTaskInfo, CompletedTask } from '@/app/dashboard/tasks/current/page';
import type { AuthorizationRequest } from '@/app/dashboard/authorizations/page';

const OTsCollection = collection(db, 'ots');
const TasksCollection = collection(db, 'tasks');
const AuthorizationsCollection = collection(db, 'authorizations');

// --- OT Management ---

export async function getOts(): Promise<OT[]> {
  try {
    const snapshot = await getDocs(OTsCollection);
    if (snapshot.empty) {
      return [];
    }
    return snapshot.docs.map(doc => doc.data() as OT);
  } catch (error) {
    console.error("Error getting OTs: ", error);
    throw new Error("Could not fetch OTs from Firestore.");
  }
}

export async function addOt(ot: OT): Promise<void> {
  try {
    const otRef = doc(db, 'ots', ot.id);
    const docSnap = await getDoc(otRef);
    if (docSnap.exists()) {
      throw new Error(`OT with ID ${ot.id} already exists.`);
    }
    await setDoc(otRef, ot);
  } catch (error) {
    console.error("Error adding OT: ", error);
    throw error;
  }
}

export async function updateOt(otId: string, otData: Partial<OT>): Promise<void> {
  try {
    const otRef = doc(db, 'ots', otId);
    await updateDoc(otRef, otData);
  } catch (error) {
    console.error("Error updating OT: ", error);
    throw new Error("Could not update OT in Firestore.");
  }
}

export async function deleteOt(otId: string): Promise<void> {
  try {
    const otRef = doc(db, 'ots', otId);
    await deleteDoc(otRef);
  } catch (error) {
    console.error("Error deleting OT: ", error);
    throw new Error("Could not delete OT from Firestore.");
  }
}


// --- Task Management ---

// This function will get the current active task for a user
export async function getCurrentTaskForUser(userId: string): Promise<CurrentTaskInfo | null> {
    const q = query(TasksCollection, where("userId", "==", userId), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    // Assuming a user can only have one active task at a time
    return snapshot.docs[0].data() as CurrentTaskInfo;
}

// Start a new task
export async function startTask(taskInfo: CurrentTaskInfo): Promise<void> {
    const taskRef = doc(TasksCollection, taskInfo.uniqueId);
    await setDoc(taskRef, taskInfo);
}

// Update an existing task
export async function updateTask(taskId: string, updates: Partial<CurrentTaskInfo>): Promise<void> {
    const taskRef = doc(TasksCollection, taskId);
    await updateDoc(taskRef, updates);
}

// Finish a task (move it to a 'completed' state/collection could be a strategy)
export async function completeTask(completedTask: CompletedTask): Promise<void> {
    const taskRef = doc(TasksCollection, completedTask.uniqueId!);
    await setDoc(taskRef, completedTask, { merge: true }); // Using set with merge to handle it like an update/insert
}

// Get completed tasks for a user
export async function getCompletedTasksForUser(userId: string): Promise<CompletedTask[]> {
  const q = query(TasksCollection, where("userId", "==", userId), where("status", "==", "Finalizada"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as CompletedTask);
}


// --- Authorization Management ---
export async function createAuthorizationRequest(authRequest: AuthorizationRequest): Promise<void> {
    const authRef = doc(AuthorizationsCollection, authRequest.uniqueId);
    await setDoc(authRef, authRequest);
}
