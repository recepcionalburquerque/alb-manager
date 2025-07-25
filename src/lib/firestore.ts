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
import { initialOts } from './mock-data';

const OTsCollection = collection(db, 'ots');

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

// NOTE: This function is for seeding the database if it's empty.
// We are choosing not to use it based on the user's request.
// It's kept here for potential future testing/development needs.
export async function seedInitialOts() {
    const snapshot = await getDocs(OTsCollection);
    if (snapshot.empty) {
        const batch = writeBatch(db);
        initialOts.forEach((ot) => {
            const docRef = doc(db, "ots", ot.id);
            batch.set(docRef, ot);
        });
        await batch.commit();
        console.log("Firestore has been seeded with initial OTs.");
        return true;
    }
    console.log("Firestore already contains data, skipping seed.");
    return false;
}