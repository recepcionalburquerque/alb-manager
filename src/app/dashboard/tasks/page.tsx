'use client';

import { useState } from 'react';
import { Card } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { ArrowRight, QrCode, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { QrScanner } from '@/components/qr-scanner';
import { Input } from '@/components/ui/input';

// Mock data for a found OT
const foundOtData = { 
  id: "OT-001", 
  type: "Motor", 
  power: "50 HP", 
  rpm: "1500", 
  status: "En Progreso",
  tasks: [
    { id: "task-01-01", name: "Bobinado", status: "En curso" },
    { id: "task-01-02", name: "Barnizado", status: "Pendiente" },
    { id: "task-01-03", name: "Armado", status: "Pendiente" },
    { id: "task-01-04", name: "Pintura", status: "Pendiente" },
  ]
};

type StartOption = 'manual' | 'qr';

interface OtSearchResult {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tasks: { id: string; name: string; status: string; }[];
}

export default function TasksPage() {
  const [startOption, setStartOption] = useState<StartOption>('manual');
  const [otNumber, setOtNumber] = useState('');
  const [searchedOt, setSearchedOt] = useState<OtSearchResult | null>(null);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  const handleSearchOt = (e: React.FormEvent) => {
    e.preventDefault();
    if (otNumber) {
      // For now, we'll return mock data.
      // In a real scenario, you would fetch this from your backend.
      console.log(`Buscando OT: ${otNumber}`);
      setSearchedOt(foundOtData);
      setSelectedTask(null); // Reset task selection
    }
  };

  const handleQrScan = (decodedText: string) => {
    console.log(`QR Decoded: ${decodedText}`);
    setOtNumber(decodedText);
    // Automatically search after scan
    setSearchedOt(foundOtData);
    setStartOption('manual'); // Switch to manual view to show results
    setSelectedTask(null); // Reset task selection
  };

  const renderTaskContent = () => {
    if (!searchedOt) return null;

    if (selectedTask) {
      const task = searchedOt.tasks.find(t => t.id === selectedTask);
      if (task) {
        return <TaskTracker key={task.id} taskName={task.name} taskStatus={task.status as any} />;
      }
    }
    
    return (
      <Card className="mt-6">
        <div className="p-6">
          <h3 className="text-xl font-bold font-headline">{searchedOt.id}</h3>
          <p className="text-muted-foreground">{searchedOt.type} - {searchedOt.power} / {searchedOt.rpm} RPM</p>
        </div>
        <div className="space-y-4 pt-4 p-6 border-t">
          <h4 className="font-semibold">Seleccione una Tarea para Iniciar</h4>
          {searchedOt.tasks.map(task => (
            <Card key={task.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-medium">{task.name}</p>
                <Badge variant="outline">{task.status}</Badge>
              </div>
              <Button size="sm" onClick={() => setSelectedTask(task.id)}>
                Iniciar Tarea <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold">Mis Tareas</h1>
          <p className="text-muted-foreground">
            Vincule una OT para registrar el tiempo de una tarea.
          </p>
        </div>
        <Card className="p-4">
            <RadioGroup defaultValue="manual" value={startOption} onValueChange={(value: StartOption) => setStartOption(value)} className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="manual" id="manual" />
                <Label htmlFor="manual">Búsqueda Manual</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="qr" id="qr" />
                <Label htmlFor="qr">Escanear QR</Label>
              </div>
            </RadioGroup>
        </Card>
      </div>

      {startOption === 'manual' && (
        <Card className="p-6">
          <form onSubmit={handleSearchOt} className="flex flex-col sm:flex-row gap-4 max-w-lg mx-auto">
            <div className='flex-grow'>
              <Label htmlFor="ot-number" className="sr-only">Número de OT</Label>
              <Input 
                id="ot-number" 
                placeholder="Ingrese el número de OT" 
                value={otNumber}
                onChange={(e) => setOtNumber(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto">
              <Search className="mr-2 h-4 w-4" />
              Buscar OT
            </Button>
          </form>
          {renderTaskContent()}
        </Card>
      )}

      {startOption === 'qr' && (
        <Card className="p-6 text-center">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="lg">
                  <QrCode className="mr-2 h-6 w-6" />
                  Escanear Código QR de OT
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Escanear Código QR</DialogTitle>
                  <DialogDescription>
                    Apunte la cámara al código QR de la Orden de Trabajo. El seguimiento comenzará automáticamente.
                  </DialogDescription>
                </DialogHeader>
                <QrScanner
                  onScanSuccess={handleQrScan}
                  onScanError={(error) => console.log(error)}
                />
              </DialogContent>
            </Dialog>
        </Card>
      )}
    </div>
  );
}
