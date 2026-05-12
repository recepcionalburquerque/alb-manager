// src/app/dashboard/totem/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback, useRef, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, LogOut, Clock, User as UserIcon, ArrowLeft, Play, PauseCircle, CheckCircle, Search, X, AlertTriangle, PlusCircle, Wrench, Edit, Timer, AlertCircle, ChevronDown, ChevronsUpDown, ClipboardList } from 'lucide-react';
import { db, auth } from '@/lib/firebase';
import { collection, query, onSnapshot, where, getDocs, doc, updateDoc, setDoc, addDoc, deleteField, writeBatch, Timestamp } from 'firebase/firestore';
import { userDatabase } from '@/lib/mock-data';
import { LiveTaskTimer } from '@/components/live-task-timer';
import { PriorityIcon } from '@/components/priority-icon';
import { TaskTracker } from '@/components/task-tracker';
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { cn, formatHoursAndMinutes, calculateEffectiveTime, toMillis } from '@/lib/utils';
import { useTabSession } from '@/hooks/use-tab-session';
import { 
    updateTask, 
    reEvaluateOtStatus, 
    startActivity, 
    endActivity, 
    finishCollaborativeTask, 
    completeTask, 
    recordWorkSession,
    createAuthorizationRequest, 
    getCurrentTaskForUser,
    startTask,
    onUserMetadataChange
} from '@/lib/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { FuelCanIcon } from '@/components/icons/fuel-can-icon';
import { useAppSettings } from '@/hooks/use-app-settings';
import { toZonedTime, format as formatTz } from 'date-fns-tz';
import type { CurrentTaskInfo, OT, User, TaskStatus, CompletedTask } from '@/lib/types';
import Link from 'next/link';

const INACTIVITY_TIMEOUT = 60000; // 60 seconds
const HEARTBEAT_THRESHOLD = 30000;
const LUNCH_DURATION_MS = 3600000; // 1 hour
const LUNCH_MARGIN_MS = 120000; // 2 minutes margin
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const getStatusColor = (status: string, otId?: string) => {
    // Si es una tarea interna en proceso, usamos violeta
    if (otId === 'TAREA-INTERNA' && status === 'En Proceso') return "bg-purple-600 text-white hover:bg-purple-600";

    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Pausada': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'En Almuerzo': return "bg-yellow-400 text-black hover:bg-yellow-400";
        case 'Suspendida': return "bg-gray-500 text-white hover:bg-gray-500"; // Cambiado de violeta a gris
        case 'Esperando Autorización': return "bg-yellow-600 text-white hover:bg-yellow-600";
        default: return "bg-gray-400";
    }
};

const getPriorityColor = (priority?: 'Normal' | 'Alto' | 'Urgente') => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string,
    isVarnishSession: boolean;
    displayTaskName: string;
    cliente: string;
    priority?: 'Normal' | 'Alto' | 'Urgente';
    isVarnish: boolean;
};

type CollaborationGroup = {
    isGroup: true;
    leader: AggregatedTask;
    collaborators: AggregatedTask[];
    groupId: string; // Unique ID for the group, e.g., leader's task ID
};

type DisplayItem = AggregatedTask | CollaborationGroup;


