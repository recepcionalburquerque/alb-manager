
// src/lib/firestore.ts
import { db, auth } from '@/lib/firebase';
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
  Timestamp,
  addDoc,
  collection as firestoreCollection,
  deleteField as firestoreDeleteField,
  or,
  arrayUnion,
  runTransaction,
  onSnapshot, // Import onSnapshot
  orderBy,
  getCountFromServer,
  limit
} from 'firebase/firestore';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { onAuthStateChanged } from 'firebase/auth';
import type { OT, Priority, WorkType } from '@/app/dashboard/ots/page';
import type { CurrentTaskInfo, CompletedTask, OTDetails } from '@/app/dashboard/tasks/current/page';
import type { AuthorizationRequest, AuthorizationRecord } from '@/app/dashboard/authorizations/page';
import type { Client, ClientWithId, Specification } from '@/components/client-form';
import { availableTasks } from './constants';
import type { Requirement } from '@/app/dashboard/requirements/page';
import { startOfDay, endOfDay, getDay, isWithinInterval } from 'date-fns';
import type { Pedido as PedidoType, ItemPedido, OrderType, OrderStatus, IvaType, SparePartsVoucher, StockItem, Rodamiento, Reten, SparePartItem, DailyActivity, CalendarEvent, TaskWithImages, Aislante } from './types';


export interface IdealTime {
    id: string; // Composite key: e.g., "10 HP-bobinado"
    power: string;
    task: string; // The human-readable task label
    time: number | null;
}

// --- NEW COLLABORATION TYPES ---
export interface CollaborationRequest {
    uniqueId: string; // Will be the ID of the new document in 'collaborations'
    leaderTaskId: string;
    leaderUserId: string;
    collaboratorUserId: string;
    otId: string;
    taskName: string;
    cliente: string;
    equipo: string;
    requestTime: number;
}

export interface CollaborationRecord extends CollaborationRequest {
    id: string;
    status: 'Aprobada' | 'Rechazada';
    processedBy: string; // Coordinator User ID
    processedAt: number;
}

export interface TaskAverage {
    id: string; // Composite key: e.g., "10 HP-bobinado"
    totalTime: number; // in seconds
    taskCount: number;
    averageTime: number; // in seconds
}

export interface AppSettings {
    horaDeSuspensionAutomatica: string; // e.g., "18:05"
}

export interface TaskHistoryDetail {
    id: string; // Firestore document ID for the history record
    type: 'session'; // Simplified to only show work sessions
    startTime: number;
    endTime: number;
    duration: number; // in seconds
}

export interface AggregatedActivity {
    totalTasks: number;
    operativeTimeHours: number;
    pausedTimeHours: number;
    lunchTimeHours: number;
    deadTimeHours: number;
    avgPerformance: 'Eficiente' | 'Normal' | 'Lento' | 'N/A';
    pausesByReason: Record<string, number>;
}


// --- Auth Helper ---
const waitForAuth = () => new Promise<void>((resolve, reject) => {
    // If a user is already authenticated, resolve immediately.
    if (auth.currentUser) {
        return resolve();
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        if (user) {
            resolve();
        } else {
            // This case should ideally not be protected if pages are protected,
            // but it's good practice to handle it.
            // We resolve instead of reject to avoid uncaught promise rejections
            // on pages that might attempt reads before redirecting.
            // The Firestore rules will enforce security.
            resolve();
        }
    }, (error) => {
        unsubscribe();
        reject(error);
    });
});


const OTsCollection = collection(db, 'ots');
const TasksCollection = collection(db, 'tasks');
const AuthorizationsCollection = collection(db, 'authorizations');
const AuthorizationHistoryCollection = collection(db, 'authorization_history');
const DailyActivityCollection = collection(db, 'daily_activity');
const ClientsCollection = collection(db, 'clients');
const IdealTimesCollection = collection(db, 'idealTimes');
const CollaborationsCollection = collection(db, 'collaborations'); // New
const CollaborationHistoryCollection = collection(db, 'collaboration_history'); // New
const RequirementsCollection = collection(db, 'requirements');
const TaskAveragesCollection = collection(db, 'taskAverages');
const SettingsCollection = collection(db, 'settings'); // New
const PedidosCollection = collection(db, 'pedidos'); // CRM Collection
const ValesRepuestosCollection = collection(db, 'valesRepuestos'); // Spare Parts Collection
const AlmacenAlambresCollection = collection(db, 'almacen_alambres');
const AlmacenAislantesCollection = collection(db, 'almacen_aislantes');
const CalendarEventsCollection = collection(db, 'calendarEvents'); // New Calendar Collection


// --- App Settings Management ---
export async function getAppSettings(): Promise<AppSettings | null> {
    await waitForAuth();
    try {
        const settingsDocRef = doc(SettingsCollection, 'global');
        const docSnap = await getDoc(settingsDocRef);
        if (docSnap.exists()) {
            return docSnap.data() as AppSettings;
        }
        // Return default settings if document doesn't exist
        return { horaDeSuspensionAutomatica: '18:05' };
    } catch (error) {
        console.error("Error fetching app settings: ", error);
        return { horaDeSuspensionAutomatica: '18:05' }; // Fallback on error
    }
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
    await waitForAuth();
    try {
        const settingsDocRef = doc(SettingsCollection, 'global');
        await setDoc(settingsDocRef, settings, { merge: true });
    } catch (error) {
        console.error("Error saving app settings: ", error);
        throw new Error("Could not save app settings to Firestore.");
    }
}

export function onAppSettingsChange(callback: (settings: AppSettings) => void): () => void {
    const settingsDocRef = doc(SettingsCollection, 'global');
    return onSnapshot(settingsDocRef, (doc) => {
        if (doc.exists()) {
            callback(doc.data() as AppSettings);
        } else {
            // Provide default settings if the document doesn't exist yet
            callback({ horaDeSuspensionAutomatica: '18:05' });
        }
    }, (error) => {
        console.error("Error listening to app settings changes: ", error);
        // Fallback on error
        callback({ horaDeSuspensionAutomatica: '18:05' });
    });
}


// --- Ideal Times Management ---
export async function getIdealTimes(): Promise<IdealTime[]> {
    try {
        await waitForAuth();
        const snapshot = await getDocs(IdealTimesCollection);
        if (snapshot.empty) {
            return [];
        }
        return snapshot.docs.map(doc => doc.data() as IdealTime);
    } catch (error) {
        console.error("Error getting ideal times: ", error);
        throw new Error("Could not fetch ideal times from Firestore.");
    }
}

export async function upsertIdealTime(idealTime: IdealTime): Promise<void> {
    try {
        await waitForAuth();
        const idealTimeRef = doc(db, 'idealTimes', idealTime.id);
        await setDoc(idealTimeRef, idealTime, { merge: true });
    } catch (error) {
        console.error("Error upserting ideal time: ", error);
        throw new Error("Could not save ideal time to Firestore.");
    }
}

export async function syncSuggestedTimesInTasks(): Promise<{ scannedCount: number; updatedCount: number }> {
    await waitForAuth();
    try {
        const [idealTimes, allOts, tasksSnapshot] = await Promise.all([
            getIdealTimes(),
            getOts(),
            getDocs(TasksCollection)
        ]);
        
        const idealTimesMap = new Map(idealTimes.map(it => [it.id, it.time]));
        const otsMap = new Map(allOts.map(ot => [ot.id, ot]));

        if (tasksSnapshot.empty) {
            return { scannedCount: 0, updatedCount: 0 };
        }

        const batch = writeBatch(db);
        let updatedCount = 0;
        const scannedCount = tasksSnapshot.docs.length;

        tasksSnapshot.docs.forEach(doc => {
            const task = doc.data() as CurrentTaskInfo;
            const parentOt = otsMap.get(task.otId);

            // Ensure the task has a parent OT and the necessary details to build the key
            if (parentOt && parentOt.power && task.details?.task) {
                const idealTimeId = `${parentOt.power}-${task.details.task}`;
                const newSuggestedTime = idealTimesMap.get(idealTimeId) ?? null;

                // Compare and update if necessary
                if (newSuggestedTime !== null && task.suggestedTime !== newSuggestedTime) {
                    batch.update(doc.ref, { suggestedTime: newSuggestedTime });
                    updatedCount++;
                }
            }
        });

        if (updatedCount > 0) {
            await batch.commit();
        }

        return { scannedCount, updatedCount };
    } catch (error) {
        console.error("Error syncing suggested times in tasks: ", error);
        throw new Error("Could not sync suggested times in Firestore.");
    }
}


// --- Client Management ---
export async function getClients(): Promise<ClientWithId[]> {
  try {
    await waitForAuth();
    const snapshot = await getDocs(ClientsCollection);
    if (snapshot.empty) {
      return [];
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ClientWithId));
  } catch (error) {
    console.error("Error getting clients: ", error);
    throw new Error("Could not fetch clients from Firestore.");
  }
}

// --- OT Management ---

