// src/app/dashboard/tasks/current/varnish-session/page.tsx
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, PlusCircle, Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { availableTasks, VARNISH_TASK_ID, VARNISH_SESSION_TASK_ID, suggestedTimes } from '@/lib/constants';
import { formatHoursAndMinutes } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { TaskTracker } from '@/components/task-tracker';
import { getOts, updateTask, completeTask, createAuthorizationRequest, logDailyActivity, addDoc, collection, getTasksForOt, reEvaluateOtStatus, recordWorkSession } from '@/lib/firestore';
import { onSnapshot, query, where, doc, deleteDoc, writeBatch, getDocs, updateDoc as firestoreUpdateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { FuelCanIcon } from '@/components/icons/fuel-can-icon';
import type { OT, CurrentTaskInfo, CompletedTask, OTDetails, TaskStatus } from '@/lib/types';


export default function VarnishSessionPage() {
    const [sessionInfo, setSessionInfo] = useState<CurrentTaskInfo | null>(null);
    const [batchOts, setBatchOts] = useState<OT[]>([]);
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [allTasks, setAllTasks] = useState<CurrentTaskInfo[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentTime, setCurrentTime] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    
    const { user: currentUser, tabId } = useTabSession();
    const { toast } = useToast();
    const router = useRouter();
    const routerRef = useRef(router);

    // Load static data
    useEffect(() => {
        const loadStaticData = async () => {
            try {
                const firestoreOts = await getOts();
                setAllOts(firestoreOts);
    
                const tasksSnapshot = await getDocs(collection(db, 'tasks'));
                setAllTasks(tasksSnapshot.docs.map(doc => doc.data() as CurrentTaskInfo));
            } catch (error) {
                console.error("Failed to load initial data:", error);
            }
        };
        loadStaticData();
    }, []);

    // Listen to the user's specific varnish session
    useEffect(() => {
        if (!currentUser) {
            setIsLoading(false);
            return;
        }

        const q = query(
            collection(db, 'tasks'),
            where("userId", "==", currentUser.id),
            where("details.task", "==", VARNISH_SESSION_TASK_ID),
            where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"])
        );
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (snapshot.empty) {
                setSessionInfo(null);
                routerRef.current.replace('/dashboard/tasks');
            } else {
                const docData = snapshot.docs[0];
                const taskFromDb = { ...docData.data(), uniqueId: docData.id } as CurrentTaskInfo;
                setSessionInfo(taskFromDb);
            }
            setIsLoading(false);
        }, (error) => {
            console.error("Error listening to varnish session:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [currentUser]);


    const calculateElapsedTime = useCallback(() => {
        if (!sessionInfo || sessionInfo.status !== 'En Proceso' || !sessionInfo.lastStartTime) {
            return sessionInfo?.accumulatedTime || 0;
        }
        const now = Date.now();
        const activeDuration = Math.floor((now - sessionInfo.lastStartTime) / 1000);
        return (sessionInfo.accumulatedTime || 0) + activeDuration;
    }, [sessionInfo]);

    // Update the timer
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (sessionInfo?.status === 'En Proceso') {
            interval = setInterval(() => {
                setCurrentTime(calculateElapsedTime());
            }, 1000);
        } else {
            setCurrentTime(sessionInfo?.accumulatedTime || 0);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [sessionInfo, calculateElapsedTime]);


    useEffect(() => {
        if (sessionInfo && allOts.length > 0) {
            const batchOtIds = sessionInfo.varnishBatchOtIds || [];
            const newBatchOts = allOts.filter(ot => batchOtIds.includes(ot.id));
            setBatchOts(newBatchOts);
        }
    }, [sessionInfo, allOts]);

    const tasksByOtId = useMemo(() => {
        const map = new Map<string, CurrentTaskInfo[]>();
        allTasks.forEach(task => {
            if (!map.has(task.otId)) {
                map.set(task.otId, []);
            }
            map.get(task.otId)!.push(task);
        });
        return map;
    }, [allTasks]);


    const searchResults = useMemo(() => {
        if (!searchQuery) return [];
        const query = searchQuery.toLowerCase();

        return allOts.filter(ot => {
            const searchMatch = ot.id.toLowerCase().includes(query) || ot.cliente?.toLowerCase().includes(query);
            if (!searchMatch) return false;
            if (batchOts.some(batchOt => batchOt.id === ot.id)) return false;

            const otTasks = tasksByOtId.get(ot.id) || [];
            const hasVarnishTask = otTasks.some(task => task.details.task === VARNISH_TASK_ID);
            return hasVarnishTask;
        }).slice(0, 5);
    }, [searchQuery, allOts, batchOts, tasksByOtId]);

    const handleAddOt = async (ot: OT) => {
        if (!currentUser || !sessionInfo || !sessionInfo.uniqueId) return;
        const currentBatchIds = sessionInfo.varnishBatchOtIds || [];
        const newBatchIds = [...currentBatchIds, ot.id];
        await updateTask(sessionInfo.uniqueId, { varnishBatchOtIds: newBatchIds });
        setSearchQuery('');
        toast({ title: `OT ${ot.id} añadida al lote.` });
    };
    
    const handleRemoveOt = async (otId: string) => {
        if (!currentUser || !sessionInfo || !sessionInfo.uniqueId) return;
        const currentBatchIds = sessionInfo.varnishBatchOtIds || [];
        const newBatchIds = currentBatchIds.filter(id => id !== otId);
        await updateTask(sessionInfo.uniqueId, { varnishBatchOtIds: newBatchIds });
    };

    const handleCancelSession = async () => {
        if (!currentUser || !sessionInfo || !sessionInfo.uniqueId) return;
        try {
            await deleteDoc(doc(db, 'tasks', sessionInfo.uniqueId));
            toast({ title: "Sesión Cancelada", description: "Has vuelto al panel de tareas.", variant: "destructive" });
        } catch (error) {
            console.error("Error cancelling session:", error);
            toast({ title: "Error", description: "No se pudo cancelar la sesión.", variant: "destructive" });
        }
    };

    const handleTaskAction = async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!sessionInfo || !currentUser || !sessionInfo.uniqueId) return;
    
        const finalTime = currentTime;
        let newStatus: TaskStatus = sessionInfo.status;
        let updates: Partial<CurrentTaskInfo> = {};
    
        switch (action) {
            case 'pause':
                newStatus = 'Pausada';
                 if (sessionInfo.lastStartTime) {
                    // Escalón 1: Manual activity for dual write
                    await logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], startTime: Date.now(), type: 'pause' });
                }
                break;
            case 'resume':
                newStatus = 'En Proceso';
                updates.lastStartTime = Date.now();
                break;
            case 'lunch':
                newStatus = 'En Almuerzo';
                if (sessionInfo.lastStartTime) {
                     await logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], startTime: Date.now(), type: 'pause' });
                }
                updates.lastStartTime = Date.now();
                break;
            case 'finish':
                await handleFinishSession(finalTime, payload.notes);
                return;
            case 'suspend':
                newStatus = 'Suspendida';
                updates = { suspensionReason: payload.reason, elapsedTime: finalTime, accumulatedTime: finalTime, lastStartTime: null, suspensionTimestamp: Date.now() };
                router.push('/dashboard/tasks');
                toast({ title: "Sesión Suspendida" });
                break;
            case 'request_suspend':
                 newStatus = 'Esperando Autorización';
                const requestTime = Date.now();
                updates = { accumulatedTime: finalTime, lastStartTime: null, requestTime };
                await createAuthorizationRequest({ ...sessionInfo, ...updates, status: newStatus, elapsedTime: finalTime, taskName: 'Sesión de Barnizado', uniqueId: sessionInfo.uniqueId, requestTime, suspensionReason: payload.reason });
                toast({ title: "Solicitud Enviada" });
                break;
        }
    
        const updatedTask: Partial<CurrentTaskInfo> = {
            status: newStatus,
            accumulatedTime: finalTime,
            lastStartTime: newStatus === 'En Proceso' || newStatus === 'En Almuerzo' ? updates.lastStartTime || Date.now() : null,
            ...updates
        };
        
        await updateTask(sessionInfo.uniqueId, updatedTask);
    };
    
    const handleFinishSession = async (finalTime: number, notes: string) => {
        if (!sessionInfo || !currentUser || !sessionInfo.varnishBatchOtIds || sessionInfo.varnishBatchOtIds.length === 0) return;
    
        const otIds = sessionInfo.varnishBatchOtIds;
        if (otIds.length === 0) return;
    
        const tasksQuery = query(
            collection(db, 'tasks'),
            where('otId', 'in', otIds),
            where('details.task', '==', VARNISH_TASK_ID),
            where('status', '==', 'Pendiente')
        );
        const pendingTasksSnapshot = await getDocs(tasksQuery);
    
        const pendingTasksMap = new Map<string, { id: string; data: CurrentTaskInfo }>();
        pendingTasksSnapshot.forEach(doc => {
            const task = { ...doc.data(), uniqueId: doc.id } as CurrentTaskInfo;
            pendingTasksMap.set(task.otId, { id: doc.id, data: task });
        });
    
        const otsWithPendingTask = otIds.filter(otId => pendingTasksMap.has(otId));
        if (otsWithPendingTask.length === 0) {
            toast({ title: "Error", description: "Ninguna de las OTs en el lote tiene una tarea de barnizado pendiente.", variant: "destructive" });
            return;
        }
    
        const totalRealSeconds = finalTime;
        const otsInBatchWithTime = otsWithPendingTask.map(otId => {
            const otData = allOts.find(ot => ot.id === otId)!;
            const powerKey = otData.power as keyof typeof suggestedTimes;
            const timeInHours = suggestedTimes[powerKey]?.[VARNISH_TASK_ID] ?? 0;
            return { otData, suggestedTimeInSeconds: timeInHours * 3600 };
        });
    
        const totalSuggestedSeconds = otsInBatchWithTime.reduce((acc, item) => acc + item.suggestedTimeInSeconds, 0);
        const now = Date.now();
        const batch = writeBatch(db);
    
        for (const item of otsInBatchWithTime) {
            const ot = item.otData;
            const pendingTaskInfo = pendingTasksMap.get(ot.id);
            if (!pendingTaskInfo) continue;
    
            const weight = totalSuggestedSeconds > 0 ? item.suggestedTimeInSeconds / totalSuggestedSeconds : 1 / otsInBatchWithTime.length;
            const actualTime = totalSuggestedSeconds > 0 ? totalRealSeconds * weight : totalRealSeconds / otsInBatchWithTime.length;
            const roundedActualTime = Math.round(actualTime);

            // Escalón 1 & Adjustment: Manual recording of work session for each OT in batch with flat metadata
            await recordWorkSession({
                userId: currentUser.id,
                taskId: pendingTaskInfo.id,
                otId: ot.id,
                otCliente: ot.cliente || 'N/A',
                otEquipo: `${ot.type} ${ot.power} ${ot.rpm} RPM`,
                taskName: 'Barnizado (Lote)',
                startTime: sessionInfo.startTime,
                endTime: now,
                duration: roundedActualTime
            });

            const taskRef = doc(db, 'tasks', pendingTaskInfo.id);
            batch.update(taskRef, {
                status: 'Finalizada',
                actualTime: roundedActualTime,
                accumulatedTime: roundedActualTime,
                completionTimestamp: now,
                date: new Date(now).toLocaleDateString('es-AR'),
                notes: notes,
                userId: currentUser.id,
                startTime: sessionInfo.startTime,
            });
        }
        
        const sessionTaskRef = doc(db, 'tasks', sessionInfo.uniqueId);
        batch.delete(sessionTaskRef);
    
        try {
            await batch.commit();
            for (const otId of otsWithPendingTask) {
                await reEvaluateOtStatus(otId);
            }
            toast({ title: "Sesión de Barnizado Finalizada", description: `${otsWithPendingTask.length} tareas registradas.` });
        } catch (error) {
            console.error("Error finalizing varnish session:", error);
            toast({ title: "Error", description: "No se pudo finalizar la sesión.", variant: "destructive" });
        }
    };
    
    if (isLoading || !sessionInfo) {
        return <div className="flex h-full w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><FuelCanIcon /> Sesión de Barnizado en Curso</h1>
                <p className="text-muted-foreground">
                    Añada OTs al lote y finalice la sesión para registrar los tiempos de forma proporcional.
                </p>
            </div>
            
            <TaskTracker
                key={sessionInfo.uniqueId}
                taskInfo={sessionInfo}
                taskName="Sesión de Barnizado"
                suggestedTime={null}
                onAction={handleTaskAction}
                finishButtonText="Finalizar Lote"
                isBatchTask={true}
                batchTaskCount={batchOts.length}
                currentTime={currentTime}
                suspensionCountdown={null}
            />

            <Card>
                <CardHeader>
                     <CardTitle>Añadir OT al Lote</CardTitle>
                     <CardDescription>Busque por número de OT o cliente.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-grow">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                id="ot-search"
                                placeholder="Buscar OT que requiera barnizado..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                    {searchResults.length > 0 && (
                        <div className="mt-2 border rounded-md">
                            {searchResults.map(ot => (
                                <div key={ot.id} className="flex items-center justify-between p-2 border-b last:border-b-0">
                                    <span>{ot.id} - {ot.cliente}</span>
                                    <Button size="sm" variant="ghost" onClick={() => handleAddOt(ot)}><PlusCircle className="mr-2"/>Añadir</Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Lote de Barnizado Actual ({batchOts.length} OTs)</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT Nº</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Especificaciones</TableHead>
                                <TableHead>T. Sugerido</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {batchOts.length > 0 ? batchOts.map(ot => {
                                const powerKey = ot.power as keyof typeof suggestedTimes;
                                const suggestedTime = suggestedTimes[powerKey]?.[VARNISH_TASK_ID] ?? null;
                                return (
                                <TableRow key={ot.id}>
                                    <TableCell className="font-mono">{ot.id}</TableCell>
                                    <TableCell>{ot.cliente}</TableCell>
                                    <TableCell>{ot.power} / {ot.rpm} RPM</TableCell>
                                    <TableCell>{formatHoursAndMinutes(suggestedTime)}</TableCell>
                                    <TableCell className="text-right">
                                         <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                                                    <Trash2/>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        {batchOts.length > 1 
                                                            ? `Se quitará la OT ${ot.id} del lote de barnizado.`
                                                            : `Esta es la última OT del lote. Al quitarla, se cancelará y finalizará toda la sesión de barnizado.`
                                                        }
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => batchOts.length > 1 ? handleRemoveOt(ot.id) : handleCancelSession()}>
                                                        {batchOts.length > 1 ? 'Sí, quitar OT' : 'Sí, cancelar sesión'}
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                                )
                            }) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24">Aún no hay OTs en el lote.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
