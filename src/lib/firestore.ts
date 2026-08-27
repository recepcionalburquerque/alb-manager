// src/lib/firestore.ts
import { db, auth } from '@/lib/firebase';
import {
    collection,
    getDocs,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    writeBatch,
    Timestamp,
    addDoc,
    collection as firestoreCollection,
    deleteField as firestoreDeleteField,
    or,
    and,
    arrayUnion,
    arrayRemove,
    runTransaction,
    onSnapshot, // Import onSnapshot
    orderBy,
    getCountFromServer,
    limit,
    FieldValue,
    documentId
} from 'firebase/firestore';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject, uploadBytes } from "firebase/storage";
import { onAuthStateChanged } from 'firebase/auth';
import imageCompression from 'browser-image-compression';
import { userDatabase } from './mock-data';
import type {
    CurrentTaskInfo,
    CompletedTask,
    OTDetails,
    AuthorizationRequest,
    AuthorizationRecord,
    Client,
    ClientWithId,
    Specification,
    Requirement,
    AggregatedActivity,
    Pedido as PedidoType,
    ItemPedido,
    OrderType,
    IvaType,
    StockItem,
    Rodamiento,
    Reten,
    SparePartItem,
    DailyActivity,
    TaskWithImages,
    Aislante,
    SparePartsVoucher,
    Alambre,
    Cable,
    Espagueti,
    Terminal,
    Bornera,
    Condensador,
    Ventilador,
    Sello,
    OT,
    Priority,
    IdealTime,
    IdealTimeV2,
    AppSettings,
    TaskAverage,
    CalendarEvent,
    EventType,
    TaskHistoryDetail,
    RequirementFormData,
    Requirement as RequirementType,
    NuevoPedidoData,
    EditarPedidoData,
    TimelineEvent,
    DatosInformeTecnico,
    EnsayoData,
    OtForReport,
    CollaborationRequest,
    CollaborationRecord,
    HistorialMovimientoAlmacen,
    AlambreConsumptionData,
    AislanteConsumptionData,
    CableConsumptionData,
    EspaguetiConsumptionData,
    TerminalConsumptionData,
    BorneraConsumptionData,
    CondensadorConsumptionData,
    VentiladorConsumptionData,
    SelloConsumptionData,
    ImpulsorConsumptionData,
    AlambreIngresoData,
    RodamientoIngresoData,
    RetenIngresoData,
    AislanteIngresoData,
    EspaguetiIngresoData,
    TerminalIngresoData,
    BorneraIngresoData,
    CondensadorIngresoData,
    SelloIngresoData,
    VentiladorIngresoData,
    ImpulsorIngresoData,
    Impulsor,
    ArticuloVario,
    ArticuloVarioConsumptionData,
    ArticuloVarioIngresoData,
    RegistroBanco,
    UserSession,
    DailyBreakdownEntry,
    OtCostDetails,
    Complemento,
    ComplementoConsumptionData,
    ComplementoIngresoData,
} from './types';
import { availableTasks, VARNISH_SESSION_TASK_ID, suggestedTimes, equipmentTypes as masterEquipmentTypes } from './constants';
import { formatHoursAndMinutes } from '@/lib/utils';
import { startOfDay, endOfDay, getDay, isWithinInterval, eachDayOfInterval, addDays, format, startOfMinute } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { es } from 'date-fns/locale';
import { calculateEffectiveTime, normalizeText, toMillis } from './utils';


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
const UserSessionsCollection = collection(db, 'user_sessions');
const ClientsCollection = collection(db, 'clients');
const IdealTimesCollection = collection(db, 'idealTimes');
const CollaborationsCollection = collection(db, 'collaborations');
const CollaborationHistoryCollection = collection(db, 'collaboration_history');
const RequirementsCollection = collection(db, 'requirements');
const TaskAveragesCollection = collection(db, 'taskAverages');
const SettingsCollection = collection(db, 'settings');
const PedidosCollection = collection(db, 'pedidos');
const ValesRepuestosCollection = collection(db, 'valesRepuestos');
const AlmacenAlambresCollection = collection(db, 'almacen_alambres');
const AlmacenAislantesCollection = collection(db, 'almacen_aislantes');
const AlmacenCablesCollection = collection(db, 'almacen_cables');
const AlmacenEspaguetisCollection = collection(db, 'almacen_espaguetis');
const AlmacenTerminalesCollection = collection(db, 'almacen_terminales');
const AlmacenRodamientosCollection = collection(db, 'almacen_rodamientos');
const AlmacenRetenesCollection = collection(db, 'almacen_retenes');
const AlmacenBornerasCollection = collection(db, 'almacen_borneras');
const AlmacenCondensadoresCollection = collection(db, 'almacen_condensadores');
const AlmacenVentiladoresCollection = collection(db, 'almacen_ventiladores');
const AlmacenSellosCollection = collection(db, 'almacen_sellos');
const AlmacenImpulsoresCollection = collection(db, 'almacen_impulsores');
const AlmacenVariosCollection = collection(db, 'almacen_varios');
const AlmacenComplementosCollection = collection(db, 'almacen_complementos');
const IdealTimesV2Collection = collection(db, 'idealTimesV2');
const CalendarEventsCollection = collection(db, 'calendarEvents');
const HistorialMovimientosAlmacenCollection = collection(db, 'historial_movimientos_almacen');
export const TaskStatisticsCollection = collection(db, 'taskStatistics');


// --- Search Helper ---
export function generateKeywords(text: string): string[] {
    if (!text) return [];
    const normalized = normalizeText(text);
    const words = normalized.split(/\s+/)
        .filter(word => word.length > 1);

    const keywords = new Set<string>();

    // Add the full normalized string for exact phrase matches
    keywords.add(normalized);

    words.forEach(word => {
        // Add full individual word
        keywords.add(word);
        // Add partial prefixes (3 to 6 chars) for better fuzzy matching
        for (let i = 3; i <= Math.min(word.length, 6); i++) {
            keywords.add(word.substring(0, i));
        }
    });
    return Array.from(keywords);
}

/**
 * Utility to remove undefined fields from an object to prevent Firestore errors.
 * Improved to not recurse into Firestore special objects like FieldValue or Timestamp.
 */
function cleanUndefined(obj: any): any {
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return obj;

    // Check if it's a plain object. Firestore FieldValues, Timestamps, etc., are not plain objects.
    // They usually have a custom constructor. Recursing into them would corrupt them into {}.
    const proto = Object.getPrototypeOf(obj);
    if (proto !== null && proto !== Object.prototype) return obj;

    const result: any = {};
    Object.keys(obj).forEach(key => {
        const value = obj[key];
        if (value !== undefined) {
            result[key] = cleanUndefined(value);
        }
    });
    return result;
}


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

export async function saveIdealTimeV2(idealTime: IdealTimeV2): Promise<void> {
    try {
        await waitForAuth();
        const ref = doc(IdealTimesV2Collection, idealTime.id);
        await setDoc(ref, idealTime, { merge: true });
    } catch (error) {
        console.error("Error saving ideal time V2:", error);
        throw error;
    }
}

export async function deleteIdealTimeV2(id: string): Promise<void> {
    try {
        await waitForAuth();
        const ref = doc(IdealTimesV2Collection, id);
        await deleteDoc(ref);
    } catch (error) {
        console.error("Error deleting ideal time V2:", error);
        throw error;
    }
}

export async function analyzeHistoricalTasks(): Promise<Array<{
    key: string,
    type: string,
    power: string,
    rpm: string,
    taskId: string,
    taskLabel: string,
    avgTime: number,
    caseCount: number,
    existingV2: boolean
}>> {
    try {
        await waitForAuth();
        // 1. Obtener todas las tareas finalizadas
        const q = query(collection(db, 'tasks'), where('status', '==', 'Finalizada'));
        const taskSnap = await getDocs(q);
        
        // 2. Obtener los estándares V2 actuales para comparar
        const v2Standards = await getIdealTimesV2();
        const v2Keys = new Set(v2Standards.map(s => s.id));

        // 3. Procesar y agrupar por OT + Tarea para consolidar tiempos totales
        const otTaskTotals: Record<string, number> = {}; // key: "otId_taskId"
        const otMetadata: Record<string, { type: string, power: string, rpm: string, taskLabel: string }> = {};
        const otCache: Record<string, any> = {};

        for (const taskDoc of taskSnap.docs) {
            const t = taskDoc.data() as any;
            
            // DOBLE CANDADO: Excluir retrabajos
            const isReworkByName = t.taskName?.toLowerCase().includes('re-trabajo');
            if (t.isRework || isReworkByName) continue;

            // Filtro de ruido: menos de 10 minutos (0.166h) es error de testeo
            if ((t.accumulatedTime || 0) < 0.166) continue;

            if (!t.otId) continue;
            const otId_taskId = `${t.otId}_${t.details.task}`;
            
            if (!otTaskTotals[otId_taskId]) {
                // Usar caché para evitar leer la misma OT cientos de veces
                let ot = otCache[t.otId];
                
                if (!ot) {
                    const otSnap = await getDoc(doc(db, 'ots', t.otId));
                    if (otSnap.exists()) {
                        ot = otSnap.data();
                        otCache[t.otId] = ot;
                    }
                }

                if (!ot) continue;
                
                // Solo si tiene datos técnicos
                if (!ot.type || !ot.power || !ot.rpm || ot.rpm === 'N/A' || ot.power === 'N/A') continue;

                try {
                    const normRpm = normalizeRpm(ot.rpm);
                    otMetadata[otId_taskId] = {
                        type: ot.type,
                        power: ot.power,
                        rpm: normRpm,
                        taskLabel: t.taskName || t.details.task
                    };
                    otTaskTotals[otId_taskId] = 0;
                } catch { continue; }
            }

            if (otMetadata[otId_taskId]) {
                otTaskTotals[otId_taskId] += (t.accumulatedTime || 0);
            }
        }

        // 4. Agrupar por Matriz Técnica (Tipo_Potencia_RPM_Tarea)
        const historicalGroups: Record<string, any> = {};

        Object.entries(otTaskTotals).forEach(([otId_taskId, totalTime]) => {
            const meta = otMetadata[otId_taskId];
            if (!meta) return;

            const taskId = otId_taskId.split('_')[1];
            const key = generateV2Key(meta.type, meta.power, meta.rpm, taskId);

            if (!historicalGroups[key]) {
                historicalGroups[key] = {
                    type: meta.type,
                    power: meta.power,
                    rpm: meta.rpm,
                    taskId: taskId,
                    taskLabel: meta.taskLabel,
                    totalTime: 0,
                    count: 0
                };
            }

            historicalGroups[key].totalTime += totalTime;
            historicalGroups[key].count += 1; // Aquí cada "count" es una OT real completa
        });

        return Object.entries(historicalGroups).map(([key, g]) => ({
            key,
            type: g.type,
            power: g.power,
            rpm: g.rpm,
            taskId: g.taskId,
            taskLabel: g.taskLabel,
            avgTime: (g.totalTime / g.count) / 3600,
            caseCount: g.count,
            existingV2: v2Keys.has(key)
        })).sort((a, b) => b.caseCount - a.caseCount); // Mostrar primero los que tienen más casos

    } catch (error) {
        console.error("Error analyzing historical tasks:", error);
        throw error;
    }
}

export async function saveHistoricalStatsSummary(data: any[]): Promise<void> {
    try {
        await waitForAuth();
        const ref = doc(db, 'stats', 'times_lab_summary');
        await setDoc(ref, {
            data,
            lastUpdate: Date.now(),
            version: 1
        });
    } catch (error) {
        console.error("Error saving stats summary:", error);
    }
}

export async function getHistoricalStatsSummary(): Promise<any[]> {
    try {
        await waitForAuth();
        const snap = await getDocs(TaskStatisticsCollection);
        return snap.docs.map(doc => doc.data());
    } catch (error) {
        console.error("Error getting stats summary:", error);
        return [];
    }
}

/**
 * Obtiene las últimas 5 tareas finalizadas de una combinación específica para auditoría
 */
export async function getTaskAuditHistory(type: string, power: string, rpm: string, taskId: string) {
    try {
        const tasksRef = collection(db, 'tasks');
        const q = query(tasksRef, where('status', '==', 'Finalizada'), orderBy('finishedAt', 'desc'), limit(150));
        const snap = await getDocs(q);
        
        const history: any[] = [];
        
        for (const taskDoc of snap.docs) {
            if (history.length >= 5) break;
            
            const t = taskDoc.data() as any;
            if (t.details?.task !== taskId) continue;
            
            // Filtro de ruido
            if ((t.accumulatedTime || 0) < 0.166) continue;

            const otRef = doc(db, 'ots', t.otId);
            const otSnap = await getDoc(otRef);
            if (!otSnap.exists()) continue;
            const ot = otSnap.data() as any;

            const normRpm = normalizeRpm(ot.rpm);
            if (
                ot.type?.toLowerCase() === type.toLowerCase() &&
                ot.power === power &&
                normRpm === rpm
            ) {
                history.push({
                    otId: ot.id,
                    otNumber: ot.otNumber || ot.id.substring(0, 8),
                    date: t.finishedAt ? format(t.finishedAt, 'dd/MM/yy') : 'N/D',
                    realTime: t.accumulatedTime || 0,
                    finishedAt: t.finishedAt
                });
            }
        }
        
        return history.sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0));
    } catch (error) {
        console.error("Error fetching audit history:", error);
        return [];
    }
}

export async function getIdealTimesV2(): Promise<IdealTimeV2[]> {
    try {
        await waitForAuth();
        const snapshot = await getDocs(IdealTimesV2Collection);
        return snapshot.docs.map(doc => doc.data() as IdealTimeV2);
    } catch (error) {
        console.error("Error getting ideal times V2: ", error);
        return [];
    }
}

/**
 * Normaliza las RPM para agrupar valores cercanos (ej: 1450 -> 1500)
 */
export function normalizeRpm(rpm: string): string {
    const value = parseInt(rpm, 10);
    if (isNaN(value)) return rpm;
    const standards = [750, 1000, 1500, 3000];
    for (const std of standards) {
        const diff = Math.abs(value - std);
        if (diff / std <= 0.05) return std.toString();
    }
    return rpm;
}

/**
 * Genera una clave única y robusta para la Matriz V2
 * Normaliza tipo, potencia, rpm y tarea para evitar discrepancias por espacios o mayúsculas.
 */
export function generateV2Key(type: string, power: string, rpm: string, taskId: string): string {
    const clean = (text: string) => {
        if (!text) return "";
        // Normalización ultra-agresiva
        return normalizeText(text.toString())
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '_')
            .replace(/[^a-z0-9._]/g, '')
            .replace(/_+/g, '_')
            .replace(/^_+|_+$/g, ''); 
    };
    
    // Traductor de IDs de tareas legado
    const legacyMap: Record<string, string> = {
        'armado': 'armado_ensayos',
        'cortado': 'cortado_aislado',
        'desarmado': 'desarmado_presupuesto',
        'raspado': 'raspado_armado_bornera',
        'inspeccion': 'inspeccion_ensayos_informes'
    };
    const finalTaskId = legacyMap[taskId.toLowerCase()] || taskId.toLowerCase();

    // Normalizar RPM a número puro para la llave
    const numericRpm = normalizeRpm(rpm);

    return `${clean(type)}_${clean(power)}_${numericRpm}_${clean(finalTaskId)}`;
}

/**
 * LÓGICA DE BÚSQUEDA HÍBRIDA (PLAN MAESTRO)
 * 1. Busca en V2 (Matriz multivariable)
 * 2. Si no existe, busca en V1 (Solo potencia)
 * 3. Si no existe en V1 y es otro equipo, busca en V1 bajo "Motor" como fallback final.
 */
