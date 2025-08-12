// src/app/dashboard/tasks/current/page.tsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import type { TaskStatus } from '@/components/task-tracker';
import type { OT, Priority } from '../../ots/page';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertCircle, Timer, Loader2, CheckCircle, ClipboardList, AlertTriangle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Badge } from '@/components/ui/badge';
import { formatHoursAndMinutes } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';
import { getCurrentTaskForUser, updateTask, completeTask, updateOtAndTasks, getOts, createAuthorizationRequest, logDailyActivity, finishCollaborativeTask } from '@/lib/firestore';
import { onSnapshot, doc, collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Specification } from '@/components/client-form';
import { useAppSettings } from '../../layout'; // Importar el hook
import { toZonedTime, format as formatTz } from 'date-fns-tz';


interface LoggedInUser {
    id: string;
    name: string;
    role: string;
}

export interface OTDetails extends OT {
  task: string;
  clientSpecifications?: Specification[];
}

export type CompletedTaskStatus = 'Finalizada' | 'Transferida' | 'Recibida';

export interface CurrentTaskInfo {
  otId: string;
  details: OTDetails;
  suggestedTime: number | null; // in hours
  userId: string;
  status: TaskStatus;
  taskName?: string; // Added for internal tasks
  
  // New timestamp-based fields
  startTime: number; // The very first time the task was started
  lastStartTime: number | null; // Timestamp of the last resume action
  accumulatedTime: number; // Total time in seconds accrued during 'En Proceso' states
  accumulatedPauseTime: number; // Total time in seconds accrued during 'Pausada' state
  lastPauseStartTime: number | null; // Timestamp of the last pause action

  uniqueId: string; 
  requestTime?: number; 
  completionStatus?: CompletedTaskStatus;
  transferId?: string;
  transferInfo?: {
    fromUserId?: string;
    toUserId?: string;
  }
  elapsedTime?: number; 
  originalSuggestedTime?: number | null; 
  notes?: string;
  varnishBatchOtIds?: string[];
  collaborationInfo?: {
      isCollaborator?: boolean;
      leaderTaskId?: string;
      status?: 'pending' | 'active' | 'rejected';
      collaborators?: { userId: string; taskId: string; status?: string }[];
  };

  // Sync fields
  lastHeartbeat?: number;
  activeTabId?: string;
}

export interface CompletedTask extends CurrentTaskInfo {
    actualTime: number; // in seconds
    date: string;
    userId: string;
    taskName: string;
    completionTimestamp: number;
}

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

const HEARTBEAT_INTERVAL = 15000; // 15 seconds
const HEARTBEAT_THRESHOLD = 30000; // 30 seconds
const TIME_ZONE = 'America/Argentina/Buenos_Aires';


