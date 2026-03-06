// src/app/dashboard/totem/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, LogOut, Clock, User as UserIcon, ArrowLeft, Play, PauseCircle, CheckCircle, Search, X, AlertTriangle, PlusCircle, Wrench, Edit, Timer, AlertCircle } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, where, getDocs, doc, updateDoc, setDoc, addDoc, deleteField } from 'firebase/firestore';
import { userDatabase } from '@/lib/mock-data';
import { LiveTaskTimer } from '@/components/live-task-timer';
import { PriorityIcon } from '@/components/priority-icon';
import { TaskTracker } from '@/components/task-tracker';
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { useTabSession } from '@/hooks/use-tab-session';
import { updateTask, reEvaluateOtStatus, startActivity, endActivity, finishCollaborativeTask, completeTask, createAuthorizationRequest, getCurrentTaskForUser } from '@/lib/firestore';
import type { CurrentTaskInfo, OT, User, TaskStatus, CompletedTask } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';

const INACTIVITY_TIMEOUT = 60000; // 60 seconds
const HEARTBEAT_THRESHOLD = 30000;
const LUNCH_DURATION_MS = 3600000; // 1 hour in milliseconds

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string,
    isVarnishSession: boolean;
};

type CollaborationGroup = {
    isGroup: true;
    leader: AggregatedTask;
    collaborators: AggregatedTask[];
    groupId: string;
};

type DisplayItem = AggregatedTask | CollaborationGroup;

const getPriorityColor = (priority?: 'Normal' | 'Alto' | 'Urgente') => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