export async function getOts(): Promise<OT[]> {
  try {
    await waitForAuth();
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

// Helper function to create pending tasks and return their unique IDs
async function createPendingTasks(batch: any, ot: OT, tasksToCreate: string[], idealTimes: IdealTime[], clientSpecifications: Specification[] | undefined): Promise<string[]> {
    const idealTimesMap = new Map(idealTimes.map(it => [`${it.power}-${availableTasks.find(t => t.label === it.task)?.id}`, it.time]));
    const newPendingTaskIds: string[] = [];

    for (const taskId of tasksToCreate) {
        const taskDef = availableTasks.find(t => t.id === taskId);
        if (!taskDef) continue;

        const idealTimeId = `${ot.power}-${taskId}`;
        const suggestedTime = idealTimesMap.get(idealTimeId) ?? null;

        const newPendingTaskRef = doc(collection(db, 'tasks'));
        newPendingTaskIds.push(newPendingTaskRef.id);

        const taskData = {
            uniqueId: newPendingTaskRef.id,
            otId: ot.id,
            details: {
                ...ot,
                task: taskId, 
                clientSpecifications: clientSpecifications || [],
            } as OTDetails,
            taskName: taskDef.label,
            suggestedTime,
            status: 'Pendiente' as const,
            userId: null,
        };
        batch.set(newPendingTaskRef, taskData);
    }
    return newPendingTaskIds;
}


export async function addOt(otData: OT & { clientSpecifications?: Specification[] }, idealTimes: IdealTime[]): Promise<void> {
  try {
    await waitForAuth();
    const { clientSpecifications, ...ot } = otData;
    const otRef = doc(db, 'ots', ot.id);
    const docSnap = await getDoc(otRef);
    if (docSnap.exists()) {
      throw new Error(`OT with ID ${ot.id} already exists.`);
    }

    const batch = writeBatch(db);
    
    // Create tasks first and get their unique IDs
    const tasksToCreate = ot.tasks || [];
    const newPendingTaskIds = await createPendingTasks(batch, ot, tasksToCreate, idealTimes, clientSpecifications);

    // Now, create the OT with the list of unique task IDs
    const otWithTaskIds = { ...ot, tasks: newPendingTaskIds };
    batch.set(otRef, otWithTaskIds);
    
    await batch.commit();

  } catch (error) {
    console.error("Error adding OT: ", error);
    throw error;
  }
}


export async function updateOt(originalOt: OT, updatedOtData: OT, idealTimes: IdealTime[]): Promise<void> {
    await runTransaction(db, async (transaction) => {
        if (originalOt.id !== updatedOtData.id) {
            throw new Error("Changing OT ID is not supported in this function.");
        }

        const otRef = doc(OTsCollection, originalOt.id);
        
        // --- 1. READS (ALL MUST COME FIRST) ---
        const allClients = await getClients(); // This is a non-transactional read.
        const allTasksQuery = query(TasksCollection, where('otId', '==', originalOt.id));
        const allTasksSnap = await getDocs(allTasksQuery); // Non-transactional read.
        
        // --- 2. LOGIC & CALCULATIONS ---
        const client = allClients.find(c => c.name.toLowerCase() === updatedOtData.cliente?.toLowerCase());
        const existingTasks = allTasksSnap.docs.map(d => d.data() as CurrentTaskInfo);

        const updatedTaskTypes = new Set(updatedOtData.tasks || []);
        const existingTaskTypes = new Set(existingTasks.map(t => t.details.task));

        const tasksToDelete = existingTasks.filter(task => {
            return !updatedTaskTypes.has(task.details.task) && task.status === 'Pendiente';
        });

        const taskTypesToAdd = [...updatedTaskTypes].filter(taskType => !existingTaskTypes.has(taskType));
        
        // --- 3. WRITES ---
        tasksToDelete.forEach(task => {
            transaction.delete(doc(TasksCollection, task.uniqueId));
        });

        let newPendingTaskIds: string[] = [];
        if (taskTypesToAdd.length > 0) {
            const idealTimesMap = new Map(idealTimes.map(it => [`${it.power}-${availableTasks.find(t => t.label === it.task)?.id}`, it.time]));

            for (const taskId of taskTypesToAdd) {
                const taskDef = availableTasks.find(t => t.id === taskId);
                if (!taskDef) continue;
                
                const idealTimeId = `${updatedOtData.power}-${taskId}`;
                const suggestedTime = idealTimesMap.get(idealTimeId) ?? null;
                
                const newPendingTaskRef = doc(TasksCollection);
                newPendingTaskIds.push(newPendingTaskRef.id);
                const taskData = {
                    uniqueId: newPendingTaskRef.id,
                    otId: updatedOtData.id,
                    details: { ...updatedOtData, task: taskId, clientSpecifications: client?.specifications || [] } as OTDetails,
                    taskName: taskDef.label,
                    suggestedTime,
                    status: 'Pendiente' as const,
                    userId: null,
                };
                transaction.set(newPendingTaskRef, taskData);
            }
        }
        
        const finalTaskIds = [
            ...existingTasks.filter(t => !tasksToDelete.some(td => td.uniqueId === t.uniqueId)).map(t => t.uniqueId),
            ...newPendingTaskIds
        ];

        const finalOtData = { ...updatedOtData, tasks: finalTaskIds };
        
        const completedCount = existingTasks.filter(t => t.status === 'Finalizada' && finalTaskIds.includes(t.uniqueId)).length;
        const activeCount = existingTasks.filter(t => ['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'].includes(t.status) && finalTaskIds.includes(t.uniqueId)).length;
        
        let newStatus: OT['status'] = 'Ingresado';
        if (completedCount === finalTaskIds.length && finalTaskIds.length > 0) {
            newStatus = 'Finalizado';
        } else if (activeCount > 0 || completedCount > 0) {
            newStatus = 'En Proceso';
        }

        transaction.update(otRef, { ...finalOtData, status: newStatus });
    });
}


export async function deleteOtWithTasks(otId: string): Promise<void> {
  if (!otId) {
    throw new Error('OT ID is required for deletion.');
  }
  await waitForAuth();
  
  try {
    const batch = writeBatch(db);
    const otRef = doc(OTsCollection, otId);

    // 1. Find all tasks associated with the OT
    const tasksQuery = query(TasksCollection, where('otId', '==', otId));
    const tasksSnapshot = await getDocs(tasksQuery);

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
    console.error('Error deleting OT with tasks:', error);
    throw new Error('Failed to delete OT and associated tasks.');
  }
}

export async function forceOtStatus(
  otId: string,
  newStatus: OT['status'],
  justification: string,
  adminId: string
): Promise<void> {
  await waitForAuth();
  const batch = writeBatch(db);
  const otRef = doc(OTsCollection, otId);

  const auditLog = {
    adminId,
    newStatus,
    justification,
    timestamp: Date.now(),
  };

  // Handle tasks based on the new status
  const tasksQuery = query(TasksCollection, where('otId', '==', otId));
  const tasksSnapshot = await getDocs(tasksQuery);

  if (newStatus === 'Ingresado') {
    // Drastic action: delete all associated tasks
    tasksSnapshot.forEach(doc => {
      batch.delete(doc.ref);
    });
  } else if (newStatus === 'Finalizado') {
    // Cancel any pending or in-progress tasks
    tasksSnapshot.forEach(doc => {
      const task = doc.data();
      if (task.status === 'Pendiente' || task.status === 'En Proceso') {
        batch.update(doc.ref, { status: 'Cancelada' });
      }
    });
  }

  // Update the OT status and add the audit log
  batch.update(otRef, { 
    status: newStatus,
    history: arrayUnion(auditLog) 
  });

  await batch.commit();
}

export async function addExternalService(data: { id: string, cliente: string, serviceDescription: string, prioridad: Priority, operatorIds: string[] }): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    const taskIds: string[] = [];

    // 1. Create an individual "Pendiente" task for each operator
    for (let i = 0; i < data.operatorIds.length; i++) {
        const operatorId = data.operatorIds[i];
        const taskId = `servicio_externo_${i + 1}`;
        const taskRef = doc(collection(db, 'tasks'));
        taskIds.push(taskRef.id);

        const taskData = {
            uniqueId: taskRef.id,
            otId: data.id,
            details: { 
                id: data.id,
                cliente: data.cliente,
                prioridad: data.prioridad,
                serviceDescription: data.serviceDescription,
                status: 'En Proceso' as const,
                workType: 'external_service' as const,
                type: 'Servicio Externo',
                power: 'N/A',
                rpm: 'N/A',
                tension: 'N/A',
                task: taskId 
            } as OTDetails,
            taskName: data.serviceDescription,
            suggestedTime: null,
            status: 'Pendiente' as const,
            userId: operatorId,
        };
        batch.set(taskRef, taskData);
    }

    // 2. Create the main OT document with the unique task IDs
    const otRef = doc(db, 'ots', data.id);
    const serviceOt: OT = {
        id: data.id,
        cliente: data.cliente,
        prioridad: data.prioridad,
        serviceDescription: data.serviceDescription,
        status: 'En Proceso',
        workType: 'external_service',
        type: 'Servicio Externo',
        power: 'N/A',
        rpm: 'N/A',
        tension: 'N/A',
        tasks: taskIds,
    };
    batch.set(otRef, serviceOt);


    await batch.commit();
}

export async function addReworkTask(ot: OT, taskId: string, userId: string): Promise<void> {
    await waitForAuth();
    
    const taskDef = availableTasks.find(t => t.id === taskId);
    if (!taskDef) throw new Error("Task definition not found.");

    const idealTimes = await getIdealTimes();
    const idealTimesMap = new Map(idealTimes.map(it => [`${it.power}-${availableTasks.find(t => t.label === it.task)?.id}`, it.time]));
    
    const idealTimeId = `${ot.power}-${taskId}`;
    const suggestedTime = idealTimesMap.get(idealTimeId) ?? null;

    const clients = await getClients();
    const client = clients.find(c => c.name.toLowerCase() === ot.cliente?.toLowerCase());

    const newTaskRef = doc(collection(db, 'tasks'));
    const reworkUniqueId = newTaskRef.id;

    const taskData = {
        uniqueId: reworkUniqueId,
        otId: ot.id,
        details: {
            ...ot,
            task: taskId,
            clientSpecifications: client?.specifications || [],
        } as OTDetails,
        taskName: `Re-trabajo (${taskDef.label})`,
        suggestedTime,
        status: 'Pendiente' as const,
        userId: userId,
        origin: 'rework',
    };

    await runTransaction(db, async (transaction) => {
        const otRef = doc(OTsCollection, ot.id);
        transaction.set(newTaskRef, taskData);
        transaction.update(otRef, {
            tasks: arrayUnion(reworkUniqueId),
            status: 'En Proceso'
        });
    });
}

export async function markOtAsOutsourced(ot: OT, tasksToOutsource: string[]): Promise<void> {
    await waitForAuth();
    const now = Date.now();
    
    await runTransaction(db, async (transaction) => {
        const tasksQuery = query(
            TasksCollection,
            where('otId', '==', ot.id),
            where('status', '==', 'Pendiente')
        );
        const pendingTasksSnapshot = await getDocs(tasksQuery); // Non-transactional read inside a transaction is okay for this use case

        const tasksToUpdateRefs = pendingTasksSnapshot.docs
            .filter(doc => tasksToOutsource.includes(doc.data().details.task))
            .map(doc => doc.ref);

        if (tasksToUpdateRefs.length === 0) {
            throw new Error("No hay tareas pendientes que coincidan con la selección para tercerizar.");
        }
        
        tasksToUpdateRefs.forEach(taskRef => {
            const updates = {
                status: 'Finalizada' as const,
                userId: 'tercerizado',
                startTime: now,
                accumulatedTime: 0,
                actualTime: 0,
                date: new Date().toLocaleDateString('es-AR'),
                completionTimestamp: now,
                origin: 'outsourced',
            };
            transaction.update(taskRef, updates);
        });
        
        const otRef = doc(OTsCollection, ot.id);
        transaction.update(otRef, { isOutsourced: true });
    });
    
    await reEvaluateOtStatus(ot.id);
}



// --- Task Management ---

export async function getTasksForOt(otId: string): Promise<CurrentTaskInfo[]> {
    await waitForAuth();
    const q = query(TasksCollection, where("otId", "==", otId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}


export async function getLiveTasks(): Promise<Record<string, CurrentTaskInfo>> {
    await waitForAuth();
    const q = query(TasksCollection, where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
    const snapshot = await getDocs(q);
    const tasksMap: Record<string, CurrentTaskInfo> = {};
    snapshot.forEach(doc => {
        const task = doc.data() as CurrentTaskInfo;
        if (task.userId) { // Ensure task has a user before adding to map
            tasksMap[task.userId] = task;
        }
    });
    return tasksMap;
}


export async function getCompletedTasks(): Promise<CompletedTask[]> {
  await waitForAuth();
  const q = query(TasksCollection, where("status", "==", "Finalizada"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as CompletedTask);
}

export async function getSuspendedTasks(): Promise<CurrentTaskInfo[]> {
    await waitForAuth();
    const q = query(TasksCollection, where("status", "==", "Suspendida"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}

export async function getCurrentTaskForUser(userId: string): Promise<CurrentTaskInfo | null> {
    await waitForAuth();
    const q = query(TasksCollection, where("userId", "==", userId), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    return snapshot.docs[0].data() as CurrentTaskInfo;
}

export async function startTask(taskInfo: Partial<CurrentTaskInfo>): Promise<void> {
    await waitForAuth();
    if (!taskInfo.uniqueId) throw new Error("Task uniqueId is required to start.");
    const taskRef = doc(db, 'tasks', taskInfo.uniqueId);
    await updateDoc(taskRef, taskInfo);
}

export async function updateTask(taskId: string, updates: Record<string, any>): Promise<void> {
    await waitForAuth();
    const taskRef = doc(db, 'tasks', taskId);
    await updateDoc(taskRef, updates);
}

export async function completeTask(completedTaskData: CompletedTask): Promise<void> {
    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, completedTaskData.uniqueId);

        // For KPI accuracy, the actualTime should only be the final accumulatedTime of this specific user.
        const finalTaskRecord = {
            ...completedTaskData,
            actualTime: completedTaskData.accumulatedTime || 0
        };
        
        transaction.set(taskRef, finalTaskRecord, { merge: true });

    });
    
    // Run the OT status evaluation in a separate, new transaction.
    await reEvaluateOtStatus(completedTaskData.otId);
}


export async function getCompletedTasksForUser(userId: string): Promise<CompletedTask[]> {
  await waitForAuth();
  const q = query(TasksCollection, where("userId", "==", userId));
  const snapshot = await getDocs(q);
  const allTasks = snapshot.docs.map(doc => doc.data() as CompletedTask);
  return allTasks
    .filter(task => task.status === 'Finalizada')
    .sort((a, b) => b.completionTimestamp - a.completionTimestamp);
}

export async function getSuspendedTasksForUser(userId: string): Promise<CurrentTaskInfo[]> {
    await waitForAuth();
    const q = query(TasksCollection, where("userId", "==", userId), where("status", "==", "Suspendida"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}

export async function getAssignedTasksForUser(userId: string): Promise<CurrentTaskInfo[]> {
    await waitForAuth();
    const q = query(TasksCollection, 
        where("status", "==", "Pendiente"),
        or(
            where("userId", "==", userId),
            where("userId", "==", null)
        )
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}


// --- Authorization Management ---
export async function createAuthorizationRequest(authRequest: AuthorizationRequest): Promise<void> {
    await waitForAuth();
    const authRef = doc(AuthorizationsCollection, authRequest.uniqueId);
    await setDoc(authRef, authRequest);
}

export async function getPendingAuthorizations(): Promise<AuthorizationRequest[]> {
    await waitForAuth();
    const snapshot = await getDocs(AuthorizationsCollection);
    return snapshot.docs.map(doc => doc.data() as AuthorizationRequest);
}

export async function getAuthorizationHistory(): Promise<AuthorizationRecord[]> {
    await waitForAuth();
    const q = query(AuthorizationHistoryCollection);
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuthorizationRecord)).sort((a,b) => b.processedAt - a.processedAt);
}

export async function approveSuspension(request: AuthorizationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);
    
    // 1. Update the task to 'Suspended'
    const taskRef = doc(TasksCollection, request.uniqueId);
    batch.update(taskRef, {
        status: 'Suspendida',
        suspensionReason: request.suspensionReason,
        elapsedTime: request.elapsedTime,
        accumulatedTime: request.elapsedTime,
        lastStartTime: null,
        suspensionTimestamp: Date.now(),
    });

    // 2. Delete the pending authorization
    const authRef = doc(AuthorizationsCollection, request.uniqueId);
    batch.delete(authRef);

    // 3. Create a history record
    const historyRef = doc(AuthorizationHistoryCollection); // Auto-generates a unique ID
    const { id, ...requestData } = request as AuthorizationRecord; // Exclude id if it exists
    const historyRecord = {
        ...requestData,
        status: 'Aprobada' as const,
        processedBy: coordinatorId,
        processedAt: Date.now(),
    };
    batch.set(historyRef, historyRecord);

    await batch.commit();
}

export async function rejectSuspension(request: AuthorizationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    // 1. Revert the task status to 'En Proceso'
    const taskRef = doc(TasksCollection, request.uniqueId);
    batch.update(taskRef, {
        status: 'En Proceso', // Reverted by client-side logic
        requestTime: null, // Clear the request time
    });

    // 2. Delete the pending authorization
    const authRef = doc(AuthorizationsCollection, request.uniqueId);
    batch.delete(authRef);

    // 3. Create a history record
    const historyRef = doc(AuthorizationHistoryCollection); // Auto-generates a unique ID
    const { id, ...requestData } = request as AuthorizationRecord; // Exclude id if it exists
    const historyRecord = {
        ...requestData,
        status: 'Rechazada' as const,
        processedBy: coordinatorId,
        processedAt: Date.now(),
    };
    batch.set(historyRef, historyRecord);

    await batch.commit();
}


// --- Reassignment ---
export async function reassignTask(task: CurrentTaskInfo, newUserId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);
    const now = Date.now();
    const timeWorkedByPreviousUser = task.elapsedTime || task.accumulatedTime;
    const transferId = task.transferId || `${task.uniqueId}-transfer-${now}`;

    // 1. Mark the original task segment as 'Transferida'
    const originalTaskCompletion: CompletedTask = {
        ...(task as CompletedTask),
        status: 'Finalizada',
        completionStatus: 'Transferida',
        actualTime: timeWorkedByPreviousUser,
        completionTimestamp: now,
        date: new Date(now).toLocaleDateString('es-AR'),
        transferId: transferId,
        transferInfo: {
            ...task.transferInfo,
            toUserId: newUserId,
        },
    };
    const oldTaskRef = doc(TasksCollection, task.uniqueId);
    batch.set(oldTaskRef, originalTaskCompletion);
    
    // 2. Create a new task for the new user, marking it as 'Recibida'
    const newTaskId = `${task.otId}-${task.details.task}-${newUserId}-${now}`;
    const newTask: CurrentTaskInfo = {
        ...task,
        uniqueId: newTaskId,
        userId: newUserId,
        status: 'Pendiente',
        startTime: now,
        lastStartTime: null,
        accumulatedTime: 0, 
        completionStatus: 'Recibida',
        transferId: transferId,
        transferInfo: { fromUserId: task.userId, fromTaskId: task.uniqueId },
        elapsedTime: timeWorkedByPreviousUser,
        originalSuggestedTime: task.originalSuggestedTime || task.suggestedTime,
    };
    const newTaskRef = doc(TasksCollection, newTaskId);
    batch.set(newTaskRef, newTask);

    await batch.commit();
}



// --- Daily Activity Logging ---
export async function logDailyActivity(activity: Partial<DailyActivity>): Promise<void> {
    await addDoc(DailyActivityCollection, activity);
}

export async function startActivity(activity: Omit<DailyActivity, 'id' | 'status' | 'endTime' | 'duration'>): Promise<string> {
    await waitForAuth();
    const newActivityRef = doc(DailyActivityCollection);
    await setDoc(newActivityRef, { ...activity, status: 'active', id: newActivityRef.id });
    return newActivityRef.id;
}

export async function endActivity(activityId: string, endTime: number, reason?: string): Promise<void> {
    await waitForAuth();
    const activityRef = doc(DailyActivityCollection, activityId);
    const docSnap = await getDoc(activityRef);

    if (docSnap.exists()) {
        const activity = docSnap.data() as DailyActivity;
        if (activity.status === 'completed') return; // Avoid double completion

        const duration = Math.floor((endTime - activity.startTime) / 1000);
        const updates: Partial<DailyActivity> = {
            endTime: endTime,
            duration: duration,
            status: 'completed',
        };
        if (reason) {
            updates.reason = reason;
        }
        await updateDoc(activityRef, updates);
    }
}

export async function getTaskHistoryDetails(taskUniqueId: string): Promise<TaskHistoryDetail[]> {
    await waitForAuth();
    
    const historyCollectionRef = collection(db, 'tasks', taskUniqueId, 'history');
    const q = query(historyCollectionRef, orderBy('startTime', 'asc'));
    
    try {
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            return [];
        }
        return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as TaskHistoryDetail));
    } catch (error) {
        console.error("Error fetching task history:", error);
        return []; // Return empty array on error
    }
}


export async function getAggregatedActivityForUser(
    userId: string,
    dateRange?: { from: Date; to: Date }
): Promise<AggregatedActivity> {
    await waitForAuth();

    // 1. Fetch all tasks and activity logs for the user.
    const allUserTasksQuery = query(collection(db, 'tasks'), where("userId", "==", userId));
    const allUserActivitiesQuery = query(collection(db, 'daily_activity'), where("userId", "==", userId));
    
    const [allUserTasksSnapshot, allUserActivitiesSnapshot] = await Promise.all([
        getDocs(allUserTasksQuery),
        getDocs(allUserActivitiesQuery),
    ]);

    const allUserTasks = allUserTasksSnapshot.docs.map(doc => ({ ...doc.data(), uniqueId: doc.id } as CompletedTask | CurrentTaskInfo));
    const allUserActivities = allUserActivitiesSnapshot.docs.map(doc => doc.data() as DailyActivity);

    // Helper to filter by date range
    const filterByRange = (timestamp: number) => {
        return !dateRange || isWithinInterval(new Date(timestamp), { start: dateRange.from, end: dateRange.to });
    };

    // 2. Calculate Operative Time and Completed Tasks
    let operativeTimeSeconds = 0;
    const performanceRatios: number[] = [];
    const tasksCompletedInPeriod = new Set<string>();
    const uniqueDaysInPeriod = new Set<string>();

    // A. Sum time from tasks completed within the period
    allUserTasks.forEach(task => {
        if (task.status === 'Finalizada' && task.completionTimestamp && filterByRange(task.completionTimestamp)) {
            tasksCompletedInPeriod.add(task.uniqueId);
            operativeTimeSeconds += task.actualTime || 0;
            uniqueDaysInPeriod.add(new Date(task.completionTimestamp).toISOString().split('T')[0]);

            if (task.suggestedTime && task.actualTime) {
                const ratio = task.actualTime / (task.suggestedTime * 3600);
                if (!isNaN(ratio)) performanceRatios.push(ratio);
            }
        }
    });

    // B. Sum accumulated time from tasks that are NOT finished but were worked on during the period
    for (const task of allUserTasks) {
        if (task.status !== 'Finalizada') {
            const historyCollectionRef = collection(db, 'tasks', task.uniqueId, 'history');
            const historySnapshot = await getDocs(query(historyCollectionRef));
            
            historySnapshot.forEach(doc => {
                const session = doc.data() as TaskHistoryDetail;
                if (session.startTime && filterByRange(session.startTime)) {
                    operativeTimeSeconds += session.duration || 0;
                    uniqueDaysInPeriod.add(new Date(session.startTime).toISOString().split('T')[0]);
                }
            });
        }
    }

    // 3. Calculate Pause and Lunch times from daily_activity
    const activitiesInPeriod = allUserActivities.filter(log => log.status === 'completed' && log.startTime && filterByRange(log.startTime));

    let pausedTimeSeconds = 0;
    let lunchTimeSeconds = 0;
    const pausesByReason: Record<string, number> = {};
    
    activitiesInPeriod.forEach((log) => {
        uniqueDaysInPeriod.add(new Date(log.startTime).toISOString().split('T')[0]);
        if (log.type === "pause" && log.duration) {
            pausedTimeSeconds += log.duration;
            if (log.reason) {
                pausesByReason[log.reason] = (pausesByReason[log.reason] || 0) + log.duration;
            }
        }
        if (log.type === "lunch" && log.duration) {
            lunchTimeSeconds += log.duration;
        }
    });

    // 4. Calculate Dead Time
    const totalWorkDaysInPeriod = uniqueDaysInPeriod.size;
    const totalAccountedTimeSeconds = operativeTimeSeconds + pausedTimeSeconds + lunchTimeSeconds;
    const theoreticalWorkSeconds = totalWorkDaysInPeriod * 9 * 3600;
    const deadTimeSeconds = Math.max(0, theoreticalWorkSeconds - totalAccountedTimeSeconds);

    // 5. Calculate Average Performance
    const avgRatio = performanceRatios.length > 0
        ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length
        : null;
    let avgPerformance: AggregatedActivity["avgPerformance"] = "N/A";
    if (avgRatio !== null) {
        if (avgRatio < 0.9) avgPerformance = "Eficiente";
        else if (avgRatio <= 1.1) avgPerformance = "Normal";
        else avgPerformance = "Lento";
    }

    // 6. Return aggregated data
    return {
        totalTasks: tasksCompletedInPeriod.size,
        operativeTimeHours: operativeTimeSeconds / 3600,
        pausedTimeHours: pausedTimeSeconds / 3600,
        lunchTimeHours: lunchTimeSeconds / 3600,
        deadTimeHours: deadTimeSeconds / 3600,
        avgPerformance,
        pausesByReason,
    };
}



export async function deleteAllIdealTimes(): Promise<void> {
    await waitForAuth();
    try {
        const snapshot = await getDocs(IdealTimesCollection);
        if (snapshot.empty) return;

        const batch = writeBatch(db);
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();
    } catch (error) {
        console.error("Error deleting all ideal times:", error);
        throw new Error("Could not delete ideal times from Firestore.");
    }
}

// --- Collaboration Management ---

export async function requestCollaborator(leaderTask: CurrentTaskInfo, collaboratorUserId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    const collaborationRef = doc(CollaborationsCollection);
    const request: CollaborationRequest = {
        uniqueId: collaborationRef.id,
        leaderTaskId: leaderTask.uniqueId,
        leaderUserId: leaderTask.userId,
        collaboratorUserId: collaboratorUserId,
        otId: leaderTask.otId,
        taskName: leaderTask.taskName || 'N/A',
        cliente: leaderTask.details.cliente || 'N/A',
        equipo: `${leaderTask.details.type} ${leaderTask.details.power} ${leaderTask.details.rpm} RPM`,
        requestTime: Date.now(),
    };
    batch.set(collaborationRef, request);

    const leaderTaskRef = doc(TasksCollection, leaderTask.uniqueId);
    batch.update(leaderTaskRef, { 'collaborationInfo.status': 'pending' });

    await batch.commit();
}

export async function approveCollaboration(request: CollaborationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);
    const now = Date.now();

    // 1. Create sub-task for collaborator
    const collaboratorTaskRef = doc(TasksCollection);
    const leaderTaskSnap = await getDoc(doc(TasksCollection, request.leaderTaskId));
    if (!leaderTaskSnap.exists()) {
        throw new Error("Leader task not found, cannot approve collaboration.");
    }
    const leaderTask = leaderTaskSnap.data() as CurrentTaskInfo;

    const collaboratorTask: CurrentTaskInfo = {
        ...leaderTask,
        uniqueId: collaboratorTaskRef.id,
        userId: request.collaboratorUserId,
        status: 'Pendiente',
        startTime: now,
        lastStartTime: null,
        accumulatedTime: 0,
        completionStatus: 'Colaborador',
        collaborationInfo: {
            isCollaborator: true,
            leaderTaskId: request.leaderTaskId,
        }
    };
    batch.set(collaboratorTaskRef, collaboratorTask);

    // 2. Update leader's task
    const leaderTaskRef = doc(TasksCollection, request.leaderTaskId);
    const newCollaborator = { userId: request.collaboratorUserId, taskId: collaboratorTaskRef.id, status: 'Pendiente' };
    const existingCollaborators = leaderTask.collaborationInfo?.collaborators || [];
    batch.update(leaderTaskRef, {
        'collaborationInfo.status': 'active',
        'collaborationInfo.collaborators': [...existingCollaborators, newCollaborator]
    });

    // 3. Delete request and create history record
    const requestRef = doc(CollaborationsCollection, request.uniqueId);
    batch.delete(requestRef);
    const historyRef = doc(CollaborationHistoryCollection);
    const historyRecord: CollaborationRecord = { ...request, id: historyRef.id, status: 'Aprobada', processedBy: coordinatorId, processedAt: now };
    batch.set(historyRef, historyRecord);

    await batch.commit();
}

