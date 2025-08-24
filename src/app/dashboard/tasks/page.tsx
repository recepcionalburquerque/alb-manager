// src/app/dashboard/tasks/page.tsx
'use client';

import { useState, useMemo, useEffect, useTransition, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, QrCode, Edit, Activity, Search, X, AlertCircle, Loader2, AlertTriangle, Info, Clock, Calendar, Wrench } from 'lucide-react';
import { QrScanner } from '@/components/qr-scanner';
import { useToast } from '@/hooks/use-toast';
import type { QrCodeSuccessCallback } from 'html5-qrcode';
import { availableTasks, VARNISH_TASK_ID, VARNISH_SESSION_TASK_ID, internalTasks } from '@/lib/constants';
import type { OT, Priority } from '../ots/page';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { CurrentTaskInfo, CompletedTask } from './current/page';
import Link from 'next/link';
import { useTabSession } from '@/hooks/use-tab-session';
import { Textarea } from '@/components/ui/textarea';
import { getOts, getCompletedTasksForUser, getCurrentTaskForUser, startTask, getClients, logDailyActivity, IdealTime, addDoc, collection, doc, setDoc, updateOt, getTasksForOt } from '@/lib/firestore';
import { getDocs, query, where, or, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Client, ClientWithId, Specification } from '@/components/client-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { FuelCanIcon } from '@/components/icons/fuel-can-icon';
import type { SparePartsVoucher } from '@/lib/types';


export interface OTDetails extends OT {
  task: string;
  clientSpecifications?: Specification[];
}

const HEARTBEAT_THRESHOLD = 30000; // 30 seconds

type Mode = 'selection' | 'manual' | 'qr';