export default function TotemKioskPage() {
    const { logout, tabId } = useTabSession();
    const { toast } = useToast();
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [ots, setOts] = useState<OT[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    const [actingAsUser, setActingAsUser] = useState<User | null>(null);
    const [isConfirmingIdentity, setIsConfirmingIdentity] = useState<User | null>(null);
    const [lastActivity, setLastActivity] = useState(Date.now());
    const [totemView, setTotemView] = useState<'wall' | 'console' | 'entry'>('wall');

    const [userTasks, setUserTasks] = useState<CurrentTaskInfo[]>([]);
    const [currentTime, setCurrentTime] = useState(0);
    const [isSyncPaused, setIsSyncPaused] = useState(false);
    const [rejectionCountdown, setRejectionCountdown] = useState<number | null>(null);
    const prevStatusRef = useRef<TaskStatus | undefined>();
    const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const activeTask = useMemo(() => userTasks.find(t => ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"].includes(t.status)), [userTasks]);
    const suspendedTasks = useMemo(() => userTasks.filter(t => t.status === 'Suspendida'), [userTasks]);
    const assignedTasks = useMemo(() => userTasks.filter(t => t.status === 'Pendiente' && !t.collaborationInfo?.isCollaborator), [userTasks]);

    const [otSearchQuery, setOtSearchQuery] = useState('');
    const [foundOt, setFoundOt] = useState<OT | null>(null);
    const [pendingTasksForOt, setPendingTasksForOt] = useState<CurrentTaskInfo[]>([]);
    const [selectedEntryTaskId, setSelectedEntryTaskId] = useState('');

    const operators = useMemo(() => {
        return userDatabase.users.filter(u => u.role === 'Operario' && u.visibleEnTotem);
    }, []);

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

        return () => {
            tasksUnsub();
            otsUnsub();
        };
    }, []);

    // The Guardian: Watches for expired lunches across the whole plant
    useEffect(() => {
        const guardianInterval = setInterval(() => {
            const now = Date.now();
            liveTasks.forEach(async (task) => {
                if (task.status === 'En Almuerzo' && task.lastStartTime) {
                    const elapsed = now - task.lastStartTime;
                    if (elapsed >= LUNCH_DURATION_MS) {
                        const exactEndTime = task.lastStartTime + LUNCH_DURATION_MS;
                        try {
                            if (task.activeLunchId) {
                                await endActivity(task.activeLunchId, exactEndTime);
                            }
                            await updateTask(task.uniqueId, {
                                status: 'En Proceso',
                                lastStartTime: exactEndTime,
                                activeLunchId: null
                            });
                            console.log(`Guardian: Almuerzo finalizado automáticamente para ${task.userId}`);
                        } catch (e) {
                            console.error("Guardian failed to end lunch:", e);
                        }
                    }
                }
            });
        }, 10000); // Check every 10 seconds

        return () => clearInterval(guardianInterval);
    }, [liveTasks]);

    useEffect(() => {
        if (!actingAsUser) {
            setUserTasks([]);
            setIsSyncPaused(false);
            setRejectionCountdown(null);
            prevStatusRef.current = undefined;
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

                if (currentActive.status === 'En Proceso' && !currentActive.lastStartTime) {
                    if (prevStatusRef.current === 'Esperando Autorización' || !prevStatusRef.current) {
                        if (rejectionCountdown === null) {
                            setRejectionCountdown(10);
                        }
                    }
                } else {
                    setRejectionCountdown(null);
                }

                prevStatusRef.current = currentActive.status;
            } else {
                setIsSyncPaused(false);
                setRejectionCountdown(null);
                prevStatusRef.current = undefined;
            }
        });
        return () => unsub();
    }, [actingAsUser, tabId, rejectionCountdown]);

    const resetTimer = useCallback(() => setLastActivity(Date.now()), []);

    useEffect(() => {
        if (!actingAsUser) return;

        const interval = setInterval(() => {
            if (Date.now() - lastActivity > INACTIVITY_TIMEOUT) {
                setActingAsUser(null);
                setTotemView('wall');
                setOtSearchQuery('');
                setFoundOt(null);
                toast({ title: "Sesión cerrada", description: "Vuelto al muro por inactividad." });
            }
        }, 5000);

        const handleActivity = () => resetTimer();
        window.addEventListener('mousedown', handleActivity);
        window.addEventListener('touchstart', handleActivity);

        return () => {
            clearInterval(interval);
            window.removeEventListener('mousedown', handleActivity);
            window.removeEventListener('touchstart', handleActivity);
        };
    }, [actingAsUser, lastActivity, resetTimer, toast]);

    const handleTaskAction = async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!actingAsUser || !activeTask) return;
        const now = Date.now();
        resetTimer();

        const historyRef = collection(db, 'tasks', activeTask.uniqueId, 'history');

        if (action === 'pause') {
            const activeDuration = activeTask.lastStartTime ? Math.floor((now - activeTask.lastStartTime) / 1000) : 0;
            const newAccumulated = (activeTask.accumulatedTime || 0) + activeDuration;
            
            await updateTask(activeTask.uniqueId, { 
                status: 'Pausada', 
                accumulatedTime: newAccumulated,
                lastStartTime: null,
                activePauseId: await startActivity({
                    userId: actingAsUser.id,
                    date: new Date().toISOString().split('T')[0],
                    startTime: now,
                    type: 'pause'
                })
            });
            if (activeTask.lastStartTime) {
                await addDoc(historyRef, { type: 'session', startTime: activeTask.lastStartTime, endTime: now, duration: activeDuration });
            }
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
            const activeDuration = activeTask.status === 'En Proceso' && activeTask.lastStartTime ? Math.floor((now - activeTask.lastStartTime) / 1000) : 0;
            const finalTime = (activeTask.accumulatedTime || 0) + activeDuration;

            if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                await addDoc(historyRef, { type: 'session', startTime: activeTask.lastStartTime, endTime: now, duration: activeDuration });
            }

            const lunchId = await startActivity({
                userId: actingAsUser.id,
                date: new Date().toISOString().split('T')[0],
                startTime: now,
                type: 'lunch'
            });

            await updateTask(activeTask.uniqueId, {
                status: 'En Almuerzo',
                accumulatedTime: finalTime,
                lastStartTime: now,
                activeLunchId: lunchId
            });

            toast({ title: "Almuerzo Iniciado" });
            setActingAsUser(null);
            setTotemView('wall');
        } else if (action === 'finish') {
            const activeDuration = activeTask.status === 'En Proceso' && activeTask.lastStartTime ? Math.floor((now - activeTask.lastStartTime) / 1000) : 0;
            const finalTime = (activeTask.accumulatedTime || 0) + activeDuration;

            if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                await addDoc(historyRef, { type: 'session', startTime: activeTask.lastStartTime, endTime: now, duration: activeDuration });
            }

            const isLeader = !activeTask.collaborationInfo?.isCollaborator && activeTask.collaborationInfo?.collaborators;
            
            if (isLeader) {
                await finishCollaborativeTask(activeTask, payload.notes || '');
            } else {
                const newCompletedTask: CompletedTask = {
                    ...activeTask,
                    status: 'Finalizada',
                    accumulatedTime: finalTime,
                    actualTime: finalTime - (activeTask.elapsedTime || 0),
                    date: new Date().toLocaleDateString('es-AR'),
                    userId: actingAsUser.id,
                    taskName: activeTask.taskName || availableTasks.find(t => t.id === activeTask.details.task)?.label || 'N/A',
                    completionStatus: activeTask.completionStatus || 'Finalizada',
                    completionTimestamp: now,
                    notes: payload.notes || '',
                };
                await completeTask(newCompletedTask);
            }
            
            await reEvaluateOtStatus(activeTask.otId);
            toast({ title: "Tarea Finalizada" });
            setActingAsUser(null);
            setTotemView('wall');
        } else if (action === 'suspend') {
            const activeDuration = activeTask.status === 'En Proceso' && activeTask.lastStartTime ? Math.floor((now - activeTask.lastStartTime) / 1000) : 0;
            const finalTime = (activeTask.accumulatedTime || 0) + activeDuration;

            if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                await addDoc(historyRef, { type: 'session', startTime: activeTask.lastStartTime, endTime: now, duration: activeDuration });
            }

            await updateTask(activeTask.uniqueId, {
                status: 'Suspendida',
                suspensionReason: payload.reason,
                accumulatedTime: finalTime,
                lastStartTime: null,
                suspensionTimestamp: now
            });

            toast({ title: "Tarea Suspendida" });
            setActingAsUser(null);
            setTotemView('wall');
        } else if (action === 'request_suspend') {
            const activeDuration = activeTask.status === 'En Proceso' && activeTask.lastStartTime ? Math.floor((now - activeTask.lastStartTime) / 1000) : 0;
            const finalTime = (activeTask.accumulatedTime || 0) + activeDuration;

            if (activeTask.lastStartTime && activeTask.status === 'En Proceso') {
                await addDoc(historyRef, { type: 'session', startTime: activeTask.lastStartTime, endTime: now, duration: activeDuration });
            }

            const updates = {
                status: 'Esperando Autorización' as TaskStatus,
                accumulatedTime: finalTime,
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
    };

    useEffect(() => {
        if (rejectionCountdown !== null && rejectionCountdown > 0) {
            countdownIntervalRef.current = setInterval(() => {
                setRejectionCountdown(prev => (prev !== null ? prev - 1 : null));
            }, 1000);
        } else if (rejectionCountdown === 0) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setRejectionCountdown(null);
            handleTaskAction('resume');
        }

        return () => {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        };
    }, [rejectionCountdown]);

    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (activeTask?.status === 'En Proceso') {
            interval = setInterval(() => {
                const now = Date.now();
                const activeDuration = Math.floor((now - (activeTask.lastStartTime || now)) / 1000);
                setCurrentTime((activeTask.accumulatedTime || 0) + activeDuration);
            }, 1000);
        } else {
            setCurrentTime(activeTask?.accumulatedTime || 0);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [activeTask]);

    useEffect(() => {
        const queryStr = otSearchQuery.trim().toLowerCase();
        if (queryStr === '') {
            setFoundOt(null);
            return;
        }
        
        const results = ots.filter(ot => 
            ot.status !== 'Finalizado' && 
            (ot.id.toLowerCase().includes(queryStr) || ot.cliente?.toLowerCase().includes(queryStr))
        );

        if (results.length === 1) {
            setFoundOt(results[0]);
        } else {
            setFoundOt(null);
        }
    }, [otSearchQuery, ots]);

    useEffect(() => {
        const fetchPending = async () => {
            if (foundOt) {
                const q = query(collection(db, 'tasks'), where('otId', '==', foundOt.id), where('status', '==', 'Pendiente'));
                const snap = await getDocs(q);
                setPendingTasksForOt(snap.docs.map(d => d.data() as CurrentTaskInfo));
            } else {
                setPendingTasksForOt([]);
            }
        };
        fetchPending();
    }, [foundOt]);

    const handleSelectUser = async (u: User) => {
        setIsConfirmingIdentity(u);
    };

    const confirmIdentity = async () => {
        if (!isConfirmingIdentity) return;
        
        const opUser = isConfirmingIdentity;
        setActingAsUser(opUser);
        setIsConfirmingIdentity(null);
        setTotemView('console');
        resetTimer();

        const opActiveTask = await getCurrentTaskForUser(opUser.id);
        if (opActiveTask) {
            const isDifferentTab = opActiveTask.activeTabId && opActiveTask.activeTabId !== tabId;
            const isStale = !opActiveTask.lastHeartbeat || (Date.now() - opActiveTask.lastHeartbeat > HEARTBEAT_THRESHOLD);
            
            if (isDifferentTab && isStale) {
                await updateTask(opActiveTask.uniqueId, { activeTabId: tabId, lastHeartbeat: Date.now() });
            }
        }
    };

    const handleResumeTask = async (task: CurrentTaskInfo) => {
        if (!actingAsUser || !tabId) return;
        try {
            const now = Date.now();
            await updateTask(task.uniqueId, {
                status: 'En Proceso',
                lastStartTime: now,
                accumulatedTime: task.accumulatedTime || 0,
                activeTabId: tabId,
                lastHeartbeat: now,
                suspensionReason: deleteField(),
                suspensionTimestamp: deleteField(),
            });
            resetTimer();
        } catch (error) {
            toast({ title: "Error", description: "No se pudo reanudar la tarea.", variant: "destructive" });
        }
    };

    const handleStartNewTask = async () => {
        if (!actingAsUser || !foundOt || !selectedEntryTaskId) return;
        
        try {
            const now = Date.now();
            await updateTask(selectedEntryTaskId, {
                userId: actingAsUser.id,
                status: 'En Proceso',
                startTime: now,
                lastStartTime: now,
                accumulatedTime: 0,
                activeTabId: tabId,
                lastHeartbeat: now,
            });

            if (foundOt.status === 'Ingresado') {
                await updateDoc(doc(db, 'ots', foundOt.id), { status: 'En Proceso' });
            }

            setOtSearchQuery('');
            setFoundOt(null);
            setSelectedEntryTaskId('');
            setTotemView('console');
            resetTimer();
            toast({ title: "Tarea Iniciada" });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo iniciar la tarea.", variant: "destructive" });
        }
    };

    const aggregatedWallData = useMemo(() => {
        const otsMap = new Map(ots.map(ot => [ot.id, ot]));
        return operators.map(op => {
            const task = liveTasks.find(t => t.userId === op.id);
            if (!task) return { user: op, task: null };
            const ot = otsMap.get(task.otId);
            const isVarnish = task.details.task === VARNISH_SESSION_TASK_ID;
            const taskLabel = isVarnish ? 'Sesión de Barnizado' : task.taskName || availableTasks.find(t => t.id === task.details.task)?.label || 'Tarea';
            return {
                user: op,
                task: { ...task, displayTaskName: taskLabel, cliente: ot?.cliente || task.details.cliente || 'N/A', priority: ot?.prioridad || task.details.prioridad, isVarnish }
            };
        });
    }, [operators, liveTasks, ots]);

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    if (totemView === 'wall') {
        return (
            <div className="p-6 md:p-10 space-y-8 bg-background min-h-screen flex flex-col">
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
                            onClick={() => handleSelectUser(user)}
                        >
                            <CardHeader className="flex flex-row items-center gap-4 pb-4">
                                <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                                    <AvatarFallback className="text-xl font-bold">{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="space-y-1 overflow-hidden">
                                    <CardTitle className="text-xl font-bold truncate leading-tight">{user.name}</CardTitle>
                                    <Badge variant={task ? "default" : "outline"} className={cn("text-xs font-bold uppercase tracking-wider", task ? getStatusColor(task.status) : "text-muted-foreground")}>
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

    return (
        <div className="p-6 md:p-10 space-y-8 bg-background min-h-screen flex flex-col">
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
                <div className="text-right">
                    <p className="text-sm font-bold text-primary animate-pulse">SESIÓN ACTIVA</p>
                    <p className="text-xs text-muted-foreground">Cierre automático en {Math.max(0, Math.ceil((INACTIVITY_TIMEOUT - (Date.now() - lastActivity)) / 1000))}s</p>
                </div>
            </header>

            <div className="flex-1 space-y-8 overflow-y-auto">
                {isSyncPaused ? (
                    <div className="max-w-xl mx-auto py-12 text-center space-y-6 animate-in zoom-in-95">
                        <Card className="border-yellow-500 bg-yellow-50 shadow-xl">
                            <CardHeader>
                                <AlertTriangle className="mx-auto h-20 w-20 text-yellow-600 mb-2" />
                                <CardTitle className="text-yellow-800 text-3xl">Tarea abierta en otro dispositivo</CardTitle>
                                <CardDescription className="text-yellow-700 text-xl">
                                    Hemos detectado actividad reciente en tu celular o PC.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6 pb-8">
                                <p className="text-yellow-800 text-lg">
                                    Para evitar errores en el registro de tiempo, el Tótem bloquea el acceso mientras el otro dispositivo esté activo.
                                </p>
                                <div className="p-4 bg-white/50 rounded-lg border border-yellow-200">
                                    <p className="font-semibold text-yellow-900">¿Qué debes hacer?</p>
                                    <p className="text-sm text-yellow-800">Cierra la aplicación en tu celular. El Tótem tomará el control automáticamente en unos segundos.</p>
                                </div>
                                <div className="flex flex-col items-center gap-2 pt-2">
                                    <Loader2 className="h-10 w-10 animate-spin text-yellow-600" />
                                    <span className="text-xs font-bold text-yellow-600 uppercase">Sincronizando...</span>
                                </div>
                            </CardContent>
                        </Card>
                        <Button variant="ghost" onClick={() => { setActingAsUser(null); setTotemView('wall'); }}>Volver al Muro</Button>
                    </div>
                ) : rejectionCountdown !== null ? (
                    <div className="max-w-md mx-auto py-12">
                        <Card className="text-center border-destructive shadow-lg animate-in zoom-in-95">
                            <CardHeader>
                                <AlertCircle className="mx-auto h-16 w-16 text-destructive mb-2" />
                                <CardTitle className="text-destructive text-2xl">Solicitud Rechazada</CardTitle>
                                <CardDescription className="text-lg">
                                    El coordinador ha rechazado tu solicitud de suspensión.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-muted-foreground">La tarea se reanudará automáticamente en:</p>
                                <div className="text-7xl font-bold font-mono text-destructive">
                                    {rejectionCountdown}
                                </div>
                                <div className="flex justify-center">
                                    <Loader2 className="h-8 w-8 animate-spin text-destructive/50" />
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button 
                                    variant="outline" 
                                    className="w-full h-12 text-lg" 
                                    onClick={() => {
                                        setRejectionCountdown(null);
                                        handleTaskAction('resume');
                                    }}
                                >
                                    REANUDAR AHORA
                                </Button>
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
                                        <CardDescription className="text-lg">{activeTask.details.cliente}</CardDescription>
                                    </div>
                                    <PriorityIcon priority={activeTask.details.prioridad} className="h-10 w-10" />
                                </div>
                            </CardHeader>
                        </Card>
                        <TaskTracker 
                            taskInfo={activeTask}
                            taskName={activeTask.taskName || availableTasks.find(t => t.id === activeTask.details.task)?.label || 'Tarea'}
                            suggestedTime={activeTask.suggestedTime}
                            onAction={handleTaskAction}
                            currentTime={currentTime}
                            actingUser={actingAsUser}
                            suspensionCountdown={null}
                        />
                    </div>
                ) : totemView === 'entry' ? (
                    <Card className="max-w-3xl mx-auto">
                        <CardHeader>
                            <CardTitle>Iniciar Nueva Tarea</CardTitle>
                            <CardDescription>Busque la OT por número o nombre de cliente.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
                                <Input 
                                    placeholder="Ej: 25-0123..." 
                                    className="pl-12 h-14 text-xl" 
                                    autoFocus
                                    value={otSearchQuery}
                                    onChange={e => setOtSearchQuery(e.target.value)}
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
                                                <SelectValue placeholder="Seleccione la tarea..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {pendingTasksForOt.map(t => (
                                                    <SelectItem key={t.uniqueId} value={t.uniqueId}>{t.taskName}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <Button size="lg" className="w-full h-14 text-lg" disabled={!selectedEntryTaskId} onClick={handleStartNewTask}>
                                        INICIAR TRABAJO <ArrowLeft className="ml-2 rotate-180" />
                                    </Button>
                                </div>
                            ) : otSearchQuery.length > 2 && (
                                <p className="text-center text-muted-foreground py-4">No se encontraron coincidencias exactas.</p>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button variant="ghost" className="w-full" onClick={() => setTotemView('console')}>Volver al Panel</Button>
                        </CardFooter>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="space-y-6">
                            <Card className="border-primary/20 shadow-md">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><PlusCircle /> Iniciar Trabajo</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <Button size="lg" className="w-full h-24 text-2xl flex flex-col gap-1 shadow-sm" onClick={() => setTotemView('entry')}>
                                        <Edit className="h-8 w-8" />
                                        <span>Ingreso Manual</span>
                                    </Button>
                                    <p className="text-sm text-center text-muted-foreground italic px-4">
                                        Use esta opción para buscar una OT por número y elegir la tarea a realizar.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="lg:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-orange-600"><PauseCircle /> Tareas Suspendidas</CardTitle>
                                    <CardDescription>Continúa un trabajo que dejaste pausado anteriormente.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {suspendedTasks.length > 0 ? (
                                        <div className="space-y-3">
                                            {suspendedTasks.map(t => (
                                                <div key={t.uniqueId} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/50 transition-colors">
                                                    <div className="flex-1">
                                                        <p className="font-bold font-mono text-lg">{t.otId} - <span className="font-normal font-sans text-muted-foreground">{t.details.cliente}</span></p>
                                                        <p className="text-sm">{t.taskName || availableTasks.find(at => at.id === t.details.task)?.label}</p>
                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                                            <Clock className="h-3 w-3" /> Acumulado: {formatHoursAndMinutes((t.accumulatedTime || 0) / 3600)}
                                                        </div>
                                                    </div>
                                                    <Button size="lg" variant="secondary" className="ml-4 h-12" onClick={() => handleResumeTask(t)}>
                                                        REANUDAR
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-muted-foreground italic">No tienes tareas suspendidas en este momento.</div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-blue-600"><CheckCircle /> Tareas Asignadas</CardTitle>
                                    <CardDescription>Trabajos nuevos asignados por el coordinador.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {assignedTasks.length > 0 ? (
                                        <div className="space-y-3">
                                            {assignedTasks.map(t => (
                                                <div key={t.uniqueId} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/50 transition-colors">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3">
                                                            <p className="font-bold font-mono text-lg">{t.otId}</p>
                                                            <Badge className={cn("text-xs font-bold", getPriorityColor(t.details.prioridad))}>{t.details.prioridad || 'Normal'}</Badge>
                                                        </div>
                                                        <p className="text-muted-foreground">{t.details.cliente}</p>
                                                        <p className="text-sm font-medium">{t.taskName}</p>
                                                    </div>
                                                    <Button size="lg" className="ml-4 h-12 bg-blue-600 hover:bg-blue-700" onClick={() => handleResumeTask(t)}>
                                                        INICIAR
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-muted-foreground italic">No tienes nuevas tareas asignadas.</div>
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