export async function rejectCollaboration(request: CollaborationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    // 1. Update leader's task status to 'rejected' to notify them
    const leaderTaskRef = doc(TasksCollection, request.leaderTaskId);
    batch.update(leaderTaskRef, { 'collaborationInfo.status': 'rejected' });

    // 2. Delete request and create history record
    const requestRef = doc(CollaborationsCollection, request.uniqueId);
    batch.delete(requestRef);
    const historyRef = doc(CollaborationHistoryCollection);
    const historyRecord: CollaborationRecord = { ...request, id: historyRef.id, status: 'Rechazada', processedBy: coordinatorId, processedAt: Date.now() };
    batch.set(historyRef, historyRecord);

    await batch.commit();
}

/**
 * Handles a collaborator finishing their part of a task.
 * Records their individual time contribution.
 */
export async function endCollaboration(collaboratorTask: CurrentTaskInfo): Promise<void> {
    await waitForAuth();
    if (!collaboratorTask.collaborationInfo?.leaderTaskId) return;

    // Calculate the individual time worked by this collaborator.
    const finalTime = (collaboratorTask.accumulatedTime || 0) + 
        (collaboratorTask.lastStartTime && collaboratorTask.status === 'En Proceso' 
            ? Math.floor((Date.now() - collaboratorTask.lastStartTime) / 1000) 
            : 0);

    // Create the final, completed record for this collaborator.
    const completedCollaboratorTask: CompletedTask = {
        ...(collaboratorTask as CompletedTask),
        status: 'Finalizada',
        actualTime: finalTime,
        date: new Date().toLocaleDateString('es-AR'),
        completionTimestamp: Date.now(),
    };

    await runTransaction(db, async (transaction) => {
        const leaderTaskRef = doc(TasksCollection, collaboratorTask.collaborationInfo!.leaderTaskId!);
        const leaderTaskSnap = await transaction.get(leaderTaskRef);

        if (leaderTaskSnap.exists()) {
            const leaderTaskData = leaderTaskSnap.data() as CurrentTaskInfo;
            // Update the leader's list of collaborators to mark this one as finished.
            const updatedCollaborators = (leaderTaskData.collaborationInfo?.collaborators || []).map(c => 
                c.taskId === collaboratorTask.uniqueId ? { ...c, status: 'Finalizada' } : c
            );
            
            transaction.update(leaderTaskRef, {
                'collaborationInfo.collaborators': updatedCollaborators,
            });
        }
        
        // Save the collaborator's completed task record.
        transaction.set(doc(TasksCollection, collaboratorTask.uniqueId), completedCollaboratorTask);
    });
}

