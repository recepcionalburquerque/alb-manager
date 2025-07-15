'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight } from 'lucide-react';

const hpOptions = [
    '0,5 HP', '0,75 HP', '1 HP', '1,5 HP', '2 HP', '3 HP', '4 HP', '5,5 HP', 
    '7,5 HP', '10 HP', '13,5 HP', '15 HP', '20 HP', '25 HP', '30 HP', '40 HP', 
    '50 HP', '60 HP', '75 HP', '100 HP', '125 HP'
];

const rpmOptions = ['600', '750', '1000', '1500', '3000', 'Otras'];

const tensionOptions = ['220V', '380V', 'Otras'];

const availableTasks = [
    { id: 'presupuesto', label: 'Presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'barnizado', label: 'Barnizado' },
    { id: 'armado', label: 'Armado' },
    { id: 'pintura', label: 'Pintura' },
    { id: 'limpieza_armado_ensayos', label: 'Limpieza / Armado / Ensayos'},
    { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera'}
];

const suggestedTimes: Record<string, Record<string, string>> = {
  '0,5 HP': { 'cortado_aislado': '1.0 - 1.5h', 'bobinado': '2.5 - 3.5h', 'limpieza_armado_ensayos': '1.0 - 1.5h', 'raspado_armado_bornera': '0.33 - 0.58h', 'pintura': '0.33 - 0.50h', 'barnizado': '0.25 - 0.25h' },
  '0,75 HP': { 'cortado_aislado': '1.0 - 1.5h', 'bobinado': '2.5 - 3.5h', 'limpieza_armado_ensayos': '1.0 - 1.5h', 'raspado_armado_bornera': '0.33 - 0.58h', 'pintura': '0.33 - 0.50h', 'barnizado': '0.25 - 0.25h' },
  '1 HP': { 'cortado_aislado': '1.0 - 1.5h', 'bobinado': '2.5 - 3.5h', 'limpieza_armado_ensayos': '1.0 - 1.5h', 'raspado_armado_bornera': '0.42 - 0.58h', 'pintura': '0.33 - 0.50h', 'barnizado': '0.25 - 0.25h' },
  '1,5 HP': { 'cortado_aislado': '1.0 - 1.5h', 'bobinado': '3.0 - 4.0h', 'limpieza_armado_ensayos': '1.0 - 1.5h', 'raspado_armado_bornera': '0.42 - 0.58h', 'pintura': '0.33 - 0.50h', 'barnizado': '0.25 - 0.25h' },
  '2 HP': { 'cortado_aislado': '1.0 - 1.5h', 'bobinado': '3.0 - 4.0h', 'limpieza_armado_ensayos': '1.0 - 1.5h', 'raspado_armado_bornera': '0.42 - 0.58h', 'pintura': '0.33 - 0.50h', 'barnizado': '0.25 - 0.25h' },
  '3 HP': { 'cortado_aislado': '1.5 - 2.0h', 'bobinado': '3.5 - 4.5h', 'limpieza_armado_ensayos': '1.5 - 2.0h', 'raspado_armado_bornera': '0.50 - 0.67h', 'pintura': '0.50 - 0.67h', 'barnizado': '0.33 - 0.33h' },
  '4 HP': { 'cortado_aislado': '1.5 - 2.0h', 'bobinado': '3.5 - 4.5h', 'limpieza_armado_ensayos': '1.5 - 2.0h', 'raspado_armado_bornera': '0.50 - 0.67h', 'pintura': '0.50 - 0.67h', 'barnizado': '0.33 - 0.33h' },
  '5,5 HP': { 'cortado_aislado': '1.5 - 2.0h', 'bobinado': '4.0 - 5.0h', 'limpieza_armado_ensayos': '1.5 - 2.0h', 'raspado_armado_bornera': '0.50 - 0.67h', 'pintura': '0.50 - 0.67h', 'barnizado': '0.33 - 0.50h' },
  '7,5 HP': { 'cortado_aislado': '1.5 - 2.0h', 'bobinado': '4.0 - 5.0h', 'limpieza_armado_ensayos': '2.0 - 2.5h', 'raspado_armado_bornera': '0.50 - 0.67h', 'pintura': '0.50 - 0.67h', 'barnizado': '0.33 - 0.50h' },
  '10 HP': { 'cortado_aislado': '1.5 - 2.5h', 'bobinado': '4.5 - 6.0h', 'limpieza_armado_ensayos': '2.0 - 2.5h', 'raspado_armado_bornera': '0.58 - 0.83h', 'pintura': '0.67 - 1.0h', 'barnizado': '0.50 - 0.67h' },
  '13,5 HP': { 'cortado_aislado': '1.5 - 2.5h', 'bobinado': '4.5 - 6.0h', 'limpieza_armado_ensayos': '2.0 - 2.5h', 'raspado_armado_bornera': '0.58 - 0.83h', 'pintura': '0.67 - 1.0h', 'barnizado': '0.50 - 0.67h' },
  '15 HP': { 'cortado_aislado': '2.0 - 3.0h', 'bobinado': '5.0 - 6.5h', 'limpieza_armado_ensayos': '2.5 - 3.0h', 'raspado_armado_bornera': '0.67 - 1.0h', 'pintura': '1.0 - 1.5h', 'barnizado': '0.67 - 0.83h' },
  '20 HP': { 'cortado_aislado': '2.0 - 3.0h', 'bobinado': '5.0 - 6.5h', 'limpieza_armado_ensayos': '2.5 - 3.0h', 'raspado_armado_bornera': '0.67 - 1.0h', 'pintura': '1.0 - 1.5h', 'barnizado': '0.67 - 0.83h' },
  '25 HP': { 'cortado_aislado': '2.5 - 3.5h', 'bobinado': '6.0 - 8.0h', 'limpieza_armado_ensayos': '3.0 - 3.5h', 'raspado_armado_bornera': '0.75 - 1.0h', 'pintura': '1.0 - 1.5h', 'barnizado': '0.67 - 1.0h' },
  '30 HP': { 'cortado_aislado': '2.5 - 3.5h', 'bobinado': '6.0 - 8.0h', 'limpieza_armado_ensayos': '3.0 - 3.5h', 'raspado_armado_bornera': '0.75 - 1.0h', 'pintura': '1.0 - 1.5h', 'barnizado': '0.67 - 1.0h' },
  '40 HP': { 'cortado_aislado': '3.5 - 4.5h', 'bobinado': '7.0 - 9.0h', 'limpieza_armado_ensayos': '3.5 - 4.5h', 'raspado_armado_bornera': '1.0 - 1.5h', 'pintura': '1.5 - 2.0h', 'barnizado': '0.83 - 1.5h' },
  '50 HP': { 'cortado_aislado': '5.0 - 7.0h', 'bobinado': '10.0 - 13.0h', 'limpieza_armado_ensayos': '5.0 - 6.0h', 'raspado_armado_bornera': '1.5 - 2.0h', 'pintura': '2.0 - 2.5h', 'barnizado': '1.0 - 1.5h' },
  '60 HP': { 'cortado_aislado': '5.0 - 7.0h', 'bobinado': '10.0 - 13.0h', 'limpieza_armado_ensayos': '6.0 - 8.0h', 'raspado_armado_bornera': '1.5 - 2.0h', 'pintura': '2.0 - 2.5h', 'barnizado': '1.0 - 1.5h' },
  '75 HP': { 'cortado_aislado': '6.0 - 8.0h', 'bobinado': '12.0 - 15.0h', 'limpieza_armado_ensayos': '6.0 - 8.0h', 'raspado_armado_bornera': '1.5 - 2.5h', 'pintura': '2.0 - 2.5h', 'barnizado': '1.0 - 2.0h' },
  '100 HP': { 'cortado_aislado': '6.0 - 10.0h', 'bobinado': '14.0 - 18.0h', 'limpieza_armado_ensayos': '6.0 - 8.0h', 'raspado_armado_bornera': '1.5 - 2.5h', 'pintura': '2.0 - 3.0h', 'barnizado': '1.5 - 2.0h' },
  '125 HP': { 'cortado_aislado': '6.0 - 10.0h', 'bobinado': '14.0 - 18.0h', 'limpieza_armado_ensayos': '6.0 - 8.0h', 'raspado_armado_bornera': '1.5 - 2.5h', 'pintura': '2.0 - 3.0h', 'barnizado': '1.5 - 2.0h' },
};

interface OTDetails {
  otNumber: string;
  power: string;
  rpm: string;
  tension: string;
  task: string;
}

interface CurrentTaskInfo {
  details: OTDetails;
  suggestedTime: string;
}

export default function TasksPage() {
  const [currentTaskInfo, setCurrentTaskInfo] = useState<CurrentTaskInfo | null>(null);
  const [formData, setFormData] = useState<Partial<OTDetails>>({});

  const suggestedTime = useMemo(() => {
    if (formData.power && formData.task) {
      return suggestedTimes[formData.power]?.[formData.task] || 'N/A';
    }
    return 'N/A';
  }, [formData.power, formData.task]);

  const handleStartTask = (e: React.FormEvent) => {
    e.preventDefault();
    const formEl = new FormData(e.target as HTMLFormElement);
    const data: OTDetails = {
      otNumber: formEl.get('ot-number') as string,
      power: formEl.get('power') as string,
      rpm: formEl.get('rpm') as string,
      tension: formEl.get('tension') as string,
      task: formEl.get('task') as string,
    };
    
    if (data.otNumber && data.power && data.rpm && data.tension && data.task) {
        // Capture the suggestedTime at the moment of starting the task
        const timeToSet = suggestedTimes[data.power]?.[data.task] || 'N/A';
        setCurrentTaskInfo({ details: data, suggestedTime: timeToSet });
    }
  };

  const handleFormChange = (field: keyof OTDetails, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  const selectedTaskLabel = availableTasks.find(t => t.id === currentTaskInfo?.details.task)?.label || '';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-bold">Registro de Tareas</h1>
        <p className="text-muted-foreground">
          Complete los datos de la OT y la tarea para iniciar el registro de tiempo.
        </p>
      </div>

      {!currentTaskInfo ? (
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
                    <Select name="task" required onValueChange={(value) => handleFormChange('task', value)}>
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
                  <Select name="power" required onValueChange={(value) => handleFormChange('power', value)}>
                    <SelectTrigger id="power"><SelectValue placeholder="Seleccione HP" /></SelectTrigger>
                    <SelectContent>
                      {hpOptions.map(hp => <SelectItem key={hp} value={hp}>{hp}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rpm">RPM</Label>
                  <Select name="rpm" required>
                    <SelectTrigger id="rpm"><SelectValue placeholder="Seleccione RPM" /></SelectTrigger>
                    <SelectContent>
                      {rpmOptions.map(rpm => <SelectItem key={rpm} value={rpm}>{rpm} RPM</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="tension">Tensión</Label>
                   <Select name="tension" required>
                    <SelectTrigger id="tension"><SelectValue placeholder="Seleccione Tensión" /></SelectTrigger>
                    <SelectContent>
                      {tensionOptions.map(tension => <SelectItem key={tension} value={tension}>{tension}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2 items-center">
                    <Label>Tiempo Sugerido</Label>
                    <div className="h-10 flex items-center px-3 rounded-md border border-input bg-background text-sm">
                        {suggestedTime}
                    </div>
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
                    <CardTitle>Detalles de la OT: {currentTaskInfo.details.otNumber}</CardTitle>
                    <CardDescription>{currentTaskInfo.details.power} / {currentTaskInfo.details.rpm} RPM / {currentTaskInfo.details.tension}</CardDescription>
                </CardHeader>
            </Card>
            <TaskTracker
                key={currentTaskInfo.details.task}
                taskName={selectedTaskLabel}
                suggestedTime={currentTaskInfo.suggestedTime}
                onFinishTask={() => setCurrentTaskInfo(null)}
            />
        </div>
      )}
    </div>
  );
}
