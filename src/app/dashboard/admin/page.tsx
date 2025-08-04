
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Clock, Users, Wrench, Link as LinkIcon, Search, Loader2, Info, User as UserIcon, MoreVertical } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, mecanizadoSubTasks as allMecanizadoSubTasks } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import type { OT, Priority } from '../ots/page';
import { userDatabase } from '@/lib/mock-data';
import type { CompletedTask, CurrentTaskInfo } from '../tasks/current/page';
import { LiveViewPanel } from '@/components/live-view-panel';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AiAgentChat } from '@/components/ai-agent-chat';
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { IdealTime } from '@/lib/firestore';
import { PriorityIcon } from '@/components/priority-icon';

const users = userDatabase.users;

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

interface AggregatedTaskInfo {
    taskType: string;
    taskLabel: string;
    totalActualTime: number; // in hours
    suggestedTime: number | null;
    performance: string;
    participants: {
        userId: string;
        userName: string;
        actualTime: number; // in hours
    }[];
    isMecanizado: boolean;
    isCollaboration: boolean;
    isTransfer: boolean;
}


export default function AdminDashboardPage() {
    const [ots, setOts] = useState<OT[]>([]);
    const [allCompletedTasks, setAllCompletedTasks] = useState<CompletedTask[]>([]);
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Filters for OTs
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');
    
    useEffect(() => {
        setIsLoading(true);

        const otsQuery = query(collection(db, 'ots'));
        const otsUnsubscribe = onSnapshot(otsQuery, (snapshot) => {
            const updatedOts = snapshot.docs.map(doc => doc.data() as OT);
            setOts(updatedOts);
            if (isLoading) setIsLoading(false);
        }, (error) => {
            console.error("Error fetching OTs:", error);
            if (isLoading) setIsLoading(false);
        });
        
        const completedTasksQuery = query(collection(db, 'tasks'), where('status', '==', 'Finalizada'));
        const completedUnsubscribe = onSnapshot(completedTasksQuery, (snapshot) => {
            const updatedTasks = snapshot.docs.map(doc => doc.data() as CompletedTask);
            setAllCompletedTasks(updatedTasks);
        }, (error) => console.error("Error fetching completed tasks:", error));
        
        const liveTasksQuery = query(collection(db, 'tasks'), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
        const liveUnsubscribe = onSnapshot(liveTasksQuery, (snapshot) => {
            const updatedTasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
            setLiveTasks(updatedTasks);
        }, (error) => console.error("Error fetching live tasks:", error));

        const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
            const updatedIdealTimes = snapshot.docs.map(doc => doc.data() as IdealTime);
            setIdealTimes(updatedIdealTimes);
        });

        return () => {
            otsUnsubscribe();
            completedUnsubscribe();
            liveUnsubscribe();
            idealTimesUnsubscribe();
        };
    }, []);


    const workOrders = useMemo(() => {
        return ots.map(ot => {
            const tasksForThisOt = allCompletedTasks.filter(t => t.otId === ot.id);
            const isLive = liveTasks.some(t => t.otId === ot.id);

            const userIds = new Set<string>();
            tasksForThisOt.forEach(task => userIds.add(task.userId));
            if (isLive) {
                liveTasks.filter(t => t.otId === ot.id).forEach(t => userIds.add(t.userId));
            }
            const interventions = Array.from(userIds).map(uid => users.find(u => u.id === uid)?.name).filter(Boolean) as string[];
            
            // Group collaborative and transferred tasks.
            const tasksGrouped = tasksForThisOt.reduce((acc, task) => {
                const groupKey = task.collaborationInfo?.leaderTaskId || task.transferId || task.uniqueId;
                if (!acc[groupKey]) {
                    acc[groupKey] = [];
                }
                acc[groupKey].push(task);
                return acc;
            }, {} as Record<string, CompletedTask[]>);
            
            const aggregatedTasks: AggregatedTaskInfo[] = Object.values(tasksGrouped).map(group => {
                const totalActualTime = group.reduce((sum, t) => sum + (t.actualTime || 0), 0) / 3600;
                // For a group, suggested time should only be counted once. Use the leader's or the first task's.
                const suggestedTime = group[0]?.originalSuggestedTime ?? group[0]?.suggestedTime ?? null;
                const taskType = group[0].details.task;
                const taskNameFromDoc = group[0].taskName;
                
                return {
                    taskType: taskType,
                    taskLabel: availableTasks.find(t => t.id === taskType)?.label || taskNameFromDoc || 'N/A',
                    totalActualTime,
                    suggestedTime,
                    performance: getPerformanceFromTimes(suggestedTime, totalActualTime),
                    participants: group.map(t => ({
                        userId: t.userId,
                        userName: users.find(u => u.id === t.userId)?.name || 'N/A',
                        actualTime: (t.actualTime || 0) / 3600,
                    })).sort((a,b) => b.actualTime - a.actualTime), // Show person with most time first
                    isMecanizado: taskType === 'mecanizado_torneria',
                    isCollaboration: !!group[0].collaborationInfo || (group.length > 1 && !!group[0].collaborationInfo),
                    isTransfer: !!group[0].transferId,
                };
            });

            const totalExpectedTime = aggregatedTasks.reduce((acc, task) => acc + (task.suggestedTime || 0), 0);
            const totalRealTime = aggregatedTasks.reduce((acc, task) => acc + task.totalActualTime, 0);
            const performance = getPerformanceFromTimes(totalExpectedTime, totalRealTime > 0 ? totalRealTime : null);
            
            return {
                ...ot,
                tasks: aggregatedTasks,
                totalExpectedTime,
                totalRealTime,
                performance,
                interventions,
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
                return b.id.localeCompare(a.id);
            });
    }, [workOrders, searchQuery, statusFilter, priorityFilter]);

    const idealTimesMap = useMemo(() => {
        const map = new Map<string, IdealTime>();
        idealTimes.forEach(it => map.set(it.id, it));
        return map;
    }, [idealTimes]);
    
    const getDisplayRpm = (ot: OT) => {
        if (ot.rpm === 'Otras' && ot.customRpm) {
          return `${ot.customRpm} RPM`;
        }
        if (ot.rpm === 'N/A') {
            return 'N/A';
        }
        return `${ot.rpm} RPM`;
    };


    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            <LiveViewPanel />
            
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
                     {isLoading ? (
                        <div className="flex justify-center items-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                     ) : (
                     <Accordion type="single" collapsible className="w-full">
                        {filteredWorkOrders.map(ot => ot && (
                            <AccordionItem value={ot.id} key={ot.id}>
                                <AccordionTrigger className="hover:no-underline p-2 rounded-lg hover:bg-muted/50 data-[state=open]:bg-muted/50">
                                    {/* Mobile Card View */}
                                    <div className="flex flex-col text-left w-full sm:hidden">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-mono font-semibold">{ot.id}</p>
                                                <p className="text-sm text-muted-foreground">{ot.cliente}</p>
                                            </div>
                                            <PriorityIcon priority={ot.prioridad} />
                                        </div>
                                        <p className="text-xs text-muted-foreground capitalize mt-2">{ot.type} {ot.marca} - {ot.power} - {getDisplayRpm(ot)}</p>
                                        <div className="flex items-center justify-between text-sm mt-2">
                                            <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                            <div className="flex items-center gap-2">
                                                <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                            </div>
                                        </div>
                                    </div>
                                    {/* Desktop Table-like View */}
                                    <div className="hidden sm:flex sm:flex-row sm:items-center sm:justify-between w-full pr-4 text-left">
                                        <div className="flex-1 space-y-1">
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="font-mono font-semibold">{ot.id}</span>
                                                    <span className="text-sm text-muted-foreground font-sans">({ot.cliente})</span>
                                                </div>
                                                <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                                <Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge>
                                            </div>
                                            <div className="text-xs text-muted-foreground capitalize">
                                                {ot.type} {ot.marca} - {ot.power} - {getDisplayRpm(ot)}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm mt-2 sm:mt-0">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                            <Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-2 sm:p-4 bg-muted/50 rounded-md">
                                    <div className='mb-4 space-y-2 text-sm px-2'>
                                        <div className='flex items-center'><Users className="inline h-4 w-4 mr-2" /> <strong>Intervinieron:</strong> <span className="ml-1">{ot.interventions.join(', ')}</span></div>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Tarea</TableHead>
                                                <TableHead className="hidden md:table-cell">Usuario(s)</TableHead>
                                                <TableHead>T. Real</TableHead>
                                                <TableHead className="hidden md:table-cell">T. Esperado</TableHead>
                                                <TableHead>Rendimiento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                           {ot.tasks.length > 0 ? ot.tasks.map((task: AggregatedTaskInfo, index: number) => {
                                                const originalOt = ots.find(o => o.id === ot.id);
                                                
                                                const subTasks = originalOt?.mecanizadoSubTasks?.map(subId => {
                                                    return allMecanizadoSubTasks.find(s => s.id === subId)?.label;
                                                }).filter(Boolean);

                                                const otrosText = originalOt?.mecanizadoOtros;

                                                const idealTimeId = `${originalOt?.power}-${task.taskType}`;
                                                const currentIdealTime = idealTimesMap.get(idealTimeId)?.time;
                                                const isOutdated = typeof currentIdealTime === 'number' && currentIdealTime !== task.suggestedTime;

                                                return (
                                                   <React.Fragment key={index}>
                                                        <TableRow>
                                                            <TableCell>
                                                              <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                                                {task.isMecanizado ? (
                                                                    <Dialog>
                                                                        <DialogTrigger asChild>
                                                                            <span className="cursor-pointer font-medium text-primary hover:underline">{task.taskLabel}</span>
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
                                                                    task.taskLabel
                                                                )}
                                                                {(task.isCollaboration || task.isTransfer) && (
                                                                    <Badge variant="outline" className='border-blue-500 text-blue-600 mt-1 sm:mt-0'>
                                                                        <LinkIcon className="h-3 w-3 mr-1" />
                                                                        {task.isCollaboration ? 'Colaboración' : 'Transferencia'}
                                                                    </Badge>
                                                                )}
                                                                <div className="block md:hidden text-xs text-muted-foreground mt-1">
                                                                    ({task.participants.map(p => p.userName).join(', ')})
                                                                </div>
                                                              </div>
                                                            </TableCell>
                                                            <TableCell className="hidden md:table-cell">
                                                                <TooltipProvider>
                                                                    <Tooltip>
                                                                        <TooltipTrigger>
                                                                             <span className="cursor-help hover:underline">{task.participants.map(p => p.userName).join(', ')}</span>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <div className="space-y-1">
                                                                                <p className="font-bold">Desglose de Tiempos:</p>
                                                                                {task.participants.map(p => (
                                                                                    <div key={p.userId} className="flex justify-between gap-4">
                                                                                        <span>{p.userName}:</span>
                                                                                        <span className="font-mono">{formatHoursAndMinutes(p.actualTime)}</span>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TooltipProvider>
                                                            </TableCell>
                                                            <TableCell>{formatHoursAndMinutes(task.totalActualTime)}</TableCell>
                                                            <TableCell className="hidden md:table-cell items-center gap-1">
                                                                {formatHoursAndMinutes(task.suggestedTime)}
                                                                {isOutdated && (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger>
                                                                                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>Tiempo ideal actualizado. Valor actual: {formatHoursAndMinutes(currentIdealTime)}</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                )}
                                                            </TableCell>
                                                            <TableCell><Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge></TableCell>
                                                        </TableRow>
                                                    </React.Fragment>
                                                )
                                            }) : <TableRow><TableCell colSpan={5} className="text-center">No hay tareas completadas para esta OT.</TableCell></TableRow>}
                                        </TableBody>
                                        <TableFooter>
                                            <TableRow className="font-semibold bg-muted/80 hover:bg-muted/80">
                                                <TableCell colSpan={2} className="text-right hidden md:table-cell">TOTALES:</TableCell>
                                                <TableCell className="text-right md:hidden">TOTAL:</TableCell>
                                                <TableCell>{formatHoursAndMinutes(ot.totalRealTime)}</TableCell>
                                                <TableCell className="hidden md:table-cell">{formatHoursAndMinutes(ot.totalExpectedTime)}</TableCell>
                                                <TableCell><Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge></TableCell>
                                            </TableRow>
                                        </TableFooter>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                     </Accordion>
                     )}
                </CardContent>
            </Card>

            <AiAgentChat />
        </div>
    );
}

    