/**
 * Handles the leader finishing a collaborative task.
 * This finalizes their own time and any remaining active collaborators.
 */
export async function finishCollaborativeTask(leaderTask: CurrentTaskInfo, notes: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);
    const now = Date.now();

    // 1. Finalize the leader's individual time
    const leaderFinalTime = (leaderTask.accumulatedTime || 0) + 
        (leaderTask.lastStartTime && leaderTask.status === 'En Proceso' 
            ? Math.floor((now - leaderTask.lastStartTime) / 1000) 
            : 0);

    const finalLeaderTask: CompletedTask = {
        ...(leaderTask as CompletedTask),
        status: 'Finalizada',
        actualTime: leaderFinalTime,
        date: new Date().toLocaleDateString('es-AR'),
        completionTimestamp: now,
        notes: notes,
    };
    const leaderTaskRef = doc(TasksCollection, leaderTask.uniqueId);
    batch.set(leaderTaskRef, finalLeaderTask);

    // 2. Finalize any collaborators who are still active
    if (leaderTask.collaborationInfo?.collaborators?.length) {
        for (const c of leaderTask.collaborationInfo.collaborators) {
            // Only finalize collaborators who haven't already finished.
            if (c.status !== 'Finalizada') {
                const collaboratorTaskSnap = await getDoc(doc(TasksCollection, c.taskId));
                if (collaboratorTaskSnap.exists()) {
                    const cTask = collaboratorTaskSnap.data() as CurrentTaskInfo;
                    
                    const cFinalTime = (cTask.accumulatedTime || 0) + 
                        (cTask.lastStartTime && cTask.status === 'En Proceso' 
                            ? Math.floor((now - cTask.lastStartTime) / 1000) 
                            : 0);

                    const completedCollaboratorTask: CompletedTask = {
                        ...(cTask as CompletedTask),
                        status: 'Finalizada',
                        actualTime: cFinalTime,
                        date: new Date().toLocaleDateString('es-AR'),
                        completionTimestamp: now,
                    };
                    batch.set(doc(TasksCollection, cTask.uniqueId), completedCollaboratorTask);
                }
            }
        }
    }

    await batch.commit();
}


