
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, FileUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions, suggestedTimes } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';
import type { OT } from '../ots/page';
import { initialOts, initialUsers, initialCompletedTasks } from '@/lib/mock-data';
import type { CompletedTask, CurrentTaskInfo } from '../tasks/page';
import { LiveViewPanel } from '@/components/live-view-panel';


// --- START: MOCK DATA (re-using some logic from other pages for consistency) ---
const users = initialUsers;

// --- END: MOCK DATA ---

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Pausada': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'En Almuerzo': return "bg-yellow-400 text-black hover:bg-yellow-400";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        case 'Suspendida': return "bg-purple-500 text-white hover:bg-purple-500";
        default: return "bg-gray-400";
    }
};

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
}

const getPerformanceLabelFromTimes = (suggestedHours: number | null, actualSeconds: number) => {
      if (suggestedHours === null || suggestedHours <= 0) return "N/A";
      
      const actualHours = actualSeconds / 3600;
      const ratio = actualHours / suggestedHours;

      if (ratio < 0.90) return "Eficiente";
      if (ratio <= 1.10) return "Normal";
      return "Lento";
  }


const OT_STORAGE_KEY = 'ots_data';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string 
};

export default function AdminDashboardPage() {
    const [ots, setOts] = useState<OT[]>([]);
    const [allCompletedTasks, setAllCompletedTasks] = useState<CompletedTask[]>([]);
    const [liveTasks, setLiveTasks] = useState<AggregatedTask[]>([]);

    const [importDialogOpen, setImportDialogOpen] = useState(false);

    useEffect(() => {
        function loadData() {
            try {
                // Load OTs
                const storedOts = localStorage.getItem(OT_STORAGE_KEY);
                setOts(storedOts ? JSON.parse(storedOts) : initialOts);

                // Load Completed Tasks
                const storedCompletedTasks = localStorage.getItem(COMPLETED_TASKS_KEY);
                setAllCompletedTasks(storedCompletedTasks ? JSON.parse(storedCompletedTasks) : initialCompletedTasks);
                
                const allLiveTasks: AggregatedTask[] = [];

                // Load Current (active) Tasks
                const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
                if (storedLiveTasksMap) {
                    const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
                    Object.values(liveTasksMap).forEach(taskInfo => {
                        const user = users.find(u => u.id === taskInfo.userId) || users[1];
                        const taskLabel = availableTasks.find(t => t.id === taskInfo.details.task)?.label || 'Tarea no definida';
                        allLiveTasks.push({
                            ...taskInfo,
                            userName: user.name,
                            clientName: taskInfo.details.cliente || 'N/A',
                            taskName: taskLabel,
                            sector: taskLabel.includes('Bobinado') || taskLabel.includes('Cortado') ? 'Bobinado' : 'Mecánica',
                        });
                    });
                }
                
                // Load Suspended Tasks
                const storedSuspendedTasks = localStorage.getItem(SUSPENDED_TASKS_KEY);
                 if (storedSuspendedTasks) {
                     const suspendedTasks: (CurrentTaskInfo & {taskName: string})[] = JSON.parse(storedSuspendedTasks);
                     suspendedTasks.forEach(taskInfo => {
                        const user = users.find(u => u.id === taskInfo.userId) || users[1];
                         allLiveTasks.push({
                            ...taskInfo,
                            status: 'Suspendida', // IMPORTANT: Override status
                            userName: user.name,
                            clientName: taskInfo.details.cliente || 'N/A',
                            taskName: taskInfo.taskName,
                            sector: taskInfo.taskName.includes('Bobinado') || taskInfo.taskName.includes('Cortado') ? 'Bobinado' : 'Mecánica',
                         });
                     });
                }
                
                setLiveTasks(allLiveTasks);


            } catch (error) {
                console.error("Failed to access localStorage:", error);
                setOts(initialOts);
                setAllCompletedTasks(initialCompletedTasks);
                setLiveTasks([]);
            }
        }

        loadData();
        
        const interval = setInterval(loadData, 2000); 

        return () => clearInterval(interval);

    }, []);

    const workOrders = useMemo(() => {
        return ots.map(ot => {
            const tasksForThisOt = allCompletedTasks.filter(t => t.details.id === ot.id);
            const liveTasksForThisOt = liveTasks.filter(t => t.details.id === ot.id);

            // Determine Status
            let status = ot.status; // Default to 'Ingresado'
            const isSuspended = liveTasksForThisOt.some(t => t.status === 'Suspendida');
            const isInProcess = liveTasksForThisOt.some(t => t.status !== 'Suspendida');
            
            if (isSuspended) {
                status = 'Suspendida';
            } else if (isInProcess) {
                status = 'En Proceso';
            } else if (tasksForThisOt.length > 0 && (!ot.tasks || ot.tasks.length === 0)) {
                // If there are completed tasks but no assigned tasks in OT definition, it's "In Process"
                status = 'En Proceso';
            } else if (ot.tasks && tasksForThisOt.length > 0 && tasksForThisOt.length === ot.tasks.length) {
                status = 'Finalizado';
            } else if (tasksForThisOt.length > 0) {
                 status = 'En Proceso';
            }


            // Calculate Times
            const totalExpectedTime = (ot.tasks || [])
                .map(taskId => {
                    const taskDef = availableTasks.find(t => t.id === taskId);
                    if (!taskDef) return 0;
                    const powerKey = ot.power as keyof typeof suggestedTimes;
                    const taskKey = taskDef.label as keyof typeof suggestedTimes[typeof powerKey];
                    return suggestedTimes[powerKey]?.[taskKey] ?? 0;
                })
                .reduce((acc, curr) => acc + curr, 0);

            const totalRealTime = tasksForThisOt.reduce((acc, task) => acc + (task.actualTime / 3600), 0);
            
            const performance = getPerformanceFromTimes(totalExpectedTime, totalRealTime > 0 ? totalRealTime : null);
            
            // Get users who worked on this OT from both completed and live tasks
            const userIds = new Set([
                ...tasksForThisOt.map(t => t.userId),
                ...liveTasksForThisOt.map(t => t.userId)
            ]);

            const interventions = Array.from(userIds).map(uid => users.find(u => u.id === uid)?.name).filter(Boolean) as string[];

            return {
                id: ot.id,
                cliente: ot.cliente,
                status: status,
                tasks: tasksForThisOt,
                totalExpectedTime,
                totalRealTime,
                performance,
                interventions,
            };
        });
    }, [ots, allCompletedTasks, liveTasks]);

    const idealTimesWithAverages = useMemo(() => {
        const idealTimesData = hpOptions.flatMap(hp => 
            availableTasks.map(task => {
                const time = suggestedTimes[hp as keyof typeof suggestedTimes]?.[task.label as keyof typeof suggestedTimes[keyof typeof suggestedTimes]] ?? null;
                return {
                    hp,
                    task: task.label,
                    time
                };
            })
        );
        
        return idealTimesData.map(idealTime => {
            const matchingTasks = allCompletedTasks.filter(
                completed => completed.details.power === idealTime.hp && availableTasks.find(t => t.id === completed.details.task)?.label === idealTime.task
            );
            
            if (matchingTasks.length === 0) {
                return { ...idealTime, averageTime: null };
            }

            const totalRealSeconds = matchingTasks.reduce((acc, task) => acc + task.actualTime, 0);
            const averageTimeInHours = (totalRealSeconds / matchingTasks.length) / 3600;

            return { ...idealTime, averageTime: averageTimeInHours };
        });
    }, [allCompletedTasks]);


    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            {/* Live Status Panel */}
            <LiveViewPanel />
            
            {/* Work Orders Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Resumen de Órdenes de Trabajo</CardTitle>
                    <CardDescription>Seguimiento del progreso y rendimiento general por OT.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Accordion type="single" collapsible className="w-full">
                        {workOrders.map(ot => ot && (
                            <AccordionItem value={ot.id} key={ot.id}>
                                <AccordionTrigger>
                                    <div className="flex items-center justify-between w-full pr-4">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-baseline gap-2">
                                                <span className="font-mono font-semibold">{ot.id}</span>
                                                <span className="text-sm text-muted-foreground font-sans">({ot.cliente})</span>
                                            </div>
                                            <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                            <Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-4 bg-muted/50 rounded-md">
                                    <h4 className="font-semibold mb-2">Detalles de la OT:</h4>
                                    <div className='mb-4'>
                                        <p className='text-sm'><Users className="inline h-4 w-4 mr-1" /> <strong>Intervinieron:</strong> {ot.interventions.join(', ')}</p>
                                         <p className='text-sm'><Clock className="inline h-4 w-4 mr-1" /> <strong>Estado:</strong> <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge></p>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Tarea</TableHead>
                                                <TableHead>Usuario</TableHead>
                                                <TableHead>T. Real</TableHead>
                                                <TableHead>T. Esperado</TableHead>
                                                <TableHead>Rendimiento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {ot.tasks.length > 0 ? ot.tasks.map((task: any, index: number) => {
                                                const taskLabel = availableTasks.find(t => t.id === task.details.task)?.label || 'N/A';
                                                const userName = users.find(u => u.id === task.userId)?.name || 'N/A';
                                                const performance = getPerformanceLabelFromTimes(task.suggestedTime, task.actualTime);
                                                return (
                                                    <TableRow key={`${task.details.task}-${task.userId}-${index}`}>
                                                        <TableCell>{taskLabel}</TableCell>
                                                        <TableCell>{userName}</TableCell>
                                                        <TableCell>{formatHoursAndMinutes(task.actualTime / 3600)}</TableCell>
                                                        <TableCell>{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
                                                        <TableCell><Badge variant="default" className={getPerformanceColor(performance)}>{performance}</Badge></TableCell>
                                                    </TableRow>
                                                )
                                            }) : <TableRow><TableCell colSpan={5} className="text-center">No hay tareas completadas para esta OT.</TableCell></TableRow>}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                     </Accordion>
                </CardContent>
            </Card>

            {/* Ideal Times Table */}
             <Card>
                <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <CardTitle>Gestión de Tiempos Ideales</CardTitle>
                        <CardDescription>Modificar los tiempos de trabajo sugeridos y comparar con promedios reales.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar Tiempos</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Importar Tiempos Ideales desde Excel</DialogTitle>
                                    <DialogDescription>
                                        Suba un archivo .xlsx para cargar o actualizar los tiempos ideales en lote.
                                    </DialogDescription>
                                </DialogHeader>
                                <IdealTimeImporter onImport={() => {
                                    setImportDialogOpen(false);
                                }}/>
                            </DialogContent>
                        </Dialog>
                         <Button>Agregar Nuevo Tiempo</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Potencia (HP)</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Tiempo Sugerido</TableHead>
                                <TableHead>Promedio Real</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                           {idealTimesWithAverages.map((item, index) => {
                               const avgPerformance = getPerformanceFromTimes(item.time, item.averageTime);
                               return (
                                <TableRow key={index}>
                                   <TableCell>{item.hp}</TableCell>
                                   <TableCell>{item.task}</TableCell>
                                   <TableCell><Input className="max-w-[120px]" defaultValue={formatHoursAndMinutes(item.time)} /></TableCell>
                                   <TableCell>
                                        {item.averageTime !== null ? (
                                             <div className="flex items-center gap-2">
                                                <span>{formatHoursAndMinutes(item.averageTime)}</span>
                                                <Badge variant="default" className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                             </div>
                                        ) : (
                                            <span className="text-muted-foreground">N/A</span>
                                        )}
                                   </TableCell>
                                   <TableCell className="text-right">
                                       <Button variant="ghost" size="sm"><Edit className="h-4 w-4 mr-2" />Guardar</Button>
                                   </TableCell>
                               </TableRow>
                           );
                        })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

        </div>
    );
}