export async function getTaskIdealTime(ot: OT, taskId: string): Promise<{ time: number | null, isV2: boolean, isFallback: boolean }> {
    try {
        const v2Id = generateV2Key(ot.type || '', ot.power || '', ot.rpm || '', taskId);
        
        // Lista de llaves candidatas para probar (de la más probable a la más "histórica")
        const candidates = [v2Id];
        
        // Variación 1: Con sufijo _rpm (Común en registros adoptados del historial)
        const numericRpm = normalizeRpm(ot.rpm);
        if (v2Id.includes(`_${numericRpm}_`)) {
            candidates.push(v2Id.replace(`_${numericRpm}_`, `_${numericRpm}_rpm_`));
        }

        // Variación 2: Potencia compacta (sin espacios/guiones internos)
        const powerCompact = (ot.power || '').replace(/\s+/g, '').toLowerCase();
        const v2IdCompact = generateV2Key(ot.type || '', powerCompact, ot.rpm || '', taskId);
        if (!candidates.includes(v2IdCompact)) {
            candidates.push(v2IdCompact);
            if (v2IdCompact.includes(`_${numericRpm}_`)) {
                candidates.push(v2IdCompact.replace(`_${numericRpm}_`, `_${numericRpm}_rpm_`));
            }
        }

        // Variación 3: Tarea simplificada (ej: armado en lugar de armado_ensayos)
        if (taskId.includes('_')) {
            const simpleTask = taskId.split('_')[0];
            const v2IdSimple = generateV2Key(ot.type || '', ot.power || '', ot.rpm || '', simpleTask);
            if (!candidates.includes(v2IdSimple)) candidates.push(v2IdSimple);
        }

        // 1. Capa 1: Matriz V2 (Probando búsqueda por ID)
        for (const candidateId of candidates) {
            const v2Snap = await getDoc(doc(IdealTimesV2Collection, candidateId));
            if (v2Snap.exists()) {
                const data = v2Snap.data() as IdealTimeV2;
                return { time: data.time, isV2: true, isFallback: data.isFallback };
            }
        }

        // --- BÚSQUEDA DE RESCATE (Query por Atributos) ---
        // Si el ID falló, buscamos por los campos internos del documento
        const qV2 = query(IdealTimesV2Collection, 
            where('equipmentType', 'in', [ot.type, normalizeText(ot.type || '').toLowerCase()]),
            where('power', 'in', [ot.power, (ot.power || '').replace(/\s+/g, '').toLowerCase()])
        );
        
        const v2QuerySnap = await getDocs(qV2);
        
        // Definir alternativas de rescate solo para tareas compatibles (evitando solapamientos como desarmado/armado)
        const taskAlternatives = [taskId.toLowerCase()];
        const lowerTaskId = taskId.toLowerCase();
        
        if (lowerTaskId.startsWith('armado')) taskAlternatives.push('armado');
        if (lowerTaskId.startsWith('cortado')) taskAlternatives.push('cortado');
        if (lowerTaskId.startsWith('desarmado')) taskAlternatives.push('desarmado');
        if (lowerTaskId.startsWith('raspado')) taskAlternatives.push('raspado');
        if (lowerTaskId.startsWith('inspeccion')) taskAlternatives.push('inspeccion');

        for (const docSnap of v2QuerySnap.docs) {
            const data = docSnap.data() as IdealTimeV2;
            const docRpm = normalizeRpm(data.rpm);
            const targetRpm = normalizeRpm(ot.rpm);

            // Solo rescatamos si la tarea del documento está en nuestra lista de alternativas específicas
            if (docRpm === targetRpm && taskAlternatives.includes(data.taskId.toLowerCase())) {
                return { time: data.time, isV2: true, isFallback: data.isFallback };
            }
        }
        console.log(`[V2-DEBUG] No se encontró en V2. Probando fallback V1...`);

        // 2. Capa 2: Colección V1 (Historial Depurado IdealTimes)
        const v1Id = `${ot.power}-${taskId}`;
        const v1Snap = await getDoc(doc(IdealTimesCollection, v1Id));
        if (v1Snap.exists()) {
            return { time: (v1Snap.data() as IdealTime).time, isV2: false, isFallback: false };
        }

        // 3. Capa 3: constants.ts (Último recurso referencial)
        const fallbackValue = (suggestedTimes[ot.power] && suggestedTimes[ot.power][taskId]) || null;
        return { time: fallbackValue, isV2: false, isFallback: true };
    } catch (error) {
        console.error("Error calculating hybrid ideal time:", error);
        return { time: null, isV2: false, isFallback: false };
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

export async function syncIdealTimesFromCode(): Promise<number> {
    await waitForAuth();
    try {
        const batch = writeBatch(db);
        let count = 0;

        for (const [power, tasks] of Object.entries(suggestedTimes)) {
            for (const [taskId, time] of Object.entries(tasks)) {
                const taskDef = availableTasks.find(t => t.id === taskId);
                if (!taskDef) continue;

                const id = `${power}-${taskId}`;
                const idealTimeDoc: IdealTime = {
                    id,
                    power,
                    task: taskDef.label,
                    time: time as number,
                };
                const ref = doc(db, 'idealTimes', id);
                batch.set(ref, idealTimeDoc, { merge: true });
                count++;
            }
        }

        await batch.commit();
        return count;
    } catch (error) {
        console.error("Error syncing ideal times from code: ", error);
        throw new Error("Could not sync ideal times to Firestore.");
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

/**
 * Lógica de numeración automática sugerida.
 */
export async function getNextOtNumber(): Promise<string> {
    await waitForAuth();
    const now = new Date();
    const currentYearPrefix = now.getFullYear().toString().slice(-2); // "26"

    const q = query(OTsCollection, orderBy('id', 'desc'), limit(50));
    const snapshot = await getDocs(q);

    let maxSequence = 0;

    snapshot.forEach(doc => {
        const id = doc.id;
        const match = id.match(/^(\d{2})-(\d+)$/);
        if (match) {
            const prefix = match[1];
            const sequence = parseInt(match[2], 10);

            if (prefix <= currentYearPrefix) {
                if (sequence > maxSequence) {
                    maxSequence = sequence;
                }
            }
        }
    });

    const nextSequence = maxSequence > 0 ? maxSequence + 1 : 1;
    return `${currentYearPrefix}-${nextSequence}`;
}

// Helper function to create pending tasks and return their unique IDs
async function createPendingTasks(batch: any, ot: OT, tasksToCreate: string[], idealTimes: IdealTime[], clientSpecifications: Specification[] | undefined): Promise<string[]> {
    const newPendingTaskIds: string[] = [];

    for (const taskId of tasksToCreate) {
        const taskDef = availableTasks.find(t => t.id === taskId);
        if (!taskDef) continue;

        // Capa 1, 2 y 3 unificadas
        const { time: suggestedTime } = await getTaskIdealTime(ot, taskId);

        const newPendingTaskRef = doc(collection(db, 'tasks'));
        newPendingTaskIds.push(newPendingTaskRef.id);

        const taskData = {
            uniqueId: newPendingTaskRef.id,
            otId: ot.id,
            details: cleanUndefined({
                ...ot,
                status: 'Ingresado',
                task: taskId,
                clientSpecifications: clientSpecifications || [],
            }) as OTDetails,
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

        // Initial Milestone: Ingreso
        const milestones = { ingreso: Date.now() };

        // --- BÚSQUEDA HÍBRIDA PASO 1 ---
        const searchString = `${ot.id} ${ot.cliente || ''} ${ot.codCliente || ''}`;
        const keywords = generateKeywords(searchString);

        // Now, create the OT with the list of unique task IDs and initial operational status
        const otWithTaskIds = cleanUndefined({
            ...ot,
            status: 'Ingresado' as const, // Force initial operational status
            tasks: newPendingTaskIds,
            milestones,
            keywords
        });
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

        // --- BÚSQUEDA HÍBRIDA PASO 1 ---
        const searchString = `${updatedOtData.id} ${updatedOtData.cliente || ''} ${updatedOtData.codCliente || ''}`;
        const keywords = generateKeywords(searchString);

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
                const taskData = cleanUndefined({
                    uniqueId: newPendingTaskRef.id,
                    otId: updatedOtData.id,
                    details: { ...updatedOtData, task: taskId, clientSpecifications: client?.specifications || [] } as OTDetails,
                    taskName: taskDef.label,
                    suggestedTime,
                    status: 'Pendiente' as const,
                    userId: null,
                });
                transaction.set(newPendingTaskRef, taskData);
            }
        }

        const finalTaskIds = [
            ...existingTasks.filter(t => !tasksToDelete.some(td => td.uniqueId === t.uniqueId)).map(t => t.uniqueId),
            ...newPendingTaskIds
        ];

        const finalOtData = cleanUndefined({ ...updatedOtData, tasks: finalTaskIds, keywords });

        transaction.update(otRef, finalOtData);
    });

    // Evaluate status change based on tasks and administrative decision
    await reEvaluateOtStatus(originalOt.id);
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
        console.error("Error deleting OT with tasks:", error);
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
        // Set Reparacion milestone if not exists
        batch.update(otRef, { 'milestones.reparacion': Date.now() });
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

        const taskData = cleanUndefined({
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
                hz: '50 Hz',
                task: taskId
            } as OTDetails,
            taskName: data.serviceDescription,
            suggestedTime: null,
            status: 'Pendiente' as const,
            userId: operatorId,
        });
        batch.set(taskRef, taskData);
    }

    // 2. Create the main OT document with the unique task IDs
    const otRef = doc(db, 'ots', data.id);
    const serviceOt: OT = cleanUndefined({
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
        hz: '50 Hz',
        tasks: taskIds,
        milestones: { ingreso: Date.now() },
        keywords: generateKeywords(`${data.id} ${data.cliente}`),
    });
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

    const taskData = cleanUndefined({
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
    });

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
        const pendingTasksSnapshot = await getDocs(tasksQuery); // Non-transactional read inside a transaction is ok for this use case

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
                date: new Date(now).toLocaleDateString('es-AR'),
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

export async function updateOtAdministrativeData(otId: string, data: Partial<OT>): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);

    await runTransaction(db, async (transaction) => {
        const otSnap = await transaction.get(otRef);
        if (!otSnap.exists()) return;

        const otData = otSnap.data() as OT;
        const updates: any = cleanUndefined({ ...data });

        // Automatic Milestone: Cotizacion
        if (data.montoCotizado && !isNaN(data.montoCotizado) && data.nroCotizacion && !otData.milestones?.cotizacion) {
            updates['milestones.cotizacion'] = Date.now();
        }

        // Customer Rejection handled in reEvaluateOtStatus logic through Sin Reparar

        transaction.update(otRef, updates);
    });

    // Re-evaluate to handle state changes (like approval enabling 'Finalizado' status)
    await reEvaluateOtStatus(otId);
}

export async function generateKeywordsForExistingOts(): Promise<number> {
    await waitForAuth();
    const snapshot = await getDocs(OTsCollection);
    const batch = writeBatch(db);
    let count = 0;

    snapshot.docs.forEach(doc => {
        const data = doc.data() as OT;
        // INCLUIMOS ID, CLIENTE Y COD CLIENTE EN LAS KEYWORDS
        const searchString = `${data.id} ${data.cliente || ''} ${data.codCliente || ''}`;
        const keywords = generateKeywords(searchString);
        batch.update(doc.ref, { keywords });
        count++;
    });

    await batch.commit();
    return count;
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
    const q = query(TasksCollection, where("status", "==", "Suspension"));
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
    await updateDoc(taskRef, cleanUndefined(taskInfo));
}

export async function updateTask(taskId: string, updates: Record<string, any>): Promise<void> {
    await waitForAuth();
    const taskRef = doc(db, 'tasks', taskId);
    await updateDoc(taskRef, cleanUndefined(updates));
}

export async function completeTask(completedTaskData: CompletedTask): Promise<void> {
    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, completedTaskData.uniqueId);

        const finalTaskRecord = cleanUndefined({
            ...completedTaskData,
            actualTime: Math.max(0, completedTaskData.accumulatedTime || 0)
        });

        transaction.set(taskRef, finalTaskRecord, { merge: true });
    });

    await reEvaluateOtStatus(completedTaskData.otId);
    await updateTaskStatistics(completedTaskData.otId, completedTaskData.details.task);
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
    const q = query(TasksCollection, where("userId", "==", userId), where("status", "==", "Suspension"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}

export async function getAssignedTasksForUser(userId: string): Promise<CurrentTaskInfo[]> {
    await waitForAuth();
    const q = query(TasksCollection,
        and(
            where("status", "==", "Pendiente"),
            or(
                where("userId", "==", userId),
                where("userId", "==", null)
            )
        )
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
}


// --- User Session Recording (Dual Writing) ---

/**
 * Registra una sesión de trabajo productivo en la subcolección 'history' de la tarea
 * y paralelamente en la colección plana 'user_sessions'.
 */
export async function recordWorkSession(data: {
    userId: string;
    taskId: string;
    otId: string;
    otCliente: string; // New flat data
    otEquipo: string;  // New flat data
    taskName: string;
    startTime: number;
    endTime: number;
    duration: number;
}): Promise<string> {
    await waitForAuth();

    // 1. Get current user rate from database
    const dbUser = userDatabase.users.find(u => u.id === data.userId);
    const rate = dbUser?.ratePerHour || 0;

    const batch = writeBatch(db);

    // 2. Write to task's history subcollection
    const historyRef = collection(db, 'tasks', data.taskId, 'history');
    const newHistoryDoc = doc(historyRef);
    const sessionId = newHistoryDoc.id;

    const startTime = toMillis(data.startTime);
    const endTime = toMillis(data.endTime);

    const sessionData = {
        type: 'session' as const,
        startTime: startTime,
        endTime: endTime,
        duration: data.duration,
    };

    batch.set(newHistoryDoc, sessionData);

    // 3. Dual Writing: Write to flat 'user_sessions' collection
    const flatSessionRef = doc(db, 'user_sessions', sessionId);
    const userSession: UserSession = cleanUndefined({
        id: sessionId,
        userId: data.userId,
        type: 'work',
        startTime: startTime,
        endTime: endTime,
        duration: data.duration,
        taskId: data.taskId,
        otId: data.otId,
        otCliente: data.otCliente,
        otEquipo: data.otEquipo,
        taskName: data.taskName,
        ratePerHour: rate, // Captured rate
        processedAt: Date.now(),
    });

    batch.set(flatSessionRef, userSession);

    await batch.commit();

    return sessionId;
}
// --- Authorization Management ---
export async function createAuthorizationRequest(authRequest: AuthorizationRequest): Promise<void> {
    await waitForAuth();
    const authRef = doc(AuthorizationsCollection, authRequest.uniqueId);
    await setDoc(authRef, cleanUndefined(authRequest));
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
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuthorizationRecord)).sort((a, b) => b.processedAt - a.processedAt);
}

export async function approveSuspension(request: AuthorizationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    // 1. Update the task to 'Suspended'
    const taskRef = doc(TasksCollection, request.uniqueId);
    batch.update(taskRef, {
        status: 'Suspendida',
        suspensionReason: request.suspensionReason,
        accumulatedTime: request.accumulatedTime, // Use the already calculated time
        lastStartTime: null,
        suspensionTimestamp: Date.now(),
    });

    // 2. Delete the pending authorization
    const authRef = doc(AuthorizationsCollection, request.uniqueId);
    batch.delete(authRef);

    // 3. Create a history record
    const historyRef = doc(AuthorizationHistoryCollection);
    const historyRecord: Omit<AuthorizationRecord, 'id'> = {
        status: 'Aprobada' as const,
        processedBy: coordinatorId,
        processedAt: Date.now(),
        // Copy relevant fields from the original request:
        uniqueId: request.uniqueId,
        userId: request.userId,
        otId: request.otId,
        taskName: request.taskName,
        requestTime: request.requestTime,
        suspensionReason: request.suspensionReason || undefined,
    };
    batch.set(historyRef, cleanUndefined(historyRecord));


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
    const historyRecord: Omit<AuthorizationRecord, 'id'> = {
        status: 'Rechazada' as const,
        processedBy: coordinatorId,
        processedAt: Date.now(),
        // Copy relevant fields from the original request
        uniqueId: request.userId,
        userId: request.userId,
        otId: request.otId,
        taskName: request.taskName,
        requestTime: request.requestTime,
        suspensionReason: request.suspensionReason || undefined,
    };
    batch.set(historyRef, cleanUndefined(historyRecord));

    await batch.commit();
}


// --- Reassignment ---
export async function reassignTask(task: CurrentTaskInfo, newUserId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);
    const now = Date.now();
    const individualContribution = calculateEffectiveTime(task);
    const totalInheritedTime = individualContribution + (task.elapsedTime || 0);
    const transferId = task.transferId || `${task.uniqueId}-transfer-${now}`;

    // 1. Mark the original task segment as 'Transferida'
    const originalTaskCompletion: CompletedTask = cleanUndefined({
        ...(task as CompletedTask),
        status: 'Finalizada',
        completionStatus: 'Transferida',
        actualTime: individualContribution, // This segment's contribution
        completionTimestamp: now,
        date: new Date(now).toLocaleDateString('es-AR'),
        transferId: transferId,
        transferInfo: {
            ...task.transferInfo,
            toUserId: newUserId,
        },
    });
    const oldTaskRef = doc(TasksCollection, task.uniqueId);
    batch.set(oldTaskRef, originalTaskCompletion);

    // 2. Create a new task for the new user, marking it as 'Recibida'
    const newTaskId = `${task.otId}-${task.details.task}-${newUserId}-${now}`;
    const newTask: CurrentTaskInfo = cleanUndefined({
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
        elapsedTime: totalInheritedTime, // This is the total inherited time up to now.
        originalSuggestedTime: task.originalSuggestedTime || task.suggestedTime,
    });
    const newTaskRef = doc(TasksCollection, newTaskId);
    batch.set(newTaskRef, newTask);

    await batch.commit();
    await updateTaskStatistics(task.otId, task.details.task);
}



// --- Daily Activity Logging ---
// --- Daily Activity Management ---
export async function logDailyActivity(activity: Partial<DailyActivity>): Promise<void> {
    await addDoc(DailyActivityCollection, cleanUndefined(activity));
}

export async function startActivity(activity: Omit<DailyActivity, 'id' | 'status' | 'endTime' | 'duration'>): Promise<string> {
    await waitForAuth();
    const newActivityRef = doc(DailyActivityCollection);
    const id = newActivityRef.id;
    await setDoc(newActivityRef, cleanUndefined({ ...activity, status: 'active', id }));

    // Dual Write: user_sessions (ONLY for pause and lunch, NOT for technical start markers)
    if (activity.type === 'pause' || activity.type === 'lunch') {
        const sessionRef = doc(db, 'user_sessions', id);
        const userSession: UserSession = cleanUndefined({
            id,
            userId: activity.userId,
            type: activity.type,
            startTime: activity.startTime,
            endTime: null,
            duration: null,
            processedAt: Date.now(),
        });
        await setDoc(sessionRef, userSession);
    }

    return id;
}

