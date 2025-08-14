
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Clock, Users, Wrench, Link as LinkIcon, Search, Loader2, Info, User as UserIcon, CopyPlus } from 'lucide-react';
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
import { onSnapshot, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { IdealTime, SparePartsVoucher } from '@/lib/firestore';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';

const users = userDatabase.users;
const OTS_PER_PAGE = 10;

// --- Helper Functions for the OT Summary Component ---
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
    suggestedTime: number | null; // in hours
    performance: string;
    participants: { userId: string; userName: string; totalTime: number; }[];
    isMecanizado: boolean;
    isCollaboration: boolean;
    isTransfer: boolean;
    isRework: boolean;
}

// --- New Paginated OT Summary Component ---
function PaginatedOtSummary() {
    const [ots, setOts] = useState<OT[]>([]);
    const [tasksForOts, setTasksForOts] = useState<Record<string, (CompletedTask | CurrentTaskInfo)[]>>({});
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [sparePartsVouchers, setSparePartsVouchers] = useState<SparePartsVoucher[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isTasksLoading, setIsTasksLoading] = useState(false);
    
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalOts, setTotalOts] = useState(0);

    const totalPages = Math.ceil(totalOts / OTS_PER_PAGE);

    const fetchOts = useCallback(async () => {
        setIsLoading(true);

        let q = query(collection(db, 'ots'));
        
        if (statusFilter !== 'all') {
            q = query(q, where('status', '==', statusFilter));
        }
        if (priorityFilter !== 'all') {
            q = query(q, where('prioridad', '==', priorityFilter));
        }
         if (searchQuery) {
            const upperQuery = searchQuery.toUpperCase();
            q = query(q, where('id', '>=', upperQuery), where('id', '<=', upperQuery + '\uf8ff'));
        }

        const countSnapshot = await getDocs(q);
        setTotalOts(countSnapshot.size);

        if (!searchQuery) {
            q = query(q, orderBy('id', 'desc'));
        }
        q = query(q, limit(OTS_PER_PAGE * currentPage));
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newOts = snapshot.docs.map(doc => doc.data() as OT).slice((currentPage - 1) * OTS_PER_PAGE);
            setOts(newOts);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching OTs:", error);
            setIsLoading(false);
        });
        return unsubscribe;
    }, [statusFilter, priorityFilter, searchQuery, currentPage]);

    useEffect(() => {
        const unsubscribe = fetchOts();
        const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
            setIdealTimes(snapshot.docs.map(doc => doc.data() as IdealTime));
        });
        const vouchersUnsubscribe = onSnapshot(collection(db, 'valesRepuestos'), (snapshot) => {
            setSparePartsVouchers(snapshot.docs.map(doc => doc.data() as SparePartsVoucher));
        });
        return () => {
            unsubscribe.then(unsub => unsub());
            idealTimesUnsubscribe();
            vouchersUnsubscribe();
        }
    }, [fetchOts]);

    useEffect(() => {
        if (ots.length === 0) {
            setTasksForOts({});
            return;
        }

        setIsTasksLoading(true);
        const otIds = ots.map(ot => ot.id);
        if (otIds.length === 0) {
            setIsTasksLoading(false);
            return;
        };

        const tasksQuery = query(collection(db, 'tasks'), where('otId', 'in', otIds));
        const unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
            const tasksByOt: Record<string, (CompletedTask | CurrentTaskInfo)[]> = {};
            snapshot.docs.forEach(doc => {
                const task = doc.data() as CompletedTask | CurrentTaskInfo;
                if (!tasksByOt[task.otId]) {
                    tasksByOt[task.otId] = [];
                }
                tasksByOt[task.otId].push(task);
            });
            setTasksForOts(tasksByOt);
            setIsTasksLoading(false);
        });

        return () => unsubscribe();
    }, [ots]);


    const workOrders = useMemo(() => {
        return ots.map(ot => {
            const tasksForThisOt = tasksForOts[ot.id] || [];
            const completedTasks = tasksForThisOt.filter(t => t.status === 'Finalizada') as CompletedTask[];
    
            const tasksGroupedByType: Record<string, CompletedTask[]> = {};
            for (const task of completedTasks) {
                const taskType = task.details.task;
                if (!tasksGroupedByType[taskType]) {
                    tasksGroupedByType[taskType] = [];
                }
                tasksGroupedByType[taskType].push(task);
            }
    
            const aggregatedTasks: AggregatedTaskInfo[] = Object.entries(tasksGroupedByType).map(([taskType, taskSegments]) => {
                const firstSegment = taskSegments[0];
                const isCollaboration = taskSegments.some(s => s.collaborationInfo);
                const isRework = taskSegments.some(s => (s as any).origin === 'rework');
                let totalActualTimeSeconds = 0;
                const participantContributions: Record<string, number> = {};
    
                if (isCollaboration) {
                    // Logic for Collaboration (Parallel Work): Sum of individual efforts.
                    taskSegments.forEach(segment => {
                        const segmentTime = segment.actualTime || 0;
                        totalActualTimeSeconds += segmentTime;
                        if (!participantContributions[segment.userId]) {
                            participantContributions[segment.userId] = 0;
                        }
                        participantContributions[segment.userId] += segmentTime;
                    });
                } else {
                    // Logic for Serial Work (Simple tasks or Transfers).
                    // The total time is the accumulated time of the last segment.
                    const sortedSegments = [...taskSegments].sort((a, b) => a.completionTimestamp - b.completionTimestamp);
                    
                    if (sortedSegments.length > 0) {
                        totalActualTimeSeconds = sortedSegments[sortedSegments.length - 1].actualTime;
                        
                        let lastAccumulatedTime = 0;
                        sortedSegments.forEach(segment => {
                            const segmentIndividualTime = (segment.actualTime || 0) - lastAccumulatedTime;
                            if (!participantContributions[segment.userId]) {
                                participantContributions[segment.userId] = 0;
                            }
                            participantContributions[segment.userId] += segmentIndividualTime;
                            lastAccumulatedTime = segment.actualTime || 0;
                        });
                    }
                }
    
                const participants = Object.entries(participantContributions).map(([userId, totalTime]) => ({
                    userId,
                    userName: users.find(u => u.id === userId)?.name || 'N/A',
                    totalTime: totalTime / 3600, // convert to hours for display
                }));
    
                const suggestedTime = firstSegment.originalSuggestedTime ?? firstSegment.suggestedTime ?? null;
    
                return {
                    taskType: firstSegment.details.task,
                    taskLabel: firstSegment.taskName || 'N/A',
                    totalActualTime: totalActualTimeSeconds / 3600,
                    suggestedTime: suggestedTime,
                    performance: getPerformanceFromTimes(suggestedTime, totalActualTimeSeconds / 3600),
                    participants,
                    isMecanizado: firstSegment.details.task === 'mecanizado_torneria',
                    isCollaboration,
                    isTransfer: taskSegments.some(s => s.transferId),
                    isRework,
                };
            });
    
            const totalExpectedTime = aggregatedTasks.reduce((acc, task) => acc + (task.suggestedTime || 0), 0);
            const totalRealTime = aggregatedTasks.reduce((acc, task) => acc + task.totalActualTime, 0);
            const performance = getPerformanceFromTimes(totalExpectedTime, totalRealTime > 0 ? totalRealTime : null);
            
            const allIntervenedUserIds = new Set(completedTasks.map(s => s.userId));
            const interventions = Array.from(allIntervenedUserIds).map(uid => users.find(u => u.id === uid)?.name).filter(Boolean) as string[];
    
            return { ...ot, tasks: aggregatedTasks, totalExpectedTime, totalRealTime, performance, interventions };
        });
    }, [ots, tasksForOts]);


    const idealTimesMap = useMemo(() => {
        const map = new Map<string, IdealTime>();
        idealTimes.forEach(it => map.set(it.id, it));
        return map;
    }, [idealTimes]);
    
    const getDisplayRpm = (ot: OT) => {
        if (ot.rpm === 'Otras' && ot.customRpm) return `${ot.customRpm} RPM`;
        if (ot.rpm === 'N/A') return 'N/A';
        return `${ot.rpm} RPM`;
    };

    const vouchersMap = useMemo(() => {
        const map = new Map<string, SparePartsVoucher['status']>();
        sparePartsVouchers.forEach(v => {
            map.set(v.otId, v.status);
        });
        return map;
    }, [sparePartsVouchers]);
    
    const SparePartStatusIcon = ({ otId }: { otId: string }) => {
        const status = vouchersMap.get(otId);
        if (!status) return null;
    
        const isComplete = status === 'Completo';
    
        return (
            <Wrench className={cn("h-4 w-4", isComplete ? 'text-primary' : 'text-muted-foreground opacity-50')} />
        );
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Resumen de Órdenes de Trabajo</CardTitle>
                <CardDescription>Seguimiento del progreso y rendimiento general por OT.</CardDescription>
                <div className="flex flex-col sm:flex-row gap-2 pt-4">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar por OT..."
                            className="pl-8 sm:w-[300px]"
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        />
                    </div>
                    <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los estados</SelectItem>
                            <SelectItem value="Ingresado">Ingresado</SelectItem>
                            <SelectItem value="En Proceso">En Proceso</SelectItem>
                            <SelectItem value="Finalizado">Finalizado</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={priorityFilter} onValueChange={v => { setPriorityFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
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
                 {(isLoading || isTasksLoading) ? (
                    <div className="flex justify-center items-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                 ) : (
                 <Accordion type="single" collapsible className="w-full">
                    {workOrders.map(ot => ot && (
                        <AccordionItem value={ot.id} key={ot.id}>
                            <AccordionTrigger className="hover:no-underline p-2 rounded-lg hover:bg-muted/50 data-[state=open]:bg-muted/50">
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
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                            <SparePartStatusIcon otId={ot.id} />
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="hidden sm:flex sm:flex-row sm:items-center sm:justify-between w-full pr-4 text-left">
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-baseline gap-2">
                                                <span className="font-mono font-semibold">{ot.id}</span>
                                                <span className="text-sm text-muted-foreground font-sans">({ot.cliente})</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                                <SparePartStatusIcon otId={ot.id} />
                                            </div>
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
                                       {ot.tasks.length > 0 ? ot.tasks.map((task, index) => {
                                            const idealTimeId = `${ot.power}-${task.taskType}`;
                                            const currentIdealTime = idealTimesMap.get(idealTimeId)?.time;
                                            const isOutdated = typeof currentIdealTime === 'number' && currentIdealTime !== task.suggestedTime;
                                            return (
                                               <React.Fragment key={index}>
                                                    <TableRow>
                                                        <TableCell>
                                                          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                                            {task.isMecanizado ? (
                                                                <Dialog>
                                                                    <DialogTrigger asChild><span className="cursor-pointer font-medium text-primary hover:underline">{task.taskLabel}</span></DialogTrigger>
                                                                    <DialogContent>
                                                                        <DialogHeader><DialogTitle>Detalle de Mecanizado: {ot.id}</DialogTitle><DialogDescription>Cliente: {ot.cliente}</DialogDescription></DialogHeader>
                                                                        <div className="p-2"><p className="font-semibold mb-2 flex items-center gap-2"><Wrench className="h-4 w-4" /> Subtareas Realizadas:</p>{(ot.mecanizadoSubTasks?.length || ot.mecanizadoOtros) ? (<ul className="list-disc list-inside space-y-1 text-sm ml-4">{ot.mecanizadoSubTasks?.map(subId => allMecanizadoSubTasks.find(s => s.id === subId)?.label).filter(Boolean).map(label => <li key={label}>{label}</li>)}{ot.mecanizadoOtros && <li>Otros: {ot.mecanizadoOtros}</li>}</ul>) : (<p className="text-sm text-muted-foreground ml-4">No se especificaron subtareas para esta OT.</p>)}</div>
                                                                    </DialogContent>
                                                                </Dialog>
                                                            ) : ( task.taskLabel )}
                                                            {(task.isCollaboration || task.isTransfer) && (
                                                                <Badge variant="outline" className='border-blue-500 text-blue-600 mt-1 sm:mt-0'><LinkIcon className="h-3 w-3 mr-1" />{task.isCollaboration ? 'Colaboración' : 'Transferencia'}</Badge>
                                                            )}
                                                            {task.isRework && (
                                                                <Badge variant="outline" className='border-orange-500 text-orange-600 mt-1 sm:mt-0'><CopyPlus className="h-3 w-3 mr-1" />Re-trabajo</Badge>
                                                            )}
                                                            <div className="block md:hidden text-xs text-muted-foreground mt-1">({task.participants.map(p => p.userName).join(', ')})</div>
                                                          </div>
                                                        </TableCell>
                                                        <TableCell className="hidden md:table-cell">
                                                            <TooltipProvider>
                                                                <Tooltip>
                                                                    <TooltipTrigger><span className="cursor-help hover:underline">{task.participants.map(p => p.userName).join(', ') }</span></TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <div className="space-y-1 p-1"><p className="font-bold">Aporte Total por Operario:</p>{task.participants.map(p => (<div key={p.userId} className="flex justify-between gap-4"><span>{p.userName}:</span><span className="font-mono">{formatHoursAndMinutes(p.totalTime)}</span></div>))}</div>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        </TableCell>
                                                        <TableCell>{formatHoursAndMinutes(task.totalActualTime)}</TableCell>
                                                        <TableCell className="hidden md:table-cell items-center gap-1">
                                                            {formatHoursAndMinutes(task.suggestedTime)}
                                                            {isOutdated && (
                                                                <TooltipProvider><Tooltip><TooltipTrigger><Info className="h-4 w-4 text-muted-foreground cursor-help" /></TooltipTrigger><TooltipContent><p>Tiempo ideal actualizado. Valor actual: {formatHoursAndMinutes(currentIdealTime)}</p></TooltipContent></Tooltip></TooltipProvider>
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
            <CardFooter className="flex items-center justify-end space-x-2 p-4 border-t">
                <Button
                    variant="outline" size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1 || isLoading}
                >
                    Anterior
                </Button>
                <span className="text-sm text-muted-foreground">
                    Página {currentPage} de {totalPages > 0 ? totalPages : 1}
                </span>
                <Button
                    variant="outline" size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage >= totalPages || isLoading}
                >
                    Siguiente
                </Button>
            </CardFooter>
        </Card>
    );
}


export default function AdminDashboardPage() {
    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            <LiveViewPanel />
            
            <PaginatedOtSummary />

            <AiAgentChat />
        </div>
    );
}
