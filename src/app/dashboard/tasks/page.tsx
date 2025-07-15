'use client';

import { useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import { ArrowRight, QrCode } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { QrScanner } from '@/components/qr-scanner';

const userOTs = [
  { 
    id: "OT-001", 
    type: "Motor", 
    power: "50 HP", 
    rpm: "1500", 
    status: "En Progreso",
    tasks: [
      { id: "task-01-01", name: "Bobinado", status: "En curso" },
      { id: "task-01-02", name: "Barnizado", status: "Pendiente" },
    ]
  },
  { 
    id: "OT-002", 
    type: "Bomba", 
    power: "20 HP", 
    rpm: "3000", 
    status: "Pendiente",
    tasks: [
      { id: "task-02-01", name: "Armado", status: "Pendiente" },
      { id: "task-02-02", name: "Pintura", status: "Pendiente" },
    ]
  },
];

type StartOption = 'manual' | 'qr';

export default function TasksPage() {
  const [startOption, setStartOption] = useState<StartOption>('manual');
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  const handleQrScan = (decodedText: string) => {
    // Logic to handle the scanned OT/task id
    console.log(`QR Decoded: ${decodedText}`);
    alert(`OT Escaneada: ${decodedText}`);
  };

  const renderTaskContent = (ot: typeof userOTs[0]) => {
    if (selectedTask && selectedTask.startsWith(ot.id)) {
      const task = ot.tasks.find(t => `${ot.id}-${t.id}` === selectedTask);
      if (task) {
        return <TaskTracker key={task.id} taskName={task.name} taskStatus={task.status} />;
      }
    }

    return (
      <div className="space-y-4 pt-4 border-t">
        <h4 className="font-semibold">Seleccione una Tarea para Iniciar</h4>
        {ot.tasks.map(task => (
          <Card key={task.id} className="p-4 flex justify-between items-center">
            <div>
              <p className="font-medium">{task.name}</p>
              <Badge variant="outline">{task.status}</Badge>
            </div>
            <Button size="sm" onClick={() => setSelectedTask(`${ot.id}-${task.id}`)}>
              Iniciar Tarea <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold">Mis Tareas Asignadas</h1>
          <p className="text-muted-foreground">
            Seleccione cómo desea iniciar el seguimiento de la tarea.
          </p>
        </div>
        <Card className="p-4">
            <RadioGroup defaultValue="manual" value={startOption} onValueChange={(value: StartOption) => setStartOption(value)} className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="manual" id="manual" />
                <Label htmlFor="manual">Selección Manual</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="qr" id="qr" />
                <Label htmlFor="qr">Escanear QR</Label>
              </div>
            </RadioGroup>
        </Card>
      </div>

      {startOption === 'manual' && (
         <Accordion type="single" collapsible className="w-full space-y-4">
          {userOTs.map((ot) => (
            <AccordionItem value={ot.id} key={ot.id} className="border-b-0">
              <Card>
                <AccordionTrigger className="p-6 hover:no-underline">
                  <div className="flex items-center justify-between w-full">
                      <div className="text-left">
                          <h3 className="font-semibold">{ot.id} - {ot.type} ({ot.power} / {ot.rpm} RPM)</h3>
                      </div>
                      <Badge variant={ot.status === 'En Progreso' ? 'destructive' : 'secondary'} className={ot.status === 'En Progreso' ? 'bg-accent text-accent-foreground' : ''}>{ot.status}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6">
                  {renderTaskContent(ot)}
                </AccordionContent>
              </Card>
            </AccordionItem>
          ))}
        </Accordion>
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
                    Apunte la cámara al código QR de la Orden de Trabajo.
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