export async function endActivity(activityId: string, endTime: number, reason?: string): Promise<void> {
    await waitForAuth();
    const activityRef = doc(DailyActivityCollection, activityId);
    const docSnap = await getDoc(activityRef);

    if (docSnap.exists()) {
        const activity = docSnap.data() as DailyActivity;
        if (activity.status === 'completed') return;

        const duration = Math.floor((endTime - activity.startTime) / 1000);
        const updates: Partial<DailyActivity> = {
            endTime: endTime,
            duration: duration,
            status: 'completed',
        };
        if (reason) {
            updates.reason = reason;
        }
        await updateDoc(activityRef, cleanUndefined(updates));

        // Dual Write: Update user_sessions if it's a visible session
        if (activity.type === 'pause' || activity.type === 'lunch') {
            const sessionRef = doc(db, 'user_sessions', activityId);
            await updateDoc(sessionRef, cleanUndefined({ endTime, duration, reason: reason || null }));
        }
    }
}

export async function getAggregatedActivityForUser(
    userId: string,
    dateRange?: { from: Date; to: Date }
): Promise<AggregatedActivity> {
    await waitForAuth();

    // 1. Fetch sessions from flat collection 'user_sessions'.
    const sessionsQuery = dateRange
        ? query(collection(db, 'user_sessions'),
            where("userId", "==", userId),
            where("startTime", ">=", dateRange.from.getTime()),
            where("startTime", "<=", dateRange.to.getTime())
        )
        : query(collection(db, 'user_sessions'), where("userId", "==", userId));

    const sessionsSnapshot = await getDocs(sessionsQuery);
    const allSessions = sessionsSnapshot.docs.map(doc => doc.data() as UserSession);

    // 2. Fetch completed tasks for performance calculation
    const completedTasksQuery = dateRange
        ? query(collection(db, 'tasks'),
            where("userId", "==", userId),
            where("status", "==", "Finalizada"),
            where("completionTimestamp", ">=", dateRange.from.getTime()),
            where("completionTimestamp", "<=", dateRange.to.getTime())
        )
        : query(collection(db, 'tasks'), where("userId", "==", userId), where("status", "==", "Finalizada"));

    const completedTasksSnapshot = await getDocs(completedTasksQuery);
    const completedTasks = completedTasksSnapshot.docs.map(doc => doc.data() as CompletedTask);

    const WORKDAY_SECONDS = 9 * 3600;

    const clipToRange = (start: number, end: number, rangeStart: number, rangeEnd: number) => {
        const s = Math.max(start, rangeStart);
        const e = Math.min(end, rangeEnd);
        return Math.max(0, e - s);
    };

    let operativeTimeSeconds = 0;
    let internalTimeSeconds = 0;
    let pausedTimeSeconds = 0;
    let lunchTimeSeconds = 0;
    const pausesByReason: Record<string, number> = {};

    // Stats map for daily breakdown
    const dayStats: Record<string, { operative: number, internal: number, paused: number, lunch: number, taskRatios: number[] }> = {};

    allSessions.forEach(session => {
        if (!session.startTime || !session.endTime) return;

        const dateKey = new Date(session.startTime).toISOString().split('T')[0];
        if (!dayStats[dateKey]) dayStats[dateKey] = { operative: 0, internal: 0, paused: 0, lunch: 0, taskRatios: [] };

        const dayStart = new Date(dateKey + 'T08:00:00').getTime();
        const dayEnd = new Date(dateKey + 'T18:00:00').getTime();

        const clippedMs = clipToRange(session.startTime, session.endTime!, dayStart, dayEnd);
        if (clippedMs > 0) {
            const clippedSec = Math.floor(clippedMs / 1000);

            if (session.type === 'work') {
                if (session.otId === 'TAREA-INTERNA') {
                    internalTimeSeconds += clippedSec;
                    dayStats[dateKey].internal += clippedSec;
                } else {
                    operativeTimeSeconds += clippedSec;
                    dayStats[dateKey].operative += clippedSec;
                }
            } else if (session.type === 'pause') {
                pausedTimeSeconds += clippedSec;
                dayStats[dateKey].paused += clippedSec;
                if (session.reason) pausesByReason[session.reason] = (pausesByReason[session.reason] || 0) + clippedSec;
            } else if (session.type === 'lunch') {
                lunchTimeSeconds += clippedSec;
                dayStats[dateKey].lunch += clippedSec;
            }
        }
    });

    completedTasks.forEach(t => {
        // Exclude internal tasks from performance calculation
        if (t.otId === 'TAREA-INTERNA') return;

        const dateKey = new Date(t.completionTimestamp).toISOString().split('T')[0];
        if (dayStats[dateKey]) {
            const actual = t.actualTime;
            const suggested = t.suggestedTime;
            if (typeof suggested === 'number' && suggested > 0 && typeof actual === 'number') {
                dayStats[dateKey].taskRatios.push(actual / (suggested * 3600));
            }
        }
    });

    const dailyBreakdown: DailyBreakdownEntry[] = Object.entries(dayStats).map(([date, stats]) => {
        // Dead time is now purely the gap not covered by ANY recorded productive or recoverable time
        const dead = Math.max(0, WORKDAY_SECONDS - (stats.operative + stats.internal + stats.paused));
        const avgRatio = stats.taskRatios.length > 0
            ? stats.taskRatios.reduce((a, b) => a + b, 0) / stats.taskRatios.length
            : null;

        let perf: "Eficiente" | "Normal" | "Lento" | "N/A" = "N/A";
        if (avgRatio !== null) {
            if (avgRatio < 0.9) perf = "Eficiente";
            else if (avgRatio <= 1.1) perf = "Normal";
            else perf = "Lento";
        }

        return {
            date,
            operativeHours: stats.operative / 3600,
            internalHours: stats.internal / 3600,
            pausedHours: stats.paused / 3600,
            deadHours: dead / 3600,
            performance: perf
        };
    }).sort((a, b) => b.date.localeCompare(a.date));

    // Global dead time is sum of daily dead times for active days
    const deadTimeSeconds = dailyBreakdown.reduce((sum, d) => sum + (d.deadHours * 3600), 0);

    const performanceRatios = completedTasks
        .filter(t => t.otId !== 'TAREA-INTERNA') // Pure production efficiency
        .map(t => {
            const actual = t.actualTime;
            const suggested = t.suggestedTime;
            if (typeof suggested === 'number' && suggested > 0 && typeof actual === 'number') {
                return actual / (suggested * 3600);
            }
            return null;
        })
        .filter((r): r is number => r !== null);

    const avgRatio = performanceRatios.length > 0
        ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length
        : null;

    let avgPerformance: AggregatedActivity["avgPerformance"] = "N/A";
    if (avgRatio !== null) {
        if (avgRatio < 0.9) avgPerformance = "Eficiente";
        else if (avgRatio <= 1.1) avgPerformance = "Normal";
        else avgPerformance = "Lento";
    }

    return {
        totalTasks: completedTasks.length,
        operativeTimeHours: operativeTimeSeconds / 3600,
        internalTimeHours: internalTimeSeconds / 3600,
        pausedTimeHours: pausedTimeSeconds / 3600,
        lunchTimeHours: lunchTimeSeconds / 3600,
        deadTimeHours: deadTimeSeconds / 3600,
        avgPerformance,
        pausesByReason,
        dailyBreakdown
    };
}

/**
 * Script de migración profunda: puebla 'user_sessions' recuperando datos faltantes de las OTs.
 * Incluye limpieza de marcas técnicas y rescate de tareas sin sesiones.
 */
