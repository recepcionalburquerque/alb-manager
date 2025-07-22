
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, FileUp, Wrench, Link as LinkIcon, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions, suggestedTimes, mecanizadoSubTasks as allMecanizadoSubTasks } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';
import type { OT, Priority } from '../ots/page';
import { initialOts, userDatabase, initialCompletedTasks } from '@/lib/mock-data';
import type { CompletedTask, CurrentTaskInfo } from '../tasks/page';
import { LiveViewPanel } from '@/components/live-view-panel';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AiAgentChat } from '@/components/ai-agent-chat';


// --- START: MOCK DATA (re-using some logic from other pages for consistency) ---
const users = userDatabase.users;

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

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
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


export default function AdminDashboardPage() {
    const [ots, setOts] = useState<OT[]>([]);
    const [allCompletedTasks, setAllCompletedTasks] = useState<CompletedTask[]>([]);
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');

    const loadData = () => {
        try {
            const storedOts = localStorage.getItem(OT_STORAGE_KEY);
            if (storedOts && storedOts !== '[]') {
                setOts(JSON.parse(storedOts));
            } else {
                setOts(initialOts);
                localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(initialOts));
            }

            const storedCompletedTasks = localStorage.getItem(COMPLETED_TASKS_KEY);
            setAllCompletedTasks(storedCompletedTasks ? JSON.parse(storedCompletedTasks) : initialCompletedTasks);

            const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
            if (storedLiveTasksMap) {
                const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
                setLiveTasks(Object.values(liveTasksMap));
            } else {
                setLiveTasks([]);
            }
        } catch (error) {
            console.error("Failed to access localStorage:", error);
            setOts(initialOts);
            setAllCompletedTasks(initialCompletedTasks);
            setLiveTasks([]);
        }
    };

    useEffect(() => {
        loadData();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === OT_STORAGE_KEY || e.key === COMPLETED_TASKS_KEY || e.key === CURRENT_TASKS_KEY) {
                loadData();
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const workOrders = useMemo(() => {
        return ots.map(ot => {
            const tasksForThisOt = allCompletedTasks.filter(t => t.details.id === ot.id);
            const isLive = liveTasks.some(t => t.details.id === ot.id);

            // Determine Status
            let status = ot.status; // Default to 'Ingresado'
            if (isLive) {
                status = 'En Proceso';
            } else if (tasksForThisOt.length > 0 && ot.tasks && tasksForThisOt.length === ot.tasks.length) {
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
            
            const userIds = new Set(tasksForThisOt.map(t => t.userId));
            if (isLive) {
                liveTasks.filter(t => t.details.id === ot.id).forEach(t => userIds.add(t.userId));
            }

            const interventions = Array.from(userIds).map(uid => users.find(u => u.id === uid)?.name).filter(Boolean) as string[];

            // --- START: Proportional Performance Logic ---
            const transferGroups = tasksForThisOt.reduce((acc, task) => {
                if (task.transferId) {
                    if (!acc[task.transferId]) {
                        acc[task.transferId] = [];
                    }
                    acc[task.transferId].push(task);
                }
                return acc;
            }, {} as Record<string, CompletedTask[]>);

            const performanceByTransferId: Record<string, string> = {};
            for (const transferId in transferGroups) {
                const group = transferGroups[transferId];
                const totalActualTime = group.reduce((sum, t) => sum + t.actualTime, 0) / 3600;
                // Use originalSuggestedTime from the "Recibida" task part if available, otherwise fallback.
                const originalTask = group.find(t => t.completionStatus === 'Recibida');
                const suggestedTime = originalTask?.originalSuggestedTime || group[0]?.suggestedTime;
                
                performanceByTransferId[transferId] = getPerformanceFromTimes(suggestedTime, totalActualTime);
            }
            // --- END: Proportional Performance Logic ---


            return {
                id: ot.id,
                cliente: ot.cliente,
                status: status,
                prioridad: ot.prioridad,
                tasks: tasksForThisOt,
                totalExpectedTime,
                totalRealTime,
                performance,
                interventions,
                performanceByTransferId, // Pass the calculated performances down
            };
        });
    }, [ots, allCompletedTasks, liveTasks]);

    const filteredWorkOrders = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return workOrders
            .filter(ot => {
                if (!ot) return false;
                const searchMatch = query === '' ||
                    ot.id.toLowerCase().includes(query) ||
                    ot.cliente?.toLowerCase().includes(query);
                
                const statusMatch = statusFilter === 'all' || ot.status === statusFilter;
                
                const priorityMatch = priorityFilter === 'all' || ot.prioridad === priorityFilter;

                return searchMatch && statusMatch && priorityMatch;
            })
            .sort((a, b) => {
                // Assuming newer OTs have higher numbers, this sorts descending
                return b.id.localeCompare(a.id);
            });
    }, [workOrders, searchQuery, statusFilter, priorityFilter]);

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
                    <div className="flex flex-col sm:flex-row gap-2 pt-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar por OT o Cliente..."
                                className="pl-8 sm:w-[300px]"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filtrar por estado" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los estados</SelectItem>
                                <SelectItem value="Ingresado">Ingresado</SelectItem>
                                <SelectItem value="En Proceso">En Proceso</SelectItem>
                                <SelectItem value="Finalizado">Finalizado</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filtrar por prioridad" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las prioridades</SelectItem>
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Alto">Alto</SelectItem>
                                <SelectItem value="Urgente">Urgente</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                     <Accordion type="single" collapsible className="w-full">
                        {filteredWorkOrders.map(ot => ot && (
                            <AccordionItem value={ot.id} key={ot.id}>
                                <AccordionTrigger>
                                    <div className="flex items-center justify-between w-full pr-4">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-baseline gap-2">
                                                <span className="font-mono font-semibold">{ot.id}</span>
                                                <span className="text-sm text-muted-foreground font-sans">({ot.cliente})</span>
                                            </div>
                                            <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                            <Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge>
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
                                            {ot.tasks.length > 0 ? ot.tasks.map((task: CompletedTask, index: number) => {
                                                const taskLabel = availableTasks.find(t => t.id === task.details.task)?.label || 'N/A';
                                                const userName = users.find(u => u.id === task.userId)?.name || 'N/A';
                                                
                                                // --- START: Proportional Performance Logic ---
                                                const performance = task.transferId
                                                    ? ot.performanceByTransferId[task.transferId]
                                                    : getPerformanceLabelFromTimes(task.suggestedTime, task.actualTime);
                                                // --- END: Proportional Performance Logic ---

                                                const isMecanizado = task.details.task === 'mecanizado_torneria';
                                                const originalOt = ots.find(o => o.id === ot.id);
                                                
                                                const subTasks = originalOt?.mecanizadoSubTasks?.map(subId => {
                                                    return allMecanizadoSubTasks.find(s => s.id === subId)?.label;
                                                }).filter(Boolean);

                                                const otrosText = originalOt?.mecanizadoOtros;

                                                const transferTooltip = task.completionStatus === 'Transferida' 
                                                    ? `Transferida a: ${users.find(u => u.id === task.transferInfo?.toUserId)?.name || 'N/A'}` 
                                                    : task.completionStatus === 'Recibida'
                                                    ? `Recibida de: ${users.find(u => u.id === task.transferInfo?.fromUserId)?.name || 'N/A'}`
                                                    : null;

                                                return (
                                                    <TableRow key={`${task.details.task}-${task.userId}-${index}`}>
                                                        <TableCell>
                                                          <div className="flex items-center gap-2">
                                                            {isMecanizado ? (
                                                                <Dialog>
                                                                    <DialogTrigger asChild>
                                                                        <span className="cursor-pointer font-medium text-primary hover:underline">{taskLabel}</span>
                                                                    </DialogTrigger>
                                                                    <DialogContent>
                                                                        <DialogHeader>
                                                                            <DialogTitle>Detalle de Mecanizado: {ot.id}</DialogTitle>
                                                                            <DialogDescription>Cliente: {ot.cliente}</DialogDescription>
                                                                        </DialogHeader>
                                                                        <div className="p-2">
                                                                            <p className="font-semibold mb-2 flex items-center gap-2"><Wrench className="h-4 w-4" /> Subtareas Realizadas:</p>
                                                                            {(subTasks?.length || otrosText) ? (
                                                                                <ul className="list-disc list-inside space-y-1 text-sm ml-4">
                                                                                    {subTasks?.map(label => <li key={label}>{label}</li>)}
                                                                                    {otrosText && <li>Otros: {otrosText}</li>}
                                                                                </ul>
                                                                            ) : (
                                                                                <p className="text-sm text-muted-foreground ml-4">No se especificaron subtareas para esta OT.</p>
                                                                            )}
                                                                        </div>
                                                                    </DialogContent>
                                                                </Dialog>
                                                            ) : (
                                                                taskLabel
                                                            )}
                                                             {task.completionStatus && task.completionStatus !== 'Finalizada' && (
                                                                <TooltipProvider>
                                                                    <Tooltip>
                                                                        <TooltipTrigger>
                                                                            <Badge variant="outline" className={cn(
                                                                                task.completionStatus === 'Transferida' && 'border-orange-500 text-orange-600',
                                                                                task.completionStatus === 'Recibida' && 'border-blue-500 text-blue-600'
                                                                            )}>
                                                                                <LinkIcon className="h-3 w-3 mr-1" />
                                                                                {task.completionStatus}
                                                                            </Badge>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p>{transferTooltip}</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TooltipProvider>
                                                            )}
                                                          </div>
                                                        </TableCell>
                                                        <TableCell>{userName}</TableCell>
                                                        <TableCell>{formatHoursAndMinutes(task.actualTime / 3600)}</TableCell>
                                                        <TableCell>{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
                                                        <TableCell><Badge variant="default" className={getPerformanceColor(performance)}>{performance}</Badge></TableCell>
                                                    </TableRow>
                                                )
                                            }) : <TableRow><TableCell colSpan={5} className="text-center">No hay tareas completadas para esta OT.</TableCell></TableRow>}
                                        </TableBody>
                                        <TableFooter>
                                            <TableRow className="font-semibold bg-muted/80 hover:bg-muted/80">
                                                <TableCell colSpan={2} className="text-right">TOTALES:</TableCell>
                                                <TableCell>{formatHoursAndMinutes(ot.totalRealTime)}</TableCell>
                                                <TableCell>{formatHoursAndMinutes(ot.totalExpectedTime)}</TableCell>
                                                <TableCell><Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge></TableCell>
                                            </TableRow>
                                        </TableFooter>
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
            <AiAgentChat />
        </div>
    );
}