// --- Requirement Management ---
interface User {
  id: string;
  name: string;
}
type RequirementFormData = Omit<Requirement, 'id' | 'status' | 'requesterId' | 'requesterName' | 'createdAt'>;

export async function addRequirement(data: RequirementFormData, user: User, ot: OT | null): Promise<void> {
    await waitForAuth();
    
    const newReqRef = doc(collection(db, 'requirements'));

    const newRequirement: Omit<Requirement, 'id'> = {
        type: data.type,
        description: data.description,
        status: 'Solicitado',
        requesterId: user.id,
        requesterName: user.name,
        createdAt: Date.now(),
        otId: data.otId || null,
        otCliente: ot?.cliente || null,
        otDeliveryDate: ot?.deliveryDate || null,
        priority: ot?.prioridad || data.priority,
    };

    await setDoc(newReqRef, { ...newRequirement, id: newReqRef.id });
}

export async function updateRequirement(id: string, data: Partial<RequirementFormData>): Promise<void> {
    await waitForAuth();
    const reqRef = doc(db, 'requirements', id);
    const updates = { ...data };
    if (updates.status === 'Recibido') {
        (updates as Partial<Requirement>).receivedAt = Date.now();
    }
    await updateDoc(reqRef, updates);
}

export async function deleteRequirement(requirementId: string): Promise<void> {
    await waitForAuth();
    const reqRef = doc(db, 'requirements', requirementId);
    await deleteDoc(reqRef);
}