export default function TotemKioskPage() {
    const { logout, tabId } = useTabSession();
    const { toast } = useToast();
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [ots, setOts] = useState<OT[]>([]);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [isLoading, setIsLoading] = useState(true);
    
    const [actingAsUser, setActingAsUser] = useState<User | null>(null);
    const [isConfirmingIdentity, setIsConfirmingIdentity] = useState<User | null>(null);
    const [lastActivity, setLastActivity] = useState(Date.now());
    const [totemView, setTotemView] = useState<'wall' | 'console' | 'entry'>('wall');
    const [isProcessing, setIsProcessing] = useState(false);

    const [userTasks, setUserTasks] = useState<CurrentTaskInfo[]>([]);
    const [currentTime, setCurrentTime] = useState(0);
    const [suggestedTime, setSuggestedTime] = useState<number | null>(null);
    const [isSyncPaused, setIsSyncPaused] = useState(false);
    const [rejectionCountdown, setRejectionCountdown] = useState<number | null>(null);
    const prevStatusRef = useRef<TaskStatus | undefined>();
    const appSettings = useAppSettings();
    const [isPending, startTransition] = useTransition();

    // Referencias para el Guardian (evita depender del estado liveTasks para el intervalo)
    const liveTasksRef = useRef<CurrentTaskInfo[]>([]);
    useEffect(() => { liveTasksRef.current = liveTasks; }, [liveTasks]);

    const activeTask = useMemo(() => userTasks.find(t => ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"].includes(t.status)), [userTasks]);
    const suspendedTasks = useMemo(() => userTasks.filter(t => t.status === 'Suspendida'), [userTasks]);
    const assignedTasks = useMemo(() => userTasks.filter(t => t.status === 'Pendiente' && !t.collaborationInfo?.isCollaborator), [userTasks]);

    const [otSearchQuery, setOtSearchQuery] = useState('');
    const [foundOt, setFoundOt] = useState<OT | null>(null);
    const [pendingTasksForOt, setPendingTasksForOt] = useState<CurrentTaskInfo[]>([]);
    const [selectedEntryTaskId, setSelectedEntryTaskId] = useState('');

    const operators = useMemo(() => {
        return userDatabase.users.filter(u => u.role === 'Operario');
    }, []);

    // Global Listeners
    useEffect(() => {
        const tasksQuery = query(
            collection(db, 'tasks'), 
            where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"])
        );

        const tasksUnsub = onSnapshot(tasksQuery, (snapshot) => {
            setLiveTasks(snapshot.docs.map(doc => doc.data() as CurrentTaskInfo));
            setIsLoading(false);
        });

        const otsUnsub = onSnapshot(collection(db, 'ots'), (snapshot) => {
            setOts(snapshot.docs.map(doc => doc.data() as OT));
        });

        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });

        return () => {
            tasksUnsub();
            otsUnsub();
            metadataUnsub();
        };
    }, []);

    // GUARDIAN: Vigilancia de almuerzos
    useEffect(() => {
        const guardianInterval = setInterval(() => {
            const now = Date.now();
            // Usamos la referencia para evitar recrear el intervalo si liveTasks cambia
            liveTasksRef.current.forEach(async (task) => {
                if (task.status === 'En Almuerzo' && task.lastStartTime) {
                    const startTimeMillis = toMillis(task.lastStartTime);
                    if (startTimeMillis === 0) return; // Protección contra datos corruptos

                    const elapsed = now - startTimeMillis;
                    
                    // Solo actuar si realmente pasó 1 hora + margen de seguridad
                    // El margen evita que diferencias mínimas de reloj entre dispositivos expulsen al operario
                    if (elapsed >= (LUNCH_DURATION_MS + LUNCH_MARGIN_MS)) {
                        try {
                            if (task.activeLunchId) {
                                // Cerramos con la hora real 'now' del sistema para que el historial sea honesto
                                await endActivity(task.activeLunchId, now);
                            }
                            await updateTask(task.uniqueId, {
                                status: 'En Proceso',
                                lastStartTime: now, // Reanudamos desde ahora
                                activeLunchId: null
                            });
                        } catch (e) {
                            console.error("Guardian failed to end lunch:", e);
                        }
                    }
                }
            });
        }, 10000);

        return () => clearInterval(guardianInterval);
    }, []);

    // Automatic Suspension at end of workday
    const handleAutomaticSuspension = useCallback(async (taskToSuspend: CurrentTaskInfo, userToSuspend: User) => {
        if (!taskToSuspend || !userToSuspend || taskToSuspend.details.task === VARNISH_SESSION_TASK_ID) return;
    
        const todayStr = new Date().toISOString().split('T')[0];
        const sessionKey = `autoSuspensionDone_${todayStr}_${userToSuspend.id}`;
        sessionStorage.setItem(sessionKey, 'true');
    
        const isExternalService = taskToSuspend.details.workType === 'external_service';
        if (isExternalService) return;

        const reason = 'final de jornada automático';
        const operativeTime = calculateEffectiveTime(taskToSuspend);
        const historyRef = collection(db, 'tasks', taskToSuspend.uniqueId, 'history');
        const now = Date.now();

        if (taskToSuspend.status === 'En Proceso') {
            await recordWorkSession({
                userId: userToSuspend.id,
                taskId: taskToSuspend.uniqueId,
                otId: taskToSuspend.otId,
                otCliente: taskToSuspend.details?.cliente || 'N/A',
                otEquipo: `${taskToSuspend.details?.type || ''} ${taskToSuspend.details?.power || ''} ${taskToSuspend.details?.rpm || ''} RPM`.trim() || 'N/A',
                taskName: taskToSuspend.taskName || 'N/A',
                startTime: taskToSuspend.lastStartTime!,
                endTime: now,
                duration: Math.floor((now - toMillis(taskToSuspend.lastStartTime!)) / 1000)
            });
            await updateTask(taskToSuspend.uniqueId, {
                status: 'Suspendida',
                suspensionReason: reason,
                accumulatedTime: operativeTime,
                lastStartTime: null,
                suspensionTimestamp: now
            });
        } else if (taskToSuspend.status === 'Pausada') {
            if (taskToSuspend.activePauseId) {
                await endActivity(taskToSuspend.activePauseId, now, reason);
            }
            await updateTask(taskToSuspend.uniqueId, {
                status: 'Suspendida',
                suspensionReason: reason,
                accumulatedTime: operativeTime,
                lastStartTime: null,
                suspensionTimestamp: now
            });
        }
    }, []);

    useEffect(() => {
        if (!appSettings || !actingAsUser || !activeTask) return;
    
        const suspensionTime = appSettings.horaDeSuspensionAutomatica;
        if (!/^\d{2}:\d{2}$/.test(suspensionTime)) return;
    
        const checkTimeAndAct = () => {
            const todayStr = new Date().toISOString().split('T')[0];
            const sessionKey = `autoSuspensionDone_${todayStr}_${actingAsUser.id}`;
            if (sessionStorage.getItem(sessionKey)) return;

            const now = toZonedTime(new Date(), TIME_ZONE);
            const currentFormattedTime = formatTz(now, 'HH:mm', { timeZone: TIME_ZONE });
    
            if (currentFormattedTime >= suspensionTime) {
                handleAutomaticSuspension(activeTask, actingAsUser);
            }
        };

        checkTimeAndAct();
        const checkInterval = setInterval(checkTimeAndAct, 10000);
        return () => clearInterval(checkInterval);
    }, [appSettings, activeTask, actingAsUser, handleAutomaticSuspension]);


    // Search logic for Manual Entry
    useEffect(() => {
        const queryStr = otSearchQuery.trim().toUpperCase();
        if (queryStr.length < 2) {
            setFoundOt(null);
            setPendingTasksForOt([]);
            return;
        }

        const results = ots.filter(ot => 
            ot.id.toUpperCase().includes(queryStr) || 
            (ot.cliente && ot.cliente.toUpperCase().includes(queryStr))
        );

        if (results.length === 1) {
            setFoundOt(results[0]);
        } else {
            setFoundOt(null);
            setPendingTasksForOt([]);
        }
    }, [otSearchQuery, ots]);

    useEffect(() => {
        if (!foundOt) return;

        const q = query(
            collection(db, 'tasks'),
            where('otId', '==', foundOt.id),
            where('status', '==', 'Pendiente')
        );

        const unsub = onSnapshot(q, (snapshot) => {
            setPendingTasksForOt(snapshot.docs.map(doc => doc.data() as CurrentTaskInfo));
        });

        return () => unsub();
    }, [foundOt]);

    const updateLocalTimer = useCallback(() => {
        if (activeTask) {
            setCurrentTime(calculateEffectiveTime(activeTask));
        }
    }, [activeTask]);

    useEffect(() => {
        if (activeTask) {
            updateLocalTimer();
            if (activeTask.status === 'En Proceso') {
                const interval = setInterval(updateLocalTimer, 1000);
                return () => clearInterval(interval);
            }
        }
    }, [activeTask, updateLocalTimer]);

    useEffect(() => {
        if (!actingAsUser) {
            setUserTasks([]);
            setIsSyncPaused(false);
            setRejectionCountdown(null);
            setCurrentTime(0);
            return;
        }

        const q = query(collection(db, 'tasks'), where('userId', '==', actingAsUser.id));
        const unsub = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
            setUserTasks(tasks);

            const currentActive = tasks.find(t => ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"].includes(t.status));
            
            if (currentActive) {
                const isDifferentTab = currentActive.activeTabId && currentActive.activeTabId !== tabId;
                const isStale = !currentActive.lastHeartbeat || (Date.now() - currentActive.lastHeartbeat > HEARTBEAT_THRESHOLD);

                if (isDifferentTab && isStale) {
                    updateTask(currentActive.uniqueId, { activeTabId: tabId, lastHeartbeat: Date.now() });
                    setIsSyncPaused(false);
                } else if (isDifferentTab && !isStale) {
                    setIsSyncPaused(true);
                } else {
                    setIsSyncPaused(false);
                }

                if (currentActive.status === 'En Proceso' && !currentActive.lastStartTime && prevStatusRef.current === 'Esperando Autorización') {
                    if (rejectionCountdown === null) setRejectionCountdown(10);
                }

                // Actualizar tiempo sugerido con lógica híbrida para el Tótem
                if (currentActive.details) {
                    import('@/lib/firestore').then(m => {
                        m.getTaskIdealTime(currentActive.details as any, currentActive.details.task).then(res => {
                            setSuggestedTime(res.time);
                        });
                    });
                }

                prevStatusRef.current = currentActive.status;
            } else {
                setIsSyncPaused(false);
                setRejectionCountdown(null);
                prevStatusRef.current = undefined;
            }
        });
        return () => unsub();
    }, [actingAsUser, tabId]);

    const resetInactivityTimer = useCallback(() => setLastActivity(Date.now()), []);

    useEffect(() => {
        if (actingAsUser) {
            const interval = setInterval(() => {
                if (Date.now() - lastActivity > INACTIVITY_TIMEOUT) {
                    setActingAsUser(null);
                    setTotemView('wall');
                    setOtSearchQuery('');
                    setFoundOt(null);
                    toast({ title: "Sesión cerrada", description: "Vuelto al muro por inactividad." });
                }
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [actingAsUser, lastActivity, toast]);

    const handleResumeTask = async (taskToResume: CurrentTaskInfo) => {
        if (!actingAsUser || !tabId) return;
        resetInactivityTimer();

        try {
            const activeTaskCheck = await getCurrentTaskForUser(actingAsUser.id);
            if (activeTaskCheck) {
                const isStale = !activeTaskCheck.lastHeartbeat || (Date.now() - activeTaskCheck.lastHeartbeat > HEARTBEAT_THRESHOLD);
                if (!isStale) {
                    toast({ title: "Acción no permitida", description: "Tienes otra tarea activa en otro dispositivo.", variant: "destructive" });
                    return;
                }
            }
            
            const now = Date.now();
            const updates = {
                status: 'En Proceso' as TaskStatus,
                lastStartTime: now,
                accumulatedTime: taskToResume.accumulatedTime || 0,
                activeTabId: tabId,
                lastHeartbeat: now,
                suspensionReason: deleteField(),
                suspensionTimestamp: deleteField(),
            };

            await updateTask(taskToResume.uniqueId, updates);
            toast({ title: "Tarea Iniciada" });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo iniciar la tarea.", variant: "destructive" });
        }
    };

    const handleStartNewTask = async () => {
        if (!actingAsUser || !selectedEntryTaskId || !foundOt) return;
        resetInactivityTimer();

        startTransition(async () => {
            const activeTaskCheck = await getCurrentTaskForUser(actingAsUser.id);
            if (activeTaskCheck) {
                const isStale = !activeTaskCheck.lastHeartbeat || (Date.now() - activeTaskCheck.lastHeartbeat > HEARTBEAT_THRESHOLD);
                if (!isStale) {
                    toast({
                        title: "Tarea en curso",
                        description: "Finalice o suspenda su tarea actual antes de iniciar una nueva.",
                        variant: "destructive",
                    });
                    return;
                }
            }

            const now = Date.now();
            await startActivity({
                userId: actingAsUser.id,
                date: new Date().toISOString().split('T')[0],
                startTime: now,
                type: 'start_workday',
            });

            const updates: Partial<CurrentTaskInfo> = {
                userId: actingAsUser.id,
                status: 'En Proceso',
                startTime: now,
                lastStartTime: now,
                accumulatedTime: 0,
                accumulatedPauseTime: 0,
                lastPauseStartTime: null,
                activeTabId: tabId,
                lastHeartbeat: now,
            };

            try {
                await startTask({ ...updates, uniqueId: selectedEntryTaskId });

                if (foundOt.status === 'Ingresado') {
                    const otRef = doc(db, 'ots', foundOt.id);
                    await updateDoc(otRef, { status: 'En Proceso' });
                }

                toast({ title: "Tarea Iniciada" });
                setOtSearchQuery('');
                setFoundOt(null);
                setSelectedEntryTaskId('');
                setTotemView('console');
            } catch (error) {
                console.error("Failed to start task:", error);
                toast({ title: "Error", description: "No se pudo iniciar la tarea.", variant: "destructive" });
            }
        });
    };

    const handleTaskAction = async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!actingAsUser || !activeTask || isProcessing) return;
        setIsProcessing(true);

        try {
            const now = Date.now();
            resetInactivityTimer();

            const operativeTime = calculateEffectiveTime(activeTask);

            if (action === 'pause') {
                if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                    await recordWorkSession({
                        userId: actingAsUser.id,
                        taskId: activeTask.uniqueId,
                        otId: activeTask.otId,
                        otCliente: activeTask.details?.cliente || 'N/A',
                        otEquipo: `${activeTask.details?.type || ''} ${activeTask.details?.power || ''} ${activeTask.details?.rpm || ''} RPM`.trim() || 'N/A',
                        taskName: activeTask.taskName || 'N/A',
                        startTime: activeTask.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - toMillis(activeTask.lastStartTime)) / 1000)
                    });
                }

                await updateTask(activeTask.uniqueId, {
                    status: 'Pausada',
                    accumulatedTime: operativeTime,
                    lastStartTime: null,
                    activePauseId: await startActivity({
                        userId: actingAsUser.id,
                        date: new Date().toISOString().split('T')[0],
                        startTime: now,
                        type: 'pause'
                    })
                });
            } else if (action === 'resume') {
                let updates: any = { status: 'En Proceso', lastStartTime: now, lastHeartbeat: now, activeTabId: tabId };
                if (payload?.fromLunch && activeTask.activeLunchId) {
                    await endActivity(activeTask.activeLunchId, now);
                    updates.activeLunchId = null;
                } else if (activeTask.activePauseId) {
                    await endActivity(activeTask.activePauseId, now, payload?.reason);
                    updates.activePauseId = null;
                }
                await updateTask(activeTask.uniqueId, updates);
            } else if (action === 'lunch') {
                if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                    await recordWorkSession({
                        userId: actingAsUser.id,
                        taskId: activeTask.uniqueId,
                        otId: activeTask.otId,
                        otCliente: activeTask.details?.cliente || 'N/A',
                        otEquipo: `${activeTask.details?.type || ''} ${activeTask.details?.power || ''} ${activeTask.details?.rpm || ''} RPM`.trim() || 'N/A',
                        taskName: activeTask.taskName || 'N/A',
                        startTime: activeTask.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - toMillis(activeTask.lastStartTime)) / 1000)
                    });
                }

                const lunchId = await startActivity({
                    userId: actingAsUser.id,
                    date: new Date().toISOString().split('T')[0],
                    startTime: now,
                    type: 'lunch'
                });
                await updateTask(activeTask.uniqueId, {
                    status: 'En Almuerzo',
                    accumulatedTime: operativeTime,
                    lastStartTime: now,
                    activeLunchId: lunchId
                });
                toast({ title: "Almuerzo Iniciado" });
                setActingAsUser(null);
                setTotemView('wall');
            } else if (action === 'finish') {
                if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                    await recordWorkSession({
                        userId: actingAsUser.id,
                        taskId: activeTask.uniqueId,
                        otId: activeTask.otId,
                        otCliente: activeTask.details?.cliente || 'N/A',
                        otEquipo: `${activeTask.details?.type || ''} ${activeTask.details?.power || ''} ${activeTask.details?.rpm || ''} RPM`.trim() || 'N/A',
                        taskName: activeTask.taskName || 'N/A',
                        startTime: activeTask.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - toMillis(activeTask.lastStartTime)) / 1000)
                    });
                }

                const isLeader = !activeTask.collaborationInfo?.isCollaborator && activeTask.collaborationInfo?.collaborators;
                if (isLeader) {
                    await finishCollaborativeTask(activeTask, payload.notes || '');
                } else {
                    const newCompletedTask: CompletedTask = {
                        ...activeTask,
                        status: 'Finalizada',
                        accumulatedTime: operativeTime,
                        actualTime: operativeTime,
                        date: new Date(now).toLocaleDateString('es-AR'),
                        userId: actingAsUser.id,
                        taskName: activeTask.taskName || availableTasks.find(t => t.id === activeTask.details.task)?.label || 'N/A',
                        completionStatus: activeTask.completionStatus || 'Finalizada',
                        completionTimestamp: now,
                        notas: payload.notes || '',
                    };
                    await completeTask(newCompletedTask);
                }
                await reEvaluateOtStatus(activeTask.otId);
                toast({ title: "Tarea Finalizada" });
                setActingAsUser(null);
                setTotemView('wall');
            } else if (action === 'suspend') {
                if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                    await recordWorkSession({
                        userId: actingAsUser.id,
                        taskId: activeTask.uniqueId,
                        otId: activeTask.otId,
                        otCliente: activeTask.details?.cliente || 'N/A',
                        otEquipo: `${activeTask.details?.type || ''} ${activeTask.details?.power || ''} ${activeTask.details?.rpm || ''} RPM`.trim() || 'N/A',
                        taskName: activeTask.taskName || 'N/A',
                        startTime: activeTask.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - toMillis(activeTask.lastStartTime)) / 1000)
                    });
                }

                await updateTask(activeTask.uniqueId, {
                    status: 'Suspendida',
                    suspensionReason: payload.reason,
                    accumulatedTime: operativeTime,
                    lastStartTime: null,
                    suspensionTimestamp: now
                });
                toast({ title: "Tarea Suspendida" });
                setActingAsUser(null);
                setTotemView('wall');
            } else if (action === 'request_suspend') {
                if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                    await recordWorkSession({
                        userId: actingAsUser.id,
                        taskId: activeTask.uniqueId,
                        otId: activeTask.otId,
                        otCliente: activeTask.details?.cliente || 'N/A',
                        otEquipo: `${activeTask.details?.type || ''} ${activeTask.details?.power || ''} ${activeTask.details?.rpm || ''} RPM`.trim() || 'N/A',
                        taskName: activeTask.taskName || 'N/A',
                        startTime: activeTask.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - toMillis(activeTask.lastStartTime)) / 1000)
                    });
                }

                const updates = {
                    status: 'Esperando Autorización' as TaskStatus,
                    accumulatedTime: operativeTime,
                    lastStartTime: null,
                    requestTime: now
                };
                await updateTask(activeTask.uniqueId, updates);
                await createAuthorizationRequest({
                    ...activeTask,
                    ...updates,
                    taskName: activeTask.taskName || availableTasks.find(t => t.id === activeTask.details.task)?.label || 'N/A',
                    suspensionReason: payload.reason,
                    elapsedTime: activeTask.elapsedTime || 0
                });
                toast({ title: "Solicitud Enviada" });
                setActingAsUser(null);
                setTotemView('wall');
            }
        } catch (error) {
            console.error("Action failed:", error);
            toast({ title: "Error", description: "No se pudo procesar la acción.", variant: "destructive" });
        } finally {
            setIsProcessing(false);
        }
    };

    const filteredOperators = useMemo(() => {
        return operators.filter(op => {
            // Priority 1: Metadata from Firestore
            if (userMetadata[op.id]?.visibleEnTotem !== undefined) {
                return userMetadata[op.id].visibleEnTotem;
            }
            // Priority 2: Fallback to mock data field
            return op.visibleEnTotem ?? false;
        });
    }, [operators, userMetadata]);

    const aggregatedWallData = useMemo(() => {
        const otsMap = new Map(ots.map(ot => [ot.id, ot]));
        return filteredOperators.map(op => {
            const task = liveTasks.find(t => t.userId === op.id);
            if (!task) return { user: op, task: null };
            const ot = otsMap.get(task.otId);
            const isVarnish = task.details.task === VARNISH_SESSION_TASK_ID;
            const taskLabel = isVarnish ? 'Sesión de Barnizado' : task.taskName || availableTasks.find(t => t.id === task.details.task)?.label || 'Tarea';
            return {
                user: op,
                task: { 
                    ...task, 
                    displayTaskName: taskLabel, 
                    cliente: ot?.cliente || task.details.cliente || 'N/A', 
                    priority: ot?.prioridad || task.details.prioridad, 
                    isVarnish 
                } as AggregatedTask
            };
        });
    }, [filteredOperators, liveTasks, ots]);

    const confirmIdentity = async () => {
        if (!isConfirmingIdentity) return;
        setActingAsUser(isConfirmingIdentity);
        setIsConfirmingIdentity(null);
        setTotemView('console');
        resetInactivityTimer();
    };

    if (totemView === 'wall') {
        return (
            <div className="p-6 md:p-10 space-y-8 bg-background min-h-screen flex flex-col" onMouseDown={resetInactivityTimer} onTouchStart={resetInactivityTimer}>
                <header className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h1 className="text-4xl font-headline font-bold">Terminal de Taller</h1>
                        <p className="text-xl text-muted-foreground font-medium">Toque su tarjeta para registrar actividad</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => logout()} className="h-12 w-12">
                        <LogOut className="h-6 w-6" />
                    </Button>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 flex-1 overflow-y-auto pr-2">
                    {aggregatedWallData.map(({ user, task }) => (
                        <Card 
                            key={user.id} 
                            className={cn(
                                "flex flex-col h-full cursor-pointer transition-all hover:ring-4 hover:ring-primary/20 hover:shadow-xl active:scale-95",
                                task ? "border-primary/50 bg-primary/[0.02]" : "border-border"
                            )}
                            onClick={() => setIsConfirmingIdentity(user)}
                        >
                            <CardHeader className="flex flex-row items-center gap-4 pb-4">
                                <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                                    <AvatarFallback className="text-xl font-bold">{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="space-y-1 overflow-hidden">
                                    <CardTitle className="text-xl font-bold truncate leading-tight">{user.name}</CardTitle>
                                    <Badge variant={task ? "default" : "outline"} className={cn("text-xs font-bold uppercase tracking-wider", task ? getStatusColor(task.status, task.otId) : "text-muted-foreground")}>
                                        {task ? task.status : "Disponible"}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 flex flex-col justify-center">
                                {task ? (
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-tighter">Orden / Cliente</p>
                                            <p className="text-lg font-bold truncate leading-tight">
                                                {task.isVarnish ? `Lote Barnizado (${task.varnishBatchOtIds?.length})` : `${task.otId} - ${task.cliente}`}
                                            </p>
                                        </div>
                                        <div className="flex justify-between items-end border-t pt-4">
                                            <div className="space-y-1">
                                                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-tighter">Tarea Actual</p>
                                                <div className="flex items-center gap-2">
                                                    <p className="text-lg font-bold leading-tight">{task.displayTaskName}</p>
                                                    {!task.isVarnish && <PriorityIcon priority={task.priority} className="h-6 w-6" />}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-mono font-black text-primary">
                                                    <LiveTaskTimer task={task} />
                                                </div>
                                                {!task.isVarnish && task.suggestedTime !== null && (
                                                    <p className="text-xs text-muted-foreground font-mono mt-1">
                                                        Sugerido: {formatHoursAndMinutes(task.suggestedTime)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 opacity-20 grayscale">
                                        <UserIcon className="h-16 w-16 mb-2" />
                                        <p className="text-sm font-bold uppercase tracking-widest">Disponible</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <AlertDialog open={!!isConfirmingIdentity} onOpenChange={() => setIsConfirmingIdentity(null)}>
                    <AlertDialogContent className="sm:max-w-md">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar Identidad</AlertDialogTitle>
                            <AlertDialogDescription className="text-lg">
                                ¿Eres <strong>{isConfirmingIdentity?.name}</strong>?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="sm:flex-col gap-2">
                            <Button size="lg" className="w-full text-xl h-16" onClick={confirmIdentity}>SÍ, SOY YO</Button>
                            <AlertDialogCancel className="w-full h-12">CANCELAR</AlertDialogCancel>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        );
    }

    const showBenchTerminalButton = activeTask && ['desarmado_presupuesto', 'armado_ensayos'].includes(activeTask.details.task);

    return (
        <div className="p-6 md:p-10 space-y-8 bg-background min-h-screen flex flex-col" onMouseDown={resetInactivityTimer} onTouchStart={resetInactivityTimer}>
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" className="h-12 w-12" onClick={() => { setActingAsUser(null); setTotemView('wall'); }}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-headline font-bold">{actingAsUser?.name}</h1>
                        <p className="text-muted-foreground">Consola de Operario</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {showBenchTerminalButton && (
                        <Button asChild variant="outline" size="lg" className="bg-primary/5 border-primary/20 text-primary hover:bg-primary/10 h-14 px-8 text-base font-bold shadow-sm">
                            <Link href={`/dashboard/admin/bench-terminal?otId=${activeTask.otId}&taskId=${activeTask.uniqueId}`}>
                                <ClipboardList className="mr-2 h-6 w-6" />
                                Planilla de Diagnóstico
                            </Link>
                        </Button>
                    )}
                    <div className="text-right">
                        <p className="text-sm font-bold text-primary animate-pulse uppercase tracking-widest">Sesión Activa</p>
                        <p className="text-xs text-muted-foreground">Cierre en {Math.max(0, Math.ceil((INACTIVITY_TIMEOUT - (Date.now() - lastActivity)) / 1000))}s</p>
                    </div>
                </div>
            </header>

            <div className="flex-1 space-y-8 overflow-y-auto pr-2">
                {isSyncPaused ? (
                    <div className="max-w-xl mx-auto py-12 text-center space-y-6">
                        <Card className="border-yellow-500 bg-yellow-50 shadow-xl">
                            <CardHeader>
                                <AlertTriangle className="mx-auto h-20 w-20 text-yellow-600 mb-2" />
                                <CardTitle className="text-yellow-800 text-3xl">Tarea abierta en tu celular o PC</CardTitle>
                                <CardDescription className="text-yellow-700 text-xl">Detectamos actividad en otro dispositivo.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6 pb-8 text-center">
                                <p className="text-yellow-800 text-lg">Cierra la sesión en tu otro dispositivo. El Tótem tomará el control automáticamente en unos segundos.</p>
                                <div className="flex flex-col items-center gap-2 pt-2">
                                    <Loader2 className="h-10 w-10 animate-spin text-yellow-600" />
                                    <span className="text-xs font-bold text-yellow-600 uppercase">Sincronizando...</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                ) : rejectionCountdown !== null ? (
                    <div className="max-w-md mx-auto py-12">
                        <Card className="text-center border-destructive shadow-lg animate-in zoom-in-95">
                            <CardHeader>
                                <AlertCircle className="mx-auto h-16 w-16 text-destructive mb-2" />
                                <CardTitle className="text-destructive text-2xl">Solicitud Rechazada</CardTitle>
                                <CardDescription className="text-lg">El coordinador ha rechazado tu solicitud.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground">La tarea se reanudará en:</p>
                                <div className="text-7xl font-bold font-mono text-destructive my-4">{rejectionCountdown}</div>
                                <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-destructive/50" /></div>
                            </CardContent>
                            <CardFooter>
                                <Button variant="outline" className="w-full h-12 text-lg" onClick={() => setRejectionCountdown(0)}>REANUDAR AHORA</Button>
                            </CardFooter>
                        </Card>
                    </div>
                ) : activeTask ? (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-2xl font-mono">{activeTask.otId}</CardTitle>
                                        <CardDescription className="text-lg">
                                            {activeTask.details.cliente}
                                            {activeTask.completionStatus === 'Recibida' && (
                                                <span className="block text-sm text-blue-600 mt-2 font-medium">
                                                    Tarea transferida de {userDatabase.users.find(u => u.id === activeTask.transferInfo?.fromUserId)?.name || 'N/A'} (Tiempo acumulado: {formatHoursAndMinutes((activeTask.elapsedTime || 0) / 3600)}).
                                                </span>
                                            )}
                                        </CardDescription>
                                    </div>
                                    <PriorityIcon priority={activeTask.details.prioridad} className="h-10 w-10" />
                                </div>
                            </CardHeader>
                            <TaskTracker 
                                taskInfo={activeTask}
                                taskName={activeTask.taskName || availableTasks.find(t => t.id === activeTask.details.task)?.label || 'Tarea'}
                                suggestedTime={suggestedTime}
                                onAction={handleTaskAction}
                                currentTime={currentTime}
                                actingUser={actingAsUser}
                                suspensionCountdown={null}
                                isProcessing={isProcessing}
                            />
                        </Card>
                    </div>
                ) : totemView === 'entry' ? (
                    <Card className="max-w-3xl mx-auto shadow-xl">
                        <CardHeader>
                            <CardTitle>Iniciar Nueva Tarea</CardTitle>
                            <CardDescription>Busque la OT por número o cliente.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
                                <Input 
                                    placeholder="Ej: 25-0123..." 
                                    className="pl-12 h-14 text-xl" 
                                    autoFocus
                                    value={otSearchQuery}
                                    onChange={(e) => setOtSearchQuery(e.target.value)}
                                />
                            </div>
                            {foundOt ? (
                                <div className="space-y-4 p-4 border rounded-lg bg-muted/30 animate-in fade-in">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="text-xl font-bold font-mono">{foundOt.id}</h3>
                                            <p className="text-muted-foreground">{foundOt.cliente}</p>
                                            <p className="text-sm">{foundOt.type} {foundOt.power} {foundOt.rpm} RPM</p>
                                        </div>
                                        <PriorityIcon priority={foundOt.prioridad} className="h-8 w-8" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Seleccionar Tarea</Label>
                                        <Select value={selectedEntryTaskId} onValueChange={setSelectedEntryTaskId}>
                                            <SelectTrigger className="h-12 text-lg">
                                                <SelectValue placeholder={pendingTasksForOt.length > 0 ? "Seleccione la tarea..." : "Sin tareas pendientes"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {pendingTasksForOt.map(t => (
                                                    <SelectItem key={t.uniqueId} value={t.uniqueId}>{t.taskName}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <Button size="lg" className="w-full h-14 text-lg" disabled={!selectedEntryTaskId || isPending} onClick={handleStartNewTask}>
                                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        INICIAR TRABAJO
                                    </Button>
                                </div>
                            ) : otSearchQuery.length > 2 && (
                                <p className="text-center text-muted-foreground py-4">No se encontraron coincidencias exactas para OTs en proceso.</p>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button variant="ghost" className="w-full" onClick={() => setTotemView('console')}>Volver al Panel</Button>
                        </CardFooter>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-4">
                        <div className="space-y-6">
                            <Card className="border-primary/20 shadow-md">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-2xl"><PlusCircle className="h-6 w-6" /> Iniciar Trabajo</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Button size="lg" className="w-full h-24 text-2xl flex flex-col gap-1 shadow-sm" onClick={() => setTotemView('entry')}>
                                        <Edit className="h-8 w-8" />
                                        <span>Ingreso Manual</span>
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                        <div className="lg:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-2xl text-orange-600"><PauseCircle className="h-6 w-6" /> Tareas Suspendidas</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {suspendedTasks.length > 0 ? (
                                        <div className="space-y-3">
                                            {suspendedTasks.map(t => (
                                                <div key={t.uniqueId} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/50 transition-colors shadow-sm">
                                                    <div className="flex-1">
                                                        <p className="font-bold font-mono text-xl">{t.otId} - <span className="font-normal font-sans text-muted-foreground">{t.details.cliente}</span></p>
                                                        <p className="text-lg">{t.taskName || availableTasks.find(at => at.id === t.details.task)?.label}</p>
                                                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 font-mono">
                                                            <Clock className="h-4 w-4" /> Acumulado: {formatHoursAndMinutes((t.accumulatedTime || 0) / 3600)}
                                                        </div>
                                                    </div>
                                                    <Button size="lg" variant="secondary" className="ml-4 h-14 px-8 text-lg font-bold" onClick={() => handleResumeTask(t)}>REANUDAR</Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-muted-foreground italic text-lg border-2 border-dashed rounded-lg">No tienes tareas suspendidas.</div>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-2xl text-blue-600"><CheckCircle className="h-6 w-6" /> Tareas Asignadas</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {assignedTasks.length > 0 ? (
                                        <div className="space-y-3">
                                            {assignedTasks.map(t => (
                                                <div key={t.uniqueId} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/50 transition-colors shadow-sm">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3">
                                                            <p className="font-bold font-mono text-xl">{t.otId}</p>
                                                            <Badge className={cn("text-xs font-bold px-3 py-1", getPriorityColor(t.details.prioridad))}>{t.details.prioridad || 'Normal'}</Badge>
                                                        </div>
                                                        <p className="text-muted-foreground text-lg">{t.details.cliente}</p>
                                                        <p className="text-lg font-medium">{t.taskName}</p>
                                                    </div>
                                                    <Button size="lg" className="ml-4 h-14 px-8 text-lg font-bold bg-blue-600 hover:bg-blue-700" onClick={() => handleResumeTask(t)}>INICIAR</Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-muted-foreground italic text-lg border-2 border-dashed rounded-lg">No tienes nuevas tareas asignadas.</div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
