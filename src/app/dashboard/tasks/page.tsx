
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, ArrowLeft, QrCode, Edit } from 'lucide-react';
import { QrScanner } from '@/components/qr-scanner';
import { useToast } from '@/hooks/use-toast';
import type { QrCodeSuccessCallback } from 'html5-qrcode';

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
    { id: 'limpieza_armado_ensayos', label: 'Limpieza / Armado / Ensayos'},
    { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera'},
    { id: 'pintura', label: 'Pintura' },
    { id: 'barnizado', label: 'Barnizado' }
];

const suggestedTimes: Record<string, Record<string, string>> = {
  '0,5 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '0,75 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '1 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '1,5 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '4.0h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '2 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '4.0h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '3 HP': { 'presupuesto': '0.67h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.58h', 'barnizado': '0.33h' },
  '4 HP': { 'presupuesto': '0.67h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.58h', 'barnizado': '0.33h' },
  '5,5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.67h', 'barnizado': '0.33h' },
  '7,5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.0h', 'bobinado': '5.0h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '10 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.5h', 'bobinado': '5.0h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '13,5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.5h', 'bobinado': '5.5h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '15 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.0h', 'bobinado': '6.5h', 'limpieza_armado_ensayos': '3.0h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.50h' },
  '20 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.0h', 'bobinado': '6.5h', 'limpieza_armado_ensayos': '3.0h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.50h' },
  '25 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.5h', 'bobinado': '9.0h', 'limpieza_armado_ensayos': '3.5h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.67h' },
  '30 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.5h', 'bobinado': '9.0h', 'limpieza_armado_ensayos': '3.5h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.67h' },
  '40 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '4.5h', 'bobinado': '10.0h', 'limpieza_armado_ensayos': '4.5h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.67h' },
  '50 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '7.0h', 'bobinado': '12.0h', 'limpieza_armado_ensayos': '4.5h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.83h' },
  '60 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '7.0h', 'bobinado': '12.0h', 'limpieza_armado_ensayos': '5.0h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.83h' },
  '75 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '8.0h', 'bobinado': '15.0h', 'limpieza_armado_ensayos': '6.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
  '100 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '10.0h', 'bobinado': '18.0h', 'limpieza_armado_ensayos': '8.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
  '125 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '10.0h', 'bobinado': '18.0h', 'limpieza_armado_ensayos': '8.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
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

type Mode = 'selection' | 'manual' | 'qr';

export default function TasksPage() {
  const [mode, setMode] = useState<Mode>('selection');
  const [currentTaskInfo, setCurrentTaskInfo] = useState<CurrentTaskInfo | null>(null);
  const [formData, setFormData] = useState<Partial<OTDetails>>({});
  const { toast } = useToast();

  const suggestedTime = useMemo(() => {
    if (formData.power && formData.task) {
      return suggestedTimes[formData.power]?.[formData.task] || 'N/A';
    }
    return 'N/A';
  }, [formData.power, formData.task]);


  const handleStartTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.otNumber && formData.power && formData.rpm && formData.tension && formData.task) {
      setCurrentTaskInfo({ 
        details: formData as OTDetails, 
        suggestedTime: suggestedTime
      });
    }
  };

  const handleFormChange = (field: keyof OTDetails, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  const handleScanSuccess: QrCodeSuccessCallback = (decodedText, result) => {
    toast({ title: "QR Escaneado", description: `OT: ${decodedText}` });
    // Aquí puedes agregar lógica para buscar la OT con el decodedText
    // y luego llenar el formulario o iniciar la tarea.
    // Por ahora, solo volvemos al modo manual con el número de OT.
    setFormData({ otNumber: decodedText });
    setMode('manual');
  };

  const handleScanError = (errorMessage: string) => {
    // console.error(errorMessage);
  };
  
  const selectedTaskLabel = availableTasks.find(t => t.id === currentTaskInfo?.details.task)?.label || '';

  const renderContent = () => {
    if (currentTaskInfo) {
      return (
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
      );
    }
    
    switch (mode) {
      case 'manual':
        return (
            <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                     <Button variant="ghost" size="icon" onClick={() => setMode('selection')}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <CardTitle>Iniciar Nueva Tarea</CardTitle>
                        <CardDescription>
                        Ingrese los detalles de la Orden de Trabajo y seleccione la tarea a realizar.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleStartTask} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                    <Label htmlFor="ot-number">Número de OT</Label>
                    <Input id="ot-number" name="ot-number" placeholder="Ej: OT-12345" required onChange={(e) => handleFormChange('otNumber', e.target.value)} value={formData.otNumber || ''} />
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
                    <Select name="rpm" required onValueChange={(value) => handleFormChange('rpm', value)}>
                        <SelectTrigger id="rpm"><SelectValue placeholder="Seleccione RPM" /></SelectTrigger>
                        <SelectContent>
                        {rpmOptions.map(rpm => <SelectItem key={rpm} value={rpm}>{rpm} RPM</SelectItem>)}
                        </SelectContent>
                    </Select>
                    </div>
                    <div className="grid gap-2">
                    <Label htmlFor="tension">Tensión</Label>
                    <Select name="tension" required onValueChange={(value) => handleFormChange('tension', value)}>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Edit /> Ingreso Manual</CardTitle>
                    <CardDescription>Complete los datos de la OT y la tarea para iniciar el registro.</CardDescription>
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
        );
    }
  }


  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-bold">Registro de Tareas</h1>
        <p className="text-muted-foreground">
         {mode === 'selection' ? 'Seleccione un método para iniciar el registro de tiempo.' : 'Complete los datos para continuar.'}
        </p>
      </div>
      {renderContent()}
    </div>
  );
}