// --- Data Migration for Averages ---
export async function runHistoricalAverageMigration(): Promise<{ processed: number; migrated: number }> {
    await waitForAuth();
    
    const tasksQuery = query(collection(db, 'tasks'), where('status', '==', 'Finalizada'));
    const tasksSnapshot = await getDocs(tasksQuery);

    if (tasksSnapshot.empty) return { processed: 0, migrated: 0 };

    const averagesToUpdate: Record<string, { totalTime: number; taskCount: number }> = {};
    let migratedCount = 0;
    const otIdFormatRegex = /^\d{2}-\d+$/;

    tasksSnapshot.docs.forEach(doc => {
        const task = doc.data() as CompletedTask;

        if (task.otId && otIdFormatRegex.test(task.otId)) {
            const otPower = task.details.power;
            const taskType = task.details.task;
            
            if (otPower && taskType) {
                const averageId = `${otPower}-${taskType}`;
                if (!averagesToUpdate[averageId]) {
                    averagesToUpdate[averageId] = { totalTime: 0, taskCount: 0 };
                }
                averagesToUpdate[averageId].totalTime += task.actualTime;
                averagesToUpdate[averageId].taskCount += 1;
                migratedCount++;
            }
        }
    });

    const batch = writeBatch(db);
    for (const id in averagesToUpdate) {
        const data = averagesToUpdate[id];
        const averageRef = doc(TaskAveragesCollection, id);
        const averageData: TaskAverage = {
            id,
            totalTime: data.totalTime,
            taskCount: data.taskCount,
            averageTime: data.totalTime / data.taskCount,
        };
        batch.set(averageRef, averageData, { merge: true });
    }

    await batch.commit();
    return { processed: tasksSnapshot.docs.length, migrated: migratedCount };
}


// --- Debug/Support Tools ---
export async function findAndRemoveAnomalousPauses(userId: string, date: Date): Promise<number> {
    await waitForAuth();
    
    const startOfTargetDay = startOfDay(date);
    const endOfTargetDay = endOfDay(date);

    const q = query(
        DailyActivityCollection,
        where("userId", "==", userId),
        where("type", "==", "pause")
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return 0; // No pauses found for that user
    }

    const batch = writeBatch(db);
    let removedCount = 0;
    
    const ANOMALY_THRESHOLD_SECONDS = 30 * 60; 

    snapshot.docs.forEach(doc => {
        const activity = doc.data() as DailyActivity;
        const activityDate = new Date(activity.startTime);
        
        // Client-side filtering for the date range
        if (activityDate >= startOfTargetDay && activityDate <= endOfTargetDay) {
            if (activity.duration && activity.duration > ANOMALY_THRESHOLD_SECONDS) {
                batch.delete(doc.ref);
                removedCount++;
            }
        }
    });

    if (removedCount > 0) {
        await batch.commit();
    }
    
    return removedCount;
}

// --- CRM (Pedidos) Management ---
interface UserInfo {
  id: string;
  name: string;
}

interface NuevoPedidoData {
    clienteId?: string;
    clienteName: string;
    type: OrderType;
    priority: Priority;
    fechaLimiteCotizacion?: Date | null;
    items: ItemPedido[];
}

export interface EditarPedidoData {
    status: OrderStatus;
    items: ItemPedido[];
    condicionesPago?: string | null;
    ivaType?: IvaType | null;
    motivoRechazo?: {
        razones: string[];
        detalle?: string;
    } | null;
}


async function getNextPedidoNumber(): Promise<string> {
    const snapshot = await getCountFromServer(PedidosCollection);
    const count = snapshot.data().count;
    return `PED-${String(count + 1).padStart(3, '0')}`;
}

export async function addPedido(data: NuevoPedidoData, user: UserInfo, crearNuevoCliente: boolean): Promise<void> {
    await waitForAuth();

    const batch = writeBatch(db);
    let clienteId = data.clienteId;

    if (crearNuevoCliente && !clienteId) {
        const newClientRef = doc(ClientsCollection);
        const newClient: Omit<Client, 'id'> = {
            name: data.clienteName,
            tradeName: data.clienteName,
            businessName: data.clienteName,
            cuit: '',
            paymentTerms: '',
            contacts: [],
            specifications: [],
        };
        batch.set(newClientRef, newClient);
        clienteId = newClientRef.id;
    }

    const newDocRef = doc(PedidosCollection);
    const now = Timestamp.now();

    const itemsWithDefaultIva = data.items.map(item => ({
        ...item,
        ivaType: '21' as IvaType, // Assign default IVA type here
    }));

    const newPedido: PedidoType = {
        id: newDocRef.id,
        numeroPedido: await getNextPedidoNumber(),
        clienteId: clienteId || '',
        clienteName: data.clienteName,
        type: data.type,
        status: 'Nuevo',
        priority: data.priority,
        creadoPor: {
            userId: user.id,
            userName: user.name,
            timestamp: now,
        },
        ultimaGestion: {
            userId: user.id,
            userName: user.name,
            timestamp: now,
        },
        fechaCreacion: now,
        fechaLimiteCotizacion: data.fechaLimiteCotizacion ? Timestamp.fromDate(data.fechaLimiteCotizacion) : null,
        items: itemsWithDefaultIva,
    };

    batch.set(newDocRef, newPedido);
    await batch.commit();
}

export async function updatePedido(pedidoId: string, data: EditarPedidoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const pedidoRef = doc(PedidosCollection, pedidoId);

    const updates: Partial<PedidoType> & { ultimaGestion: any } = {
        status: data.status,
        items: data.items,
        condicionesPago: data.condicionesPago,
        ultimaGestion: {
            userId: user.id,
            userName: user.name,
            timestamp: Timestamp.now(),
        },
    };

    if (data.status === 'Rechazado') {
        updates.motivoRechazo = data.motivoRechazo;
    } else {
        updates.motivoRechazo = firestoreDeleteField();
    }

    await updateDoc(pedidoRef, updates);
}

export async function deletePedido(pedidoId: string): Promise<void> {
    await waitForAuth();
    const pedidoRef = doc(PedidosCollection, pedidoId);
    await deleteDoc(pedidoRef);
}

export async function convertPedidoToRequirement(pedido: PedidoType, user: UserInfo): Promise<void> {
    await waitForAuth();
    
    const batch = writeBatch(db);

    // 1. Create the new requirement
    const newReqRef = doc(RequirementsCollection);
    const description = `Adquisición desde Pedido ${pedido.numeroPedido}: ` +
        pedido.items.map(item => `(${item.quantity}) ${item.description}`).join(', ');

    const newRequirement: Omit<Requirement, 'id'> = {
        type: 'Adquisición',
        description: description,
        status: 'Solicitado',
        requesterId: user.id,
        requesterName: user.name,
        createdAt: Date.now(),
        otId: null, // It's a sale, not tied to a service OT
        otCliente: pedido.clienteName, // But we know who the final client is
        otDeliveryDate: null,
        priority: pedido.priority,
    };
    batch.set(newReqRef, { ...newRequirement, id: newReqRef.id });

    // 2. Update the original pedido to link it to the new requirement
    const pedidoRef = doc(PedidosCollection, pedido.id);
    batch.update(pedidoRef, {
        requerimientoGeneradoId: newReqRef.id,
        ultimaGestion: {
            userId: user.id,
            userName: user.name,
            timestamp: Timestamp.now(),
        },
    });

    await batch.commit();
}

// --- Spare Parts Voucher Management ---

const getCollectionForSparePart = (partLabel: string) => {
    const label = partLabel.toLowerCase();
    if (label.includes('rodamiento')) return 'almacen_rodamientos';
    if (label.includes('retén') || label.includes('v-ring')) return 'almacen_retenes';
    if (label.includes('alambre')) return 'almacen_alambres';
    return null;
};

// Normalizes and finds a stock item ID
export async function findStockItemId(partLabel: string, partValue: string): Promise<string | null> {
    const collectionName = getCollectionForSparePart(partLabel);
    const normalizedValue = partValue.trim().toUpperCase();
    
    if (!collectionName || !normalizedValue) return null;

    if (collectionName === 'almacen_rodamientos') {
        const parts = normalizedValue.split(' ').filter(p => p);
        if (parts.length < 2) return null;
        
        const marca = parts.pop() || '';
        const numeracion = parts.join(' ');
        
        const q = query(collection(db, collectionName), where('marca', '==', marca), where('numeracion', '==', numeracion));
        const snapshot = await getDocs(q);

        return snapshot.empty ? null : snapshot.docs[0].id;
    }

    if (collectionName === 'almacen_retenes') {
        const normalizedMedidas = normalizedValue.replace(/X/g, '-');
        const itemRef = doc(db, collectionName, normalizedMedidas);
        const docSnap = await getDoc(itemRef);
        return docSnap.exists() ? docSnap.id : null;
    }
    
    return null;
};