export async function runUserSessionsMigration(): Promise<{ activityCount: number; sessionCount: number }> {
    await waitForAuth();
    let activityCount = 0;
    let sessionCount = 0;

    // 1. LIMPIEZA INICIAL: Eliminar marcas técnicas de user_sessions
    const technicalSessionsQuery = query(
        collection(db, 'user_sessions'),
        where("type", "in", ["start_workday", "end_workday"])
    );
    const techSnap = await getDocs(technicalSessionsQuery);
    const cleanupBatch = writeBatch(db);
    techSnap.forEach(d => cleanupBatch.delete(d.ref));
    if (!techSnap.empty) await cleanupBatch.commit();

    // 2. Precargar mapa de OTs para búsqueda instantánea
    const otsSnapshot = await getDocs(collection(db, 'ots'));
    const otsMap = new Map<string, OT>();
    otsSnapshot.forEach(docSnap => {
        otsMap.set(docSnap.id, docSnap.data() as OT);
    });

    // 3. Migrar daily_activity (Pausas y Almuerzos reales solamente)
    const activitiesSnapshot = await getDocs(collection(db, 'daily_activity'));
    const activityBatch = writeBatch(db);
    activitiesSnapshot.forEach(docSnap => {
        const data = docSnap.data() as DailyActivity;
        if (data.status !== 'completed' || !data.startTime || !data.endTime) return;
        if (data.type === 'start_workday' || data.type === 'end_workday') return; // Saltar marcas tecnicas

        const sessionRef = doc(db, 'user_sessions', docSnap.id);
        const userSession: UserSession = cleanUndefined({
            id: docSnap.id,
            userId: data.userId,
            type: data.type,
            startTime: data.startTime,
            endTime: data.endTime,
            duration: data.duration || Math.floor((data.endTime - data.startTime) / 1000),
            reason: data.reason || null,
            processedAt: Date.now(),
        });
        activityBatch.set(sessionRef, userSession, { merge: true });
        activityCount++;
    });
    if (activityCount > 0) await activityBatch.commit();

    // 4. Migrar historiales de tareas (Migración Profunda)
    const tasksSnapshot = await getDocs(collection(db, 'tasks'));
    for (const taskDoc of tasksSnapshot.docs) {
        const taskData = taskDoc.data() as CurrentTaskInfo;
        const historyRef = collection(db, 'tasks', taskDoc.id, 'history');
        const historySnapshot = await getDocs(historyRef);

        const otData = otsMap.get(taskData.otId);
        const otCliente = otData?.cliente || taskData.details?.cliente || null;
        const otEquipo = otData
            ? `${otData.type} ${otData.power} ${otData.rpm} RPM`
            : (taskData.details?.type ? `${taskData.details.type} ${taskData.details.power} ${taskData.details.rpm} RPM` : null);

        const dbUser = userDatabase.users.find(u => u.id === taskData.userId);
        const rate = dbUser?.ratePerHour || 0;

        if (historySnapshot.empty) {
            // LÓGICA DE RESCATE: Si la tarea está finalizada pero no tiene historial, crear sesión sintética
            if (taskData.status === 'Finalizada' && (taskData as any).actualTime > 0) {
                const syntheticSessionId = `synthetic_${taskDoc.id}`;
                const flatSessionRef = doc(db, 'user_sessions', syntheticSessionId);
                const actualTime = (taskData as any).actualTime;

                const endTime = (taskData as any).completionTimestamp || Date.now();
                const startTime = endTime - (actualTime * 1000);

                const userSession: UserSession = cleanUndefined({
                    id: syntheticSessionId,
                    userId: taskData.userId,
                    type: 'work',
                    startTime,
                    endTime,
                    duration: actualTime,
                    taskId: taskDoc.id,
                    otId: taskData.otId,
                    otCliente,
                    otEquipo,
                    taskName: taskData.taskName || availableTasks.find(t => t.id === taskData.details.task)?.label || null,
                    ratePerHour: rate,
                    processedAt: Date.now(),
                });
                await setDoc(flatSessionRef, userSession, { merge: true });
                sessionCount++;
            }
            continue;
        }

        const taskBatch = writeBatch(db);
        let batchSize = 0;

        historySnapshot.forEach(historyDoc => {
            const hData = historyDoc.data() as TaskHistoryDetail;
            if (hData.type !== 'session' || !hData.startTime || !hData.endTime) return;

            const sessionRef = doc(db, 'user_sessions', historyDoc.id);

            const userSession: UserSession = cleanUndefined({
                id: historyDoc.id,
                userId: taskData.userId,
                type: 'work',
                startTime: hData.startTime,
                endTime: hData.endTime,
                duration: hData.duration,
                taskId: taskDoc.id,
                otId: taskData.otId,
                otCliente,
                otEquipo,
                taskName: taskData.taskName || availableTasks.find(t => t.id === taskData.details.task)?.label || null,
                ratePerHour: rate,
                processedAt: Date.now(),
            });
            taskBatch.set(sessionRef, userSession, { merge: true });
            sessionCount++;
            batchSize++;
        });

        if (batchSize > 0) {
            await taskBatch.commit();
        }
    }

    return { activityCount, sessionCount };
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

// --- Data Migration for Averages ---
export async function updateTaskStatistics(otId: string, taskId: string): Promise<void> {
    try {
        await waitForAuth();
        
        const otRef = doc(db, 'ots', otId);
        const otSnap = await getDoc(otRef);
        if (!otSnap.exists()) return;
        const ot = otSnap.data() as OT;

        if (!ot.type || !ot.power || !ot.rpm || ot.rpm === 'N/A' || ot.power === 'N/A') return;
        
        const normRpm = normalizeRpm(ot.rpm);
        const key = generateV2Key(ot.type, ot.power, normRpm, taskId);
        
        const tasksQuery = query(collection(db, 'tasks'), where('otId', '==', otId));
        const tasksSnap = await getDocs(tasksQuery);
        
        let totalTime = 0;
        let isValid = false;
        let taskLabel = taskId;
        
        for (const docSnap of tasksSnap.docs) {
            const t = docSnap.data() as any;
            if (t.status !== 'Finalizada') continue;
            if (t.details?.task !== taskId) continue;
            
            const isReworkByName = t.taskName?.toLowerCase().includes('re-trabajo');
            if (t.isRework || isReworkByName) continue;
            
            if ((t.accumulatedTime || 0) < 0.166) continue;
            
            totalTime += (t.accumulatedTime || 0);
            isValid = true;
            taskLabel = t.taskName || t.details?.task;
        }
        
        await runTransaction(db, async (transaction) => {
            const statRef = doc(TaskStatisticsCollection, key);
            const statSnap = await transaction.get(statRef);
            
            let statData: any = statSnap.exists() ? statSnap.data() : {
                key,
                type: ot.type,
                power: ot.power,
                rpm: normRpm,
                taskId: taskId,
                taskLabel: taskLabel,
                cases: {}
            };
            
            if (!statData.cases) statData.cases = {};
            
            if (isValid) {
                statData.cases[otId] = totalTime;
            } else {
                delete statData.cases[otId];
            }
            
            const caseIds = Object.keys(statData.cases);
            statData.caseCount = caseIds.length;
            
            if (statData.caseCount > 0) {
                const sum = caseIds.reduce((acc: number, id: string) => acc + statData.cases[id], 0);
                statData.avgTime = (sum / statData.caseCount) / 3600; // en horas
                statData.totalTime = sum;
            } else {
                statData.avgTime = 0;
                statData.totalTime = 0;
            }
            
            statData.lastUpdated = Date.now();
            
            transaction.set(statRef, statData, { merge: true });
        });
        
    } catch (error) {
        console.error("Error updating task statistics:", error);
    }
}

export async function runHistoricalAverageMigration(): Promise<{ processed: number; migrated: number }> {
    await waitForAuth();

    // 1. Limpiar colección existente
    const existingStats = await getDocs(TaskStatisticsCollection);
    const deleteChunks = [];
    for (let i = 0; i < existingStats.docs.length; i += 500) {
        deleteChunks.push(existingStats.docs.slice(i, i + 500));
    }
    for (const chunk of deleteChunks) {
        const batchDelete = writeBatch(db);
        chunk.forEach(doc => batchDelete.delete(doc.ref));
        await batchDelete.commit();
    }

    // 2. Escaneo inteligente del historial
    const q = query(collection(db, 'tasks'), where('status', '==', 'Finalizada'));
    const taskSnap = await getDocs(q);

    const otTaskTotals: Record<string, number> = {}; 
    const otMetadata: Record<string, { type: string, power: string, rpm: string, taskLabel: string }> = {};
    const otCache: Record<string, any> = {};

    let processedCount = 0;

    for (const taskDoc of taskSnap.docs) {
        processedCount++;
        const t = taskDoc.data() as any;
        
        const isReworkByName = t.taskName?.toLowerCase().includes('re-trabajo');
        if (t.isRework || isReworkByName) continue;
        if ((t.accumulatedTime || 0) < 0.166) continue;
        if (!t.otId || !t.details?.task) continue;
        
        const otId_taskId = `${t.otId}_${t.details.task}`;
        
        if (!otTaskTotals[otId_taskId]) {
            let ot = otCache[t.otId];
            if (!ot) {
                const otSnap = await getDoc(doc(db, 'ots', t.otId));
                if (otSnap.exists()) {
                    ot = otSnap.data();
                    otCache[t.otId] = ot;
                }
            }
            if (!ot) continue;
            if (!ot.type || !ot.power || !ot.rpm || ot.rpm === 'N/A' || ot.power === 'N/A') continue;

            try {
                const normRpm = normalizeRpm(ot.rpm);
                otMetadata[otId_taskId] = {
                    type: ot.type,
                    power: ot.power,
                    rpm: normRpm,
                    taskLabel: t.taskName || t.details.task
                };
                otTaskTotals[otId_taskId] = 0;
            } catch { continue; }
        }

        if (otMetadata[otId_taskId]) {
            otTaskTotals[otId_taskId] += (t.accumulatedTime || 0);
        }
    }

    const historicalGroups: Record<string, any> = {};
    let migratedCount = 0;

    Object.entries(otTaskTotals).forEach(([otId_taskId, totalTime]) => {
        const meta = otMetadata[otId_taskId];
        if (!meta) return;

        const [otId, taskId] = otId_taskId.split('_');
        const key = generateV2Key(meta.type, meta.power, meta.rpm, taskId);

        if (!historicalGroups[key]) {
            historicalGroups[key] = {
                key,
                type: meta.type,
                power: meta.power,
                rpm: meta.rpm,
                taskId: taskId,
                taskLabel: meta.taskLabel,
                cases: {},
                lastUpdated: Date.now()
            };
            migratedCount++;
        }

        historicalGroups[key].cases[otId] = totalTime;
    });

    const chunks = [];
    const entries = Object.values(historicalGroups);
    for (let i = 0; i < entries.length; i += 500) {
        chunks.push(entries.slice(i, i + 500));
    }
    
    for (const chunk of chunks) {
        const batch = writeBatch(db);
        for (const g of chunk) {
            const caseIds = Object.keys(g.cases);
            g.caseCount = caseIds.length;
            const sum = caseIds.reduce((acc, id) => acc + g.cases[id], 0);
            g.avgTime = (sum / g.caseCount) / 3600;
            g.totalTime = sum;
            
            const ref = doc(TaskStatisticsCollection, g.key);
            batch.set(ref, g);
        }
        await batch.commit();
    }

    return { processed: processedCount, migrated: migratedCount };
}


// --- Debug/Support Tools ---
export async function findAndRemoveAnomalousPauses(userId: string, date: Date): Promise<number> {
    await waitForAuth();

    const startOfTargetDay = startOfDay(date);
    const endOfTargetDay = endOfDay(date);

    const q = query(DailyActivityCollection,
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

    const updates: Partial<Omit<PedidoType, 'motivoRechazo'>> & {
        ultimaGestion: any;
        motivoRechazo?: PedidoType['motivoRechazo'] | null | FieldValue;
    } = cleanUndefined({
        status: data.status,
        items: data.items,
        condicionesPago: data.condicionesPago,
        ultimaGestion: {
            userId: user.id,
            userName: user.name,
            timestamp: Timestamp.now(),
        },
    });

    if (data.status === 'Rechazado') {
        updates.motivoRechazo = data.motivoRechazo;
    } else {
        updates.motivoRechazo = firestoreDeleteField();
    }

    await updateDoc(pedidoRef, updates as any);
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

    const newRequirement: Omit<RequirementType, 'id'> = {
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
    batch.set(newReqRef, cleanUndefined({ ...newRequirement, id: newReqRef.id }));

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

export async function getStockItems(collectionName: string, queryStr: string): Promise<StockItem[]> {
    const q = queryStr.toUpperCase();
    const collRef = collection(db, collectionName);
    let firestoreQuery;

    switch (collectionName) {
        case 'almacen_rodamientos':
            const parts = q.split(' ');
            if (parts.length > 1) {
                const marcaQuery = parts.pop()!;
                const numeracionQuery = parts.join(' ');
                firestoreQuery = query(collRef,
                    where('numeracion', '>=', numeracionQuery),
                    where('numeracion', '<=', numeracionQuery + '\uf8ff'),
                    where('marca', '==', marcaQuery),
                    limit(50)
                );
            } else {
                firestoreQuery = query(collRef,
                    where('numeracion', '>=', q),
                    where('numeracion', '<=', q + '\uf8ff'),
                    limit(50)
                );
            }
            break;
        case 'almacen_retenes':
            firestoreQuery = query(collRef, where('medidas', '>=', q), where('medidas', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_alambres':
            // Search by diameter as a string for prefix matching
            firestoreQuery = query(collRef, where('diametro', '>=', parseFloat(q)), limit(50));
            break;
        case 'almacen_borneras':
            firestoreQuery = query(collRef, where('modelo', '>=', q), where('modelo', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_impulsores':
            firestoreQuery = query(collRef, where('codigoInterno', '>=', q), where('codigoInterno', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_sellos':
            firestoreQuery = query(collRef, where(documentId(), '>=', q), where(documentId(), '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_ventiladores':
            // Fans don't have a clear search string in types, using ID or just all with a higher limit
            firestoreQuery = query(collRef, limit(50));
            break;
        case 'almacen_aislantes':
            firestoreQuery = query(collRef, where('nombre', '>=', q), where('nombre', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_espaguetis':
            firestoreQuery = query(collRef, limit(50));
            break;
        case 'almacen_cables':
            firestoreQuery = query(collRef, where('seccion', '>=', q), where('seccion', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_terminales':
            firestoreQuery = query(collRef, where('seccion', '>=', q), where('seccion', '<=', q + '\uf8ff'), limit(50));
            break;
        case 'almacen_varios':
            firestoreQuery = query(collRef, where('nombre', '>=', q), where('nombre', '<=', q + '\uf8ff'), limit(50));
            break;
        default:
            firestoreQuery = query(collRef, limit(50));
    }

    const snapshot = await getDocs(firestoreQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockItem));
}

export async function addSparePartsVoucher(
    ot: OT,
    items: SparePartsVoucher['items'],
    user: { id: string; name: string }
): Promise<void> {
    await waitForAuth();

    const newVoucherRef = doc(ValesRepuestosCollection);
    const newVoucher: SparePartsVoucher = cleanUndefined({
        id: newVoucherRef.id,
        otId: ot.id,
        otCliente: ot.cliente || 'N/A',
        otEquipo: `${ot.type} ${ot.power} ${ot.rpm} RPM`,
        requesterId: user.id,
        requesterName: user.name,
        createdAt: Date.now(),
        status: 'Pendiente',
        items,
    });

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
    let completedAt: number | undefined = undefined;

    if (reservedCount === updatedItems.length) {
        newStatus = 'Completo';
        completedAt = originalVoucher.completedAt || Date.now();
    } else if (reservedCount > 0) {
        newStatus = 'Parcial';
    }

    const updates: { [key: string]: any } = cleanUndefined({
        items: updatedItems,
        status: newStatus,
    });

    if (completedAt !== undefined) {
        updates.completedAt = completedAt;
    } else {
        updates.completedAt = firestoreDeleteField();
    }

    await updateDoc(voucherRef, updates);
}


export async function deleteSparePartsVoucher(voucherId: string): Promise<void> {
    await waitForAuth();
    const voucherRef = doc(ValesRepuestosCollection, voucherId);
    await deleteDoc(voucherRef);
}

// --- Almacén: Universal Mapper ---

/**
 * Retorna el nombre de la colección de Firestore basado en la etiqueta técnica del rubro.
 * Es el cerebro de la sincronización de costos.
 */
export const getCollectionForPartLabel = (partLabel: string): string | null => {
    const label = partLabel.toLowerCase();

    if (label.includes('rodamiento')) return 'almacen_rodamientos';
    if (label.includes('retén') || label.includes('v-ring') || label.includes('reten')) return 'almacen_retenes';
    if (label.includes('alambre')) return 'almacen_alambres';
    if (label.includes('aislante') || label.includes('npn') || label.includes('dmd') || label.includes('nomex')) return 'almacen_aislantes';
    if (label.includes('cable')) return 'almacen_cables';
    if (label.includes('espagueti')) return 'almacen_espaguetis';
    if (label.includes('terminal')) return 'almacen_terminales';
    if (label.includes('bornera')) return 'almacen_borneras';
    if (label.includes('condensador')) return 'almacen_condensadores';
    if (label.includes('ventilador')) return 'almacen_ventiladores';
    if (label.includes('sello')) return 'almacen_sellos';
    if (label.includes('impulsor')) return 'almacen_impulsores';
    if (label.includes('varios') || label.includes('consumible')) return 'almacen_varios';

    return null;
};

/**
 * Retorna la categoría técnica del historial basada en el nombre de la colección.
 */
export const getCategoryFromCollection = (collectionName: string): any => {
    const mapping: Record<string, string> = {
        'almacen_rodamientos': 'rodamiento',
        'almacen_retenes': 'reten',
        'almacen_alambres': 'alambre',
        'almacen_aislantes': 'aislante',
        'almacen_cables': 'cable',
        'almacen_espaguetis': 'espagueti',
        'almacen_terminales': 'terminal',
        'almacen_borneras': 'bornera',
        'almacen_condensadores': 'condensador',
        'almacen_ventiladores': 'ventilador',
        'almacen_sellos': 'sello',
        'almacen_impulsores': 'impulsor',
        'almacen_varios': 'varios'
    };
    return mapping[collectionName] || 'varios';
};

// --- Almacén: Individual Consumption Logic ---

export async function registerTerminalConsumption(data: TerminalConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const terminalRef = doc(AlmacenTerminalesCollection, data.terminalId);

    await runTransaction(db, async (transaction) => {
        const terminalDoc = await transaction.get(terminalRef);
        if (!terminalDoc.exists()) {
            throw new Error("El terminal seleccionado no existe.");
        }
        const terminalData = terminalDoc.data() as Terminal;
        if (terminalData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${terminalData.cantidad} ud.`);
        }

        const newStock = terminalData.cantidad - data.consumoUnidades;
        transaction.update(terminalRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.terminalId,
            itemLabel: `${terminalData.seccion} - ${terminalData.tipo}`,
            categoria: 'terminal',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: terminalData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoTerminal(data: TerminalIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const terminalRef = doc(AlmacenTerminalesCollection, data.terminalId);

    await runTransaction(db, async (transaction) => {
        const terminalDoc = await transaction.get(terminalRef);
        if (!terminalDoc.exists()) {
            throw new Error("El ítem de terminal seleccionado no existe.");
        }
        const terminalData = terminalDoc.data() as Terminal;
        const newStock = terminalData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;

        transaction.update(terminalRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.terminalId,
            itemLabel: `${terminalData.seccion} - ${terminalData.tipo}`,
            categoria: 'terminal',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || terminalData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}


export async function registerAlambreConsumption(data: AlambreConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const alambreRef = doc(AlmacenAlambresCollection, data.alambreId);

    await runTransaction(db, async (transaction) => {
        const alambreDoc = await transaction.get(alambreRef);
        if (!alambreDoc.exists()) {
            throw new Error("El tipo de alambre seleccionado no existe en el inventario.");
        }
        const alambreData = alambreDoc.data() as Alambre;
        const currentStock = alambreData.cantidad;

        if (currentStock < data.consumoKg) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock.toFixed(2)} Kg.`);
        }

        const newStock = currentStock - data.consumoKg;
        transaction.update(alambreRef, {
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.alambreId,
            itemLabel: `Ø ${alambreData.diametro.toFixed(2)} ${alambreData.calidad || 'APR'} (${alambreData.proveedor})`,
            categoria: 'alambre',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoKg,
            costoUnitario: alambreData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoAlambre(data: AlambreIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const alambreRef = doc(AlmacenAlambresCollection, data.alambreId);

    await runTransaction(db, async (transaction) => {
        const alambreDoc = await transaction.get(alambreRef);
        if (!alambreDoc.exists()) {
            throw new Error("El ítem de alambre seleccionado no existe.");
        }
        const alambreData = alambreDoc.data() as Alambre;
        const currentStock = alambreData.cantidad;
        const newStock = currentStock + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        if (data.costoUnitario !== undefined) {
            updates.costoUnitario = data.costoUnitario;
        }
        if (data.proveedor !== undefined) {
            updates.proveedor = data.proveedor;
        }

        transaction.update(alambreRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.alambreId,
            itemLabel: `Ø ${alambreData.diametro.toFixed(2)} ${alambreData.calidad || 'APR'} (${alambreData.proveedor})`,
            categoria: 'alambre',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || alambreData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}


export async function migrateAlambresToAPR(): Promise<number> {
    await waitForAuth();
    const snapshot = await getDocs(AlmacenAlambresCollection);
    let updatedCount = 0;
    const batch = writeBatch(db);
    
    snapshot.docs.forEach(docSnap => {
        const data = docSnap.data();
        if (!data.calidad) {
            batch.update(docSnap.ref, { calidad: 'APR' });
            updatedCount++;
        }
    });
    
    if (updatedCount > 0) {
        await batch.commit();
    }
    return updatedCount;
}

export async function registerIngresoRodamiento(data: RodamientoIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const rodamientoRef = doc(AlmacenRodamientosCollection, data.rodamientoId);

    await runTransaction(db, async (transaction) => {
        const rodamientoDoc = await transaction.get(rodamientoRef);
        if (!rodamientoDoc.exists()) {
            throw new Error("El ítem de rodamiento seleccionado no existe.");
        }
        const rodamientoData = rodamientoDoc.data() as Rodamiento;
        const currentStock = rodamientoData.cantidad;
        const newStock = currentStock + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        if (data.costoUnitario !== undefined) {
            updates.costoUnitario = data.costoUnitario;
        }
        if (data.marca !== undefined) {
            updates.marca = data.marca;
        }

        transaction.update(rodamientoRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);

        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.rodamientoId,
            itemLabel: `${rodamientoData.numeracion} (${rodamientoData.marca})`,
            categoria: 'rodamiento',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || rodamientoData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoReten(data: RetenIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const retenRef = doc(AlmacenRetenesCollection, data.retenId);

    await runTransaction(db, async (transaction) => {
        const retenDoc = await transaction.get(retenRef);
        if (!retenDoc.exists()) {
            throw new Error("El ítem de retén seleccionado no existe.");
        }
        const retenData = retenDoc.data() as Reten;
        const currentStock = retenData.cantidad;
        const newStock = currentStock + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        if (data.costoUnitario !== undefined) {
            updates.costoUnitario = data.costoUnitario;
        }

        transaction.update(retenRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.retenId,
            itemLabel: retenData.medidas,
            categoria: 'reten',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || retenData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerAislanteConsumption(data: AislanteConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const aislanteRef = doc(AlmacenAislantesCollection, data.aislanteId);

    await runTransaction(db, async (transaction) => {
        const aislanteDoc = await transaction.get(aislanteRef);
        if (!aislanteDoc.exists()) {
            throw new Error("El tipo de aislante seleccionado no existe en el inventario.");
        }
        const aislanteData = aislanteDoc.data() as Aislante;
        const currentStock = aislanteData.cantidad;

        if (currentStock < data.consumoKg) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock.toFixed(2)} Kg.`);
        }

        const newStock = aislanteData.cantidad - data.consumoKg;
        transaction.update(aislanteRef, {
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.aislanteId,
            itemLabel: `${aislanteData.tipo} ${aislanteData.espesor}mm (${aislanteData.proveedor})`,
            categoria: 'aislante',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoKg,
            costoUnitario: aislanteData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoAislante(data: AislanteIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const aislanteRef = doc(AlmacenAislantesCollection, data.aislanteId);

    await runTransaction(db, async (transaction) => {
        const aislanteDoc = await transaction.get(aislanteRef);
        if (!aislanteDoc.exists()) {
            throw new Error("El ítem de aislante seleccionado no existe.");
        }
        const aislanteData = aislanteDoc.data() as Aislante;
        const currentStock = aislanteData.cantidad;
        const newStock = currentStock + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        if (data.costoUnitario !== undefined) {
            updates.costoUnitario = data.costoUnitario;
        }
        if (data.proveedor !== undefined) {
            updates.proveedor = data.proveedor;
        }

        transaction.update(aislanteRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.aislanteId,
            itemLabel: `${aislanteData.tipo} ${aislanteData.espesor}mm`,
            categoria: 'aislante',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || aislanteData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}


export async function registerCableConsumption(data: CableConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const cableRef = doc(AlmacenCablesCollection, data.cableId);

    await runTransaction(db, async (transaction) => {
        const cableDoc = await transaction.get(cableRef);
        if (!cableDoc.exists()) {
            throw new Error("El tipo de cable seleccionado no existe en el inventario.");
        }
        const cableData = cableDoc.data() as Cable;
        const currentStock = cableData.cantidad;

        if (currentStock < data.consumoMetros) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock.toFixed(2)} m.`);
        }

        const newStock = currentStock - data.consumoMetros;
        transaction.update(cableRef, {
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.cableId,
            itemLabel: `${cableData.seccion} (${cableData.aplicacion || 'N/A'})`,
            categoria: 'cable',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoMetros,
            costoUnitario: cableData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoEspagueti(data: EspaguetiIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const espaguetiRef = doc(AlmacenEspaguetisCollection, data.espaguetiId);

    await runTransaction(db, async (transaction) => {
        const espaguetiDoc = await transaction.get(espaguetiRef);
        if (!espaguetiDoc.exists()) {
            throw new Error("El ítem de espagueti seleccionado no existe.");
        }
        const espaguetiData = espaguetiDoc.data() as Espagueti;
        const currentStock = espaguetiData.cantidad;
        const newStock = currentStock + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        if (data.costoUnitario !== undefined) {
            updates.costoUnitario = data.costoUnitario;
        }

        transaction.update(espaguetiRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.espaguetiId,
            itemLabel: `Ø${espaguetiData.diametro}mm Clase ${espaguetiData.clase}`,
            categoria: 'espagueti',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || espaguetiData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerEspaguetiConsumption(data: EspaguetiConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();

    const espaguetiRef = doc(AlmacenEspaguetisCollection, data.espaguetiId);

    await runTransaction(db, async (transaction) => {
        const espaguetiDoc = await transaction.get(espaguetiRef);
        if (!espaguetiDoc.exists()) {
            throw new Error("El tipo de espagueti seleccionado no existe en el inventario.");
        }
        const espaguetiData = espaguetiDoc.data() as Espagueti;
        const currentStock = espaguetiData.cantidad;

        if (currentStock < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${currentStock} ud.`);
        }

        const newStock = currentStock - data.consumoUnidades;
        transaction.update(espaguetiRef, {
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.espaguetiId,
            itemLabel: `Ø${espaguetiData.diametro}mm Clase ${espaguetiData.clase}`,
            categoria: 'espagueti',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: espaguetiData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerBorneraConsumption(data: BorneraConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const borneraRef = doc(AlmacenBornerasCollection, data.borneraId);

    await runTransaction(db, async (transaction) => {
        const borneraDoc = await transaction.get(borneraRef);
        if (!borneraDoc.exists()) {
            throw new Error("La bornera seleccionada no existe en el inventario.");
        }
        const borneraData = borneraDoc.data() as Bornera;
        if (borneraData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${borneraData.cantidad} ud.`);
        }

        const newStock = borneraData.cantidad - data.consumoUnidades;
        transaction.update(borneraRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.borneraId,
            itemLabel: `${borneraData.modelo} (${borneraData.marca})`,
            categoria: 'bornera',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: borneraData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoBornera(data: BorneraIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const borneraRef = doc(AlmacenBornerasCollection, data.borneraId);

    await runTransaction(db, async (transaction) => {
        const borneraDoc = await transaction.get(borneraRef);
        if (!borneraDoc.exists()) {
            throw new Error("El ítem de bornera seleccionado no existe.");
        }
        const borneraData = borneraDoc.data() as Bornera;
        const newStock = borneraData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.marca) updates.marca = data.marca;

        transaction.update(borneraRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.borneraId,
            itemLabel: `${borneraData.modelo} (${borneraData.marca})`,
            categoria: 'bornera',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || borneraData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

export async function registerCondensadorConsumption(data: CondensadorConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const condensadorRef = doc(AlmacenCondensadoresCollection, data.condensadorId);

    await runTransaction(db, async (transaction) => {
        const condensadorDoc = await transaction.get(condensadorRef);
        if (!condensadorDoc.exists()) {
            throw new Error("El condensador seleccionado no existe.");
        }
        const condensadorData = condensadorDoc.data() as Condensador;
        if (condensadorData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${condensadorData.cantidad} ud.`);
        }

        const newStock = condensadorData.cantidad - data.consumoUnidades;
        transaction.update(condensadorRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.condensadorId,
            itemLabel: `${condensadorData.capacidad} uF / ${condensadorData.voltaje} (${condensadorData.marca})`,
            categoria: 'condensador',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: condensadorData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoCondensador(data: CondensadorIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const condensadorRef = doc(AlmacenCondensadoresCollection, data.condensadorId);

    await runTransaction(db, async (transaction) => {
        const condensadorDoc = await transaction.get(condensadorRef);
        if (!condensadorDoc.exists()) {
            throw new Error("El ítem de condensador seleccionado no existe.");
        }
        const condensadorData = condensadorDoc.data() as Condensador;
        const newStock = condensadorData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.marca) updates.marca = data.marca;

        transaction.update(condensadorRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.condensadorId,
            itemLabel: `${condensadorData.capacidad} uF / ${condensadorData.voltaje} (${condensadorData.marca})`,
            categoria: 'condensador',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || condensadorData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

export async function registerVentiladorConsumption(data: VentiladorConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const ventiladorRef = doc(AlmacenVentiladoresCollection, data.ventiladorId);

    await runTransaction(db, async (transaction) => {
        const ventiladorDoc = await transaction.get(ventiladorRef);
        if (!ventiladorDoc.exists()) {
            throw new Error("El ventilador seleccionado no existe.");
        }
        const ventiladorData = ventiladorDoc.data() as Ventilador;
        if (ventiladorData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${ventiladorData.cantidad} ud.`);
        }

        const newStock = ventiladorData.cantidad - data.consumoUnidades;
        transaction.update(ventiladorRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.ventiladorId,
            itemLabel: `${ventiladorData.diametroEje}x${ventiladorData.diametroExterior} (${ventiladorData.marca})`,
            categoria: 'ventilador',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: ventiladorData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoVentilador(data: VentiladorIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const ventiladorRef = doc(AlmacenVentiladoresCollection, data.ventiladorId);

    await runTransaction(db, async (transaction) => {
        const ventiladorDoc = await transaction.get(ventiladorRef);
        if (!ventiladorDoc.exists()) {
            throw new Error("El ítem de ventilador seleccionado no existe.");
        }
        const ventiladorData = ventiladorDoc.data() as Ventilador;
        const newStock = ventiladorData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.marca) updates.marca = data.marca;

        transaction.update(ventiladorRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.ventiladorId,
            itemLabel: `${ventiladorData.diametroEje}x${ventiladorData.diametroExterior} (${ventiladorData.marca})`,
            categoria: 'ventilador',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || ventiladorData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

export async function registerSelloConsumption(data: SelloConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const selloRef = doc(AlmacenSellosCollection, data.selloId);

    await runTransaction(db, async (transaction) => {
        const selloDoc = await transaction.get(selloRef);
        if (!selloDoc.exists()) {
            throw new Error("El sello seleccionado no existe en el inventario.");
        }
        const selloData = selloDoc.data() as Sello;
        if (selloData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${selloData.cantidad} ud.`);
        }

        const newStock = selloData.cantidad - data.consumoUnidades;
        transaction.update(selloRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.selloId,
            itemLabel: `Ø${selloData.diametroEje}mm ${selloData.tipo} (${selloData.proveedorMarca || 'N/A'})`,
            categoria: 'sello',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: selloData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoSello(data: SelloIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const selloRef = doc(AlmacenSellosCollection, data.selloId);

    await runTransaction(db, async (transaction) => {
        const selloDoc = await transaction.get(selloRef);
        if (!selloDoc.exists()) {
            throw new Error("El ítem de sello seleccionado no existe.");
        }
        const selloData = selloDoc.data() as Sello;
        const newStock = selloData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.proveedorMarca) updates.proveedorMarca = data.proveedorMarca;

        transaction.update(selloRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.selloId,
            itemLabel: `Ø${selloData.diametroEje}mm ${selloData.tipo} (${selloData.proveedorMarca || 'N/A'})`,
            categoria: 'sello',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || selloData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

export async function registerImpulsorConsumption(data: ImpulsorConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const impulsorRef = doc(AlmacenImpulsoresCollection, data.impulsorId);

    await runTransaction(db, async (transaction) => {
        const impulsorDoc = await transaction.get(impulsorRef);
        if (!impulsorDoc.exists()) {
            throw new Error("El impulsor seleccionado no existe en el inventario.");
        }
        const impulsorData = impulsorDoc.data() as Impulsor;
        if (impulsorData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${impulsorData.cantidad} ud.`);
        }

        const newStock = impulsorData.cantidad - data.consumoUnidades;
        transaction.update(impulsorRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.impulsorId,
            itemLabel: `${impulsorData.codigoInterno} (${impulsorData.marca || 'Genérico'})`,
            categoria: 'impulsor',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: impulsorData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoImpulsor(data: ImpulsorIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const impulsorRef = doc(AlmacenImpulsoresCollection, data.impulsorId);

    await runTransaction(db, async (transaction) => {
        const impulsorDoc = await transaction.get(impulsorRef);
        if (!impulsorDoc.exists()) {
            throw new Error("El ítem de impulsor seleccionado no existe.");
        }
        const impulsorData = impulsorDoc.data() as Impulsor;
        const newStock = impulsorData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.marca) updates.marca = data.marca;

        transaction.update(impulsorRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.impulsorId,
            itemLabel: `${impulsorData.codigoInterno} (${impulsorData.marca || 'Genérico'})`,
            categoria: 'impulsor',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || impulsorData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

export async function registerVarioConsumption(data: ArticuloVarioConsumptionData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const varioRef = doc(AlmacenVariosCollection, data.articuloVarioId);

    await runTransaction(db, async (transaction) => {
        const varioDoc = await transaction.get(varioRef);
        if (!varioDoc.exists()) {
            throw new Error("El artículo seleccionado no existe en el inventario.");
        }
        const varioData = varioDoc.data() as ArticuloVario;
        if (varioData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${varioData.cantidad} ud.`);
        }

        const newStock = varioData.cantidad - data.consumoUnidades;
        transaction.update(varioRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.articuloVarioId,
            itemLabel: varioData.nombre,
            categoria: 'varios',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: varioData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
            operarioInfo: data.operarioInfo,
        });
        transaction.set(logRef, logData);
    });
}

export async function registerIngresoVario(data: ArticuloVarioIngresoData, user: UserInfo): Promise<void> {
    await waitForAuth();
    const varioRef = doc(AlmacenVariosCollection, data.articuloVarioId);

    await runTransaction(db, async (transaction) => {
        const varioDoc = await transaction.get(varioRef);
        if (!varioDoc.exists()) {
            throw new Error("El artículo seleccionado no existe.");
        }
        const varioData = varioDoc.data() as ArticuloVario;
        const newStock = varioData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;
        if (data.categoria) updates.categoria = data.categoria;

        transaction.update(varioRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.articuloVarioId,
            itemLabel: varioData.nombre,
            categoria: 'varios',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || varioData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}


export const deleteField = firestoreDeleteField;
export { collection, addDoc, doc, setDoc };

export async function reEvaluateOtStatus(otId: string): Promise<void> {
    await runTransaction(db, async (transaction) => {
        const otRef = doc(OTsCollection, otId);
        const otSnap = await transaction.get(otRef);
        if (!otSnap.exists()) return;
        const otData = otSnap.data() as OT;

        // 1. RECHAZO FULMINANTE: Prioridad máxima. Si hay fecha de rechazo REAL (numero), el estado operativo es "Sin Reparar" siempre.
        if (otData.milestones?.rechazo && typeof otData.milestones.rechazo === 'number' && !isNaN(otData.milestones.rechazo)) {
            transaction.update(otRef, { status: 'Sin Reparar' });
            return;
        }

        // Fetch all tasks by ID inside the transaction
        const taskIds = otData.tasks || [];
        const taskSnaps = await Promise.all(taskIds.map(id => transaction.get(doc(TasksCollection, id))));
        const allTasksForOt = taskSnaps.map(snap => snap.data() as CurrentTaskInfo).filter(Boolean);

        const total = allTasksForOt.length;
        if (total === 0 && otData.workType !== 'external_service') {
            transaction.update(otRef, { status: 'Ingresado' });
            return;
        }

        const completed = allTasksForOt.filter(task => task.status === 'Finalizada').length;
        const active = allTasksForOt.filter(task => ['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'].includes(task.status)).length;

        let newStatus: OT['status'] = otData.status;
        const updates: any = {};

        if (active > 0) {
            // Si hay alguien trabajando, SIEMPRE está en proceso.
            newStatus = 'En Proceso';
        } else if (completed === total && total > 0) {
            // Todo terminado técnicamente
            if (otData.milestones?.aprobacion && typeof otData.milestones.aprobacion === 'number' && !isNaN(otData.milestones.aprobacion)) {
                // Aprobado por el cliente y terminado -> Finalizado
                newStatus = 'Finalizado';
                if (!otData.milestones?.reparacion) {
                    updates['milestones.reparacion'] = Date.now();
                }
            } else {
                // Todo terminado pero el cliente aún no decidió (o no registramos la aprobación) -> En Espera
                newStatus = 'En Espera';
            }
        } else if (completed > 0) {
            // Hay avances técnicos pero nadie trabajando ahora y faltan tareas -> En Proceso
            newStatus = 'En Proceso';
        } else {
            // No hay avances y nadie trabajando -> Ingresado
            newStatus = 'Ingresado';
        }

        if (newStatus !== otData.status) {
            updates.status = newStatus;
        }

        // SEGURIDAD: Si volvimos de Finalizado a otro estado (ej: añadimos tarea), remover hito de reparación
        if (newStatus !== 'Finalizado' && otData.milestones?.reparacion) {
            updates['milestones.reparacion'] = firestoreDeleteField();
        }

        if (Object.keys(updates).length > 0) {
            transaction.update(otRef, updates);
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
            if (otData.status === 'En Proceso' || otData.status === 'Finalizado' || otData.status === 'En Espera') {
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


export async function getTaskHistoryDetails(taskId: string): Promise<TaskHistoryDetail[]> {
    await waitForAuth();
    try {
        const historyCollectionRef = collection(db, 'tasks', taskId, 'history');
        const q = historyCollectionRef ? query(historyCollectionRef, where('type', '==', 'session')) : null;
        if (!q) return [];
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TaskHistoryDetail));
    } catch (error) {
        console.error("Error fetching task session details:", error);
        throw new Error("Could not fetch task history.");
    }
}

// --- Timeline Event Management (OPTIMIZED) ---

/**
 * Obtiene la línea de tiempo diaria de un operario consultando la colección plana 'user_sessions'.
 */
export async function getOperatorDailyTimeline(userId: string, dateRange: { from: Date; to: Date }): Promise<TimelineEvent[]> {
    await waitForAuth();

    const start = startOfDay(dateRange.from);
    const end = endOfDay(dateRange.to || dateRange.from);

    // Consulta única a la colección plana optimizada
    const q = query(
        collection(db, 'user_sessions'),
        where("userId", "==", userId),
        where("startTime", ">=", start.getTime()),
        where("startTime", "<=", end.getTime()),
        orderBy("startTime", "asc")
    );

    const snapshot = await getDocs(q);
    const allEvents: TimelineEvent[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data() as UserSession;

        // Mapeo de UserSession a TimelineEvent para compatibilidad con la interfaz
        return {
            id: data.id,
            type: data.type === 'work' ? 'task' : data.type as any,
            startTime: data.startTime,
            endTime: data.endTime,
            duration: data.duration,
            otId: data.otId || undefined,
            otCliente: data.otCliente || undefined, // New denormalized field
            otEquipo: data.otEquipo || undefined,   // New denormalized field
            taskName: data.taskName || undefined,
            taskId: data.taskId || undefined,
            reason: data.reason || undefined,
        };
    });

    return allEvents;
}


// --- Timeline Event Editing ---
export async function updateTimelineEvent(
    userId: string,
    event: TimelineEvent,
    newStartTime: number,
    newEndTime: number
): Promise<void> {
    await waitForAuth();

    await runTransaction(db, async (transaction) => {
        const eventDay = startOfDay(new Date(newStartTime));
        const allUserEventsForDay = await getOperatorDailyTimeline(userId, { from: eventDay, to: eventDay });

        // Check for overlaps
        for (const existingEvent of allUserEventsForDay) {
            if (existingEvent.id === event.id) continue;
            if (!existingEvent.endTime) continue;

            // Normalize times to the start of the minute to allow contiguous events
            const normNewStart = startOfMinute(new Date(newStartTime)).getTime();
            const normNewEnd = startOfMinute(new Date(newEndTime)).getTime();
            const normExistingStart = startOfMinute(new Date(existingEvent.startTime)).getTime();
            const normExistingEnd = startOfMinute(new Date(existingEvent.endTime)).getTime();

            const overlaps = normNewStart < normExistingEnd && normNewEnd > normExistingStart;

            if (overlaps) {
                const eventName = (existingEvent.type === 'task' ? existingEvent.taskName : existingEvent.type) || 'actividad';
                const startTimeStr = format(new Date(existingEvent.startTime), 'HH:mm', { locale: es });
                const endTimeStr = format(new Date(existingEvent.endTime), 'HH:mm', { locale: es });
                throw new Error(`El nuevo horario se solapa con "${eventName}" (${startTimeStr} - ${endTimeStr}).`);
            }
        }

        const newDuration = Math.floor((newEndTime - newStartTime) / 1000);
        if (newDuration < 0) throw new Error("La fecha de fin no puede ser anterior a la de inicio.");

        if (event.type === 'task') {
            const sessionRef = doc(collection(db, 'tasks', event.taskId!, 'history'), event.id);
            transaction.update(sessionRef, {
                startTime: newStartTime,
                endTime: newEndTime,
                duration: newDuration,
            });

            // Dual write update
            const flatSessionRef = doc(db, 'user_sessions', event.id);
            transaction.update(flatSessionRef, {
                startTime: newStartTime,
                endTime: newEndTime,
                duration: newDuration,
            });

            // Recalculate total task time
            const taskRef = doc(TasksCollection, event.taskId!);
            const historyCollectionRef = collection(db, 'tasks', event.taskId!, 'history');
            const allSessionsSnap = await getDocs(query(historyCollectionRef)); // Non-transactional read is ok here

            let totalAccumulatedTime = 0;
            allSessionsSnap.forEach(doc => {
                totalAccumulatedTime += (doc.id === event.id)
                    ? newDuration
                    : (doc.data() as TaskHistoryDetail).duration || 0;
            });

            transaction.update(taskRef, {
                accumulatedTime: totalAccumulatedTime,
                actualTime: totalAccumulatedTime,
            });
        } else if (event.type === 'pause' || event.type === 'lunch') {
            const activityRef = doc(DailyActivityCollection, event.id);
            transaction.update(activityRef, {
                startTime: newStartTime,
                endTime: newEndTime,
                duration: newDuration,
            });

            const flatSessionRef = doc(db, 'user_sessions', event.id);
            transaction.update(flatSessionRef, {
                startTime: newStartTime,
                endTime: newEndTime,
                duration: newDuration,
            });
        }
    });

    // After transaction, re-evaluate parent OT status if it was a task event
    if (event.type === 'task' && event.otId) {
        await reEvaluateOtStatus(event.otId);
        if (event.taskId) {
            const taskSnap = await getDoc(doc(TasksCollection, event.taskId));
            if (taskSnap.exists()) {
                await updateTaskStatistics(event.otId, taskSnap.data().details.task);
            }
        }
    }
}

export async function deleteTimelineEvent(event: TimelineEvent): Promise<void> {
    await waitForAuth();

    if (event.type === 'task' && event.taskId) {
        // This reuses the robust logic from deleteTaskSession
        await deleteTaskSession(event.taskId, event.id);
    } else if (event.type === 'pause' || event.type === 'lunch') {
        const activityRef = doc(DailyActivityCollection, event.id);
        const flatSessionRef = doc(db, 'user_sessions', event.id);
        const batch = writeBatch(db);
        batch.delete(activityRef);
        batch.delete(flatSessionRef);
        await batch.commit();
    } else {
        throw new Error("Tipo de evento no válido o datos insuficientes para eliminar.");
    }

    if (event.type === 'task' && event.otId) {
        await reEvaluateOtStatus(event.otId);
    }
}

export async function deleteTaskSession(taskId: string, sessionId: string): Promise<void> {
    await waitForAuth();

    await runTransaction(db, async (transaction) => {
        const taskRef = doc(TasksCollection, taskId);
        const sessionRef = doc(collection(db, 'tasks', taskId, 'history'), sessionId);
        const flatSessionRef = doc(db, 'user_sessions', sessionId);
        const historyCollectionRef = collection(db, 'tasks', taskId, 'history');

        // 1. Delete the session from both places
        transaction.delete(sessionRef);
        transaction.delete(flatSessionRef);

        // 2. Recalculate total time
        const allSessionsSnap = await getDocs(query(historyCollectionRef));
        let totalAccumulatedTime = 0;
        allSessionsSnap.forEach(doc => {
            if (doc.id !== sessionId) {
                totalAccumulatedTime += (doc.data() as TaskHistoryDetail).duration || 0;
            }
        });

        // 3. Update parent task
        transaction.update(taskRef, {
            accumulatedTime: totalAccumulatedTime,
            actualTime: totalAccumulatedTime,
        });
    });

    const taskSnap = await getDoc(doc(TasksCollection, taskId));
    if (taskSnap.exists()) {
        const taskData = taskSnap.data() as CurrentTaskInfo;
        await reEvaluateOtStatus(taskData.otId);
        await updateTaskStatistics(taskData.otId, taskData.details.task);
    }
}

export async function addTaskSession(data: {
    userId: string;
    type: 'task' | 'pause' | 'lunch';
    startTime: number;
    endTime: number;
    otId: string | null;
    taskId: string | null;
}): Promise<void> {
    await waitForAuth();

    const { userId, type, startTime, endTime, otId, taskId } = data;

    await runTransaction(db, async (transaction) => {
        const eventDay = startOfDay(new Date(startTime));
        const allUserEventsForDay = await getOperatorDailyTimeline(userId, { from: eventDay, to: eventDay });

        // Check for overlaps
        for (const existingEvent of allUserEventsForDay) {
            if (!existingEvent.endTime) continue;

            const normNewStart = startOfMinute(new Date(startTime)).getTime();
            const normNewEnd = startOfMinute(new Date(endTime)).getTime();
            const normExistingStart = startOfMinute(new Date(existingEvent.startTime)).getTime();
            const normExistingEnd = startOfMinute(new Date(existingEvent.endTime)).getTime();

            const overlaps = normNewStart < normExistingEnd && normNewEnd > normExistingStart;

            if (overlaps) {
                const eventName = (existingEvent.type === 'task' ? existingEvent.taskName : existingEvent.type) || 'actividad';
                const startTimeStr = format(new Date(existingEvent.startTime), 'HH:mm', { locale: es });
                const endTimeStr = format(new Date(existingEvent.endTime), 'HH:mm', { locale: es });
                throw new Error(`El nuevo horario se solapa con "${eventName}" (${startTimeStr} - ${endTimeStr}).`);
            }
        }

        const newDuration = Math.floor((endTime - startTime) / 1000);
        if (newDuration < 0) throw new Error("La fecha de fin no puede ser anterior a la de inicio.");

        if (type === 'task') {
            if (!taskId) throw new Error("Se requiere un ID de tarea para la sesión de tarea.");
            const taskRef = doc(TasksCollection, taskId);
            const taskSnap = await transaction.get(taskRef);
            if (!taskSnap.exists()) throw new Error("La tarea principal no existe.");
            const taskData = taskSnap.data() as CurrentTaskInfo;

            const historyCollectionRef = collection(db, 'tasks', taskId, 'history');
            const newSessionRef = doc(historyCollectionRef);
            const sessionId = newSessionRef.id;

            // Subcollection write
            transaction.set(newSessionRef, { type: 'session', startTime, endTime, duration: newDuration });

            // Obtener rate del operario
            const dbUser = userDatabase.users.find(u => u.id === userId);
            const rate = dbUser?.ratePerHour || 0;

            // Flat collection write
            const flatSessionRef = doc(db, 'user_sessions', sessionId);
            const userSession: UserSession = cleanUndefined({
                id: sessionId,
                userId,
                type: 'work',
                startTime,
                endTime,
                duration: newDuration,
                taskId,
                otId: taskData.otId,
                otCliente: taskData.details?.cliente || null, // denormalized
                otEquipo: taskData.details?.type ? `${taskData.details.type} ${taskData.details.power} ${taskData.details.rpm} RPM` : null, // denormalized
                taskName: taskData.taskName,
                ratePerHour: rate,
                processedAt: Date.now(),
            });
            transaction.set(flatSessionRef, userSession);

            const allSessionsSnap = await getDocs(query(historyCollectionRef));
            let totalAccumulatedTime = newDuration + allSessionsSnap.docs.reduce((acc, doc) => acc + (doc.data().duration || 0), 0);

            const updates: Partial<CompletedTask> = cleanUndefined({
                accumulatedTime: totalAccumulatedTime,
                actualTime: totalAccumulatedTime,
            });
            if (taskSnap.data().status === 'Pendiente') {
                updates.userId = userId;
                updates.status = 'Finalizada';
                updates.completionStatus = 'Finalizada';
                updates.completionTimestamp = endTime;
                updates.startTime = startTime;
                updates.date = new Date(endTime).toLocaleDateString('es-AR');
            }
            transaction.update(taskRef, updates);
        } else { // pause or lunch
            const newActivityRef = doc(DailyActivityCollection);
            const id = newActivityRef.id;
            const activityData = cleanUndefined({
                id,
                userId,
                date: new Date(startTime).toISOString().split('T')[0],
                type,
                startTime,
                endTime,
                duration: newDuration,
                status: 'completed' as const,
            });
            transaction.set(newActivityRef, activityData);

            // Flat collection write
            const flatSessionRef = doc(db, 'user_sessions', id);
            const userSession: UserSession = cleanUndefined({
                id,
                userId,
                type: type === 'pause' ? 'pause' : 'lunch',
                startTime,
                endTime,
                duration: newDuration,
                processedAt: Date.now(),
            });
            transaction.set(flatSessionRef, userSession);
        }
    });

    if (type === 'task' && otId) {
        await reEvaluateOtStatus(otId);
        if (taskId) {
            const taskSnap = await getDoc(doc(TasksCollection, taskId));
            if (taskSnap.exists()) {
                await updateTaskStatistics(otId, taskSnap.data().details.task);
            }
        }
    }
}

// --- Bench Terminal Diagnosis ---

export async function saveBenchDiagnosis(otId: string, data: RegistroBanco): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    await updateDoc(otRef, { registroBanco: cleanUndefined(data) });
}

export async function getBenchDiagnosis(otId: string): Promise<RegistroBanco | null> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    const snap = await getDoc(otRef);
    if (snap.exists()) {
        const otData = snap.data() as OT;
        return otData.registroBanco || null;
    }
    return null;
}


// --- Calendar Event Management ---
export async function saveCalendarEvent(eventData: Omit<CalendarEvent, 'id' | 'createdBy' | 'createdAt'>, eventId?: string): Promise<string> {
    await waitForAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado.");

    const docRef = eventId ? doc(CalendarEventsCollection, eventId) : doc(CalendarEventsCollection);

    const finalData: Partial<CalendarEvent> = cleanUndefined({
        ...eventData,
        id: docRef.id,
    });

    if (!eventId) {
        finalData.createdBy = user.uid;
        finalData.createdAt = Date.now();
    }

    await setDoc(docRef, finalData, { merge: true });
    return docRef.id;
}

export async function deleteCalendarEvent(eventDataId: string): Promise<void> {
    await waitForAuth();
    const eventRef = doc(CalendarEventsCollection, eventDataId);
    await deleteDoc(eventRef);
}

// --- Report Generation ---
export async function getOtForReport(otId: string): Promise<OtForReport | null> {
    await waitForAuth();
    const otIdUpper = otId.toUpperCase().trim();
    const otRef = doc(db, 'ots', otIdUpper);
    const otSnap = await getDoc(otRef);
    if (!otSnap.exists()) return null;

    const otData = otSnap.data() as OT;

    const tasksQuery = query(collection(db, 'tasks'), where('otId', '==', otIdUpper));
    const tasksSnap = await getDocs(tasksQuery);
    const tasksData = tasksSnap.docs.map(doc => doc.data() as TaskWithImages);

    const voucherQuery = query(collection(db, 'valesRepuestos'), where('otId', '==', otIdUpper));
    const voucherSnap = await getDocs(voucherQuery);
    
    let voucherData: SparePartsVoucher | null = null;
    if (!voucherSnap.empty) {
        const allItems = voucherSnap.docs.flatMap(doc => (doc.data() as SparePartsVoucher).items);
        voucherData = {
            ...(voucherSnap.docs[0].data() as SparePartsVoucher),
            items: allItems
        };
    }

    const complementosQuery = query(
        collection(db, 'historial_movimientos_almacen'), 
        where('otInfo.id', '==', otIdUpper),
        where('categoria', '==', 'complemento'),
        where('tipoMovimiento', '==', 'Salida por Consumo')
    );
    const complementosSnap = await getDocs(complementosQuery);
    const complementosData = complementosSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as HistorialMovimientoAlmacen));

    return { ...otData, tasksData, voucherData, complementosData };
}

export async function guardarDatosInforme(otId: string, informeData: DatosInformeTecnico, syncToBanco: boolean = false): Promise<void> {
    await waitForAuth();
    const otRef = doc(db, 'ots', otId);

    const updates: any = { informe: cleanUndefined(informeData) };

    if (syncToBanco) {
        const mapToBancoMediciones = (ensayos: EnsayoData) => cleanUndefined({
            aislacion_masa: {
                umasa: ensayos.aislacion.u,
                vmasa: ensayos.aislacion.v,
                wmasa: ensayos.aislacion.w,
                unidad: ensayos.aislacion.unidad
            },
            resistencia: {
                uv: ensayos.resistencia.uv,
                vw: ensayos.resistencia.vw,
                uw: ensayos.resistencia.wu,
                unidad: ensayos.resistencia.unidad
            },
            aislacion_fases: {
                uv: ensayos.entreFases.uv,
                uw: ensayos.entreFases.uw,
                vw: ensayos.entreFases.vw,
                unidad: ensayos.entreFases.unidad
            },
            consumo: {
                l1: ensayos.vacio.corriente.u,
                l2: ensayos.vacio.corriente.v,
                l3: ensayos.vacio.corriente.w,
                unidad: 'A'
            }
        });

        // Sincronizar Ensayos Finales (Calidad)
        if (informeData.ensayos) {
            updates['registroBanco.calidad.mediciones'] = mapToBancoMediciones(informeData.ensayos);

            // También actualizar protección térmica si aplica (solo en salida usualmente)
            if (informeData.ensayos.termica) {
                updates['registroBanco.bobinado.proteccion.klixon'] = informeData.ensayos.termica;
            }
        }

        // Sincronizar Ensayos de Entrada (Inspección)
        if (informeData.ensayosEntrada) {
            updates['registroBanco.inspeccion.mediciones'] = mapToBancoMediciones(informeData.ensayosEntrada);
        }
    }

    await updateDoc(otRef, updates);
}

export async function uploadImageAndUpdateDoc(
    file: File,
    path: string,
    collectionName: 'tasks' | 'requirements' | 'ots',
    docId: string,
    onProgress: (progress: number) => void,
    onComplete: (url: string) => void,
    onError: (error: Error) => void
) {
    const user = auth.currentUser;
    if (!user) {
        throw new Error("No user is authenticated. Cannot upload file.");
    }
    await user.getIdToken(true); // Force refresh the token

    const storage = getStorage();
    const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
        'state_changed',
        (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress(progress);
        },
        (error) => {
            console.error("Upload failed:", error);
            onError(error);
        },
        async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            const arrayField = collectionName === 'ots' ? 'entryImageUrls' : 'imageUrls';
            await updateDoc(doc(db, collectionName, docId), {
                [arrayField]: arrayUnion(downloadURL)
            });
            onComplete(downloadURL);
        }
    );
}

export async function uploadEntryImageToOt(otId: string, file: File, onProgress: (p: number) => void): Promise<string> {
    await waitForAuth();
    const storage = getStorage();
    const filePath = `ots/${otId}/recepcion/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, filePath);

    const options = { maxSizeMB: 1.5, maxWidthOrHeight: 1920, useWebWorker: true };
    const compressedFile = await imageCompression(file, options);
    const uploadTask = uploadBytesResumable(storageRef, compressedFile);

    return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
            (snap) => onProgress((snap.bytesTransferred / snap.totalBytes) * 100),
            (err) => reject(err),
            async () => {
                const url = await getDownloadURL(uploadTask.snapshot.ref);
                await updateDoc(doc(db, 'ots', otId), { entryImageUrls: arrayUnion(url) });
                resolve(url);
            }
        );
    });
}

export async function deleteImageAndUpdateDoc(
    imageUrl: string,
    collectionName: 'tasks' | 'requirements' | 'ots',
    docId: string
): Promise<void> {
    await waitForAuth();
    const storage = getStorage();
    const imageRef = ref(storage, imageUrl);

    try {
        await deleteObject(imageRef);
    } catch (error: any) {
        if (error.code !== 'storage/object-not-found') {
            console.error("Error deleting from storage:", error);
        }
    }

    const docRef = doc(db, collectionName, docId);
    const arrayField = collectionName === 'ots' ? 'entryImageUrls' : 'imageUrls';
    await updateDoc(docRef, {
        [arrayField]: arrayRemove(imageUrl)
    });
}


export async function uploadImageToOtTask(
    otId: string,
    userId: string,
    taskId: string,
    file: File,
    onProgress: (progress: number) => void
): Promise<string> {
    await waitForAuth();

    // Define la ruta en Storage cumpliendo la regla: ots/{otId}/{userId}/{fileName}
    const filePath = `ots/${otId}/${userId}/${Date.now()}_${file.name}`;
    const storage = getStorage();
    const storageRef = ref(storage, filePath);

    const options = { maxSizeMB: 1.5, maxWidthOrHeight: 1920, useWebWorker: true };
    const compressedFile = await imageCompression(file, options);

    const uploadTask = uploadBytesResumable(storageRef, compressedFile);

    return new Promise((resolve, reject) => {
        uploadTask.on(
            'state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                onProgress(progress);
            },
            (error) => {
                console.error("Upload failed:", error);
                reject(error);
            },
            async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                // Ahora actualiza el documento de la tarea con la nueva URL
                await updateDoc(doc(db, 'tasks', taskId), {
                    imageUrls: arrayUnion(downloadURL)
                });
                resolve(downloadURL);
            }
        );
    });
}

export async function uploadReportThumbnail(otId: string, blob: Blob, originalName: string): Promise<string> {
    await waitForAuth();
    const storage = getStorage();
    const filePath = `reports/${otId}/thumbnails/${Date.now()}_cropped_${originalName.replace(/\.[^/.]+$/, "")}.jpg`;
    const storageRef = ref(storage, filePath);

    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
}

export async function deleteReportThumbnail(imageUrl: string): Promise<void> {
    if (!imageUrl || !imageUrl.includes('thumbnails')) return;
    await waitForAuth();
    const storage = getStorage();
    const imageRef = ref(storage, imageUrl);
    try {
        await deleteObject(imageRef);
    } catch (error) {
        console.error("Error deleting thumbnail:", error);
    }
}

export async function uploadImageForReportAnnex(otId: string, category: string, file: File): Promise<string> {
    await waitForAuth();
    const storage = getStorage();
    const filePath = `reports/${otId}/${category}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, filePath);

    const options = { maxSizeMB: 1, maxWidthOrHeight: 1280, useWebWorker: true };
    const compressedFile = await imageCompression(file, options);

    const uploadTask = uploadBytesResumable(storageRef, compressedFile);

    return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
            () => { },
            (error) => reject(error),
            async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                const otRef = doc(db, 'ots', otId);
                const fieldPath = `informe.imagenesEnsayos.${category}`;
                await updateDoc(otRef, {
                    [fieldPath]: arrayUnion(downloadURL)
                });
                resolve(downloadURL);
            }
        );
    });
}

export async function deleteImageFromReportAnnex(otId: string, category: string, imageUrl: string): Promise<void> {
    await waitForAuth();
    const storage = getStorage();
    const imageRef = ref(storage, imageUrl);

    try {
        await deleteObject(imageRef);
    } catch (error) {
        console.error("Error deleting from storage (may not exist, continuing):", error);
    }

    const otRef = doc(db, 'ots', otId);
    const fieldPath = `informe.imagenesEnsayos.${category}`;
    await updateDoc(otRef, {
        [fieldPath]: arrayRemove(imageUrl)
    });
}


// --- COLLABORATION ---

export async function requestCollaborator(leaderTask: CurrentTaskInfo, collaboratorUserId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    // 1. Create a collaboration request document
    const requestRef = doc(CollaborationsCollection);
    const requestData: CollaborationRequest = cleanUndefined({
        uniqueId: requestRef.id,
        leaderTaskId: leaderTask.uniqueId,
        leaderUserId: leaderTask.userId,
        collaboratorUserId: collaboratorUserId, // Add the collaborator ID
        otId: leaderTask.otId,
        taskName: leaderTask.taskName || 'N/A',
        taskDetailsId: leaderTask.details.task,
        cliente: leaderTask.details.cliente || 'N/A',
        equipo: `${leaderTask.details.power} / ${leaderTask.details.rpm} RPM`,
        requestTime: Date.now(),
    });
    batch.set(requestRef, requestData);

    // 2. Update the leader's task to show collaboration is pending
    const leaderTaskRef = doc(TasksCollection, leaderTask.uniqueId);
    batch.update(leaderTaskRef, {
        "collaborationInfo.status": 'pending'
    });

    await batch.commit();
}


export async function approveCollaboration(request: CollaborationRequest, coordinatorId: string): Promise<void> {
    try {
        await waitForAuth();

        if (!request.taskDetailsId || !request.collaboratorUserId) {
            throw new Error("Solicitud de colaboración corrupta. Faltan datos esenciales. Por favor, pida al operario que la cancele y la genere de nuevo.");
        }

        await runTransaction(db, async (transaction) => {
            const leaderTaskRef = doc(TasksCollection, request.leaderTaskId);
            const leaderTaskDoc = await transaction.get(leaderTaskRef);

            if (!leaderTaskDoc.exists()) {
                throw new Error("La tarea principal del líder ya no existe. La colaboración no puede continuar.");
            }
            const leaderTaskData = leaderTaskDoc.data() as CurrentTaskInfo;

            // Create a new task for the collaborator
            const newCollaboratorTaskRef = doc(collection(db, 'tasks'));
            const newCollaboratorTask: CurrentTaskInfo = cleanUndefined({
                otId: leaderTaskData.otId,
                details: leaderTaskData.details,
                suggestedTime: leaderTaskData.suggestedTime,
                taskName: leaderTaskData.taskName,
                uniqueId: newCollaboratorTaskRef.id,
                userId: request.collaboratorUserId,
                status: 'Pendiente', // It should be 'Pendiente' so the collaborator can start it
                completionStatus: 'Colaborador',
                startTime: Date.now(),
                lastStartTime: null,
                accumulatedTime: 0,
                accumulatedPauseTime: 0,
                lastPauseStartTime: null,
                originalSuggestedTime: leaderTaskData.originalSuggestedTime || leaderTaskData.suggestedTime,
                collaborationInfo: {
                    isCollaborator: true,
                    leaderTaskId: request.leaderTaskId,
                },
                notes: '',
                imageUrls: [],
            });
            transaction.set(newCollaboratorTaskRef, newCollaboratorTask);

            // Update the leader's task
            transaction.update(leaderTaskRef, {
                "collaborationInfo.status": 'active',
                "collaborationInfo.collaborators": arrayUnion({
                    userId: request.collaboratorUserId,
                    taskId: newCollaboratorTaskRef.id,
                    status: 'active'
                })
            });

            // Clean up request and create history
            const requestRef = doc(CollaborationsCollection, request.uniqueId);
            transaction.delete(requestRef);

            const historyRef = doc(CollaborationHistoryCollection);
            const historyRecord: Omit<CollaborationRecord, 'id'> = cleanUndefined({
                ...request,
                status: 'Aprobada',
                processedBy: coordinatorId,
                processedAt: Date.now(),
            });
            transaction.set(historyRef, historyRecord);
        });
    } catch (error) {
        console.error("Error in approveCollaboration:", error);
        throw error; // Re-throw the error so the UI can catch it.
    }
}


export async function rejectCollaboration(request: CollaborationRequest, coordinatorId: string): Promise<void> {
    await waitForAuth();
    const batch = writeBatch(db);

    const requestRef = doc(CollaborationsCollection, request.uniqueId);
    batch.delete(requestRef);

    const leaderTaskRef = doc(TasksCollection, request.leaderTaskId);
    batch.update(leaderTaskRef, { "collaborationInfo.status": firestoreDeleteField() });

    const historyRef = doc(CollaborationHistoryCollection);
    const historyRecord: Omit<CollaborationRecord, 'id'> = cleanUndefined({
        ...request,
        status: 'Rechazada',
        processedBy: coordinatorId,
        processedAt: Date.now(),
    });
    batch.set(historyRef, historyRecord);

    await batch.commit();
}


export async function endCollaboration(collaboratorTask: CurrentTaskInfo): Promise<void> {
    await runTransaction(db, async (transaction) => {
        // --- READS FIRST ---
        if (!collaboratorTask.collaborationInfo?.leaderTaskId) {
            console.warn("endCollaboration called on a task with no leaderTaskId. Aborting.");
            return;
        }
        const leaderTaskRef = doc(TasksCollection, collaboratorTask.collaborationInfo.leaderTaskId);
        const leaderTaskDoc = await transaction.get(leaderTaskRef);

        if (!leaderTaskDoc.exists()) {
            console.warn(`Leader task ${collaboratorTask.collaborationInfo.leaderTaskId} not found.`);
            return;
        }

        // --- LOGIC & WRITES SECOND ---
        const now = Date.now();
        const leaderTaskData = leaderTaskDoc.data() as CurrentTaskInfo;
        const finalCollaboratorTime = calculateEffectiveTime(collaboratorTask);
        const duration = Math.floor((now - (collaboratorTask.lastStartTime || collaboratorTask.startTime)) / 1000);

        // 1. DUAL WRITE: Session history inside task
        const historyRef = collection(db, 'tasks', collaboratorTask.uniqueId, 'history');
        const newHistoryDoc = doc(historyRef);
        transaction.set(newHistoryDoc, { type: 'session', startTime: collaboratorTask.lastStartTime || collaboratorTask.startTime, endTime: now, duration });

        // 2. DUAL WRITE: Flat user_sessions
        const dbUser = userDatabase.users.find(u => u.id === collaboratorTask.userId);
        const rate = dbUser?.ratePerHour || 0;
        const sessionRef = doc(db, 'user_sessions', newHistoryDoc.id);
        const userSession: UserSession = cleanUndefined({
            id: newHistoryDoc.id,
            userId: collaboratorTask.userId,
            type: 'work',
            startTime: collaboratorTask.lastStartTime || collaboratorTask.startTime,
            endTime: now,
            duration,
            taskId: collaboratorTask.uniqueId,
            otId: collaboratorTask.otId,
            otCliente: leaderTaskData.details?.cliente || null,
            otEquipo: leaderTaskData.details?.type ? `${leaderTaskData.details.type} ${leaderTaskData.details.power} ${leaderTaskData.details.rpm} RPM` : null,
            taskName: collaboratorTask.taskName || 'Colaboración',
            ratePerHour: rate,
            processedAt: now,
        });
        transaction.set(sessionRef, userSession);

        // 3. Finalize the collaborator's task
        const collaboratorTaskRef = doc(TasksCollection, collaboratorTask.uniqueId);
        const finalCollaboratorTask: CompletedTask = cleanUndefined({
            ...(collaboratorTask as CompletedTask),
            status: 'Finalizada',
            completionStatus: 'Colaborador',
            actualTime: finalCollaboratorTime,
            completionTimestamp: now,
            date: new Date(now).toLocaleDateString('es-AR'),
        });
        transaction.set(collaboratorTaskRef, finalCollaboratorTask);

        // 4. Update the leader's task
        const updatedCollaborators = leaderTaskData.collaborationInfo?.collaborators?.map(c =>
            c.userId === collaboratorTask.userId ? { ...c, status: 'Finalizada' } : c
        ) || [];

        transaction.update(leaderTaskRef, {
            "collaborationInfo.collaborators": updatedCollaborators,
            "collaborationInfo.status": 'active',
        });
    });
}

export async function finishCollaborativeTask(leaderTask: CurrentTaskInfo, notes: string): Promise<void> {
    if (!leaderTask.collaborationInfo?.collaborators) return;

    await runTransaction(db, async (transaction) => {
        const now = Date.now();
        const activeCollaboratorIds = leaderTask.collaborationInfo!.collaborators!
            .filter(c => c.status === 'active')
            .map(c => ({ taskId: c.taskId, userId: c.userId }));

        // Fetch all collaborator tasks
        const collaboratorTaskDocs = await Promise.all(activeCollaboratorIds.map(c => transaction.get(doc(TasksCollection, c.taskId))));

        // Finalize each collaborator
        collaboratorTaskDocs.forEach((collaboratorDoc, index) => {
            if (!collaboratorDoc.exists()) return;
            const collaboratorTask = collaboratorDoc.data() as CurrentTaskInfo;
            const finalCollaboratorTime = calculateEffectiveTime(collaboratorTask);

            // Obtener rate del operario colaborador
            const dbUser = userDatabase.users.find(u => u.id === activeCollaboratorIds[index].userId);
            const rate = dbUser?.ratePerHour || 0;

            const finalCollaboratorRecord: CompletedTask = cleanUndefined({
                ...(collaboratorTask as CompletedTask),
                status: 'Finalizada',
                completionStatus: 'Colaborador',
                actualTime: finalCollaboratorTime,
                completionTimestamp: now,
                date: new Date(now).toLocaleDateString('es-AR'),
            });
            transaction.set(collaboratorDoc.ref, finalCollaboratorRecord);

            // DUAL WRITE: 1. Task History (Source of Truth)
            const historyRef = doc(collection(db, 'tasks', collaboratorTask.uniqueId, 'history'));
            const sessionId = historyRef.id;
            const startTime = collaboratorTask.lastStartTime || collaboratorTask.startTime;
            const duration = Math.floor((now - toMillis(startTime)) / 1000);

            transaction.set(historyRef, {
                type: 'session',
                startTime: toMillis(startTime),
                endTime: now,
                duration: duration
            });

            // DUAL WRITE: 2. Flat user_sessions (Reporting)
            const sessionRef = doc(db, 'user_sessions', sessionId);
            transaction.set(sessionRef, cleanUndefined({
                id: sessionId,
                userId: activeCollaboratorIds[index].userId,
                type: 'work',
                startTime: toMillis(startTime),
                endTime: now,
                duration,
                taskId: collaboratorTask.uniqueId,
                otId: leaderTask.otId,
                otCliente: leaderTask.details?.cliente || null,
                otEquipo: leaderTask.details?.type ? `${leaderTask.details.type} ${leaderTask.details.power} ${leaderTask.details.rpm} RPM` : null,
                taskName: collaboratorTask.taskName || 'Colaboración',
                ratePerHour: rate,
                processedAt: now
            }));
        });

        // Finalize the leader's task
        const leaderTaskRef = doc(TasksCollection, leaderTask.uniqueId);
        const finalLeaderTime = calculateEffectiveTime(leaderTask);

        const leaderDbUser = userDatabase.users.find(u => u.id === leaderTask.userId);
        const leaderRate = leaderDbUser?.ratePerHour || 0;

        const finalLeaderRecord: CompletedTask = cleanUndefined({
            ...(leaderTask as CompletedTask),
            status: 'Finalizada',
            completionStatus: 'Finalizada',
            actualTime: finalLeaderTime,
            completionTimestamp: now,
            date: new Date(now).toLocaleDateString('es-AR'),
            notes: notes
        });
        transaction.set(leaderTaskRef, finalLeaderRecord);

        // DUAL WRITE: 1. Leader Task History (Source of Truth)
        const leaderHistoryRef = doc(collection(db, 'tasks', leaderTask.uniqueId, 'history'));
        const leaderSessionId = leaderHistoryRef.id;
        const leaderStartTime = leaderTask.lastStartTime || leaderTask.startTime;
        const leaderDuration = Math.floor((now - toMillis(leaderStartTime)) / 1000);

        transaction.set(leaderHistoryRef, {
            type: 'session',
            startTime: toMillis(leaderStartTime),
            endTime: now,
            duration: leaderDuration
        });

        // DUAL WRITE: 2. Flat user_sessions (Reporting)
        const leaderSessionRef = doc(db, 'user_sessions', leaderSessionId);
        transaction.set(leaderSessionRef, cleanUndefined({
            id: leaderSessionId,
            userId: leaderTask.userId,
            type: 'work',
            startTime: toMillis(leaderStartTime),
            endTime: now,
            duration: leaderDuration,
            taskId: leaderTask.uniqueId,
            otId: leaderTask.otId,
            otCliente: leaderTask.details?.cliente || null,
            otEquipo: leaderTask.details?.type ? `${leaderTask.details.type} ${leaderTask.details.power} ${leaderTask.details.rpm} RPM` : null,
            taskName: leaderTask.taskName || 'Tarea Liderada',
            ratePerHour: leaderRate,
            processedAt: now
        }));
    });

    await reEvaluateOtStatus(leaderTask.otId);
    await updateTaskStatistics(leaderTask.otId, leaderTask.details.task);
}

// --- Requirements ---
export async function addRequirement(data: RequirementFormData, user: UserInfo, ot: OT | null): Promise<string> {
    await waitForAuth();
    const newDocRef = doc(RequirementsCollection);

    const newRequirement: RequirementType = cleanUndefined({
        id: newDocRef.id,
        type: data.type,
        description: data.description,
        status: 'Solicitado',
        requesterId: user.id,
        requesterName: user.name,
        createdAt: Date.now(),
        otId: ot?.id || null,
        otCliente: ot?.cliente || null,
        otDeliveryDate: ot?.deliveryDate || null,
        priority: data.priority,
    });

    await setDoc(newDocRef, newRequirement);
    return newDocRef.id;
}

export async function updateRequirement(originalData: RequirementType, newData: RequirementFormData): Promise<void> {
    await waitForAuth();
    const docRef = doc(RequirementsCollection, originalData.id);
    const updates = cleanUndefined({ ...newData });
    await setDoc(docRef, updates, { merge: true });
}

export async function deleteRequirement(reqId: string): Promise<void> {
    await waitForAuth();
    const reqRef = doc(RequirementsCollection, reqId);
    await deleteDoc(reqRef);
}

/**
 * Reserva una unidad de un ítem de stock y registra el movimiento con ID de Vínculo Compuesto.
 */
export async function reserveStockItem(
    collectionName: string,
    stockId: string,
    otInfo: any,
    userId: string,
    userName: string,
    itemLabel: string,
    voucherId: string,
    itemId: string
): Promise<void> {
    await waitForAuth();
    const stockRef = doc(db, collectionName, stockId);
    const linkId = `${voucherId}_${itemId}`; // ID de Vínculo Compuesto
    const logRef = doc(db, 'historial_movimientos_almacen', linkId);

    await runTransaction(db, async (transaction) => {
        const itemDoc = await transaction.get(stockRef);

        if (!itemDoc.exists()) {
            throw new Error(`Repuesto con ID "${stockId}" no encontrado en ${collectionName}.`);
        }

        const currentStock = itemDoc.data().cantidad;
        if (currentStock < 1) {
            throw new Error(`Stock insuficiente para "${itemLabel}".`);
        }

        // 1. Descontar stock
        transaction.update(stockRef, { cantidad: currentStock - 1 });

        // 2. Registrar movimiento en historial
        const stockData = itemDoc.data();
        const logData: HistorialMovimientoAlmacen = cleanUndefined({
            id: linkId,
            fecha: Date.now(),
            itemId: stockId,
            itemLabel: itemLabel,
            categoria: getCategoryFromCollection(collectionName),
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -1,
            costoUnitario: stockData.costoUnitario || 0,
            otInfo: {
                id: otInfo.id.toUpperCase().trim(),
                cliente: otInfo.cliente,
                equipo: otInfo.equipo
            },
            userId: userId,
            userName: userName,
        });
        transaction.set(logRef, logData);
    });
}

/**
 * Devuelve una unidad al stock físico y ELIMINA el registro del historial usando el ID de Vínculo Compuesto.
 */
export async function returnStockItem(
    collectionName: string,
    stockId: string,
    voucherId: string,
    itemId: string
): Promise<void> {
    await waitForAuth();
    const stockRef = doc(db, collectionName, stockId);
    const linkId = `${voucherId}_${itemId}`;
    const logRef = doc(db, 'historial_movimientos_almacen', linkId);

    await runTransaction(db, async (transaction) => {
        const itemDoc = await transaction.get(stockRef);

        // 1. Devolver stock si el ítem de stock aún existe
        if (itemDoc.exists()) {
            const currentStock = itemDoc.data().cantidad;
            transaction.update(stockRef, { cantidad: currentStock + 1 });
        }

        // 2. Borrar registro del historial
        transaction.delete(logRef);
    });
}


// --- User Metadata (Totem Visibility, etc.) ---

export async function toggleUserTotemVisibility(userId: string, isVisible: boolean): Promise<void> {
    await waitForAuth();
    const docRef = doc(db, 'user_metadata', userId);
    await setDoc(docRef, { visibleEnTotem: isVisible }, { merge: true });
}

export async function saveUserRate(userId: string, rate: number): Promise<void> {
    await waitForAuth();
    const docRef = doc(db, 'user_metadata', userId);
    await setDoc(docRef, { ratePerHour: rate }, { merge: true });
}

export function onUserMetadataChange(callback: (metadata: Record<string, any>) => void): () => void {
    const q = query(collection(db, 'user_metadata'));
    return onSnapshot(q, (snapshot) => {
        const metadata: Record<string, any> = {};
        snapshot.forEach(doc => {
            metadata[doc.id] = doc.data();
        });
        callback(metadata);
    });
}

// --- Quotations Management ---

export async function publishForQuotation(otId: string): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    await updateDoc(otRef, { readyForQuotation: true });
}

export async function saveQuotation(otId: string, amount: number, internalNotes: string): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    const now = Date.now();

    await updateDoc(otRef, {
        montoCotizado: amount,
        observacionesInternas: internalNotes,
        readyForQuotation: false,
        'milestones.cotizacion': now
    });
}

// --- Cost and Profitability Management ---

/**
 * Obtiene el detalle completo de costos (materiales y mano de obra) para una OT.
 */
export async function getOtCostDetails(otId: string): Promise<OtCostDetails | null> {
    await waitForAuth();

    // 1. Obtener la OT
    const otRef = doc(OTsCollection, otId);
    const otSnap = await getDoc(otRef);
    if (!otSnap.exists()) return null;
    const ot = otSnap.data() as OT;

    // 2. Obtener Materiales del Historial (solo consumos negativos)
    const materialsQuery = query(
        HistorialMovimientosAlmacenCollection,
        where('otInfo.id', '==', otId.toUpperCase().trim()),
        where('tipoMovimiento', '==', 'Salida por Consumo')
    );
    const materialsSnap = await getDocs(materialsQuery);
    const rawMateriales = materialsSnap.docs.map(doc => doc.data() as HistorialMovimientoAlmacen);

    const getCollectionNameForCategory = (category: string): string => {
        const mapping: Record<string, string> = {
            'rodamiento': 'almacen_rodamientos',
            'reten': 'almacen_retenes',
            'alambre': 'almacen_alambres',
            'aislante': 'almacen_aislantes',
            'cable': 'almacen_cables',
            'espagueti': 'almacen_espaguetis',
            'terminal': 'almacen_terminales',
            'bornera': 'almacen_borneras',
            'condensador': 'almacen_condensadores',
            'ventilador': 'almacen_ventiladores',
            'sello': 'almacen_sellos',
            'impulsor': 'almacen_impulsores',
            'varios': 'almacen_varios',
            'complemento': 'almacen_complementos'
        };
        return mapping[category] || `almacen_${category}s`;
    };

    const materiales = await Promise.all(rawMateriales.map(async (m) => {
        if (m.costoUnitario && m.costoUnitario > 0) {
            return m;
        }

        if (m.itemId && m.categoria) {
            const colName = getCollectionNameForCategory(m.categoria);
            try {
                const itemSnap = await getDoc(doc(db, colName, m.itemId));
                if (itemSnap.exists()) {
                    const itemData = itemSnap.data();
                    if (itemData && typeof itemData.costoUnitario === 'number' && itemData.costoUnitario > 0) {
                        return {
                            ...m,
                            costoUnitario: itemData.costoUnitario
                        };
                    }
                }
            } catch (e) {
                console.error(`Error resolving current unit cost for item ${m.itemId} of category ${m.categoria}:`, e);
            }
        }
        return m;
    }));

    // 3. Obtener Sesiones de Mano de Obra
    const sessionsQuery = query(
        UserSessionsCollection,
        where('otId', '==', otId.toUpperCase().trim()),
        where('type', '==', 'work')
    );
    const sessionsSnap = await getDocs(sessionsQuery);
    const sessions = sessionsSnap.docs.map(doc => doc.data() as UserSession);

    // 4. Obtener Metadatos de Usuarios (Costos $/Hora actuales)
    const userIds = Array.from(new Set(sessions.map(s => s.userId)));
    const metadataMap = new Map<string, any>();
    
    if (userIds.length > 0) {
        // Consultamos los metadatos de los usuarios implicados
        const metadataQuery = query(collection(db, 'user_metadata'), where(documentId(), 'in', userIds));
        const metadataSnap = await getDocs(metadataQuery);
        metadataSnap.forEach(doc => metadataMap.set(doc.id, doc.data()));
    }

    // 5. Enriquecer mano de obra con valores hora y calcular subtotales
    const manoDeObra = sessions.map(session => {
        const dbUser = userDatabase.users.find(u => u.id === session.userId);
        const meta = metadataMap.get(session.userId);

        // REGLA: Usar el $/hora más actual fijado por administración en user_metadata.
        // Fallback al snapshot de la sesión si existiera, luego a mock-data.
        const rate = meta?.ratePerHour ?? session.ratePerHour ?? dbUser?.ratePerHour ?? 0;
        const durationHours = (session.duration || 0) / 3600;

        return {
            sessionId: session.id,
            taskName: session.taskName || 'Tarea Desconocida',
            userName: dbUser?.name || 'Usuario Desconocido',
            startTime: session.startTime,
            endTime: session.endTime || session.startTime,
            duration: session.duration || 0,
            ratePerHour: rate,
            subtotal: durationHours * rate
        };
    });

    // 6. Calcular Totales
    const totalMateriales = materiales.reduce((sum, m) => {
        // Usamos Math.abs porque la cantidad en consumo es negativa
        const itemCost = Math.abs(m.cantidad) * (m.costoUnitario || 0);
        return sum + itemCost;
    }, 0);

    const totalManoDeObra = manoDeObra.reduce((sum, m) => sum + m.subtotal, 0);

    return {
        ot,
        materiales,
        manoDeObra,
        totales: {
            materiales: totalMateriales,
            manoDeObra: totalManoDeObra,
            total: totalMateriales + totalManoDeObra
        }
    };
}

/**
 * Migración Histórica: Recupera consumos de Rodamientos y Retenes desde vales antiguos.
 * Usa el ID de Vínculo Compuesto para evitar duplicados.
 */
export async function runSparePartsHistoryMigration(): Promise<{ processedVouchers: number; createdRecords: number }> {
    await waitForAuth();
    let processedVouchers = 0;
    let createdRecords = 0;

    // 1. Obtener todos los vales
    const vouchersSnapshot = await getDocs(ValesRepuestosCollection);

    // 2. Precargar catálogo de precios actuales (Optimización de Lecturas)
    const [rodamientosSnap, retenesSnap] = await Promise.all([
        getDocs(AlmacenRodamientosCollection),
        getDocs(AlmacenRetenesCollection)
    ]);

    const rodamientoPrices = new Map<string, number>();
    rodamientosSnap.forEach(doc => rodamientoPrices.set(doc.id, doc.data().costoUnitario));

    const retenPrices = new Map<string, number>();
    retenesSnap.forEach(doc => retenPrices.set(doc.id, doc.data().costoUnitario));

    const batch = writeBatch(db);
    let batchSize = 0;

    for (const voucherDoc of vouchersSnapshot.docs) {
        const voucher = voucherDoc.data() as SparePartsVoucher;
        processedVouchers++;

        for (const item of voucher.items) {
            // Solo procesar ítems entregados
            if (!item.reservado) continue;

            // Seguridad: Solo Rodamientos y Retenes
            const collectionName = getCollectionForPartLabel(item.solicitado_label);
            if (!collectionName) continue;

            const isRodamiento = collectionName === 'almacen_rodamientos';
            const priceMap = isRodamiento ? rodamientoPrices : (collectionName === 'almacen_retenes' ? retenPrices : new Map());
            const catLabel = collectionName.replace('almacen_', '').replace(/es$/, '').replace(/s$/, '');

            // Obtener costo actual como referencia
            const currentCost = item.entregado_stockId ? (priceMap.get(item.entregado_stockId) || 0) : 0;

            // ID de Vínculo Compuesto: Usamos el ID del vale y del ítem para evitar duplicados
            const linkId = `${voucher.id}_${item.id}`;
            const logRef = doc(db, 'historial_movimientos_almacen', linkId);
            const logData: HistorialMovimientoAlmacen = cleanUndefined({
                id: linkId,
                fecha: voucher.createdAt, // Fecha original del vale
                itemId: item.entregado_stockId || 'N/A',
                itemLabel: item.entregado_value || item.solicitado_value || item.solicitado_label,
                categoria: getCategoryFromCollection(collectionName),
                tipoMovimiento: 'Salida por Consumo',
                cantidad: -1,
                costoUnitario: currentCost,
                otInfo: {
                    id: voucher.otId.toUpperCase().trim(),
                    cliente: voucher.otCliente,
                    equipo: voucher.otEquipo
                },
                userId: voucher.requesterId,
                userName: voucher.requesterName,
                notas: 'Migración histórica de vales',
            });

            batch.set(logRef, logData, { merge: true });
            createdRecords++;
            batchSize++;

            // Commit periódico para no exceder límites de batch
            if (batchSize >= 400) {
                await batch.commit();
                batchSize = 0;
            }
        }
    }

    if (batchSize > 0) {
        await batch.commit();
    }

    return { processedVouchers, createdRecords };
}

// --- Varios Management ---

export async function getArticulosVarios(): Promise<ArticuloVario[]> {
    await waitForAuth();
    const snapshot = await getDocs(AlmacenVariosCollection);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ArticuloVario));
}

export async function addArticuloVario(articulo: Omit<ArticuloVario, 'id' | 'createdAt' | 'ultimaActualizacion'>): Promise<string> {
    await waitForAuth();
    const docRef = await addDoc(AlmacenVariosCollection, {
        ...articulo,
        createdAt: Timestamp.now(),
        ultimaActualizacion: Timestamp.now(),
        cantidad: articulo.cantidad || 0,
        stockMinimo: articulo.stockMinimo || 0,
    });
    return docRef.id;
}

export async function updateArticuloVario(id: string, updates: Partial<ArticuloVario>): Promise<void> {
    await waitForAuth();
    const docRef = doc(AlmacenVariosCollection, id);
    await updateDoc(docRef, {
        ...cleanUndefined(updates),
        ultimaActualizacion: Timestamp.now(),
    });
}

export async function deleteArticuloVario(id: string): Promise<void> {
    await waitForAuth();
    const docRef = doc(AlmacenVariosCollection, id);
    await deleteDoc(docRef);
}

// --- Complementos Management ---

export async function getComplementos(): Promise<Complemento[]> {
    await waitForAuth();
    const snapshot = await getDocs(AlmacenComplementosCollection);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complemento));
}

export async function addComplemento(complemento: Omit<Complemento, 'id' | 'createdAt' | 'ultimaActualizacion'>): Promise<string> {
    await waitForAuth();
    const docRef = await addDoc(AlmacenComplementosCollection, {
        ...complemento,
        createdAt: Timestamp.now(),
        ultimaActualizacion: Timestamp.now(),
        cantidad: complemento.cantidad || 0,
        stockMinimo: complemento.stockMinimo || 0,
    });
    return docRef.id;
}

export async function updateComplemento(id: string, updates: Partial<Complemento>): Promise<void> {
    await waitForAuth();
    const docRef = doc(AlmacenComplementosCollection, id);
    await updateDoc(docRef, {
        ...cleanUndefined(updates),
        ultimaActualizacion: Timestamp.now(),
    });
}

export async function deleteComplemento(id: string): Promise<void> {
    await waitForAuth();
    const docRef = doc(AlmacenComplementosCollection, id);
    await deleteDoc(docRef);
}

export async function registerComplementoConsumption(data: ComplementoConsumptionData, user: { id: string; name: string }): Promise<void> {
    await waitForAuth();
    const complementoRef = doc(AlmacenComplementosCollection, data.complementoId);

    await runTransaction(db, async (transaction) => {
        const complementoDoc = await transaction.get(complementoRef);
        if (!complementoDoc.exists()) {
            throw new Error("El artículo de complemento seleccionado no existe.");
        }
        const complementoData = complementoDoc.data() as Complemento;
        if (complementoData.cantidad < data.consumoUnidades) {
            throw new Error(`Stock insuficiente. Stock actual: ${complementoData.cantidad} ud.`);
        }

        const newStock = complementoData.cantidad - data.consumoUnidades;
        transaction.update(complementoRef, { cantidad: newStock, ultimaActualizacion: Timestamp.now() });

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Omit<HistorialMovimientoAlmacen, 'id'> = cleanUndefined({
            fecha: data.fecha,
            itemId: data.complementoId,
            itemLabel: complementoData.nombre,
            categoria: 'complemento',
            tipoMovimiento: 'Salida por Consumo',
            cantidad: -data.consumoUnidades,
            costoUnitario: complementoData.costoUnitario,
            otInfo: data.otInfo,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null
        });
        transaction.set(logRef, { ...logData, id: logRef.id });
    });
}

export async function registerIngresoComplemento(data: ComplementoIngresoData, user: { id: string; name: string }): Promise<void> {
    await waitForAuth();
    const complementoRef = doc(AlmacenComplementosCollection, data.complementoId);

    await runTransaction(db, async (transaction) => {
        const complementoDoc = await transaction.get(complementoRef);
        if (!complementoDoc.exists()) {
            throw new Error("El artículo de complemento seleccionado no existe.");
        }
        const complementoData = complementoDoc.data() as Complemento;
        const newStock = complementoData.cantidad + data.cantidad;

        const updates: any = cleanUndefined({
            cantidad: newStock,
            ultimaActualizacion: Timestamp.now()
        });
        if (data.costoUnitario !== undefined) updates.costoUnitario = data.costoUnitario;

        transaction.update(complementoRef, updates);

        const logRef = doc(HistorialMovimientosAlmacenCollection);
        const logData: Partial<HistorialMovimientoAlmacen> = cleanUndefined({
            id: logRef.id,
            fecha: data.fecha,
            itemId: data.complementoId,
            itemLabel: complementoData.nombre,
            categoria: 'complemento',
            tipoMovimiento: 'Ingreso por Compra',
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario || complementoData.costoUnitario,
            userId: user.id,
            userName: user.name,
            notas: data.notas || null,
        });

        transaction.set(logRef, logData);
    });
}

// --- Public Report Access ---
export async function updateOtPublicToken(otId: string, token: string): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    await updateDoc(otRef, {
        publicToken: token
    });
}

// --- Critical Material Audit Module ---
export async function getMaterialAuditReport(): Promise<{ otId: string; cliente: string; equipo: string; tieneAlambre: boolean; tieneAislante: boolean }[]> {
    await waitForAuth();

    // 1. Fetch tasks of interest for OTs starting with 26-
    const tasksQuery = query(TasksCollection, where('otId', '>=', '26-'));
    const tasksSnap = await getDocs(tasksQuery);
    const tasksList = tasksSnap.docs.map(doc => doc.data() as CurrentTaskInfo);

    // Identify OTs containing 'bobinado' or 'cortado_aislado' task type
    const targetOtIds = new Set(
        tasksList
            .filter(t => t.details?.task === 'bobinado' || t.details?.task === 'cortado_aislado')
            .map(t => t.otId)
    );

    if (targetOtIds.size === 0) return [];

    // 2. Fetch OTs where ID starts with "26-" or greater
    const otsQuery = query(OTsCollection, where('id', '>=', '26-'));
    const otsSnap = await getDocs(otsQuery);
    const otsList = otsSnap.docs.map(doc => doc.data() as OT);

    // Filter target OTs: not cleared, and has bobinado/cortado task
    const targetOts = otsList.filter(ot => 
        targetOtIds.has(ot.id) && !ot.auditCleared
    );

    if (targetOts.length === 0) return [];

    // 3. Fetch warehouse consumption movements for 26- and future years
    const movementsQuery = query(
        HistorialMovimientosAlmacenCollection,
        where('tipoMovimiento', '==', 'Salida por Consumo'),
        where('otInfo.id', '>=', '26-')
    );
    const movementsSnap = await getDocs(movementsQuery);
    const movements = movementsSnap.docs.map(doc => doc.data() as HistorialMovimientoAlmacen);

    // 4. Map target OTs to audit report structure and filter out fully regularized items
    return targetOts.map(ot => {
        const otMovements = movements.filter(m => m.otInfo?.id === ot.id);
        const tieneAlambre = otMovements.some(m => m.categoria === 'alambre');
        const tieneAislante = otMovements.some(m => m.categoria === 'aislante');
        
        return {
            otId: ot.id,
            cliente: ot.cliente || 'Desconocido',
            equipo: ot.workType === 'external_service' 
                ? (ot.serviceDescription || 'Servicio Externo') 
                : `${ot.type || 'S/E'} - ${ot.marca || 'S/M'} - ${ot.power || 'S/P'} - ${ot.rpm || 'S/R'}`,
            tieneAlambre,
            tieneAislante
        };
    }).filter(item => !item.tieneAlambre || !item.tieneAislante);
}

export async function clearOtAudit(otId: string): Promise<void> {
    await waitForAuth();
    const otRef = doc(OTsCollection, otId);
    await updateDoc(otRef, {
        auditCleared: true
    });
}

