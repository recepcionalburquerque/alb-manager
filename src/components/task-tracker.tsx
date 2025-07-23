
'use client';

import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Play, Square, Clock, Plus, Save, Pause, SkipForward, Utensils, AlertTriangle, Loader2 } from "lucide-react";
import { Textarea } from "./ui/textarea";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { formatHoursAndMinutes } from "@/lib/utils";
import type { CompletedTask, CurrentTaskInfo } from "@/app/dashboard/tasks/current/page";
import { useTabSession } from "@/hooks/use-tab-session";


export type TaskStatus = 'Pendiente' | 'En Proceso' | 'Pausada' | 'En Almuerzo' | 'Finalizada' | 'Suspendida' | 'Esperando Autorización';

const DAILY_PAUSES_KEY = 'daily_pauses_data';

interface DailyPause {
    userId: string;
    date: string; // YYYY-MM-DD
    duration: number; // in seconds
    timestamp: number;
}

interface TaskTrackerProps {
  taskName: string;
  suggestedTime: number | null; // in hours
  onFinishTask: (finalTime: number, notes: string) => void;
  onSuspendTask: (reason: string, elapsedTime: number) => void;
  onRequestSuspension: (reason: string, elapsedTime: number) => void;
  startTime: number; // Timestamp when the task was started
  initialStatus: TaskStatus;
  onStatusChange: (status: TaskStatus) => void;
  finishButtonText?: string;
  isBatchTask?: boolean;
  batchTaskCount?: number;
}

const LUNCH_DURATION = 3600; // 1 hour in seconds

export function TaskTracker({ 
    taskName, 
    suggestedTime, 
    onFinishTask, 
    onSuspendTask,
    onRequestSuspension,
    startTime, 
    initialStatus,
    onStatusChange,
    finishButtonText = 'Finalizar Tarea',
    isBatchTask = false,
    batchTaskCount = 0,
}: TaskTrackerProps) {
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [time, setTime] = useState(0);
  const [lunchTimeRemaining, setLunchTimeRemaining] = useState(LUNCH_DURATION);
  const [lunchTaken, setLunchTaken] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [suspensionReason, setSuspensionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  const { user } = useTabSession();


  useEffect(() => {
    onStatusChange(status);

    if (status === 'En Proceso') {
      if(pauseStartTime) { // Resuming from a pause
        const pauseDuration = Math.floor((Date.now() - pauseStartTime) / 1000);
        logPause(pauseDuration);
        setPauseStartTime(null);
      }
      intervalRef.current = setInterval(() => {
        if (startTime && startTime > 0) {
            setTime(Math.floor((Date.now() - startTime) / 1000));
        } else {
            setTime(0);
        }
      }, 1000);
    } else if (status === 'En Almuerzo' || status === 'Pausada') {
        if (!pauseStartTime) {
          setPauseStartTime(Date.now());
        }
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (startTime && startTime > 0) {
          setTime(Math.floor((Date.now() - startTime) / 1000));
        }
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (startTime && startTime > 0) {
        setTime(Math.floor((Date.now() - startTime) / 1000));
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, startTime]); 
  
  const logPause = (duration: number) => {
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
            timestamp: Date.now()
        });
        
        localStorage.setItem(key, JSON.stringify(dailyPauses));
    } catch (e) {
        console.error("Failed to log pause duration:", e);
    }
  };


  const handlePause = () => setStatus('Pausada');
  const handleResume = () => {
      setStatus('En Proceso');
  };
  const handleStartLunch = () => {
      setStatus('En Almuerzo');
  }
  const handleFinish = () => {
      setStatus('Finalizada');
      if (intervalRef.current) clearInterval(intervalRef.current);
      onFinishTask(time, notes);
  }

  const handleSuspend = () => {
    if (suspensionReason) {
        if(suspensionReason === 'reasignacion de tarea') {
            setStatus('Esperando Autorización');
            onRequestSuspension(suspensionReason, time);
        } else {
            onSuspendTask(suspensionReason, time);
        }
    }
  }


  const formatTime = (seconds: number) => {
    if (seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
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
                  {status === 'En Almuerzo' || status === 'Pausada' ? 'Tiempo en Pausa:' : 'Tiempo Real de Ejecución:'}
                </span>
                <span className={`text-2xl font-mono font-semibold w-[100px] ${status === 'En Almuerzo' || status === 'Pausada' ? 'text-red-500' : 'text-primary'}`}>
                    {formatTime(time)}
                </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
                {status === 'Pendiente' && (
                    <Button onClick={handleResume} size="lg"><Play className="mr-2"/> Iniciar Tarea</Button>
                )}
                {status === 'En Proceso' && (
                  <>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline"><Pause className="mr-2"/>Pausar Tarea</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Justificación de la Pausa</AlertDialogTitle>
                            <AlertDialogDescription>
                                Se registrará el tiempo de esta pausa. Por favor, ingrese un motivo si es necesario.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="grid gap-2">
                               <Label htmlFor="pause-reason" className="sr-only">Motivo</Label>
                               <Textarea id="pause-reason" placeholder="Opcional: Faltante de material, consulta técnica, etc." />
                            </div>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handlePause}>Confirmar Pausa</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <Button onClick={handleStartLunch} variant="secondary"><Utensils className="mr-2"/>Almuerzo</Button>
                  </>
                )}
                 {(status === 'Pausada' || status === 'En Almuerzo') && (
                    <Button onClick={handleResume}><Play className="mr-2"/> Reanudar Tarea</Button>
                )}
                {(status === 'En Proceso' || status === 'Pausada' || status === 'En Almuerzo') && (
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
                    <Button variant="outline" className="w-full bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-500">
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
        </div>

        <div className="grid grid-cols-1">
            <div className="w-full">
                <Label htmlFor="task-notes">Notas Adicionales</Label>
                <Textarea id="task-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Agregue notas sobre el proceso, materiales, o cualquier observación relevante..." className="mt-2 min-h-[120px]" />
            </div>
        </div>

      </CardContent>
    </Card>
  );
}