export async function reserveStockItem(stockId: string, partId: string): Promise<void> {
    await waitForAuth();
    const collectionName = getCollectionForSparePart(partId);
    if (!collectionName) throw new Error("Tipo de repuesto no válido.");
    
    const itemRef = doc(db, collectionName, stockId);
    
    await runTransaction(db, async (transaction) => {
        const itemDoc = await transaction.get(itemRef);
        if (!itemDoc.exists()) throw new Error("El ítem de stock no existe.");
        
        const currentStock = (itemDoc.data() as StockItem).cantidad;
        if (currentStock < 1) throw new Error("No hay stock suficiente para este ítem.");

        transaction.update(itemRef, { cantidad: currentStock - 1 });
    });
}

export async function findStockCollectionById(stockId: string): Promise<string | null> {
    const collectionsToSearch = ['almacen_rodamientos', 'almacen_retenes', 'almacen_alambres'];
    for (const collName of collectionsToSearch) {
        const docRef = doc(db, collName, stockId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return collName;
        }
    }
    return null;
}

export async function returnStockItem(stockId: string): Promise<void> {
    await waitForAuth();
    const collectionName = await findStockCollectionById(stockId);
    if (!collectionName) {
        // Fallback for safety, but this case should be rare.
        console.warn(`Could not find collection for stockId: ${stockId}`);
        return;
    }

    const itemRef = doc(db, collectionName, stockId);

    await runTransaction(db, async (transaction) => {
        const itemDoc = await transaction.get(itemRef);
        if (!itemDoc.exists()) {
            // This case should be rare if the ID was valid, but good to handle.
            throw new Error("El ítem de stock ya no existe.");
        }

        const currentStock = (itemDoc.data() as StockItem).cantidad;
        transaction.update(itemRef, { cantidad: currentStock + 1 });
    });
}



export async function addSparePartsVoucher(
    ot: OT,
    items: SparePartsVoucher['items'],
    user: { id: string; name: string }
): Promise<void> {
    await waitForAuth();

    const newVoucherRef = doc(ValesRepuestosCollection);
    const newVoucher: SparePartsVoucher = {
        id: newVoucherRef.id,
        otId: ot.id,
        otCliente: ot.cliente || 'N/A',
        otEquipo: `${ot.type} ${ot.power} ${ot.rpm} RPM`,
        requesterId: user.id,
        requesterName: user.name,
        createdAt: Date.now(),
        status: 'Pendiente',
        items,
    };
    
    await setDoc(newVoucherRef, newVoucher);
}

export async function updateSparePartsVoucher(
    originalVoucher: SparePartsVoucher, 
    updatedItems: SparePartItem[]
): Promise<void> {
    await waitForAuth();
    const voucherRef = doc(ValesRepuestosCollection, originalVoucher.id);

    const reservedCount = updatedItems.filter(item => item.reservado).length;
    let newStatus: SparePartsVoucher['status'] = 'Pendiente';
    let completedAt: number | typeof firestoreDeleteField = firestoreDeleteField();

    if (reservedCount === updatedItems.length) {
        newStatus = 'Completo';
        // Only set completedAt if it wasn't already set
        completedAt = originalVoucher.completedAt || Date.now();
    } else if (reservedCount > 0) {
        newStatus = 'Parcial';
    }

    await updateDoc(voucherRef, {
        items: updatedItems,
        status: newStatus,
        completedAt: completedAt,
    });
}


export async function deleteSparePartsVoucher(voucherId: string): Promise<void> {
    await waitForAuth();
    const voucherRef = doc(ValesRepuestosCollection, voucherId);
    await deleteDoc(voucherRef);
}

// --- Almacen: Alambre Management ---
interface AlambreConsumptionData {
    otId: string;
    alambreId: string;
    consumoKg: number;
    fecha: number; // timestamp
    notas: string;
}

export async function registerAlambreConsumption(data: AlambreConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const alambreRef = doc(AlmacenAlambresCollection, data.alambreId);

    await runTransaction(db, async (transaction) => {
        // 1. Read the current stock
        const alambreDoc = await transaction.get(alambreRef);
        if (!alambreDoc.exists()) {
            throw new Error("El tipo de alambre seleccionado no existe en el inventario.");
        }

        const currentStock = alambreDoc.data().cantidad as number;

        // 2. Validate stock
        if (currentStock < data.consumoKg) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock.toFixed(2)} Kg.`);
        }

        // 3. Update stock
        const newStock = currentStock - data.consumoKg;
        transaction.update(alambreRef, { 
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        
        // 4. (Future) Log the movement
        // const logRef = doc(collection(db, 'historial_movimientos_almacen'));
        // const logData = {
        //     itemId: data.alambreId,
        //     itemType: 'alambre',
        //     otId: data.otId,
        //     cantidad: -data.consumoKg,
        //     userId: user.id,
        //     userName: user.name,
        //     fecha: data.fecha,
        //     notas: data.notas
        // };
        // transaction.set(logRef, logData);
    });
}


// --- Almacen: Aislante Management ---
interface AislanteConsumptionData {
    otId: string;
    aislanteId: string;
    consumoKg: number;
    fecha: number; // timestamp
    notas: string;
}

export async function registerAislanteConsumption(data: AislanteConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const aislanteRef = doc(AlmacenAislantesCollection, data.aislanteId);

    await runTransaction(db, async (transaction) => {
        const aislanteDoc = await transaction.get(aislanteRef);
        if (!aislanteDoc.exists()) {
            throw new Error("El tipo de aislante no existe.");
        }
        const currentStock = aislanteDoc.data().cantidad as number;
        if (currentStock < data.consumoKg) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock.toFixed(2)} Kg.`);
        }
        const newStock = currentStock - data.consumoKg;
        transaction.update(aislanteRef, { 
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
    });
}


export const deleteField = firestoreDeleteField;
export { collection, addDoc, doc, setDoc };

export async function reEvaluateOtStatus(otId: string): Promise<void> {
    await runTransaction(db, async (transaction) => {
        const otRef = doc(OTsCollection, otId);
        
        // --- READS ---
        const otSnap = await transaction.get(otRef);
        if (!otSnap.exists()) {
            console.error(`reEvaluateOtStatus: OT ${otId} not found.`);
            return;
        }
        
        const otData = otSnap.data() as OT;

        if (otData.isOutsourced) {
            // Do not automatically change the status of outsourced OTs
            return;
        }

        const totalAssignedTasks = otData.tasks?.length || 0;
        
        if (totalAssignedTasks === 0 && otData.workType !== 'external_service') {
            if (otData.status !== 'Ingresado') {
                transaction.update(otRef, { status: 'Ingresado' });
            }
            return;
        }

        const tasksQuery = query(TasksCollection, where('otId', '==', otId));
        const tasksSnap = await getDocs(tasksQuery); // Non-transactional read inside a transaction is okay
        const allTasksForOt = tasksSnap.docs.map(doc => doc.data());
        
        // --- LOGIC ---
        const completedCount = allTasksForOt.filter(task => task.status === 'Finalizada').length;
        const activeCount = allTasksForOt.filter(task => ['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'].includes(task.status)).length;
        
        let newStatus: OT['status'] = otData.status;

        if (completedCount === totalAssignedTasks && totalAssignedTasks > 0) {
            newStatus = 'Finalizado';
        } else if (activeCount > 0 || completedCount > 0) {
            newStatus = 'En Proceso';
        } else {
            newStatus = 'Ingresado';
        }

        // --- WRITE ---
        if (newStatus !== otData.status) {
            transaction.update(otRef, { status: newStatus });
        }
    });
}


export async function getOtForEditor(otId: string): Promise<OT | null> {
    await waitForAuth();
    try {
        const otRef = doc(db, 'ots', otId);
        const docSnap = await getDoc(otRef);

        if (docSnap.exists()) {
            const otData = docSnap.data() as OT;
            if (otData.status === 'En Proceso' || otData.status === 'Finalizado') {
                return otData;
            }
        }
        return null; // Not found or status is 'Ingresado'
    } catch (error) {
        console.error("Error fetching OT for editor: ", error);
        throw new Error("Could not fetch OT from Firestore.");
    }
}

export async function getTasksForOtEditor(otId: string): Promise<CompletedTask[]> {
    await waitForAuth();
    try {
        const q = query(TasksCollection, where("otId", "==", otId));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => doc.data() as CompletedTask);
    } catch (error) {
        console.error("Error fetching tasks for OT editor: ", error);
        throw new Error("Could not fetch tasks from Firestore.");
    }
}


// New function to fetch session details for a specific task
export async function getTaskSessionDetails(taskUniqueId: string): Promise<TaskHistoryDetail[]> {
    await waitForAuth();
    try {
        const historyCollectionRef = collection(db, 'tasks', taskUniqueId, 'history');
        const q = query(historyCollectionRef, orderBy('startTime', 'asc'));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            return [];
        }
        return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as TaskHistoryDetail));
    } catch (error) {
        console.error("Error fetching task session details:", error);
        throw new Error("Could not fetch task session details from Firestore.");
    }
}


