// src/app/dashboard/tasks/current/page.tsx
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertCircle, Timer, Loader2, CheckCircle, ClipboardList, AlertTriangle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Badge } from '@/components/ui/badge';
import { formatHoursAndMinutes, calculateEffectiveTime } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';
import { getCurrentTaskForUser, updateTask, completeTask, getOts, createAuthorizationRequest, finishCollaborativeTask, reEvaluateOtStatus, updateOt, endActivity, addDoc, collection, getTasksForOt, startActivity, recordWorkSession, getTaskIdealTime } from '@/lib/firestore';
import { onSnapshot, doc, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAppSettings } from '@/hooks/use-app-settings';
import { toZonedTime, format as formatTz } from 'date-fns-tz';
import type { CurrentTaskInfo, CompletedTask, OTDetails, Specification, Priority } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const getPriorityColor = (priority?: 'Normal' | 'Alto' | 'Urgente') => {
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
    const prevStatusRef = useRef<CurrentTaskInfo['status'] | undefined>();
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [suggestedTime, setSuggestedTime] = useState<number | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const [isSyncPaused, setIsSyncPaused] = useState(false);
    const appSettings = useAppSettings(); // Obtener configuración global

    const handleFinishTask = useCallback(async (finalTime: number, notas: string) => {
        if (!currentTaskInfo || !currentUser) return;

        const now = Date.now();
        if (currentTaskInfo.lastStartTime) {
            // Escalón 1 & Adjustment: Dual Writing for the final work session with flat metadata
            await recordWorkSession({
                userId: currentUser.id,
                taskId: currentTaskInfo.uniqueId,
                otId: currentTaskInfo.otId,
                otCliente: currentTaskInfo.details?.cliente || 'N/A',
                otEquipo: currentTaskInfo.details?.type ? `${currentTaskInfo.details.type} ${currentTaskInfo.details.power} ${currentTaskInfo.details.rpm} RPM` : 'N/A',
                taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'Tarea',
                startTime: currentTaskInfo.lastStartTime,
                endTime: now,
                duration: Math.floor((now - currentTaskInfo.lastStartTime) / 1000)
            });
        }

        const isLeader = !currentTaskInfo.collaborationInfo?.isCollaborator && currentTaskInfo.collaborationInfo?.collaborators;
        if (isLeader) {
            await finishCollaborativeTask(currentTaskInfo, notas);
        } else {
            const newCompletedTask: CompletedTask = {
                ...currentTaskInfo,
                status: 'Finalizada',
                accumulatedTime: finalTime,
                actualTime: finalTime,
                date: new Date().toLocaleDateString('es-AR'),
                userId: currentUser.id,
                taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
                completionStatus: currentTaskInfo.completionStatus || 'Finalizada',
                completionTimestamp: now,
                notas,
            };

            await completeTask(newCompletedTask);
        }

        await reEvaluateOtStatus(currentTaskInfo.otId);
        setCurrentTaskInfo(null);
    }, [currentTaskInfo, currentUser]);

    const onAction = useCallback(async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!currentTaskInfo || !currentUser || isProcessing) return;
        setIsProcessing(true);

        try {
            const operativeTime = calculateEffectiveTime(currentTaskInfo);
            const now = Date.now();

        let newStatus: CurrentTaskInfo['status'] = currentTaskInfo.status;
        let updates: Partial<CurrentTaskInfo> = {};

        switch (action) {
            case 'pause':
                newStatus = 'Pausada';
                updates.accumulatedTime = operativeTime;
                updates.lastStartTime = null;
                updates.activePauseId = await startActivity({
                    userId: currentUser.id,
                    date: new Date().toISOString().split('T')[0],
                    startTime: now,
                    type: 'pause'
                });
                if (currentTaskInfo.lastStartTime) {
                    // Escalón 1 & Adjustment: Dual Writing with flat metadata
                    await recordWorkSession({
                        userId: currentUser.id,
                        taskId: currentTaskInfo.uniqueId,
                        otId: currentTaskInfo.otId,
                        otCliente: currentTaskInfo.details?.cliente || 'N/A',
                        otEquipo: currentTaskInfo.details?.type ? `${currentTaskInfo.details.type} ${currentTaskInfo.details.power} ${currentTaskInfo.details.rpm} RPM` : 'N/A',
                        taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'Tarea',
                        startTime: currentTaskInfo.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - currentTaskInfo.lastStartTime) / 1000)
                    });
                }
                break;

            case 'resume':
                newStatus = 'En Proceso';
                if (payload?.fromLunch && currentTaskInfo.activeLunchId) {
                    await endActivity(currentTaskInfo.activeLunchId, now);
                    updates.activeLunchId = null;
                } else if (currentTaskInfo.activePauseId) {
                    await endActivity(currentTaskInfo.activePauseId, now, payload?.reason);
                    updates.activePauseId = null;
                }
                updates.lastStartTime = now;
                break;

            case 'lunch':
                newStatus = 'En Almuerzo';
                updates.accumulatedTime = operativeTime;
                updates.lastStartTime = now;
                updates.activeLunchId = await startActivity({
                    userId: currentUser.id,
                    date: new Date().toISOString().split('T')[0],
                    startTime: now,
                    type: 'lunch'
                });
                if (currentTaskInfo.lastStartTime && currentTaskInfo.status === 'En Proceso') {
                    // Escalón 1 & Adjustment: Dual Writing with flat metadata
                    await recordWorkSession({
                        userId: currentUser.id,
                        taskId: currentTaskInfo.uniqueId,
                        otId: currentTaskInfo.otId,
                        otCliente: currentTaskInfo.details?.cliente || 'N/A',
                        otEquipo: currentTaskInfo.details?.type ? `${currentTaskInfo.details.type} ${currentTaskInfo.details.power} ${currentTaskInfo.details.rpm} RPM` : 'N/A',
                        taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'Tarea',
                        startTime: currentTaskInfo.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - currentTaskInfo.lastStartTime) / 1000)
                    });
                }
                break;

            case 'finish':
                await handleFinishTask(operativeTime, payload.notes);
                return;

            case 'suspend':
                newStatus = 'Suspendida';
                const suspensionTimestamp = now;
                updates = { status: newStatus, suspensionReason: payload.reason, accumulatedTime: operativeTime, lastStartTime: null, suspensionTimestamp: suspensionTimestamp };
                if (currentTaskInfo.lastStartTime) {
                    // Escalón 1 & Adjustment: Dual Writing with flat metadata
                    await recordWorkSession({
                        userId: currentUser.id,
                        taskId: currentTaskInfo.uniqueId,
                        otId: currentTaskInfo.otId,
                        otCliente: currentTaskInfo.details?.cliente || 'N/A',
                        otEquipo: currentTaskInfo.details?.type ? `${currentTaskInfo.details.type} ${currentTaskInfo.details.power} ${currentTaskInfo.details.rpm} RPM` : 'N/A',
                        taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'Tarea',
                        startTime: currentTaskInfo.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - currentTaskInfo.lastStartTime) / 1000)
                    });
                }
                break;

            case 'request_suspend':
                newStatus = 'Esperando Autorización';
                const requestTime = now;
                updates = { status: newStatus, accumulatedTime: operativeTime, lastStartTime: null, requestTime };
                if (currentTaskInfo.lastStartTime) {
                    // Escalón 1 & Adjustment: Dual Writing with flat metadata
                    await recordWorkSession({
                        userId: currentUser.id,
                        taskId: currentTaskInfo.uniqueId,
                        otId: currentTaskInfo.otId,
                        otCliente: currentTaskInfo.details?.cliente || 'N/A',
                        otEquipo: currentTaskInfo.details?.type ? `${currentTaskInfo.details.type} ${currentTaskInfo.details.power} ${currentTaskInfo.details.rpm} RPM` : 'N/A',
                        taskName: currentTaskInfo.taskName || availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'Tarea',
                        startTime: currentTaskInfo.lastStartTime,
                        endTime: now,
                        duration: Math.floor((now - currentTaskInfo.lastStartTime) / 1000)
                    });
                }
                await createAuthorizationRequest({ ...currentTaskInfo, ...updates, accumulatedTime: operativeTime, taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A', uniqueId: currentTaskInfo.uniqueId, requestTime, suspensionReason: payload.reason, elapsedTime: currentTaskInfo.elapsedTime || 0 });
                toast({ title: "Solicitud Enviada", description: "Se ha enviado la solicitud de suspensión al coordinador." });
                break;
        }

        await updateTask(currentTaskInfo.uniqueId, {
            status: newStatus,
            ...updates
        });

        if (action === 'suspend') {
            toast({ title: "Tarea Suspendida", description: "La tarea ha sido movida a la lista de tareas suspendidas." });
        }
    } catch (error) {
        console.error("Action failed:", error);
        toast({ title: "Error", description: "No se pudo procesar la acción. Intente de nuevo.", variant: "destructive" });
    } finally {
        setIsProcessing(false);
    }
}, [currentTaskInfo, currentUser, handleFinishTask, toast, isProcessing]);


    const updateTimer = useCallback(() => {
        if (currentTaskInfo) {
            setCurrentTime(calculateEffectiveTime(currentTaskInfo));
        }
    }, [currentTaskInfo]);

    useEffect(() => {
        updateTimer();
        if (currentTaskInfo?.status === 'En Proceso') {
            intervalRef.current = setInterval(updateTimer, 1000);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [currentTaskInfo, updateTimer]);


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
                        title: "Solicitud Aprobada",
                        description: "Su tarea ha sido suspendida por el coordinador."
                    });
                }
                setCurrentTaskInfo(null);
                return;
            }

            const taskFromDb = querySnapshot.docs[0].data() as CurrentTaskInfo;

            const isDifferentTab = taskFromDb.activeTabId && taskFromDb.activeTabId !== tabId;
            const isStale = !taskFromDb.lastHeartbeat || (Date.now() - taskFromDb.lastHeartbeat > HEARTBEAT_THRESHOLD);

            if (isDifferentTab && isStale) {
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
                setCurrentTaskInfo(taskFromDb);
                setRejectionCountdown(10);
            } else {
                setCurrentTaskInfo(taskFromDb);
            }

            // Actualizar tiempo sugerido con lógica híbrida
            if (taskFromDb.details) {
                getTaskIdealTime(taskFromDb.details as any, taskFromDb.details.task).then(res => {
                    setSuggestedTime(res.time);
                });
            }
        }, (error) => {
            console.error("Error listening to task updates:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [currentUser?.id, tabId, router, toast]);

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

    useEffect(() => {
        if (rejectionCountdown !== null && rejectionCountdown > 0) {
            countdownIntervalRef.current = setInterval(() => {
                setRejectionCountdown(prev => (prev !== null ? prev - 1 : null));
            }, 1000);
        } else if (rejectionCountdown === 0) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setRejectionCountdown(null);
            onAction('resume');
        }

        return () => {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        };
    }, [rejectionCountdown, onAction]);

    const handleAutomaticSuspension = useCallback(async () => {
        if (!currentTaskInfo || !currentUser || currentTaskInfo.details.task === VARNISH_SESSION_TASK_ID) return;

        const todayStr = new Date().toISOString().split('T')[0];
        const sessionKey = `autoSuspensionDone_${todayStr}_${currentUser.id}`;
        sessionStorage.setItem(sessionKey, 'true');

        const { status, otId, details } = currentTaskInfo;
        const isInternalTask = otId === 'TAREA-INTERNA';
        const isExternalService = details.workType === 'external_service';
        const reason = 'final de jornada automático';

        if (isExternalService) return;

        if (status === 'En Proceso') {
            setSuspensionCountdown(10);
        } else if (status === 'Pausada') {
            if (currentTaskInfo.activePauseId) {
                await endActivity(currentTaskInfo.activePauseId, Date.now(), 'final de jornada automático');
            }
            if (isInternalTask) {
                onAction('finish', { notes: 'Finalizada automáticamente por fin de jornada.' });
            } else {
                onAction('suspend', { reason });
            }
        }
    }, [currentTaskInfo, currentUser, onAction]);


    useEffect(() => {
        if (!appSettings || !currentTaskInfo || !currentUser) return;

        const suspensionTime = appSettings.horaDeSuspensionAutomatica;
        if (!/^\d{2}:\d{2}$/.test(suspensionTime)) return;

        const checkTimeAndAct = () => {
            const todayStr = new Date().toISOString().split('T')[0];
            const sessionKey = `autoSuspensionDone_${todayStr}_${currentUser.id}`;
            if (sessionStorage.getItem(sessionKey)) return;

            const now = toZonedTime(new Date(), TIME_ZONE);
            const currentFormattedTime = formatTz(now, 'HH:mm', { timeZone: TIME_ZONE });

            if (currentFormattedTime >= suspensionTime) {
                if (suspensionCountdown === null && ['En Proceso', 'Pausada'].includes(currentTaskInfo.status)) {
                    handleAutomaticSuspension();
                }
            }
        };

        checkTimeAndAct();
        const checkInterval = setInterval(checkTimeAndAct, 5000);
        return () => clearInterval(checkInterval);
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
                    onAction('finish', { notes: 'Finalizada automáticamente por fin de jornada.' });
                } else {
                    onAction('suspend', { reason: 'final de jornada automático' });
                }
            }
            setSuspensionCountdown(null);
        }

        return () => {
            if (countdownIntervalRef.current) clearTimeout(countdownIntervalRef.current);
        };
    }, [suspensionCountdown, currentTaskInfo, onAction]);


    const getDisplayRpm = (details: Partial<OTDetails>) => {
        if (details.rpm === 'Otras' && details.customRpm) {
            return `${details.customRpm} RPM`;
        }
        return details.rpm ? `${details.rpm} RPM` : '';
    }

    const selectedTaskLabel = currentTaskInfo?.taskName || availableTasks.find(t => t.id === currentTaskInfo?.details.task)?.label || '';

    const fromUserName = currentTaskInfo?.transferInfo?.fromUserId
        ? userDatabase.users.find(u => u.id === currentTaskInfo.transferInfo?.fromUserId)?.name || 'N/A'
        : 'N/A';

    const inheritedTime = currentTaskInfo?.elapsedTime || 0;

    const relevantSpecifications = currentTaskInfo?.details.clientSpecifications?.filter(spec =>
        currentTaskInfo?.details.task && spec.tasks.includes(currentTaskInfo.details.task)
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

    const showBenchTerminalButton = ['desarmado_presupuesto', 'armado_ensayos'].includes(currentTaskInfo.details.task);

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold">Tarea en Curso</h1>
                    <p className="text-muted-foreground">
                        Actualmente trabajando en {selectedTaskLabel}.
                    </p>
                </div>
                {showBenchTerminalButton && (
                    <Button asChild variant="outline" size="lg" className="bg-primary/5 border-primary/20 text-primary hover:bg-primary/10 h-14 px-8 text-base font-bold shadow-sm">
                        <Link href={`/dashboard/admin/bench-terminal?otId=${currentTaskInfo.otId}&taskId=${currentTaskInfo.uniqueId}`}>
                            <ClipboardList className="mr-2 h-6 w-6" />
                            Planilla de Diagnóstico
                        </Link>
                    </Button>
                )}
            </div>
            <Card className='mb-4'>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Detalles de la OT: {currentTaskInfo.otId} - {currentTaskInfo.details.cliente}</CardTitle>
                            <CardDescription>{currentTaskInfo.details.power} / {getDisplayRpm(currentTaskInfo.details)} / {currentTaskInfo.details.tension}</CardDescription>
                            {currentTaskInfo.completionStatus === 'Recibida' && (
                                <p className="text-sm text-blue-600 mt-2 font-medium">
                                    Tarea transferida de {fromUserName} (Tiempo acumulado: {formatHoursAndMinutes(inheritedTime / 3600)}).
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
                suggestedTime={suggestedTime}
                onAction={onAction}
                finishButtonText='Finalizar Tarea'
                isBatchTask={false}
                batchTaskCount={0}
                currentTime={currentTime}
                suspensionCountdown={suspensionCountdown}
                isProcessing={isProcessing}
            />
        </div>
    );
}
