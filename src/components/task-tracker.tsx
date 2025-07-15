'use client';

import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Play, Square, Clock, Plus, Save } from "lucide-react";
import { Textarea } from "./ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";

interface TaskTrackerProps {
  taskName: string;
  taskStatus: 'Pendiente' | 'En curso' | 'Finalizada';
}

export function TaskTracker({ taskName, taskStatus }: TaskTrackerProps) {
  const [isActive, setIsActive] = useState(taskStatus === 'En curso');
  const [time, setTime] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        setTime((prevTime) => prevTime + 1);
      }, 1000);
    } else if (!isActive && time !== 0) {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, time]);

  const handleToggle = () => {
    setIsActive(!isActive);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  return (
    <Card className="bg-card/50">
      <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h4 className="font-semibold">{taskName}</h4>
            <Badge variant="outline">{taskStatus}</Badge>
          </div>
          <p className="text-muted-foreground text-sm">Controle el tiempo de ejecución para esta tarea.</p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-background border rounded-md px-3 py-2">
            <Clock className="h-5 w-5 text-primary" />
            <span className="text-lg font-mono font-semibold w-[80px]">{formatTime(time)}</span>
          </div>

          <Button onClick={handleToggle} variant={isActive ? "destructive" : "default"} size="icon" className="w-12 h-12">
            {isActive ? <Square className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
        </div>
        
        <div className="w-full md:w-auto">
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full md:w-auto">
                        <Plus className="mr-2 h-4 w-4" /> Carga Manual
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
        </div>

        <div className="flex-1 w-full md:w-auto">
            <Textarea placeholder="Notas adicionales sobre la tarea..." className="min-h-[48px]" />
        </div>
        
        <div className="w-full md:w-auto">
            <Button className="w-full md:w-auto" variant="outline">
                <Save className="mr-2 h-4 w-4" /> Guardar Progreso
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}
