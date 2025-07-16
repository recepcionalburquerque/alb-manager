
'use client';

import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Play, Square, Clock, Plus, Save, Pause, SkipForward, Utensils } from "lucide-react";
import { Textarea } from "./ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { formatHoursAndMinutes } from "@/lib/utils";

export type TaskStatus = 'Pendiente' | 'En Proceso' | 'Pausada' | 'En Almuerzo' | 'Finalizada';

interface TaskTrackerProps {
  taskName: string;
  suggestedTime: number | null; // in hours
  onFinishTask: (finalTime: number) => void;
  lunchTaken: boolean;
  onTakeLunch: () => void;
  startTime: number; // Timestamp when the task was started
  initialElapsedTime: number; // Elapsed time in seconds when component mounts
  initialStatus: TaskStatus;
  onStatusChange: (status: TaskStatus) => void;
}

const LUNCH_DURATION = 3600; // 1 hour in seconds

export function TaskTracker({ 
    taskName, 
    suggestedTime, 
    onFinishTask, 
    lunchTaken, 
    onTakeLunch, 
    startTime, 
    initialElapsedTime,
    initialStatus,
    onStatusChange
}: TaskTrackerProps) {
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [time, setTime] = useState(initialElapsedTime);
  const [lunchTimeRemaining, setLunchTimeRemaining] = useState(LUNCH_DURATION);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Notify parent of status change
  useEffect(() => {
      onStatusChange(status);
  }, [status, onStatusChange]);

  useEffect(() => {
    if (status === 'En Proceso') {
      intervalRef.current = setInterval(() => {
        setTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else if (status === 'En Almuerzo') {
        intervalRef.current = setInterval(() => {
            setLunchTimeRemaining(prev => {
                if (prev <= 1) {
                    handleResume();
                    return LUNCH_DURATION;
                }
                return prev - 1;
            });
        }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status, startTime]); 

  const handleStart = () => setStatus('En Proceso');
  const handlePause = () => setStatus('Pausada');
  const handleResume = () => {
      setLunchTimeRemaining(LUNCH_DURATION);
      setStatus('En Proceso');
  };
  const handleStartLunch = () => {
      onTakeLunch();
      setStatus('En Almuerzo');
  }
  const handleFinish = () => {
      setStatus('Finalizada');
      if (intervalRef.current) clearInterval(intervalRef.current);
      onFinishTask(time);
  }


  const formatTime = (seconds: number) => {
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
          case 'Finalizada': return 'secondary';
          default: return 'outline';
      }
  }

  return (
    <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle className="font-headline text-xl">{taskName}</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Clock className="h-4 w-4" />
                        <span>Tiempo Sugerido: {formatHoursAndMinutes(suggestedTime)}</span>
                    </div>
                </div>
                <Badge variant={getStatusBadgeVariant()}>{status}</Badge>
            </div>
        </CardHeader>
      <CardContent className="space-y-4">
        <div className="border bg-background rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {status === 'En Almuerzo' ? 'Tiempo de Almuerzo Restante:' : 'Tiempo Real de Ejecución:'}
                </span>
                <span className={`text-2xl font-mono font-semibold w-[100px] ${status === 'En Almuerzo' ? 'text-red-500' : 'text-primary'}`}>
                    {status === 'En Almuerzo' ? formatTime(lunchTimeRemaining) : formatTime(time)}
                </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
                {status === 'Pendiente' && (
                    <Button onClick={handleStart} size="lg"><Play className="mr-2"/> Iniciar Tarea</Button>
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
                                Por favor, ingrese el motivo por el cual está pausando la tarea. Esto quedará registrado.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="grid gap-2">
                               <Label htmlFor="pause-reason" className="sr-only">Motivo</Label>
                               <Textarea id="pause-reason" placeholder="Ej: Faltante de material, consulta técnica, etc." />
                            </div>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handlePause}>Confirmar Pausa</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <Button onClick={handleStartLunch} variant="secondary" disabled={lunchTaken}><Utensils className="mr-2"/>Almuerzo</Button>
                  </>
                )}
                 {status === 'Pausada' && (
                    <Button onClick={handleResume}><Play className="mr-2"/> Reanudar Tarea</Button>
                )}
                 {status === 'En Almuerzo' && (
                    <Button onClick={handleResume}><Play className="mr-2"/> Reanudar Tarea</Button>
                )}
                {(status === 'En Proceso' || status === 'Pausada' || status === 'En Almuerzo') && (
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button variant="destructive"><SkipForward className="mr-2"/> Finalizar Tarea</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>¿Está seguro que desea finalizar la tarea?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Se registrará la hora de finalización y el tiempo total.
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
                <Label htmlFor="task-notes">Notas Adicionales</Label>
                <Textarea id="task-notes" placeholder="Agregue notas sobre el proceso, materiales, o cualquier observación relevante..." className="mt-2 min-h-[120px]" />
            </div>
            <div className="space-y-2">
                 <Label>Carga Manual</Label>
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                            <Plus className="mr-2 h-4 w-4" /> Agregar Tiempo Manual
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80">
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <h4 className="font-medium leading-none">Carga Manual de Tiempo</h4>
                                <p className="text-sm text-muted-foreground">
                                    Registre un período de trabajo manualmente.
                                </p>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="start-time">Hora Inicio</Label>
                                <Input id="start-time" type="time" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="end-time">Hora Fin</Label>
                                <Input id="end-time" type="time" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="reason">Motivo</Label>
                                <Input id="reason" placeholder="Ej: Olvido de registro" />
                            </div>
                            <Button variant="default">Guardar Tiempo</Button>
                        </div>
                    </PopoverContent>
                </Popover>
                 <Button className="w-full mt-2" variant="default">
                    <Save className="mr-2 h-4 w-4" /> Guardar Progreso y Notas
                </Button>
            </div>
        </div>

      </CardContent>
    </Card>
  );
}

    