export default function TasksPage() {
  const [mode, setMode] = useState<Mode>('selection');
  const [completedTasks, setCompletedTasks] = useState<CompletedTask[]>([]);
  const [formData, setFormData] = useState<Partial<OTDetails & {suggestedTime: number | null, uniqueTaskId: string}>>({});
  
  const [otSearchQuery, setOtSearchQuery] = useState('');
  const [foundOt, setFoundOt] = useState<OT | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [allOts, setAllOts] = useState<OT[]>([]);
  const [allClients, setAllClients] = useState<ClientWithId[]>([]);
  const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
  const [sparePartsVouchers, setSparePartsVouchers] = useState<SparePartsVoucher[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientWithId | null>(null);
  const [hasActiveTask, setHasActiveTask] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [tasksForSelectedOt, setTasksForSelectedOt] = useState<CurrentTaskInfo[]>([]);

  const { toast } = useToast();
  const router = useRouter();
  const { user: currentUser, tabId } = useTabSession();


  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const otsUnsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
      const firestoreOts = snapshot.docs.map(doc => doc.data() as OT);
      setAllOts(firestoreOts);
    }, (error) => {
      console.error("Failed to listen to OT updates:", error);
    });
    
    const clientsUnsubscribe = onSnapshot(collection(db, 'clients'), (snapshot) => {
        setAllClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ClientWithId)));
    });

    const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
        setIdealTimes(snapshot.docs.map(doc => doc.data() as IdealTime));
    });
    
    const vouchersUnsubscribe = onSnapshot(collection(db, 'valesRepuestos'), (snapshot) => {
        setSparePartsVouchers(snapshot.docs.map(doc => doc.data() as SparePartsVoucher));
    });

    const tasksQuery = query(collection(db, 'tasks'), where("userId", "==", currentUser.id), where("status", "==", "Finalizada"));
    const tasksUnsubscribe = onSnapshot(tasksQuery, (snapshot) => {
        setCompletedTasks(snapshot.docs.map(doc => doc.data() as CompletedTask));
        setIsLoading(false); // Set loading to false after tasks are fetched
    }, (error) => {
        console.error("Failed to fetch user tasks:", error);
        setIsLoading(false);
    });
    
    getCurrentTaskForUser(currentUser.id).then(activeTask => {
        setHasActiveTask(!!activeTask);
    });

    return () => {
      otsUnsubscribe();
      clientsUnsubscribe();
      idealTimesUnsubscribe();
      tasksUnsubscribe();
      vouchersUnsubscribe();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);
  
  const userCompletedTasks = useMemo(() => {
      if (!currentUser) return [];
      return completedTasks.sort((a,b) => b.completionTimestamp - a.completionTimestamp);
  }, [completedTasks, currentUser]);

  const idealTimesMap = useMemo(() => {
    const map = new Map<string, IdealTime>();
    idealTimes.forEach(it => map.set(it.id, it));
    return map;
  }, [idealTimes]);


   useEffect(() => {
        const fetchPendingTasks = async () => {
            if (foundOt) {
                const q = query(collection(db, 'tasks'), where('otId', '==', foundOt.id), where('status', '==', 'Pendiente'));
                const snapshot = await getDocs(q);
                const pendingTasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
                setTasksForSelectedOt(pendingTasks);
            } else {
                setTasksForSelectedOt([]);
            }
        };

        fetchPendingTasks();
    }, [foundOt]);


  useEffect(() => {
    if (foundOt?.power && formData.task) {
      const idealTimeId = `${foundOt.power}-${formData.task}`;
      const time = idealTimesMap.get(idealTimeId)?.time ?? null;
      setFormData(prev => ({ ...prev, suggestedTime: time }));
    } else {
       setFormData(prev => ({ ...prev, suggestedTime: null }));
    }
  }, [foundOt, formData.task, idealTimesMap]);

  useEffect(() => {
      const query = otSearchQuery.trim().toLowerCase();
      if (query === '') {
          setFoundOt(null);
          setSearchMessage(null);
          return;
      }
      
      const availableOts = allOts.filter(ot => ot.status !== 'Finalizado');

      const results = availableOts.filter(ot => 
          ot.id.toLowerCase().includes(query) || (ot.cliente && ot.cliente.toLowerCase().includes(query))
      );

      if (results.length === 1) {
          const ot = results[0];
          setFoundOt(ot);
          
          const client = allClients.find(c => c.name.toLowerCase() === ot.cliente?.toLowerCase());
          setSelectedClient(client || null);

          setFormData({ 
              id: ot.id, 
              cliente: ot.cliente,
              clientSpecifications: client?.specifications || [],
          });
          setSearchMessage(null);
      } else if (results.length > 1) {
          setFoundOt(null);
          setSelectedClient(null);
          setSearchMessage(`${results.length} coincidencias. Sea más específico.`);
      } else {
          setFoundOt(null);
          setSelectedClient(null);
          setSearchMessage('OT no encontrada o ya está finalizada.');
      }

  }, [otSearchQuery, allOts, allClients]);


  const handleStartTask = () => {
    startTransition(async () => {
        if (!currentUser || currentUser.role !== 'Operario' || !foundOt || !formData.uniqueTaskId) {
            toast({ title: "Faltan datos", description: "Por favor, busque una OT y seleccione una tarea.", variant: 'destructive' });
            return;
        }

        const activeTaskCheck = await getCurrentTaskForUser(currentUser.id);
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

        const now = new Date();
        await logDailyActivity({
            userId: currentUser.id,
            date: now.toISOString().split('T')[0],
            timestamp: now.getTime(),
            type: 'start_workday',
        });

        const timestamp = now.getTime();
        
        const uniqueId = formData.uniqueTaskId;

        const newTaskInfo: Partial<CurrentTaskInfo> = {
            userId: currentUser.id,
            status: 'En Proceso',
            startTime: timestamp,
            lastStartTime: timestamp,
            accumulatedTime: 0,
            activeTabId: tabId,
            lastHeartbeat: timestamp,
        };

        try {
            await startTask({ ...newTaskInfo, uniqueId });

            if (foundOt.status === 'Ingresado') {
                const otRef = doc(db, 'ots', foundOt.id);
                await updateDoc(otRef, { status: 'En Proceso' });
            }
            
            router.push('/dashboard/tasks/current');

        } catch (error) {
            console.error("Failed to save current task to Firestore:", error);
            toast({ title: "Error", description: "No se pudo guardar la tarea actual.", variant: "destructive" });
        }
    });
};


  const handleStartVarnishSession = () => {
    startTransition(async () => {
      if (!currentUser || !foundOt) {
        toast({ title: "Error", description: "Debe seleccionar una OT para iniciar el lote.", variant: "destructive" });
        return;
      }
  
      const activeTask = await getCurrentTaskForUser(currentUser.id);
      if (activeTask) {
        const isStale = !activeTask.lastHeartbeat || (Date.now() - activeTask.lastHeartbeat > HEARTBEAT_THRESHOLD);
        if(!isStale) {
            toast({
              title: "Tarea en curso",
              description: "Finalice o suspenda su tarea actual antes de iniciar una sesión de barnizado.",
              variant: "destructive",
            });
            return;
        }
      }
  
      const now = new Date();
      await logDailyActivity({
        userId: currentUser.id,
        date: now.toISOString().split('T')[0],
        timestamp: now.getTime(),
        type: 'start_workday',
      });
  
      const timestamp = now.getTime();
      
      const sessionTaskRef = doc(collection(db, 'tasks'));
      const sessionTaskId = sessionTaskRef.id;
  
      const sessionTaskInfo: CurrentTaskInfo = {
        otId: `LOTE-${timestamp}`,
        details: { ...foundOt, task: VARNISH_SESSION_TASK_ID },
        suggestedTime: null,
        userId: currentUser.id,
        status: 'En Proceso',
        startTime: timestamp,
        lastStartTime: timestamp,
        accumulatedTime: 0,
        uniqueId: sessionTaskId,
        activeTabId: tabId,
        lastHeartbeat: timestamp,
        varnishBatchOtIds: [foundOt.id],
      };
      
      try {
        await setDoc(sessionTaskRef, sessionTaskInfo);
        router.push('/dashboard/tasks/current/varnish-session');
      } catch (error) {
        console.error("Error creating varnish session:", error);
        toast({ title: "Error", description: "No se pudo iniciar la sesión de barnizado.", variant: "destructive" });
      }
    });
  };


  const handleFormChange = (field: keyof OTDetails | 'uniqueTaskId', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
     if(field === 'uniqueTaskId') {
        const selectedTask = tasksForSelectedOt.find(t => t.uniqueId === value);
        if (selectedTask) {
            setFormData(prev => ({...prev, task: selectedTask.details.task, suggestedTime: selectedTask.suggestedTime}));
        }
    }
  };
  
  const handleScanSuccess: QrCodeSuccessCallback = (decodedText, result) => {
    toast({ title: "QR Escaneado", description: `OT: ${decodedText}` });
    const ot = allOts.find(o => o.id.toLowerCase() === decodedText.toLowerCase());
     if (ot) {
          setFoundOt(ot);
          setOtSearchQuery(ot.id);
          const client = allClients.find(c => c.name.toLowerCase() === ot.cliente?.toLowerCase());
          setSelectedClient(client || null);
          setFormData({ 
              id: ot.id, 
              cliente: ot.cliente,
              clientSpecifications: client?.specifications || [],
          });
          setMode('manual');
      } else {
          toast({ title: "OT no encontrada", description: "La OT del QR no existe en el sistema.", variant: 'destructive'});
      }
  };

  const handleScanError = (errorMessage: string) => {
    // console.error(errorMessage);
  };
  
  const getDisplayRpm = (details: Partial<OTDetails>) => {
    if (details.rpm === 'Otras' && details.customRpm) {
      return `${details.customRpm} RPM`;
    }
    return details.rpm ? `${details.rpm} RPM` : '';
  }

  const formatChronometerTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const getPerformance = (suggestedHours: number | null, actualSeconds: number) => {
      if (suggestedHours === null || suggestedHours <= 0) return { label: "N/A", color: "bg-gray-400" };
      
      const actualHours = actualSeconds / 3600;
      const ratio = actualHours / suggestedHours;

      if (ratio < 0.90) return { label: "Eficiente", color: "bg-green-500 hover:bg-green-500" };
      if (ratio <= 1.10) return { label: "Normal", color: "bg-yellow-500 hover:bg-yellow-500" };
      return { label: "Lento", color: "bg-red-500 hover:bg-red-500" };
  }
  
  const resetManualEntry = () => {
    setMode('selection');
    setFormData({});
    setFoundOt(null);
    setOtSearchQuery('');
    setSearchMessage(null);
    setSelectedClient(null);
  }

  const handleOtSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const filteredValue = value.replace(/[^0-9-]/g, '');
    setOtSearchQuery(filteredValue);
  };

  const getPriorityColor = (priority?: Priority) => {
      switch (priority) {
          case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
          case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
          case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
          default: return "bg-gray-400";
      }
  };

  const vouchersMap = useMemo(() => {
    const map = new Map<string, SparePartsVoucher['status']>();
    sparePartsVouchers.forEach(v => {
        map.set(v.otId, v.status);
    });
    return map;
  }, [sparePartsVouchers]);

  const SparePartStatusIcon = ({ otId, taskId }: { otId: string, taskId: string }) => {
    const status = vouchersMap.get(otId);
    const dependentTasks = ['armado_ensayos'];
    
    if (!status || !dependentTasks.includes(taskId)) return null;

    const isComplete = status === 'Completo';

    return (
        <Wrench className={cn("h-4 w-4", isComplete ? 'text-primary' : 'text-muted-foreground opacity-50')} />
    );
  };

  const getTaskLabel = (task: CompletedTask) => {
    if (task.otId === 'TAREA-INTERNA') {
        return internalTasks.find(t => t.id === task.details.task)?.label || task.taskName;
    }
    return availableTasks.find(t => t.id === task.details.task)?.label;
  };


  const renderContent = () => {
    if (hasActiveTask && mode !== 'selection') {
        resetManualEntry();
    }
    
    if (hasActiveTask) {
        return (
             <Card className="border-yellow-500 bg-yellow-50">
                <CardHeader className="text-center">
                    <AlertCircle className="mx-auto h-12 w-12 text-yellow-600" />
                    <CardTitle className="text-yellow-800">Ya tienes una tarea en curso</CardTitle>
                    <CardDescription className="text-yellow-700">
                        Debes finalizar o suspender tu tarea actual antes de poder iniciar una nueva.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                     <Button asChild>
                        <Link href="/dashboard/tasks/current">
                            Ir a la Tarea en Curso <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        )
    }

    switch (mode) {
      case 'manual':
        return (
            <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                     <Button variant="ghost" size="icon" onClick={resetManualEntry}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <CardTitle>Iniciar Nueva Tarea</CardTitle>
                        <CardDescription>
                         Busque la Orden de Trabajo para iniciar.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                 <div className="space-y-2">
                    <Label htmlFor="ot-search">Buscar por Número de OT o Cliente</Label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            id="ot-search"
                            placeholder="Escriba el número de OT o el nombre del cliente..."
                            value={otSearchQuery}
                            onChange={(e) => setOtSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                         {otSearchQuery && (
                            <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6" 
                                onClick={() => setOtSearchQuery('')}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                    {searchMessage && <p className="text-sm text-muted-foreground">{searchMessage}</p>}
                </div>
                
                {foundOt && (
                    <div className="space-y-4 rounded-lg border bg-muted/50 p-4 animate-in fade-in-50">
                        <h3 className="font-semibold">Detalles de la OT: {foundOt.id} - {foundOt.cliente}</h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Potencia (HP)</Label>
                                <Input readOnly disabled value={foundOt.power} />
                            </div>
                             <div className="grid gap-2">
                                <Label>RPM</Label>
                                <Input readOnly disabled value={getDisplayRpm(foundOt)} />
                            </div>
                             <div className="grid gap-2">
                                <Label>Tensión</Label>
                                <Input readOnly disabled value={foundOt.tension} />
                            </div>
                             <div className="grid gap-2">
                                <Label>Tipo</Label>
                                <div className="h-10 flex items-center gap-2 px-3 rounded-md border border-input bg-background text-sm">
                                   <span>{foundOt.type}</span>
                                   <Badge className={getPriorityColor(foundOt.prioridad)}>{foundOt.prioridad || 'Normal'}</Badge>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label>Falla Aparente</Label>
                                <Textarea readOnly disabled value={foundOt.fallaAparente || 'N/A'} rows={2} />
                            </div>
                             <div className="grid gap-2">
                                <Label>Observaciones</Label>
                                <Textarea readOnly disabled value={foundOt.observaciones || 'N/A'} rows={2} />
                            </div>
                        </div>

                        {selectedClient && selectedClient.specifications && selectedClient.specifications.length > 0 && (
                            <Alert variant="destructive" className="border-orange-500 text-orange-800 [&>svg]:text-orange-600 bg-orange-50">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Este cliente tiene condiciones especiales</AlertTitle>
                                <AlertDescription>
                                    Las instrucciones se mostrarán al iniciar la tarea correspondiente.
                                </AlertDescription>
                            </Alert>
                        )}

                        <div className="grid gap-2">
                            <Label htmlFor="task">Tarea a Realizar</Label>
                            <Select name="task" required onValueChange={(value) => handleFormChange('uniqueTaskId', value)} value={formData.uniqueTaskId || ''}>
                                <SelectTrigger id="task">
                                    <SelectValue placeholder={tasksForSelectedOt.length > 0 ? "Seleccione una tarea" : "No hay tareas pendientes"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {tasksForSelectedOt.length > 0 ? (
                                        tasksForSelectedOt.map(task => {
                                            const hasSpec = selectedClient?.specifications?.some(spec => spec.tasks.includes(task.details.task));
                                            return (
                                                <SelectItem key={task.uniqueId} value={task.uniqueId}>
                                                    <div className="flex items-center gap-2">
                                                        {hasSpec && <AlertTriangle className="h-4 w-4 text-orange-500" />}
                                                        <SparePartStatusIcon otId={foundOt.id} taskId={task.details.task} />
                                                        <span>{task.taskName}</span>
                                                    </div>
                                                </SelectItem>
                                            )
                                        })
                                    ) : (
                                        <SelectItem value="no-tasks" disabled>No hay tareas pendientes para esta OT</SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="grid gap-2 items-center">
                            <Label>Tiempo Sugerido</Label>
                            <div className="h-10 flex items-center px-3 rounded-md border border-input bg-background text-sm">
                                {formatHoursAndMinutes(formData.suggestedTime)}
                            </div>
                        </div>
                    </div>
                )}


                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                    {formData.task === VARNISH_TASK_ID ? (
                        <>
                            <Button 
                                type="button" 
                                className="w-full sm:w-auto" 
                                disabled={!foundOt || !formData.uniqueTaskId || isPending}
                                onClick={handleStartTask}
                            >
                                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Comenzar Tarea (Solo esta OT)
                            </Button>
                            <Button 
                                type="button" 
                                variant="outline" 
                                className="w-full sm:w-auto" 
                                disabled={!foundOt || !formData.uniqueTaskId || isPending}
                                onClick={handleStartVarnishSession}
                            >
                                <FuelCanIcon className="mr-2 h-5 w-5" /> Iniciar Lote de Barnizado
                            </Button>
                        </>
                    ) : (
                        <Button 
                            type="button" 
                            className="w-full sm:w-auto" 
                            disabled={!foundOt || !formData.uniqueTaskId || isPending}
                            onClick={handleStartTask}
                        >
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Comenzar Tarea <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </div>
                </div>
            </CardContent>
            </Card>
        );
      case 'qr':
        return (
            <Card>
                 <CardHeader>
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => setMode('selection')}>
                            <ArrowLeft />
                        </Button>
                        <div>
                            <CardTitle>Escanear Código QR</CardTitle>
                            <CardDescription>
                            Apunte la cámara al QR de la Orden de Trabajo para cargar los datos.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center p-6">
                    <div className="w-full max-w-sm border-2 border-dashed rounded-lg p-4">
                        <QrScanner onScanSuccess={handleScanSuccess} onScanError={handleScanError} />
                    </div>
                </CardContent>
            </Card>
        );
      case 'selection':
      default:
        return (
          <div className="space-y-8">
             {hasActiveTask ? (
                <Card className="border-yellow-500 bg-yellow-50">
                    <CardHeader className="text-center">
                         <AlertCircle className="mx-auto h-12 w-12 text-yellow-600" />
                        <CardTitle className="text-yellow-800">Ya tienes una tarea en curso</CardTitle>
                        <CardDescription className="text-yellow-700">
                             Debes finalizar o suspender tu tarea actual antes de poder iniciar una nueva.
                        </CardDescription>
                    </CardHeader>
                     <CardContent className="text-center">
                        <Button asChild>
                            <Link href="/dashboard/tasks/current">
                                Ir a la Tarea en Curso <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Edit /> Ingreso Manual</CardTitle>
                            <CardDescription>Busque una OT por su número y seleccione la tarea para iniciar el registro.</CardDescription>
                        </CardHeader>
                        <CardFooter>
                            <Button className="w-full" onClick={() => setMode('manual')}>Iniciar Tarea Manualmente</Button>
                        </CardFooter>
                    </Card>
                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><QrCode /> Escanear QR</CardTitle>
                            <CardDescription>Escanee el código QR de la OT para cargar los datos automáticamente.</CardDescription>
                        </CardHeader>
                        <CardFooter>
                            <Button className="w-full" variant="outline" onClick={() => setMode('qr')}>Escanear Código QR</Button>
                        </CardFooter>
                    </Card>
                </div>
            )}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity /> Mis Tareas Recientes
                    </CardTitle>
                    <CardDescription>
                        Un resumen de las últimas tareas que has completado.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0 md:p-0">
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>OT / Cliente</TableHead>
                                    <TableHead>Tarea</TableHead>
                                    <TableHead>T. Sugerido</TableHead>
                                    <TableHead>T. Real</TableHead>
                                    <TableHead>Rendimiento</TableHead>
                                    <TableHead>Fecha</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow><TableCell colSpan={6} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando tareas...</TableCell></TableRow>
                                ) : userCompletedTasks.length > 0 ? (
                                    userCompletedTasks.slice(0, 5).map((task, index) => {
                                        const performance = getPerformance(task.suggestedTime, task.actualTime);
                                        const idealTimeId = `${task.details.power}-${task.details.task}`;
                                        const currentIdealTime = idealTimesMap.get(idealTimeId)?.time;
                                        const isOutdated = typeof currentIdealTime === 'number' && currentIdealTime !== task.suggestedTime;
                                        return (
                                            <TableRow key={index}>
                                                <TableCell>
                                                    <div className="font-medium">{task.details.id}</div>
                                                    <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                                </TableCell>
                                                <TableCell>{getTaskLabel(task)}</TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        {formatHoursAndMinutes(task.suggestedTime)}
                                                        {isOutdated && (
                                                            <TooltipProvider>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <button>
                                                                            <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                                                                        </button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <p>Tiempo ideal actualizado. Valor actual: {formatHoursAndMinutes(currentIdealTime)}</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{formatChronometerTime(task.actualTime)}</TableCell>
                                                <TableCell>
                                                    <Badge variant="default" className={cn(performance.color, "text-white")}>{performance.label}</Badge>
                                                </TableCell>
                                                <TableCell>{task.date}</TableCell>
                                            </TableRow>
                                        );
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            Aún no has completado ninguna tarea.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Mobile Card List */}
                    <div className="block md:hidden space-y-3 p-4">
                        {isLoading ? (
                            <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
                        ) : userCompletedTasks.length > 0 ? (
                            userCompletedTasks.slice(0, 5).map((task, index) => {
                                const performance = getPerformance(task.suggestedTime, task.actualTime);
                                return (
                                <Card key={index}>
                                    <CardHeader className="p-3">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base font-mono">{task.details.id}</CardTitle>
                                                <CardDescription>{task.details.cliente}</CardDescription>
                                            </div>
                                            <Badge variant="default" className={cn(performance.color, "text-white")}>{performance.label}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-3 pt-0 space-y-2">
                                        <p className="font-medium">{getTaskLabel(task)}</p>
                                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                                            <div className="flex items-center gap-1"><Clock className="h-4 w-4" /> {formatChronometerTime(task.actualTime)} / {formatHoursAndMinutes(task.suggestedTime)}</div>
                                            <div className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {task.date}</div>
                                        </div>
                                    </CardContent>
                                </Card>
                                )
                            })
                        ) : (
                             <div className="text-center py-10 text-muted-foreground">No has completado tareas.</div>
                        )}
                    </div>
                </CardContent>
            </Card>
          </div>
        );
    }
  }


  return (
    <div className="space-y-8 p-4 md:p-6">
      <div>
        <h1 className="text-3xl font-headline font-bold">Registro de Tareas</h1>
        <p className="text-muted-foreground">
         {hasActiveTask ? "Gestiona tu tarea activa." : (mode === 'selection' ? 'Seleccione un método para iniciar o vea sus tareas recientes.' : 'Complete los datos para continuar.')}
        </p>
      </div>
      {renderContent()}
    </div>
  );
}
