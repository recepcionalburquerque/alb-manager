
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, Building, Briefcase, User, FileUp, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions, suggestedTimes } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';
import type { OT } from '../ots/page';
import { initialOts, initialUsers, initialCompletedTasks } from '@/lib/mock-data';
import type { CompletedTask, CurrentTaskInfo } from '../tasks/page';
import { LiveTaskTimer } from '@/components/live-task-timer';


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


type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';

const OT_STORAGE_KEY = 'ots_data';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 


const LiveTaskCard = ({ task }: { task: CurrentTaskInfo & { userName: string, taskName: string, clientName: string, sector: string } }) => {
    return (
        <Card key={task.userId} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${task.userId}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{task.userName.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{task.details.id} - {task.clientName}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                    <p className="font-medium">{task.taskName}</p>
                    <div className="flex items-center justify-between text-sm">
                        <Badge variant="default" className={getStatusColor(task.status)}>{task.status}</Badge>
                        <div className="text-right">
                           <LiveTaskTimer startTime={task.startTime} status={task.status}/>
                           <div className="text-xs text-muted-foreground font-mono">
                               Sugerido: {formatHoursAndMinutes(task.suggestedTime)}
                           </div>
                        </div>
                    </div>
            </CardContent>
        </Card>
    )
}

export default function AdminDashboardPage() {
    const [ots, setOts] = useState<OT[]>([]);
    const [allCompletedTasks, setAllCompletedTasks] = useState<CompletedTask[]>([]);
    const [liveTasks, setLiveTasks] = useState<(CurrentTaskInfo & { userName: string, taskName: string, clientName: string, sector: string })[]>([]);

    const [filter, setFilter] = useState<LiveViewFilter>('general');
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [liveSearchQuery, setLiveSearchQuery] = useState('');

    useEffect(() => {
        function loadData() {
            try {
                // Load OTs
                const storedOts = localStorage.getItem(OT_STORAGE_KEY);
                setOts(storedOts ? JSON.parse(storedOts) : initialOts);

                // Load Completed Tasks
                const storedCompletedTasks = localStorage.getItem(COMPLETED_TASKS_KEY);
                setAllCompletedTasks(storedCompletedTasks ? JSON.parse(storedCompletedTasks) : initialCompletedTasks);
                
                // Load Live Tasks from map
                const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
                if (storedLiveTasksMap) {
                    const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
                    const tasksArray = Object.values(liveTasksMap).map(taskInfo => {
                        const user = users.find(u => u.id === taskInfo.userId) || users[1];
                        const taskLabel = availableTasks.find(t => t.id === taskInfo.details.task)?.label || 'Tarea no definida';
                        
                        return {
                            ...taskInfo,
                            userId: user.id,
                            userName: user.name,
                            otNumber: taskInfo.details.id,
                            clientName: taskInfo.details.cliente || 'N/A',
                            taskName: taskLabel,
                            sector: taskLabel.includes('Bobinado') ? 'Bobinado' : 'Mecánica', // Placeholder
                        };
                    });
                    setLiveTasks(tasksArray);
                } else {
                    setLiveTasks([]);
                }

            } catch (error) {
                console.error("Failed to access localStorage:", error);
                setOts(initialOts);
                setAllCompletedTasks(initialCompletedTasks);
                setLiveTasks([]);
            }
        }

        loadData();
        
        // Poll for changes in localStorage to simulate real-time updates
        const interval = setInterval(loadData, 2000); // Check every 2 seconds

        return () => clearInterval(interval);

    }, []);

    const filteredLiveTasks = liveTasks.filter(task => {
        if (!liveSearchQuery) return true;
        const query = liveSearchQuery.toLowerCase();
        return (
            task.details.id.toLowerCase().includes(query) ||
            task.userName.toLowerCase().includes(query) ||
            task.clientName?.toLowerCase().includes(query)
        );
    });

    const workOrders = useMemo(() => {
        return ots.map(ot => {
            const tasksForThisOt = allCompletedTasks.filter(t => t.details.id === ot.id);
            const liveTaskForThisOt = liveTasks.find(t => t.details.id === ot.id);

            // Determine Status
            let status = ot.status;
            if (liveTaskForThisOt) {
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
            
            // Get users who worked on this OT
            const userIds = new Set(tasksForThisOt.map(t => t.userId));
            if (liveTaskForThisOt) userIds.add(liveTaskForThisOt.userId);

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


    const renderLiveView = () => {
        const currentLiveTasks = filteredLiveTasks;
        switch (filter) {
            case 'sector': {
                const tasksBySector: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.sector] = acc[task.sector] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.entries(tasksBySector).map(([sector, tasks]) => (
                            <Dialog key={sector}>
                                <DialogTrigger asChild>
                                    <div className="cursor-pointer">
                                        <h3 className="text-lg font-semibold mb-3 hover:text-primary">{sector}</h3>
                                        <div className="space-y-4 pointer-events-none">
                                            {tasks.slice(0, 3).map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                                            {tasks.length > 3 && <Card className="p-4 text-center text-sm text-muted-foreground">Y {tasks.length - 3} más...</Card>}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Tareas Activas en {sector}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                        {tasks.map(task => (
                                            <LiveTaskCard key={`${task.userId}-${task.details.id}-modal`} task={task} />
                                        ))}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        ))}
                    </div>
                );
            }
            case 'ot': {
                const tasksByOt: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.details.id] = acc[task.details.id] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="space-y-6">
                        {Object.entries(tasksByOt).map(([otNumber, tasks]) => {
                            const clientName = tasks[0]?.clientName || '';
                            return (
                                <Dialog key={otNumber}>
                                    <DialogTrigger asChild>
                                        <div className="cursor-pointer">
                                            <h3 className="text-lg font-semibold mb-3 font-mono hover:text-primary">{otNumber} <span className="text-sm font-sans font-normal text-muted-foreground">({clientName})</span></h3>
                                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pointer-events-none">
                                                {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}-${task.taskName}`} task={task} />)}
                                            </div>
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent>
                                         <DialogHeader>
                                            <DialogTitle>Tareas Activas en {otNumber}</DialogTitle>
                                            <DialogDescription>{clientName}</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                            {tasks.map(task => (
                                                 <LiveTaskCard key={`${task.userId}-${task.details.id}-${task.taskName}-modal`} task={task} />
                                            ))}
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            )
                        })}
                    </div>
                );
            }
            case 'usuario': {
                 const tasksByUser: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.userName] = acc[task.userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            }
            case 'general':
            default:
                if (currentLiveTasks.length === 0 && liveSearchQuery === '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No hay tareas en curso.</p>
                        </div>
                    );
                }
                 if (currentLiveTasks.length === 0 && liveSearchQuery !== '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No se encontraron tareas con el criterio de búsqueda.</p>
                        </div>
                    );
                }

                const operatorCount = users.filter(u => u.role === 'Operario').length;
                const activeOperatorIds = new Set(currentLiveTasks.map(t => t.userId));
                const inactiveOperators = operatorCount - activeOperatorIds.size;
                
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {currentLiveTasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                        <Card className="border-dashed flex items-center justify-center">
                            <div className="text-center text-muted-foreground">
                                <Users className="mx-auto h-8 w-8 mb-2" />
                                <p>{inactiveOperators} operarios inactivos.</p>
                            </div>
                        </Card>
                    </div>
                );
        }
    };


    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            {/* Live Status Panel */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <CardTitle>Plano en Vivo de la Empresa</CardTitle>
                            <CardDescription>Estado actual de los operarios y tareas en curso.</CardDescription>
                        </div>
                         <div className="flex flex-col sm:flex-row gap-2">
                             <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar OT, operario, cliente..."
                                    className="pl-8 sm:w-[300px]"
                                    value={liveSearchQuery}
                                    onChange={(e) => setLiveSearchQuery(e.target.value)}
                                />
                            </div>
                            <Select onValueChange={(value) => setFilter(value as LiveViewFilter)} defaultValue="general">
                                <SelectTrigger className="w-full md:w-[200px]">
                                    <SelectValue placeholder="Filtrar vista..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="general"><Building className="inline h-4 w-4 mr-2"/>Vista General</SelectItem>
                                    <SelectItem value="sector"><Briefcase className="inline h-4 w-4 mr-2"/>Por Sector</SelectItem>
                                    <SelectItem value="ot"><Briefcase className="inline h-4 w-4 mr-2"/>Por OT</SelectItem>
                                    <SelectItem value="usuario"><User className="inline h-4 w-4 mr-2"/>Por Usuario</SelectItem>
                                </SelectContent>
                            </Select>
                         </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {renderLiveView()}
                </CardContent>
            </Card>
            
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

    


    
