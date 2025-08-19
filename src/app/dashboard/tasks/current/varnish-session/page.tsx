// src/app/dashboard/tasks/current/varnish-session/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, PlusCircle, Trash2, QrCode, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { availableTasks, suggestedTimes as suggestedTimesData, VARNISH_TASK_ID, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import type { OT } from '../../../ots/page';
import { formatHoursAndMinutes } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { CurrentTaskInfo, CompletedTask, OTDetails } from '../page';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { QrScanner } from '@/components/qr-scanner';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { TaskTracker, TaskStatus } from '@/components/task-tracker';
import { getOts, updateTask, completeTask, createAuthorizationRequest, logDailyActivity, addDoc, collection, updateDoc } from '@/lib/firestore';
import { onSnapshot, query, where, doc, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { FuelCanIcon } from '@/components/icons/fuel-can-icon';


export default function VarnishSessionPage() {
    const [sessionInfo, setSessionInfo] = useState<CurrentTaskInfo | null>(null);
    const [batchOts, setBatchOts] = useState<OT[]>([]);
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [allTasks, setAllTasks] = useState<CurrentTaskInfo[]>([]); // To resolve task types
    const [searchQuery, setSearchQuery] = useState('');
    const [qrScannerOpen, setQrScannerOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    
    const { user: currentUser, tabId } = useTabSession();
    const { toast } = useToast();
    const router = useRouter();

    const calculateElapsedTime = useCallback(() => {
        if (!sessionInfo) return 0;
        const { accumulatedTime = 0, lastStartTime, status } = sessionInfo;
        if (status !== 'En Proceso' || !lastStartTime) {
            return accumulatedTime;
        }
        const now = Date.now();
        const activeDuration = Math.floor((now - lastStartTime) / 1000);
        return accumulatedTime + activeDuration;
    }, [sessionInfo]);

    useEffect(() => {
        if (sessionInfo?.status === 'En Proceso') {
            setCurrentTime(calculateElapsedTime());
            const interval = setInterval(() => setCurrentTime(calculateElapsedTime()), 1000);
            return () => clearInterval(interval);
        } else if (sessionInfo) {
            setCurrentTime(sessionInfo.accumulatedTime || 0);
        } else {
             setCurrentTime(0);
        }
    }, [sessionInfo, calculateElapsedTime]);


    const loadInitialOts = useCallback(async () => {
        try {
            const firestoreOts = await getOts();
            setAllOts(firestoreOts);
        } catch (error) {
            console.error("Failed to load OTs:", error);
        }
    }, []);

    useEffect(() => {
        loadInitialOts();
        
        // Also fetch all tasks to check for barnizado requirement
        const tasksUnsubscribe = onSnapshot(collection(db, 'tasks'), (snapshot) => {
            setAllTasks(snapshot.docs.map(doc => doc.data() as CurrentTaskInfo));
        });

        return () => {
            tasksUnsubscribe();
        }
    }, [loadInitialOts]);
    
    useEffect(() => {
        if (!currentUser) return;

        const q = query(collection(db, 'tasks'), where("userId", "==", currentUser.id), where("details.task", "==", VARNISH_SESSION_TASK_ID), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
        
        const sessionInfoRef = { current: sessionInfo };
        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (snapshot.empty) {
                if (sessionInfoRef.current) { // if there was a session before, it means it just ended/was deleted
                    router.replace('/dashboard/tasks');
                }
                setSessionInfo(null);
                return;
            }
            const docData = snapshot.docs[0];
            const taskFromDb = { ...docData.data(), uniqueId: docData.id } as CurrentTaskInfo;
            setSessionInfo(taskFromDb);

        }, (error) => {
            console.error("Error listening to varnish session:", error);
        });
        sessionInfoRef.current = sessionInfo;

        return () => unsubscribe();
    }, [currentUser, router, sessionInfo]);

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

            // Check if already in the batch
            if (batchOts.some(batchOt => batchOt.id === ot.id)) return false;

            // Old method: check tasks array directly for the slug
            const hasVarnishTaskOld = ot.tasks?.includes(VARNISH_TASK_ID);

            // New method: check the related task documents
            const otTasks = tasksByOtId.get(ot.id) || [];
            const hasVarnishTaskNew = otTasks.some(task => task.details.task === VARNISH_TASK_ID);

            return hasVarnishTaskOld || hasVarnishTaskNew;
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
            setSessionInfo(null);
            toast({ title: "Sesión Cancelada", description: "Has vuelto al panel de tareas.", variant: "destructive" });
        } catch (error) {
            console.error("Error cancelling session:", error);
            toast({ title: "Error", description: "No se pudo cancelar la sesión.", variant: "destructive" });
        }
    };

    const handleScanSuccess = (decodedText: string) => {
        setQrScannerOpen(false);
        const ot = allOts.find(o => o.id.toLowerCase() === decodedText.toLowerCase());
        if (ot) {
             const otTasks = tasksByOtId.get(ot.id) || [];
             const hasVarnishTaskNew = otTasks.some(task => task.details.task === VARNISH_TASK_ID);

            if (ot.tasks?.includes(VARNISH_TASK_ID) || hasVarnishTaskNew) {
                if (!batchOts.some(batchOt => batchOt.id === ot.id)) {
                    handleAddOt(ot);
                } else {
                    toast({ title: "OT ya en el lote", variant: "destructive" });
                }
            } else {
                toast({ title: "Tarea de Barnizado no requerida para esta OT", variant: "destructive" });
            }
        } else {
            toast({ title: "OT no encontrada", variant: "destructive" });
        }
    };

    const handleTaskAction = async (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => {
        if (!sessionInfo || !currentUser || !sessionInfo.uniqueId) return;
    
        const finalTime = calculateElapsedTime();
        let newStatus: TaskStatus = sessionInfo.status;
        let updates: Partial<CurrentTaskInfo> = {};
    
        switch (action) {
            case 'pause':
                newStatus = 'Pausada';
                 if (sessionInfo.lastStartTime) {
                    logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], duration: finalTime - sessionInfo.accumulatedTime, timestamp: Date.now(), type: 'pause' });
                }
                break;
            case 'resume':
                newStatus = 'En Proceso';
                updates.lastStartTime = Date.now();
                break;
            case 'lunch':
                newStatus = 'En Almuerzo';
                if (sessionInfo.lastStartTime) {
                     logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], duration: finalTime - sessionInfo.accumulatedTime, timestamp: Date.now(), type: 'pause' });
                }
                updates.lastStartTime = Date.now();
                break;
            case 'finish':
                await handleFinishSession(finalTime, payload.notes);
                return;
            case 'suspend':
                if (payload.reason === 'final de jornada') {
                    await logDailyActivity({ userId: currentUser.id, date: new Date().toISOString().split('T')[0], timestamp: Date.now(), type: 'end_workday' });
                }
                newStatus = 'Suspendida';
                updates = { suspensionReason: payload.reason, elapsedTime: finalTime, accumulatedTime: finalTime, lastStartTime: null, suspensionTimestamp: Date.now() };
                router.push('/dashboard/tasks');
                toast({ title: "Sesión Suspendida", description: "La sesión ha sido movida a la lista de tareas suspendidas." });
                break;
            case 'request_suspend':
                 newStatus = 'Esperando Autorización';
                const requestTime = Date.now();
                updates = { accumulatedTime: finalTime, lastStartTime: null, requestTime };
                await createAuthorizationRequest({ ...sessionInfo, ...updates, status: newStatus, elapsedTime: finalTime, taskName: 'Sesión de Barnizado', uniqueId: sessionInfo.uniqueId, requestTime, suspensionReason: payload.reason });
                toast({ title: "Solicitud Enviada", description: "Se ha enviado la solicitud de suspensión al coordinador." });
                break;
        }
    
        const updatedTask: CurrentTaskInfo = {
            ...sessionInfo,
            status: newStatus,
            accumulatedTime: finalTime,
            lastStartTime: newStatus === 'En Proceso' || newStatus === 'En Almuerzo' ? updates.lastStartTime || Date.now() : null,
            ...updates
        };
        
        setSessionInfo(updatedTask);
        await updateTask(sessionInfo.uniqueId, { 
            status: newStatus, 
            accumulatedTime: finalTime, 
            lastStartTime: updatedTask.lastStartTime, 
            ...updates 
        });
    };
    
    const handleFinishSession = async (finalTime: number, notes: string) => {
        if (!sessionInfo || !currentUser || !sessionInfo.varnishBatchOtIds || sessionInfo.varnishBatchOtIds.length === 0) return;
    
        const otIds = sessionInfo.varnishBatchOtIds;
        if (otIds.length === 0) return;

        const q = query(collection(db, 'ots'), where('id', 'in', otIds));
        const otDocs = await getDocs(q);
        const currentBatchOtData = otDocs.docs.map(d => d.data() as OT);
        
        if (currentBatchOtData.length !== otIds.length) {
            toast({ title: "Error de Sincronización", description: "Algunas OTs del lote no se encontraron. La sesión no puede finalizar.", variant: "destructive" });
            return;
        }
    
        const totalRealSeconds = finalTime;
        const varnishTaskLabel = availableTasks.find(t => t.id === VARNISH_TASK_ID)?.label || 'Barnizado';
    
        const otsWithSuggestedTime = currentBatchOtData.map(ot => {
            const powerKey = ot.power as keyof typeof suggestedTimesData;
            const timeInHours = suggestedTimesData[powerKey]?.[VARNISH_TASK_ID] ?? 0;
            return { ...ot, suggestedTimeInSeconds: timeInHours * 3600 };
        });
    
        const totalSuggestedSeconds = otsWithSuggestedTime.reduce((acc, ot) => acc + ot.suggestedTimeInSeconds, 0);
        const now = Date.now();
    
        const batch = writeBatch(db);
    
        otsWithSuggestedTime.forEach(ot => {
            const weight = totalSuggestedSeconds > 0 ? ot.suggestedTimeInSeconds / totalSuggestedSeconds : 1 / currentBatchOtData.length;
            const actualTime = totalSuggestedSeconds > 0 ? totalRealSeconds * weight : totalRealSeconds / currentBatchOtData.length;
            
            const details: OTDetails = { ...ot, task: VARNISH_TASK_ID };
            const newCompletedTaskId = `${ot.id}-${VARNISH_TASK_ID}-${currentUser.id}-${now}-${Math.random()}`;
    
            const { varnishBatchOtIds, ...sessionDataForTask } = sessionInfo;
    
            const newCompletedTask: CompletedTask = {
                ...(sessionDataForTask as Omit<CurrentTaskInfo, 'varnishBatchOtIds'>),
                uniqueId: newCompletedTaskId,
                otId: ot.id,
                details,
                suggestedTime: ot.suggestedTimeInSeconds / 3600,
                userId: currentUser.id,
                startTime: sessionInfo.startTime, 
                status: 'Finalizada',
                actualTime: Math.round(actualTime),
                date: new Date().toLocaleDateString('es-AR'),
                taskName: varnishTaskLabel,
                notes,
                completionTimestamp: now,
            };
            
            const taskRef = doc(db, 'tasks', newCompletedTaskId);
            batch.set(taskRef, newCompletedTask);
        });
        
        const sessionTaskRef = doc(db, 'tasks', sessionInfo.uniqueId);
        batch.delete(sessionTaskRef);
    
        try {
            await batch.commit();
            setSessionInfo(null);
            toast({ title: "Sesión de Barnizado Finalizada", description: `${currentBatchOtData.length} tareas han sido registradas.` });
        } catch (error) {
            console.error("Error finalizing varnish session:", error);
            toast({ title: "Error", description: "No se pudo finalizar la sesión.", variant: "destructive" });
        }
    };
    
    if (!sessionInfo) {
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
                     <CardDescription>Busque por número de OT o cliente, o escanee un código QR.</CardDescription>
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
                         <Dialog open={qrScannerOpen} onOpenChange={setQrScannerOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><QrCode className="mr-2"/> Escanear QR</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <div className="w-full max-w-sm mx-auto border-2 border-dashed rounded-lg p-4 mt-4">
                                    <QrScanner onScanSuccess={handleScanSuccess} onScanError={(e) => console.error(e)} />
                                </div>
                            </DialogContent>
                        </Dialog>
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
                                const powerKey = ot.power as keyof typeof suggestedTimesData;
                                const suggestedTime = suggestedTimesData[powerKey]?.[VARNISH_TASK_ID] ?? null;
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
