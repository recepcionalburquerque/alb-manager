
'use client';

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Play, Square, Clock, Save, Pause, SkipForward, Utensils, AlertTriangle, Loader2 } from "lucide-react";
import { Textarea } from "./ui/textarea";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { formatHoursAndMinutes } from "@/lib/utils";
import type { CurrentTaskInfo } from "@/app/dashboard/tasks/current/page";
import { useTabSession } from "@/hooks/use-tab-session";


export type TaskStatus = 'Pendiente' | 'En Proceso' | 'Pausada' | 'En Almuerzo' | 'Finalizada' | 'Suspendida' | 'Esperando Autorización';

const DAILY_PAUSES_KEY = 'daily_pauses_data';
const DAILY_LUNCH_KEY = 'daily_lunch_breaks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const HEARTBEAT_KEY = 'task_tracker_heartbeat';

interface DailyPause {
    userId: string;
    date: string; // YYYY-MM-DD
    duration: number; // in seconds
    timestamp: number;
    type: 'pause' | 'lunch';
}

interface TaskTrackerProps {
  taskInfo: CurrentTaskInfo;
  taskName: string;
  suggestedTime: number | null; // in hours
  onFinishTask: (finalTime: number, notes: string) => void;
  onSuspendTask: (reason: string, finalTime: number) => void;
  onRequestSuspension: (reason: string, finalTime: number) => void;
  onStatusChange: (updatedTask: CurrentTaskInfo) => void;
  finishButtonText?: string;
  isBatchTask?: boolean;
  batchTaskCount?: number;
}

const LUNCH_DURATION_SECONDS = 3600; // 1 hour in seconds

