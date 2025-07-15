import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { Badge } from "@/components/ui/badge";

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

export default function TasksPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-headline font-bold">Mis Tareas Asignadas</h1>
      <p className="text-muted-foreground">
        Seleccione una Orden de Trabajo para ver y gestionar sus tareas.
      </p>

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
                 <div className="space-y-4 pt-4 border-t">
                    {ot.tasks.map(task => (
                        <TaskTracker key={task.id} taskName={task.name} taskStatus={task.status} />
                    ))}
                 </div>
              </AccordionContent>
            </Card>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
