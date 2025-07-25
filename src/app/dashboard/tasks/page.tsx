
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, QrCode, Edit, Activity, Search, X, AlertCircle, Wind } from 'lucide-react';
import { QrScanner } from '@/components/qr-scanner';
import { useToast } from '@/hooks/use-toast';
import type { QrCodeSuccessCallback } from 'html5-qrcode';
import { availableTasks, suggestedTimes as suggestedTimesData, VARNISH_TASK_ID } from '@/lib/constants';
import { initialOts, initialCompletedTasks } from '@/lib/mock-data';
import type { OT, Priority } from '../ots/page';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { CurrentTaskInfo, CompletedTask } from './current/page';
import Link from 'next/link';
import { useTabSession } from '@/hooks/use-tab-session';
import { Textarea } from '@/components/ui/textarea';


export interface OTDetails extends OT {
  task: string;
}


type Mode = 'selection' | 'manual' | 'qr';

const OT_STORAGE_KEY = 'ots_data';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 
const VARNISH_SESSION_OTS_KEY = 'varnish_session_ots_data';

export default function TasksPage() {
  const [mode, setMode] = useState<Mode>('selection');
  const [completedTasks, setCompletedTasks] = useState<CompletedTask[]>([]);
  const [formData, setFormData] = useState<Partial<OTDetails & {suggestedTime: number | null}>>({});
  
  const [otSearchQuery, setOtSearchQuery] = useState('');
  const [foundOt, setFoundOt] = useState<OT | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [allOts, setAllOts] = useState<OT[]>([]);
  const [hasActiveTask, setHasActiveTask] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const { user: currentUser, tabId } = useTabSession();


  const loadData = () => {
    try {
        const storedOts = localStorage.getItem(OT_STORAGE_KEY);
        if (storedOts && storedOts !== '[]') {
            setAllOts(JSON.parse(storedOts));
        } else {
            setAllOts(initialOts);
            localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(initialOts));
        }
        
        const storedCompleted = localStorage.getItem(COMPLETED_TASKS_KEY);
        setCompletedTasks(storedCompleted ? JSON.parse(storedCompleted) : initialCompletedTasks);
    
        if (currentUser) {
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            if (allTasksMap[currentUser.id]) {
                setHasActiveTask(true);
            } else {
                setHasActiveTask(false);
            }
        } else {
            setHasActiveTask(false);
        }
    } catch (error) {
        console.error("Failed to load data from localStorage:", error);
    }
  };

  useEffect(() => {
    loadData();

    const handleStorageChange = () => {
        loadData();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);

  }, [currentUser]);
  
  const userCompletedTasks = useMemo(() => {
      if (!currentUser) return [];
      return completedTasks.filter(task => task.userId === currentUser.id);
  }, [completedTasks, currentUser]);


  const suggestedTimes = useMemo(() => {
    return suggestedTimesData;
  }, []);

  const tasksForSelectedOt = useMemo(() => {
    if (!foundOt || !foundOt.tasks || foundOt.tasks.length === 0) {
      return [];
    }
    return availableTasks.filter(task => foundOt.tasks?.includes(task.id));
  }, [foundOt]);


  useEffect(() => {
    if (foundOt?.power && formData.task) {
      const powerKey = foundOt.power as keyof typeof suggestedTimesData;
      const taskDef = availableTasks.find(t => t.id === formData.task);
      if (taskDef) {
        const taskKey = taskDef.label as keyof typeof suggestedTimesData[typeof powerKey];
        const time = suggestedTimes[powerKey]?.[taskKey] ?? null;
        setFormData(prev => ({ ...prev, suggestedTime: time }));
      }
    } else {
       setFormData(prev => ({ ...prev, suggestedTime: null }));
    }
  }, [foundOt, formData.task, suggestedTimes]);

  useEffect(() => {
      const query = otSearchQuery.trim().toLowerCase();
      if (query === '') {
          setFoundOt(null);
          setSearchMessage(null);
          return;
      }
      
      // Calculate status for all OTs first
      const processedOts = allOts.map(ot => {
          const tasksForOt = completedTasks.filter(task => task.details.id === ot.id);
          let status: OT['status'] = 'Ingresado';
          // A task is only live if it's in the current tasks map
          const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
          const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
          const isLive = Object.values(allTasksMap).some((task: any) => task.details.id === ot.id);

          if (isLive || tasksForOt.length > 0) {
              status = 'En Proceso';
          }
          if (ot.tasks && ot.tasks.length > 0 && tasksForOt.length === ot.tasks.length && !isLive) {
              status = 'Finalizado';
          }
          return { ...ot, status };
      });
      
      const availableOts = processedOts.filter(ot => ot.status !== 'Finalizado');

      const results = availableOts.filter(ot => 
          ot.id.toLowerCase().includes(query) || (ot.cliente && ot.cliente.toLowerCase().includes(query))
      );

      if (results.length === 1) {
          setFoundOt(results[0]);
          setFormData({ id: results[0].id });
          setSearchMessage(null);
      } else if (results.length > 1) {
          setFoundOt(null);
          setSearchMessage(`${results.length} coincidencias. Sea más específico.`);
      } else {
          setFoundOt(null);
          setSearchMessage('OT no encontrada o ya está finalizada.');
      }

  }, [otSearchQuery, allOts, completedTasks]);


  const handleStartTask = () => {
    if (!currentUser || currentUser.role !== 'Operario') {
      toast({ title: "Acción no permitida", description: "Solo los operarios pueden iniciar tareas.", variant: 'destructive' });
      return;
    }
    
    if (foundOt && formData.task) {
      const details: OTDetails = {
        ...foundOt,
        task: formData.task
      };
      
      const now = Date.now();
      const newTaskInfo: CurrentTaskInfo = { 
        details: details,
        suggestedTime: formData.suggestedTime || null,
        userId: currentUser.id,
        status: 'En Proceso',
        startTime: now,
        lastStartTime: now,
        accumulatedTime: 0,
        activeTabId: tabId,
        lastHeartbeat: now,
      };
      
      try {
        const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
        const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
        allTasksMap[currentUser.id] = newTaskInfo;
        localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
        
        window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
        router.push('/dashboard/tasks/current');

      } catch (error) {
        console.error("Failed to save current task to localStorage:", error);
        toast({ title: "Error", description: "No se pudo guardar la tarea actual.", variant: 'destructive' });
      }

    } else {
      toast({ title: "Faltan datos", description: "Por favor, busque una OT y seleccione una tarea.", variant: 'destructive' });
    }
  };

  const handleStartVarnishSession = () => {
     if (!currentUser || currentUser.role !== 'Operario' || !foundOt) {
      toast({ title: "Acción no permitida", variant: 'destructive' });
      return;
    }
    
    const now = Date.now();
    const varnishSessionTask: CurrentTaskInfo = {
      details: {
        id: `BARNIZADO-${currentUser.id.slice(-4)}-${Date.now()}`,
        task: VARNISH_TASK_ID, // Special ID for varnish sessions
        type: 'Sesión de Barnizado',
        power: 'N/A',
        rpm: 'N/A',
        tension: 'N/A',
        status: 'En Proceso'
      },
      suggestedTime: null,
      userId: currentUser.id,
      status: 'En Proceso',
      startTime: now,
      lastStartTime: now,
      accumulatedTime: 0,
      activeTabId: tabId,
      lastHeartbeat: now,
    };

    try {
        const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
        const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
        allTasksMap[currentUser.id] = varnishSessionTask;
        localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
        
        // Add the current OT as the first item in the batch
        localStorage.setItem(`${VARNISH_SESSION_OTS_KEY}_${currentUser.id}`, JSON.stringify([foundOt]));

        window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
        router.push('/dashboard/tasks/current/varnish-session');
    } catch (error) {
        console.error("Failed to start varnish session:", error);
        toast({ title: "Error", description: "No se pudo iniciar la sesión de barnizado.", variant: 'destructive' });
    }
  };


  const handleFormChange = (field: keyof OTDetails, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  const handleScanSuccess: QrCodeSuccessCallback = (decodedText, result) => {
    toast({ title: "QR Escaneado", description: `OT: ${decodedText}` });
    const ot = allOts.find(o => o.id.toLowerCase() === decodedText.toLowerCase());
     if (ot) {
          setFoundOt(ot);
          setOtSearchQuery(ot.id);
          setFormData({ id: ot.id });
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
  }

  const handleOtSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow numbers and hyphens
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

                        <div className="grid gap-2">
                            <Label htmlFor="task">Tarea a Realizar</Label>
                            <Select name="task" required onValueChange={(value) => handleFormChange('task', value)} value={formData.task || ''}>
                                <SelectTrigger id="task">
                                    <SelectValue placeholder={tasksForSelectedOt.length > 0 ? "Seleccione una tarea" : "No hay tareas asignadas"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {tasksForSelectedOt.length > 0 ? (
                                        tasksForSelectedOt.map(task => (
                                            <SelectItem key={task.id} value={task.id}>{task.label}</SelectItem>
                                        ))
                                    ) : (
                                        <SelectItem value="no-tasks" disabled>No hay tareas asignadas a esta OT</SelectItem>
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
                                disabled={!foundOt || !formData.task}
                                onClick={handleStartTask}
                            >
                                Comenzar Tarea (Solo esta OT)
                            </Button>
                            <Button 
                                type="button" 
                                variant="outline" 
                                className="w-full sm:w-auto" 
                                disabled={!foundOt || !formData.task}
                                onClick={handleStartVarnishSession}
                            >
                                <Wind className="mr-2 h-4 w-4" /> Iniciar Lote de Barnizado
                            </Button>
                        </>
                    ) : (
                        <Button 
                            type="button" 
                            className="w-full sm:w-auto" 
                            disabled={!foundOt || !formData.task}
                            onClick={handleStartTask}
                        >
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
                <CardContent className="overflow-x-auto">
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
                            {userCompletedTasks.length > 0 ? (
                                userCompletedTasks.slice(0, 5).map((task, index) => {
                                    const performance = getPerformance(task.suggestedTime, task.actualTime);
                                    return (
                                        <TableRow key={index}>
                                            <TableCell>
                                                <div className="font-medium">{task.details.id}</div>
                                                <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                            </TableCell>
                                            <TableCell>{availableTasks.find(t => t.id === task.details.task)?.label}</TableCell>
                                            <TableCell>{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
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
                </CardContent>
            </Card>
          </div>
        );
    }
  }


  return (
    <div className="space-y-8">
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