export function TaskTracker({ 
    taskInfo,
    taskName, 
    suggestedTime, 
    onFinishTask, 
    onSuspendTask,
    onRequestSuspension,
    onStatusChange,
    finishButtonText = 'Finalizar Tarea',
    isBatchTask = false,
    batchTaskCount = 0,
}: TaskTrackerProps) {
  const [status, setStatus] = useState<TaskStatus>(taskInfo.status);
  const [time, setTime] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const [suspensionReason, setSuspensionReason] = useState('');
  const [notes, setNotes] = useState(taskInfo.notes || '');
  const { user, tabId } = useTabSession();
  const [isSyncPaused, setIsSyncPaused] = useState(false);
  const [lunchCountdown, setLunchCountdown] = useState<number | null>(null);
  const [hasTakenLunch, setHasTakenLunch] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
        const today = new Date().toISOString().split('T')[0];
        const key = `${DAILY_LUNCH_KEY}_${today}`;
        const lunchData = localStorage.getItem(key);
        if(lunchData) {
            const users: string[] = JSON.parse(lunchData);
            setHasTakenLunch(users.includes(user.id));
        } else {
            setHasTakenLunch(false);
        }
    } catch(e) { console.error(e) }
  }, [user]);

  const calculateElapsedTime = useCallback(() => {
      const { accumulatedTime = 0, lastStartTime, status } = taskInfo;
      if (status !== 'En Proceso') {
          return accumulatedTime;
      }
      const now = Date.now();
      const activeDuration = lastStartTime ? Math.floor((now - lastStartTime) / 1000) : 0;
      return accumulatedTime + activeDuration;
  }, [taskInfo]);

  const updateTask = (newStatus: TaskStatus, updates: Partial<CurrentTaskInfo> = {}) => {
      const now = Date.now();
      let newAccumulatedTime = calculateElapsedTime();
      let newLastStartTime = taskInfo.lastStartTime;

      if (newStatus === 'En Proceso') {
          newLastStartTime = now;
      } else {
          newLastStartTime = null;
      }
      
      const updatedTask: CurrentTaskInfo = {
          ...taskInfo,
          ...updates,
          status: newStatus,
          accumulatedTime: newAccumulatedTime,
          lastStartTime: newLastStartTime,
          lastHeartbeat: now,
          activeTabId: tabId,
      };
      
      setStatus(newStatus);
      onStatusChange(updatedTask);
  };
  
  const handleHeartbeat = useCallback(() => {
    if (document.hidden || status !== 'En Proceso') return;

    try {
        const heartbeatStr = localStorage.getItem(HEARTBEAT_KEY);
        if (heartbeatStr) {
            const { tabId: activeTabId, timestamp } = JSON.parse(heartbeatStr);
            if (activeTabId !== tabId && (Date.now() - timestamp) < 5000) {
                setIsSyncPaused(true);
                if (intervalRef.current) clearInterval(intervalRef.current);
                if (heartbeatRef.current) clearInterval(heartbeatRef.current);
                return;
            }
        }
    
        const newHeartbeat = { tabId, timestamp: Date.now() };
        localStorage.setItem(HEARTBEAT_KEY, JSON.stringify(newHeartbeat));
        setIsSyncPaused(false);
    } catch (e) { console.error(e); }
  }, [status, tabId]);


  useEffect(() => {
    setStatus(taskInfo.status);
    
    if (taskInfo.status === 'En Proceso') {
      setIsSyncPaused(false);
      intervalRef.current = setInterval(() => setTime(calculateElapsedTime()), 1000);
      heartbeatRef.current = setInterval(handleHeartbeat, 2000);
    } else {
      setTime(taskInfo.accumulatedTime || 0);
    }
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [taskInfo, calculateElapsedTime, handleHeartbeat]);

  useEffect(() => {
    let lunchInterval: NodeJS.Timeout | null = null;
    if (status === 'En Almuerzo') {
        let remainingTime = LUNCH_DURATION_SECONDS;
        // This calculates remaining time based on when lunch officially started
        if (taskInfo.lastStartTime) { 
            const elapsed = Math.floor((Date.now() - taskInfo.lastStartTime) / 1000);
            remainingTime -= elapsed;
        }
        setLunchCountdown(remainingTime > 0 ? remainingTime : 0);
        
        lunchInterval = setInterval(() => {
            setLunchCountdown(prev => {
                if (prev !== null && prev > 1) {
                    return prev - 1;
                }
                if(lunchInterval) clearInterval(lunchInterval);
                // When timer finishes, resume automatically
                if (status === 'En Almuerzo') {
                   handleResume(true); 
                }
                return 0;
            });
        }, 1000);
    }
    return () => {
        if(lunchInterval) clearInterval(lunchInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);


  const logPause = (duration: number, type: 'pause' | 'lunch') => {
    if (!user || duration <= 0) return;
    try {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const key = `${DAILY_PAUSES_KEY}_${today}`;
        const storedPauses = localStorage.getItem(key);
        const dailyPauses: DailyPause[] = storedPauses ? JSON.parse(storedPauses) : [];
        
        dailyPauses.push({
            userId: user.id,
            date: today,
            duration,
            timestamp: Date.now(),
            type
        });
        
        localStorage.setItem(key, JSON.stringify(dailyPauses));
    } catch (e) {
        console.error("Failed to log pause duration:", e);
    }
  };


  const handlePause = () => {
      if (taskInfo.status === 'En Proceso' && taskInfo.lastStartTime) {
        const activeDuration = Math.floor((Date.now() - taskInfo.lastStartTime) / 1000);
        logPause(activeDuration, 'pause');
      }
      updateTask('Pausada');
  };

  const handleResume = (fromLunch = false) => {
     if (fromLunch && taskInfo.status === 'En Almuerzo' && taskInfo.lastStartTime) {
        const lunchDuration = Math.min(LUNCH_DURATION_SECONDS, Math.floor((Date.now() - taskInfo.lastStartTime) / 1000));
        logPause(lunchDuration, 'lunch');
     }
     updateTask('En Proceso');
  };

  const handleStartLunch = () => {
    if (!user) return;
      if (taskInfo.status === 'En Proceso' && taskInfo.lastStartTime) {
        // Log any active time since the last resume as a normal pause before starting lunch
        const activeDuration = Math.floor((Date.now() - taskInfo.lastStartTime) / 1000);
        logPause(activeDuration, 'pause');
      }
      
      try {
        const today = new Date().toISOString().split('T')[0];
        const key = `${DAILY_LUNCH_KEY}_${today}`;
        const lunchData = localStorage.getItem(key);
        const users: string[] = lunchData ? JSON.parse(lunchData) : [];
        if (!users.includes(user.id)) {
            users.push(user.id);
            localStorage.setItem(key, JSON.stringify(users));
            setHasTakenLunch(true);
        }
      } catch(e) { console.error(e); }

      updateTask('En Almuerzo', { lastStartTime: Date.now() }); // Set a new lastStartTime for the lunch itself
  }
  const handleFinish = () => {
      const finalTime = calculateElapsedTime();
      updateTask('Finalizada');
      onFinishTask(finalTime, notes);
  }

  const handleSuspend = () => {
    if (suspensionReason) {
        const finalTime = calculateElapsedTime();
        if(suspensionReason === 'reasignacion de tarea') {
            updateTask('Esperando Autorización');
            onRequestSuspension(suspensionReason, finalTime);
        } else {
            updateTask('Suspendida');
            onSuspendTask(suspensionReason, finalTime);
        }
    }
  }


  const formatTime = (seconds: number) => {
    if (seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };
  
  const getStatusBadgeVariant = () => {
      switch(status) {
          case 'En Proceso': return 'default';
          case 'En Almuerzo': return 'destructive';
          case 'Pausada': return 'destructive';
          case 'Esperando Autorización': return 'secondary';
          case 'Finalizada': return 'secondary';
          default: return 'outline';
      }
  }

  if (isSyncPaused) {
    return (
        <Card className="border-yellow-500 bg-yellow-50">
            <CardHeader className="text-center">
                 <AlertTriangle className="mx-auto h-12 w-12 text-yellow-600" />
                <CardTitle className="text-yellow-800">Tarea abierta en otra pestaña</CardTitle>
                <CardContent className="text-yellow-700 pt-4">
                    Esta tarea se está gestionando en otra pestaña o ventana del navegador para evitar conflictos. Cierre la otra pestaña para continuar aquí.
                </CardContent>
            </CardHeader>
        </Card>
    );
  }

  const renderWaitingForAuth = () => {
    return (
         <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="font-headline text-xl">{taskName}</CardTitle>
                         <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <Clock className="h-4 w-4" />
                            <span>Tiempo Registrado: {formatTime(time)}</span>
                        </div>
                    </div>
                    <Badge variant={getStatusBadgeVariant()}>{status}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-center py-10">
                    <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
                    <h3 className="mt-4 text-lg font-medium">Esperando Autorización del Coordinador</h3>
                    <p className="mt-2 text-sm text-muted-foreground">El cronómetro está pausado. No cierre esta ventana.</p>
                </div>
            </CardContent>
        </Card>
    )
  }

  if (status === 'Esperando Autorización') {
    return renderWaitingForAuth();
  }


  return (
    <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle className="font-headline text-xl">{taskName}</CardTitle>
                    {suggestedTime !== null && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <Clock className="h-4 w-4" />
                            <span>Tiempo Sugerido: {formatHoursAndMinutes(suggestedTime)}</span>
                        </div>
                    )}
                </div>
                <Badge variant={getStatusBadgeVariant()}>{status}</Badge>
            </div>
        </CardHeader>
      <CardContent className="space-y-4">
        <div className="border bg-background rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {status === 'Pausada' ? 'Tiempo Acumulado:' : status === 'En Almuerzo' ? 'Tiempo de Almuerzo:' : 'Tiempo Real de Ejecución:'}
                </span>
                <span className={`text-2xl font-mono font-semibold w-[100px] ${status === 'En Almuerzo' || status === 'Pausada' ? 'text-red-500' : 'text-primary'}`}>
                    {status === 'En Almuerzo' ? formatTime(lunchCountdown ?? 0) : formatTime(time)}
                </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
                {status === 'Pendiente' && (
                    <Button onClick={() => handleResume()} size="lg"><Play className="mr-2"/> Iniciar Tarea</Button>
                )}
                {status === 'En Proceso' && (
                  <>
                     <Button onClick={handlePause} variant="outline"><Pause className="mr-2"/>Pausar Tarea</Button>
                     <Button onClick={handleStartLunch} variant="secondary" disabled={hasTakenLunch}><Utensils className="mr-2"/>Almuerzo</Button>
                  </>
                )}
                 {(status === 'Pausada' || status === 'En Almuerzo') && (
                    <Button onClick={() => handleResume(status === 'En Almuerzo')}><Play className="mr-2"/> Reanudar Tarea</Button>
                )}
                 {(status === 'En Proceso' || status === 'Pausada') && (
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button 
                                variant="destructive" 
                                disabled={isBatchTask && batchTaskCount === 0}
                            >
                                <SkipForward className="mr-2"/> {finishButtonText}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>¿Está seguro que desea finalizar la tarea?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Se registrará la hora de finalización y el tiempo total.
                                    {isBatchTask && batchTaskCount && batchTaskCount > 0 ? ` Se distribuirá el tiempo entre las ${batchTaskCount} OTs del lote.` : ''}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                             <div className="py-2">
                                <Label htmlFor="final-notes">Notas Finales (Opcional)</Label>
                                <Textarea id="final-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Agregue notas sobre el proceso, materiales, etc." className="mt-2" />
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleFinish}>Sí, Finalizar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <AlertDialog onOpenChange={(open) => !open && setSuspensionReason('')}>
                <AlertDialogTrigger asChild>
                    <Button variant="outline" className="w-full bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-500" disabled={status === 'En Almuerzo'}>
                        <AlertTriangle className="mr-2"/> Suspender Tarea
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Suspender Tarea</AlertDialogTitle>
                        <AlertDialogDescription>
                           Seleccione el motivo de la suspensión. Si es por reasignación, se requerirá autorización del coordinador.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <RadioGroup onValueChange={setSuspensionReason} className="my-4">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="reasignacion de tarea" id="r1" />
                            <Label htmlFor="r1">Reasignación de tarea (requiere autorización)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="final de jornada" id="r2" />
                            <Label htmlFor="r2">Final de jornada</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="autorizado por administracion" id="r3" />
                            <Label htmlFor="r3">Autorizado por administración</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="falta de material/repuesto" id="r4" />
                            <Label htmlFor="r4">Falta de material/repuesto</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="servicio/retiro de equipos y/o materiales" id="r5" />
                            <Label htmlFor="r5">Servicio/Retiro de equipos y/o materiales</Label>
                        </div>
                    </RadioGroup>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleSuspend} disabled={!suspensionReason}>Confirmar Suspensión</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
             <Button variant="outline" disabled className="w-full">
                <Save className="mr-2"/> Guardar Avance (Próximamente)
            </Button>
        </div>

      </CardContent>
    </Card>
  );
}

      
