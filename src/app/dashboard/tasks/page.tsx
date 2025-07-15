'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight } from 'lucide-react';

const availableTasks = [
    { id: 'presupuesto', label: 'Presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'barnizado', label: 'Barnizado' },
    { id: 'armado', label: 'Armado' },
    { id: 'pintura', label: 'Pintura' },
];

interface OTDetails {
  otNumber: string;
  power: string;
  rpm: string;
  tension: string;
  task: string;
}

export default function TasksPage() {
  const [otDetails, setOtDetails] = useState<OTDetails | null>(null);
  const [currentTask, setCurrentTask] = useState<OTDetails | null>(null);

  const handleStartTask = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const data: OTDetails = {
      otNumber: formData.get('ot-number') as string,
      power: formData.get('power') as string,
      rpm: formData.get('rpm') as string,
      tension: formData.get('tension') as string,
      task: formData.get('task') as string,
    };
    
    if (data.otNumber && data.power && data.rpm && data.tension && data.task) {
        setCurrentTask(data);
    }
  };
  
  const selectedTaskLabel = availableTasks.find(t => t.id === currentTask?.task)?.label || '';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-bold">Registro de Tareas</h1>
        <p className="text-muted-foreground">
          Complete los datos de la OT y la tarea para iniciar el registro de tiempo.
        </p>
      </div>

      {!currentTask ? (
        <Card>
          <CardHeader>
            <CardTitle>Iniciar Nueva Tarea</CardTitle>
            <CardDescription>
              Ingrese los detalles de la Orden de Trabajo y seleccione la tarea a realizar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStartTask} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="ot-number">Número de OT</Label>
                  <Input id="ot-number" name="ot-number" placeholder="Ej: OT-12345" required />
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="task">Tarea a Realizar</Label>
                    <Select name="task" required>
                        <SelectTrigger id="task"><SelectValue placeholder="Seleccione una tarea" /></SelectTrigger>
                        <SelectContent>
                            {availableTasks.map(task => (
                                <SelectItem key={task.id} value={task.id}>{task.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="power">Potencia (HP)</Label>
                  <Select name="power" required>
                    <SelectTrigger id="power"><SelectValue placeholder="Seleccione HP" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10 HP">10 HP</SelectItem>
                      <SelectItem value="20 HP">20 HP</SelectItem>
                      <SelectItem value="50 HP">50 HP</SelectItem>
                      <SelectItem value="75 HP">75 HP</SelectItem>
                      <SelectItem value="100 HP">100 HP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rpm">RPM</Label>
                  <Select name="rpm" required>
                    <SelectTrigger id="rpm"><SelectValue placeholder="Seleccione RPM" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="750">750 RPM</SelectItem>
                      <SelectItem value="1500">1500 RPM</SelectItem>
                      <SelectItem value="3000">3000 RPM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2 md:col-span-2">
                  <Label htmlFor="tension">Tensión</Label>
                   <Select name="tension" required>
                    <SelectTrigger id="tension"><SelectValue placeholder="Seleccione Tensión" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="220V">220V</SelectItem>
                      <SelectItem value="380V">380V</"SelectItem>
                      <SelectItem value="440V">440V</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full sm:w-auto">
                Comenzar Tarea <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div>
            <Card className='mb-4'>
                <CardHeader>
                    <CardTitle>Detalles de la OT: {currentTask.otNumber}</CardTitle>
                    <CardDescription>{currentTask.power} / {currentTask.rpm} RPM / {currentTask.tension}</CardDescription>
                </CardHeader>
            </Card>
            <TaskTracker
                key={currentTask.task}
                taskName={selectedTaskLabel}
                suggestedTime="8h 30m" 
                onFinishTask={() => setCurrentTask(null)}
            />
        </div>
      )}
    </div>
  );
}
