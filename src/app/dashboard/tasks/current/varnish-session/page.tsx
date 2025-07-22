
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Wind, PlusCircle, Trash2, QrCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { availableTasks, suggestedTimes as suggestedTimesData, VARNISH_TASK_ID } from '@/lib/constants';
import { initialOts } from '@/lib/mock-data';
import type { OT } from '../../../ots/page';
import { formatHoursAndMinutes } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { CurrentTaskInfo, CompletedTask, OTDetails } from '../page';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { QrScanner } from '@/components/qr-scanner';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { TaskTracker, TaskStatus } from '@/components/task-tracker';
import type { AuthorizationRequest } from '../../../authorizations/page';


const OT_STORAGE_KEY = 'ots_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const VARNISH_SESSION_OTS_KEY = 'varnish_session_ots_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';

export default function VarnishSessionPage() {
    const [sessionInfo, setSessionInfo] = useState<CurrentTaskInfo | null>(null);
    const [batchOts, setBatchOts] = useState<OT[]>([]);
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [qrScannerOpen, setQrScannerOpen] = useState(false);
    
    const { user: currentUser } = useTabSession();
    const { toast } = useToast();
    const router = useRouter();

    const loadData = useCallback(() => {
        if (!currentUser) return;
        try {
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            const taskFromStorage = allTasksMap[currentUser.id];
            
            if (!taskFromStorage || taskFromStorage.details.task !== VARNISH_TASK_ID) {
                router.replace('/dashboard/tasks');
                return;
            }
            setSessionInfo(taskFromStorage);

            const storedOts = localStorage.getItem(OT_STORAGE_KEY);
            setAllOts(storedOts ? JSON.parse(storedOts) : initialOts);
            
            const storedBatchOts = localStorage.getItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`);
            setBatchOts(storedBatchOts ? JSON.parse(storedBatchOts) : []);

        } catch (error) {
            console.error("Failed to load session data from localStorage:", error);
        }
    }, [currentUser, router]);

    // Initial data load from localStorage on component mount
    useEffect(() => {
        loadData();
    }, [loadData]);
    
    // Effect to LISTEN for external changes from other tabs
    useEffect(() => {
        const handleStorageChange = (e: StorageEvent) => {
             if (!currentUser) return;
             // If the change is to our batch key, reload the batch state
             if (e.key === `${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`) {
                const storedBatchOts = localStorage.getItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`);
                setBatchOts(storedBatchOts ? JSON.parse(storedBatchOts) : []);
             }
             // If the current task map changes, reload the session info
             if (e.key === CURRENT_TASKS_KEY) {
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                const taskFromStorage = allTasksMap[currentUser.id];
                if (!taskFromStorage || taskFromStorage.details.task !== VARNISH_TASK_ID) {
                   router.replace('/dashboard/tasks');
                } else {
                   setSessionInfo(taskFromStorage);
                }
             }
        };
        
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [currentUser, router]);


    const searchResults = useMemo(() => {
        if (!searchQuery) return [];
        const query = searchQuery.toLowerCase();
        return allOts.filter(ot => 
            (ot.id.toLowerCase().includes(query) || ot.cliente?.toLowerCase().includes(query))
            && ot.tasks?.includes(VARNISH_TASK_ID)
            && !batchOts.some(batchOt => batchOt.id === ot.id)
        ).slice(0, 5);
    }, [searchQuery, allOts, batchOts]);

    const handleAddOt = (ot: OT) => {
        const newBatch = [...batchOts, ot];
        setBatchOts(newBatch);
        if (currentUser) {
            localStorage.setItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`, JSON.stringify(newBatch));
            window.dispatchEvent(new StorageEvent('storage', { key: `${VARNISH_SESSION_OTS_KEY}_${currentUser.id}` }));
        }
        setSearchQuery('');
        toast({ title: `OT ${ot.id} añadida al lote.` });
    };
    
    const handleRemoveOt = (otId: string) => {
        const newBatch = batchOts.filter(ot => ot.id !== otId);
        setBatchOts(newBatch);
        if (currentUser) {
            localStorage.setItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`, JSON.stringify(newBatch));
            window.dispatchEvent(new StorageEvent('storage', { key: `${VARNISH_SESSION_OTS_KEY}_${currentUser.id}` }));
        }
    };

    const handleCancelSession = () => {
        if (!currentUser) return;
        try {
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            delete allTasksMap[currentUser.id];
            
            if (Object.keys(allTasksMap).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }
            
            localStorage.removeItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`);

            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));
            toast({ title: "Sesión Cancelada", description: "Has vuelto al panel de tareas.", variant: "destructive" });
            router.push('/dashboard/tasks');
        } catch (error) {
            console.error("Error cancelling session:", error);
            toast({ title: "Error", description: "No se pudo cancelar la sesión.", variant: "destructive" });
        }
    };

    const handleScanSuccess = (decodedText: string) => {
        setQrScannerOpen(false);
        const ot = allOts.find(o => o.id.toLowerCase() === decodedText.toLowerCase());
        if (ot) {
            if (ot.tasks?.includes(VARNISH_TASK_ID)) {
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
    
    const handleFinishSession = (finalTime: number) => {
        if (!sessionInfo || !currentUser || batchOts.length === 0) return;

        const totalRealSeconds = finalTime;
        const varnishTaskLabel = availableTasks.find(t => t.id === VARNISH_TASK_ID)?.label || 'Barnizado';

        const otsWithSuggestedTime = batchOts.map(ot => {
            const powerKey = ot.power as keyof typeof suggestedTimesData;
            const timeInHours = suggestedTimesData[powerKey]?.[varnishTaskLabel] ?? 0;
            return { ...ot, suggestedTimeInSeconds: timeInHours * 3600 };
        });

        const totalSuggestedSeconds = otsWithSuggestedTime.reduce((acc, ot) => acc + ot.suggestedTimeInSeconds, 0);

        const newCompletedTasks: CompletedTask[] = otsWithSuggestedTime.map(ot => {
            const weight = totalSuggestedSeconds > 0 ? ot.suggestedTimeInSeconds / totalSuggestedSeconds : 1 / batchOts.length;
            const actualTime = totalSuggestedSeconds > 0 ? totalRealSeconds * weight : totalRealSeconds / batchOts.length;
            
            const details: OTDetails = { ...ot, task: VARNISH_TASK_ID };

            return {
                details,
                suggestedTime: ot.suggestedTimeInSeconds / 3600,
                userId: currentUser.id,
                startTime: sessionInfo.startTime, 
                status: 'Finalizada',
                actualTime: Math.round(actualTime),
                date: new Date().toLocaleDateString('es-AR'),
                taskName: varnishTaskLabel
            };
        });

        try {
            // Add to completed tasks
            const storedCompleted = localStorage.getItem(COMPLETED_TASKS_KEY);
            const completedTasks = storedCompleted ? JSON.parse(storedCompleted) : [];
            localStorage.setItem(COMPLETED_TASKS_KEY, JSON.stringify([...newCompletedTasks, ...completedTasks]));

            // Remove current task
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            delete allTasksMap[currentUser.id];
            
            if (Object.keys(allTasksMap).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }
            
            // Clear batch
            localStorage.removeItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`);

            // Dispatch events to notify other tabs/components
            window.dispatchEvent(new StorageEvent('storage', { key: COMPLETED_TASKS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));

            toast({ title: "Sesión de Barnizado Finalizada", description: `${batchOts.length} tareas han sido registradas.` });
            router.push('/dashboard/tasks');

        } catch (error) {
            console.error("Error finalizing varnish session:", error);
            toast({ title: "Error", description: "No se pudo finalizar la sesión.", variant: "destructive" });
        }
    };
    
    const updateCurrentTaskStatus = (status: TaskStatus) => {
        if (sessionInfo && currentUser) {
          const updatedTaskInfo = { ...sessionInfo, status };
          setSessionInfo(updatedTaskInfo);
          try {
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                allTasksMap[currentUser.id] = updatedTaskInfo;
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
            } catch (error) {
                console.error("Failed to update task status in localStorage:", error);
            }
        }
    };

    const handleSuspendTask = (reason: string, elapsedTime: number) => {
        if (!sessionInfo || !currentUser) return;

        const suspendedTask = {
            ...sessionInfo,
            suspensionReason: reason,
            elapsedTime: elapsedTime,
            status: 'Suspendida' as TaskStatus,
            taskName: availableTasks.find(t => t.id === sessionInfo.details.task)?.label || 'N/A',
            uniqueId: `${sessionInfo.details.id}-${sessionInfo.details.task}-${Date.now()}`
        };

        try {
            const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
            const suspendedTasks = storedSuspended ? JSON.parse(storedSuspended) : [];
            localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify([suspendedTask, ...suspendedTasks]));

            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            delete allTasksMap[currentUser.id];
            
            if (Object.keys(allTasksMap).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }

            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));
            window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
        } catch(e) { console.error(e) }
        
        setSessionInfo(null); 
        router.push('/dashboard/tasks');
        
        toast({
            title: "Sesión Suspendida",
            description: "La sesión ha sido movida a la lista de tareas suspendidas."
        });
    };

     const handleRequestSuspension = (reason: string, elapsedTime: number) => {
        if (!sessionInfo || !currentUser) return;

        const uniqueId = `${sessionInfo.details.id}-${sessionInfo.details.task}-${Date.now()}`;
        const requestTime = Date.now();

        const authRequest: AuthorizationRequest = {
            ...sessionInfo,
            status: 'Esperando Autorización',
            elapsedTime: elapsedTime,
            taskName: availableTasks.find(t => t.id === sessionInfo.details.task)?.label || 'N/A',
            uniqueId: uniqueId,
            requestTime: requestTime,
            suspensionReason: reason,
        };
        
        const updatedTaskForUI: CurrentTaskInfo = {
            ...sessionInfo,
            status: 'Esperando Autorización',
            uniqueId: uniqueId,
            requestTime: requestTime,
        };

        try {
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            allTasksMap[currentUser.id] = updatedTaskForUI;
            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            
            const storedAuths = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            const auths = storedAuths ? JSON.parse(storedAuths) : [];
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify([...auths, authRequest]));
            
            setSessionInfo(updatedTaskForUI); 

            toast({
                title: "Solicitud Enviada",
                description: "Se ha enviado la solicitud de suspensión al coordinador."
            });
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: PENDING_AUTHORIZATIONS_KEY }));

        } catch (e) { console.error(e) }
    }


    if (!sessionInfo) {
        return <div className="flex h-full w-full items-center justify-center"><p>Cargando sesión...</p></div>;
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Wind /> Sesión de Barnizado en Curso</h1>
                <p className="text-muted-foreground">
                    Añada OTs al lote y finalice la sesión para registrar los tiempos de forma proporcional.
                </p>
            </div>
            
            <TaskTracker
                key={`${sessionInfo.details.id}-${sessionInfo.startTime}`}
                taskName="Sesión de Barnizado"
                suggestedTime={null}
                onFinishTask={handleFinishSession}
                onSuspendTask={handleSuspendTask}
                onRequestSuspension={handleRequestSuspension}
                startTime={sessionInfo.startTime}
                initialStatus={sessionInfo.status}
                onStatusChange={updateCurrentTaskStatus}
                finishButtonText="Finalizar Lote"
                isBatchTask={true}
                batchTaskCount={batchOts.length}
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
                                const suggestedTime = suggestedTimesData[powerKey]?.[availableTasks.find(t => t.id === VARNISH_TASK_ID)?.label || ''] ?? null;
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