export default function CurrentTaskPage() {
    const [currentTaskInfo, setCurrentTaskInfo] = useState<CurrentTaskInfo | null>(null);
    const { user: currentUser, tabId } = useTabSession();
    const { toast } = useToast();
    const router = useRouter();
    const [rejectionCountdown, setRejectionCountdown] = useState<number | null>(null);
    const [suspensionCountdown, setSuspensionCountdown] = useState<number | null>(null);
    const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const prevStatusRef = useRef<TaskStatus | undefined>();
    const [isLoading, setIsLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const [isSyncPaused, setIsSyncPaused] = useState(false);
    const appSettings = useAppSettings(); // Obtener configuración global

    const calculateElapsedTime = useCallback(() => {
        if (!currentTaskInfo) return 0;
        const { accumulatedTime = 0, lastStartTime, status } = currentTaskInfo;
        if (status !== 'En Proceso' || !lastStartTime) {
            return accumulatedTime;
        }
        const now = Date.now();
        const activeDuration = Math.floor((now - lastStartTime) / 1000);
        return accumulatedTime + activeDuration;
    }, [currentTaskInfo]);

    useEffect(() => {
        if (currentTaskInfo?.status === 'En Proceso') {
            setCurrentTime(calculateElapsedTime()); // Set initial time immediately
            intervalRef.current = setInterval(() => setCurrentTime(calculateElapsedTime()), 1000);
        } else if (currentTaskInfo) {
            setCurrentTime(currentTaskInfo.accumulatedTime || 0);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [currentTaskInfo, calculateElapsedTime]);


    useEffect(() => {
        if (currentTaskInfo) {
            prevStatusRef.current = currentTaskInfo.status;
        }
    }, [currentTaskInfo]);


    useEffect(() => {
        if (!currentUser?.id || !tabId) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const q = query(collection(db, 'tasks'), where("userId", "==", currentUser.id), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            setIsLoading(false);
            if (querySnapshot.empty) {
                if (prevStatusRef.current === 'Esperando Autorización') {
                    toast({ 
                        title: (
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-5 w-5 text-green-600" />
                              <span className="font-semibold">Solicitud Aprobada</span>
                            </div>
                        ), 
                        description: "Su tarea ha sido suspendida por el coordinador." });
                }
                setCurrentTaskInfo(null);
                return;
            }

            const taskFromDb = querySnapshot.docs[0].data() as CurrentTaskInfo;
            
            // Heartbeat takeover logic
            const isDifferentTab = taskFromDb.activeTabId && taskFromDb.activeTabId !== tabId;
            const isStale = !taskFromDb.lastHeartbeat || (Date.now() - taskFromDb.lastHeartbeat > HEARTBEAT_THRESHOLD);

            if (isDifferentTab && isStale) {
                // This tab takes over the task
                updateTask(taskFromDb.uniqueId, { activeTabId: tabId, lastHeartbeat: Date.now() });
                setIsSyncPaused(false);
            } else if (isDifferentTab && !isStale) {
                setIsSyncPaused(true);
            } else {
                setIsSyncPaused(false);
            }
            
            if (taskFromDb.details.task === VARNISH_SESSION_TASK_ID) {
                router.replace('/dashboard/tasks/current/varnish-session');
                return;
            }

            if (prevStatusRef.current === 'Esperando Autorización' && taskFromDb.status !== 'Esperando Autorización') {
                 // The request was processed (rejected). Store the task and start the countdown.
                setCurrentTaskInfo(taskFromDb);
                setRejectionCountdown(10);
            } else {
                 // Normal update
                setCurrentTaskInfo(taskFromDb);
            }
        }, (error) => {
            console.error("Error listening to task updates:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser?.id, tabId, router]);
    
    // Heartbeat effect
    useEffect(() => {
        let heartbeatInterval: NodeJS.Timeout | null = null;
        if (currentTaskInfo?.status === 'En Proceso' && tabId && currentTaskInfo.activeTabId === tabId) {
            heartbeatInterval = setInterval(() => {
                updateTask(currentTaskInfo.uniqueId, { lastHeartbeat: Date.now() });
            }, HEARTBEAT_INTERVAL);
        }
        return () => {
            if (heartbeatInterval) clearInterval(heartbeatInterval);
        };
    }, [currentTaskInfo, tabId]);

    const handleResume = useCallback(async (fromLunch = false) => {
        if (!currentUser || !currentTaskInfo) return;

        if (fromLunch && currentTaskInfo.status === 'En Almuerzo' && currentTaskInfo.lastStartTime) {
            const lunchDuration = Math.min(3600, Math.floor((Date.now() - currentTaskInfo.lastStartTime) / 1000));
             logDailyActivity({
                userId: currentUser.id,
                date: new Date().toISOString().split('T')[0],
                duration: lunchDuration,
                timestamp: Date.now(),
                type: 'lunch'
            });
         }
        const updates = {
            status: 'En Proceso' as TaskStatus,
            lastStartTime: Date.now(),
        };
        await updateTask(currentTaskInfo.uniqueId, updates);
        // Let onSnapshot handle the state update
   }, [currentUser, currentTaskInfo]);

    useEffect(() => {
        if (rejectionCountdown !== null && rejectionCountdown > 0) {
            countdownIntervalRef.current = setInterval(() => {
                setRejectionCountdown(prev => (prev !== null ? prev - 1 : null));
            }, 1000);
        } else if (rejectionCountdown === 0) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setRejectionCountdown(null);
            handleResume();
        }

        return () => {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        };
    }, [rejectionCountdown, handleResume]);
    
    const updateCurrentTaskStatus = (updatedTask: CurrentTaskInfo) => {
        if (currentUser && currentTaskInfo) {
          setCurrentTaskInfo(updatedTask);
          updateTask(updatedTask.uniqueId, updatedTask);
        }
    };

    const handleTaskAction = async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!currentTaskInfo || !currentUser) return;
    
        const operativeTime = calculateElapsedTime();
        let newStatus: TaskStatus = currentTaskInfo.status;
        let updates: Partial<CurrentTaskInfo> = {};
    
        const historyRef = collection(db, 'tasks', currentTaskInfo.uniqueId, 'history');

        switch (action) {
            case 'pause':
                newStatus = 'Pausada';
                updates.accumulatedTime = operativeTime;
                updates.lastStartTime = null;
                updates.lastPauseStartTime = Date.now();
                if (currentTaskInfo.lastStartTime) {
                    await addDoc(historyRef, { type: 'session', startTime: currentTaskInfo.lastStartTime, endTime: updates.lastPauseStartTime, duration: Math.floor((updates.lastPauseStartTime - currentTaskInfo.lastStartTime) / 1000) });
                }
                break;
            case 'resume':
                newStatus = 'En Proceso';
                if (currentTaskInfo.lastPauseStartTime) {
                    const pauseDuration = Math.floor((Date.now() - currentTaskInfo.lastPauseStartTime) / 1000);
                    updates.accumulatedPauseTime = (currentTaskInfo.accumulatedPauseTime || 0) + pauseDuration;
                     logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], duration: pauseDuration, timestamp: Date.now(), type: 'pause', reason: payload.reason });
                }
                updates.lastStartTime = Date.now();
                updates.lastPauseStartTime = null;
                break;
            case 'lunch':
                newStatus = 'En Almuerzo';
                updates.accumulatedTime = operativeTime;
                updates.lastStartTime = Date.now(); // Special start time for lunch itself
                updates.lastPauseStartTime = null;
                 if (currentTaskInfo.lastStartTime) {
                    await addDoc(historyRef, { type: 'session', startTime: currentTaskInfo.lastStartTime, endTime: updates.lastStartTime, duration: Math.floor((updates.lastStartTime - currentTaskInfo.lastStartTime) / 1000) });
                }
                break;
            case 'finish':
                await handleFinishTask(operativeTime, payload.notes);
                return; // Return early as it navigates away
            case 'suspend':
                 if (payload.reason === 'final de jornada') {
                    await logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], timestamp: Date.now(), type: 'end_workday' });
                }
                newStatus = 'Suspendida';
                const suspensionTimestamp = Date.now();
                updates = { status: newStatus, suspensionReason: payload.reason, elapsedTime: operativeTime, accumulatedTime: operativeTime, lastStartTime: null, suspensionTimestamp: suspensionTimestamp };
                 if (currentTaskInfo.lastStartTime) {
                    await addDoc(historyRef, { type: 'session', startTime: currentTaskInfo.lastStartTime, endTime: suspensionTimestamp, duration: Math.floor((suspensionTimestamp - currentTaskInfo.lastStartTime) / 1000) });
                }
                break;
            case 'request_suspend':
                newStatus = 'Esperando Autorización';
                const requestTime = Date.now();
                updates = { status: newStatus, accumulatedTime: operativeTime, lastStartTime: null, requestTime };
                if (currentTaskInfo.lastStartTime) {
                    await addDoc(historyRef, { type: 'session', startTime: currentTaskInfo.lastStartTime, endTime: requestTime, duration: Math.floor((requestTime - currentTaskInfo.lastStartTime) / 1000) });
                }
                await createAuthorizationRequest({ ...currentTaskInfo, ...updates, elapsedTime: operativeTime, taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A', uniqueId: currentTaskInfo.uniqueId, requestTime, suspensionReason: payload.reason });
                toast({ title: "Solicitud Enviada", description: "Se ha enviado la solicitud de suspensión al coordinador." });
                break;
        }
    
        const updatedTask: CurrentTaskInfo = {
            ...currentTaskInfo,
            ...updates
        };
        
        await updateTask(currentTaskInfo.uniqueId, { 
            status: newStatus, 
            ...updates 
        });

        if (action === 'suspend') {
             toast({ title: "Tarea Suspendida", description: "La tarea ha sido movida a la lista de tareas suspendidas." });
        }
    };


    const handleFinishTask = async (finalTime: number, notes: string) => {
        if (!currentTaskInfo || !currentUser) return;
        
        if (currentTaskInfo.lastStartTime) {
            const historyRef = collection(db, 'tasks', currentTaskInfo.uniqueId, 'history');
            await addDoc(historyRef, { type: 'session', startTime: currentTaskInfo.lastStartTime, endTime: Date.now(), duration: Math.floor((Date.now() - currentTaskInfo.lastStartTime) / 1000) });
        }

        // Check if this is a leader of a collaboration
        const isLeader = !currentTaskInfo.collaborationInfo?.isCollaborator && currentTaskInfo.collaborationInfo?.collaborators;
        if (isLeader) {
            await finishCollaborativeTask(currentTaskInfo, notes);
        } else {
            const newCompletedTask: CompletedTask = {
                ...currentTaskInfo,
                status: 'Finalizada',
                actualTime: finalTime,
                date: new Date().toLocaleDateString('es-AR'),
                userId: currentUser.id,
                taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
                completionStatus: currentTaskInfo.completionStatus || 'Finalizada',
                completionTimestamp: Date.now(),
                notes,
            };
            
            await completeTask(newCompletedTask);
        }
        
        // Check if all tasks for the OT are completed
        const allOts = await getOts();
        const ot = allOts.find(o => o.id === currentTaskInfo.otId);
        
        if (ot && ot.tasks) {
            const q = query(collection(db, 'tasks'), where("otId", "==", ot.id), where("status", "==", "Finalizada"));
            const completedTasksSnapshot = await getDocs(q);
            if (completedTasksSnapshot.docs.length >= ot.tasks.length) {
                await updateOtAndTasks(ot, { ...ot, status: 'Finalizado' }, []); // We pass empty ideal times as it won't be used for this kind of update
            }
        }
        
        setCurrentTaskInfo(null);
    };

    // --- Automatic Suspension Logic ---
    const handleAutomaticSuspension = useCallback(async () => {
        if (!currentTaskInfo || !currentUser) return;
    
        const todayStr = new Date().toISOString().split('T')[0];
        const sessionKey = `autoSuspensionDone_${todayStr}_${currentUser.id}`;
        sessionStorage.setItem(sessionKey, 'true');
    
        const { status, otId, details } = currentTaskInfo;
        const isInternalTask = otId === 'TAREA-INTERNA';
        const isExternalService = details.workType === 'external_service';
        const reason = 'final de jornada automático';
    
        if (status === 'En Proceso' && !isExternalService) {
            setSuspensionCountdown(10);
        } else if (status === 'Pausada') {
            if (currentTaskInfo.lastPauseStartTime) {
                const pauseDuration = Math.floor((Date.now() - currentTaskInfo.lastPauseStartTime) / 1000);
                await logDailyActivity({ 
                    userId: currentUser.id, 
                    date: todayStr, 
                    duration: pauseDuration, 
                    timestamp: Date.now(), 
                    type: 'pause', 
                    reason: reason 
                });
            }
            if (isInternalTask) {
                handleTaskAction('finish', { notes: 'Finalizada automáticamente por fin de jornada.' });
            } else {
                handleTaskAction('suspend', { reason });
            }
        }
    }, [currentTaskInfo, currentUser, handleTaskAction]);
    
    
    useEffect(() => {
        if (!appSettings) return;
    
        const suspensionTime = appSettings.horaDeSuspensionAutomatica;
        if (!/^\d{2}:\d{2}$/.test(suspensionTime)) return;
    
        const checkTimeInterval = setInterval(() => {
            if (!currentTaskInfo || !currentUser) {
                return;
            }
    
            const todayStr = new Date().toISOString().split('T')[0];
            const sessionKey = `autoSuspensionDone_${todayStr}_${currentUser.id}`;
            const hasBeenSuspendedToday = sessionStorage.getItem(sessionKey);
    
            if (hasBeenSuspendedToday) {
                return;
            }
            
            const now = toZonedTime(new Date(), TIME_ZONE);
            const currentFormattedTime = formatTz(now, 'HH:mm', { timeZone: TIME_ZONE });
    
            if (currentFormattedTime >= suspensionTime) {
                // The crucial check to only trigger if the countdown isn't already running
                // and the task is in a valid state for auto-suspension.
                if (suspensionCountdown === null && ['En Proceso', 'Pausada'].includes(currentTaskInfo.status)) {
                    handleAutomaticSuspension();
                }
            }
        }, 5000);
    
        return () => clearInterval(checkTimeInterval);
    }, [appSettings, currentTaskInfo, currentUser, handleAutomaticSuspension, suspensionCountdown]);
    
    
    useEffect(() => {
        if (suspensionCountdown === null) return;
    
        if (suspensionCountdown > 0) {
            countdownIntervalRef.current = setTimeout(() => {
                setSuspensionCountdown(prev => (prev !== null ? prev - 1 : null));
            }, 1000);
        } else if (suspensionCountdown === 0) {
            if (currentTaskInfo) {
                const isInternalTask = currentTaskInfo.otId === 'TAREA-INTERNA';
                if (isInternalTask) {
                    handleTaskAction('finish', { notes: 'Finalizada automáticamente por fin de jornada.' });
                } else {
                    handleTaskAction('suspend', { reason: 'final de jornada automático' });
                }
            }
            setSuspensionCountdown(null);
        }
    
        return () => {
            if (countdownIntervalRef.current) clearTimeout(countdownIntervalRef.current);
        };
    }, [suspensionCountdown, currentTaskInfo, handleTaskAction]);


    const getDisplayRpm = (details: Partial<OTDetails>) => {
        if (details.rpm === 'Otras' && details.customRpm) {
          return `${details.customRpm} RPM`;
        }
        return details.rpm ? `${details.rpm} RPM` : '';
    }

    const selectedTaskLabel = currentTaskInfo?.taskName || availableTasks.find(t => t.id === currentTaskInfo?.details.task)?.label || '';

    const fromUserName = currentTaskInfo?.transferInfo?.fromUserId 
        ? userDatabase.users.find(u => u.id === currentTaskInfo.transferInfo.fromUserId)?.name || 'N/A'
        : 'N/A';

    const relevantSpecifications = currentTaskInfo?.details.clientSpecifications?.filter(spec => 
        spec.tasks.includes(currentTaskInfo.details.task)
    );
    
    if (isLoading) {
       return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <h1 className="text-2xl font-bold mt-4">Cargando tu tarea...</h1>
                <p className="text-muted-foreground">
                    Un momento por favor.
                </p>
            </div>
        )
    }

     if (rejectionCountdown !== null) {
        return (
            <div className="relative h-full flex items-center justify-center">
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10" />
                 <Card className="z-20 w-full max-w-md text-center border-destructive">
                    <CardHeader>
                        <AlertCircle className="mx-auto h-16 w-16 text-destructive" />
                        <CardTitle className="text-destructive">Solicitud Rechazada</CardTitle>
                        <CardDescription>
                            Su solicitud de suspensión ha sido rechazada por el coordinador.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">La tarea se reanudará automáticamente en:</p>
                        <div className="text-6xl font-bold font-mono text-destructive my-4">
                            {rejectionCountdown}
                        </div>
                        <Timer className="mx-auto h-8 w-8 animate-spin" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isSyncPaused) {
        return (
            <div className="flex items-center justify-center h-full">
                <Card className="border-yellow-500 bg-yellow-50 max-w-lg">
                    <CardHeader className="text-center">
                        <AlertTriangle className="mx-auto h-12 w-12 text-yellow-600" />
                        <CardTitle className="text-yellow-800">Tarea abierta en otra pestaña</CardTitle>
                        <CardContent className="text-yellow-700 pt-4">
                            Esta tarea se está gestionando en otra pestaña o ventana para evitar conflictos. Cierre la otra pestaña para continuar aquí.
                        </CardContent>
                    </CardHeader>
                </Card>
            </div>
        );
    }
    
    if (!currentTaskInfo) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <h1 className="text-2xl font-bold mb-2">No hay tareas en curso</h1>
                <p className="text-muted-foreground mb-4">
                    Cuando inicies una tarea, aparecerá aquí para que puedas seguir su progreso.
                </p>
                 <div className="flex gap-4">
                    <Button asChild>
                        <Link href="/dashboard/tasks">Iniciar una Nueva Tarea</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/dashboard/tasks/assigned">Ver Tareas Asignadas</Link>
                    </Button>
                </div>
            </div>
        )
    }
    
    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tarea en Curso</h1>
                <p className="text-muted-foreground">
                    Actualmente trabajando en {selectedTaskLabel}.
                </p>
            </div>
            <Card className='mb-4'>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Detalles de la OT: {currentTaskInfo.otId} - {currentTaskInfo.details.cliente}</CardTitle>
                            <CardDescription>{currentTaskInfo.details.power} / {getDisplayRpm(currentTaskInfo.details)} / {currentTaskInfo.details.tension}</CardDescription>
                             {currentTaskInfo.completionStatus === 'Recibida' && currentTaskInfo.elapsedTime && (
                                <p className="text-sm text-blue-600 mt-2">
                                    (-{formatHoursAndMinutes(currentTaskInfo.elapsedTime / 3600)} de {fromUserName})
                                </p>
                            )}
                        </div>
                        <Badge className={getPriorityColor(currentTaskInfo.details.prioridad)}>{currentTaskInfo.details.prioridad || 'Normal'}</Badge>
                    </div>
                </CardHeader>
            </Card>
            
            {relevantSpecifications && relevantSpecifications.length > 0 && (
                <Alert variant="destructive" className="border-orange-500 text-orange-800 [&>svg]:text-orange-600 bg-orange-50">
                    <ClipboardList className="h-4 w-4" />
                    <AlertTitle className="font-bold">¡Atención! Condiciones Especiales del Cliente</AlertTitle>
                    <AlertDescription>
                        <ul className="list-disc list-inside mt-1">
                            {relevantSpecifications.map((spec, index) => (
                                <li key={index}>{spec.description}</li>
                            ))}
                        </ul>
                    </AlertDescription>
                </Alert>
            )}

            <TaskTracker
                key={currentTaskInfo.uniqueId}
                taskInfo={currentTaskInfo}
                taskName={selectedTaskLabel}
                suggestedTime={currentTaskInfo.suggestedTime}
                onAction={handleTaskAction}
                currentTime={currentTime}
                suspensionCountdown={suspensionCountdown}
            />
        </div>
    );
}