export async function updateTaskSession(taskUniqueId: string, sessionId: string, newStartTime: number, newEndTime: number): Promise<void> {
    await waitForAuth();

    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, taskUniqueId);
        const sessionRef = doc(collection(db, 'tasks', taskUniqueId, 'history'), sessionId);
        
        // 1. Reads
        const taskDoc = await transaction.get(taskRef);
        const sessionDoc = await transaction.get(sessionRef);

        if (!taskDoc.exists() || !sessionDoc.exists()) {
            throw new Error("Task or session record not found.");
        }

        // 2. Logic and Validation
        const newDuration = Math.floor((newEndTime - newStartTime) / 1000);
        if (newDuration < 0) {
            throw new Error("La fecha de fin no puede ser anterior a la fecha de inicio.");
        }

        // 3. Writes
        // Update the specific session
        transaction.update(sessionRef, {
            startTime: newStartTime,
            endTime: newEndTime,
            duration: newDuration,
        });

        // Recalculate the total actualTime for the parent task
        const historyCollectionRef = collection(db, 'tasks', taskUniqueId, 'history');
        const allSessionsSnap = await getDocs(query(historyCollectionRef)); // Non-transactional read is ok here
        
        let totalActualTimeSeconds = 0;
        allSessionsSnap.forEach(doc => {
            if (doc.id === sessionId) {
                totalActualTimeSeconds += newDuration;
            } else {
                totalActualTimeSeconds += (doc.data() as TaskHistoryDetail).duration;
            }
        });

        transaction.update(taskRef, { actualTime: totalActualTimeSeconds });
    });

    // Re-evaluate the parent OT's status in a separate transaction
    const taskDoc = await getDoc(doc(TasksCollection, taskUniqueId));
    if (taskDoc.exists()) {
        await reEvaluateOtStatus(taskDoc.data().otId);
    }
}

export async function deleteTaskSession(taskUniqueId: string, sessionId: string): Promise<void> {
    await waitForAuth();

    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, taskUniqueId);
        const sessionRef = doc(collection(db, 'tasks', taskUniqueId, 'history'), sessionId);
        
        // 1. Reads
        const taskDoc = await transaction.get(taskRef);
        if (!taskDoc.exists()) {
            throw new Error("Task record not found.");
        }

        // 2. Delete the session
        transaction.delete(sessionRef);

        // 3. Recalculate total time
        const historyCollectionRef = collection(db, 'tasks', taskUniqueId, 'history');
        const allSessionsSnap = await getDocs(query(historyCollectionRef)); // Non-transactional read is ok
        
        let totalActualTimeSeconds = 0;
        allSessionsSnap.forEach(doc => {
            if (doc.id !== sessionId) {
                totalActualTimeSeconds += (doc.data() as TaskHistoryDetail).duration;
            }
        });

        transaction.update(taskRef, { actualTime: totalActualTimeSeconds });
    });

    // Re-evaluate the parent OT's status in a separate transaction
    const taskDoc = await getDoc(doc(TasksCollection, taskUniqueId));
    if (taskDoc.exists()) {
        await reEvaluateOtStatus(taskDoc.data().otId);
    }
}

export async function addTaskSession(taskUniqueId: string, newStartTime: number, newEndTime: number, userId?: string): Promise<void> {
    await waitForAuth();
    
    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, taskUniqueId);
        const taskDoc = await transaction.get(taskRef);
        if (!taskDoc.exists()) {
            throw new Error("Task record not found.");
        }
        const taskData = taskDoc.data() as CurrentTaskInfo;
        const operatorId = userId || taskData.userId;
        if (!operatorId) {
            throw new Error("Operator ID is missing for this task.");
        }

        // 1. Overlap validation for the specific operator
        const startOfNewSessionDay = startOfDay(new Date(newStartTime));
        const endOfNewSessionDay = endOfDay(new Date(newStartTime));
        
        const q = query(TasksCollection, where("userId", "==", operatorId));
        const userTasksSnap = await getDocs(q); // Non-transactional read is ok

        for (const userTaskDoc of userTasksSnap.docs) {
            const historyRef = collection(db, 'tasks', userTaskDoc.id, 'history');
            const historySnap = await getDocs(query(historyRef));
            historySnap.forEach(sessionDoc => {
                const session = sessionDoc.data() as TaskHistoryDetail;
                const existingStart = session.startTime;
                const existingEnd = session.endTime;
                if ((newStartTime < existingEnd) && (newEndTime > existingStart)) {
                    throw new Error(`El horario se solapa con la tarea ${userTaskDoc.data().otId} - ${userTaskDoc.data().taskName}.`);
                }
            });
        }
        
        // 2. Add the new session
        const newSessionRef = doc(collection(db, 'tasks', taskUniqueId, 'history'));
        const newDuration = Math.floor((newEndTime - newStartTime) / 1000);
        transaction.set(newSessionRef, {
            startTime: newStartTime,
            endTime: newEndTime,
            duration: newDuration,
            type: 'session'
        });

        // 3. Recalculate total time
        const historyCollectionRef = collection(db, 'tasks', taskUniqueId, 'history');
        const allSessionsSnap = await getDocs(query(historyCollectionRef)); // Non-transactional read is ok
        let totalActualTimeSeconds = newDuration;
        allSessionsSnap.forEach(doc => {
            totalActualTimeSeconds += (doc.data() as TaskHistoryDetail).duration;
        });

        // 4. Update the main task document
        const updates: Partial<CurrentTaskInfo> = { actualTime: totalActualTimeSeconds };
        if (userId && taskData.status === 'Pendiente') {
            updates.userId = userId;
        }
        transaction.update(taskRef, updates);
    });

    // 5. Re-evaluate OT status in a separate transaction
    const taskDoc = await getDoc(doc(TasksCollection, taskUniqueId));
    if (taskDoc.exists()) {
        await reEvaluateOtStatus(taskDoc.data().otId);
    }
}

// --- NEW Calendar Event Management ---

export async function saveCalendarEvent(event: Omit<CalendarEvent, 'id' | 'createdAt' | 'createdBy'>, eventId?: string): Promise<void> {
    await waitForAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated.");

    const eventRef = eventId ? doc(CalendarEventsCollection, eventId) : doc(CalendarEventsCollection);

    const eventData: CalendarEvent = {
        id: eventRef.id,
        title: event.title,
        description: event.description,
        eventDate: event.eventDate,
        startTime: event.startTime,
        endTime: event.endTime,
        type: event.type,
        createdBy: user.uid,
        createdAt: eventId ? (await getDoc(eventRef)).data()?.createdAt : Date.now(),
    };
    
    await setDoc(eventRef, eventData, { merge: true });
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
    await waitForAuth();
    const eventRef = doc(CalendarEventsCollection, eventId);
    await deleteDoc(eventRef);
}

// --- Task Image Management ---

export function uploadTaskImage(
  file: File,
  otId: string,
  taskId: string,
  clientName: string,
  taskName: string,
  onProgress: (progress: number) => void,
  onComplete: (downloadURL: string) => void,
  onError: (error: Error) => void
) {
  const storage = getStorage();
  const sanitizedClient = clientName.replace(/[^a-zA-Z0-9]/g, '_');
  const sanitizedTask = taskName.replace(/[^a-zA-Z0-9]/g, '_');
  const timestamp = new Date().toISOString();
  const fileName = `${otId}_${sanitizedClient}_${sanitizedTask}_${timestamp}_${file.name}`;
  const storageRef = ref(storage, `task_images/${otId}/${taskId}/${fileName}`);

  const uploadTask = uploadBytesResumable(storageRef, file);

  uploadTask.on(
    'state_changed',
    (snapshot) => {
      const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      onProgress(progress);
    },
    (error) => {
      console.error("Firebase Storage Error:", error);
      onError(new Error("Failed to upload file to Firebase Storage."));
    },
    async () => {
      try {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        
        // Update Firestore
        const taskRef = doc(db, 'tasks', taskId);
        await updateDoc(taskRef, {
          imageUrls: arrayUnion(downloadURL)
        });

        onComplete(downloadURL);
      } catch (error) {
        console.error("Firestore update error:", error);
        onError(new Error("Failed to update Firestore with image URL."));
      }
    }
  );
}

export async function deleteTaskImage(imageUrl: string, taskId: string): Promise<void> {
  const storage = getStorage();
  const imageRef = ref(storage, imageUrl);

  // 1. Delete from Storage
  await deleteObject(imageRef);

  // 2. Delete from Firestore
  const taskRef = doc(db, 'tasks', taskId);
  const taskSnap = await getDoc(taskRef);
  if (taskSnap.exists()) {
    const taskData = taskSnap.data() as TaskWithImages;
    const updatedUrls = (taskData.imageUrls || []).filter(url => url !== imageUrl);
    await updateDoc(taskRef, { imageUrls: updatedUrls });
  }
}
