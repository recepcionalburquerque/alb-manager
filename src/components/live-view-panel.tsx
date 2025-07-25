
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Building, Briefcase, User, Search, Users, Wrench, Wind } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, mecanizadoSubTasks as allMecanizadoSubTasks, VARNISH_TASK_ID, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { userDatabase, initialOts } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/current/page';
import { LiveTaskTimer } from '@/components/live-task-timer';
import type { OT, Priority } from '@/app/dashboard/ots/page';
import { PriorityIcon } from '@/components/priority-icon';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';


// --- START: MOCK DATA (re-using some logic from other pages for consistency) ---
const OT_STORAGE_KEY = 'ots_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const AVATAR_STORAGE_KEY = 'user_avatars_data';
const VARNISH_SESSION_OTS_KEY = 'varnish_session_ots_data';
// --- END: MOCK DATA ---

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; // Time in seconds when suspended
    taskName: string;
    uniqueId: string;
}

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Pausada': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'En Almuerzo': return "bg-yellow-400 text-black hover:bg-yellow-400";
        case 'Suspendida': return "bg-purple-500 text-white hover:bg-purple-500";
        case 'Esperando Autorización': return "bg-yellow-600 text-white hover:bg-yellow-600";
        default: return "bg-gray-400";
    }
};

type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string,
    isVarnishSession: boolean;
    varnishBatchOts?: OT[];
};


const LiveTaskCard = ({ task, avatar }: { task: AggregatedTask, avatar: string | null }) => {
    const subtitle = task.isVarnishSession
        ? `Lote de ${task.varnishBatchOts?.length || 0} OTs`
        : `${task.details.id} - ${task.clientName}`;

    return (
        <Card>
            <CardHeader className="flex flex-row items-start gap-4 pb-2">
                 <Avatar>
                    <AvatarImage src={avatar || `https://i.pravatar.cc/40?u=${task.userId}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{task.userName.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{subtitle}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                    <div className="flex justify-between items-center pt-2">
                      <p className="font-medium">{task.taskName}</p>
                      {!task.isVarnishSession && <PriorityIcon priority={task.details.prioridad} />}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <Badge variant="default" className={cn(getStatusColor(task.status), "whitespace-nowrap")}>{task.status}</Badge>
                        <div className="text-right">
                           <LiveTaskTimer task={{ status: task.status, accumulatedTime: task.accumulatedTime, lastStartTime: task.lastStartTime }}/>
                           {!task.isVarnishSession && (
                             <div className="text-xs text-muted-foreground font-mono">
                                 Sugerido: {formatHoursAndMinutes(task.suggestedTime)}
                             </div>
                           )}
                        </div>
                    </div>
            </CardContent>
        </Card>
    )
}

const VarnishSessionDialogContent = ({ task }: { task: AggregatedTask }) => {
    return (
        <DialogContent className="sm:max-w-[625px]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Wind /> Sesión de Barnizado en Curso</DialogTitle>
                <DialogDescription>
                    Operario: {task.userName}. OTs actualmente en el lote:
                </DialogDescription>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>OT Nº</TableHead>
                            <TableHead>Cliente</TableHead>
                            <TableHead>Especificaciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {task.varnishBatchOts && task.varnishBatchOts.length > 0 ? (
                            task.varnishBatchOts.map(ot => (
                                <TableRow key={ot.id}>
                                    <TableCell className="font-mono">{ot.id}</TableCell>
                                    <TableCell>{ot.cliente}</TableCell>
                                    <TableCell>{ot.power} / {ot.rpm} RPM</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center h-24">No hay OTs en este lote.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </DialogContent>
    );
};


const MecanizadoDialogContent = ({ task }: { task: AggregatedTask }) => {
    const subTasks = task.details.mecanizadoSubTasks?.map(subId => {
        return allMecanizadoSubTasks.find(s => s.id === subId)?.label;
    }).filter(Boolean);

    const otrosText = task.details.mecanizadoOtros;

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Detalle de Mecanizado: {task.details.id}</DialogTitle>
                <DialogDescription>Cliente: {task.clientName}</DialogDescription>
            </DialogHeader>
             <div className="p-2">
                <p className="font-semibold mb-2 flex items-center gap-2"><Wrench className="h-4 w-4" /> Subtareas Asignadas:</p>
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
    );
};


export function LiveViewPanel() {
    const [liveTasks, setLiveTasks] = useState<AggregatedTask[]>([]);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [filter, setFilter] = useState<LiveViewFilter>('general');
    const [liveSearchQuery, setLiveSearchQuery] = useState('');

    const loadData = () => {
        try {
            const users = userDatabase.users;
            let allTasks: CurrentTaskInfo[] = [];

            const storedOts = localStorage.getItem(OT_STORAGE_KEY);
            const allOts: OT[] = storedOts ? JSON.parse(storedOts) : initialOts;

            const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
            if (storedLiveTasksMap) {
                const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
                allTasks.push(...Object.values(liveTasksMap));
            }

            const storedSuspendedTasks = localStorage.getItem(SUSPENDED_TASKS_KEY);
             if (storedSuspendedTasks) {
                const suspendedTasks: SuspendedTask[] = JSON.parse(storedSuspendedTasks);
                allTasks.push(...suspendedTasks.map(t => ({...t, status: 'Suspendida' as const, accumulatedTime: t.elapsedTime, lastStartTime: null})));
            }

            const aggregatedTasks = allTasks.map(taskInfo => {
                const user = users.find(u => u.id === taskInfo.userId);
                const isVarnishSession = taskInfo.details.task === VARNISH_SESSION_TASK_ID;
                
                const latestOtDetails = allOts.find(ot => ot.id === taskInfo.details.id) || taskInfo.details;
                
                let taskLabel = 'Tarea no definida';
                if (isVarnishSession) {
                    taskLabel = 'Sesión de Barnizado';
                } else {
                    taskLabel = availableTasks.find(t => t.id === taskInfo.details.task)?.label || 'Tarea no definida';
                }
                
                let varnishBatchOts: OT[] = [];
                if (isVarnishSession) {
                    const storedBatchOts = localStorage.getItem(`${VARNISH_SESSION_OTS_KEY}_${taskInfo.userId}`);
                    if (storedBatchOts) {
                        varnishBatchOts = JSON.parse(storedBatchOts);
                    }
                }

                return {
                    ...taskInfo,
                    details: latestOtDetails, 
                    userName: user?.name || 'Usuario Desconocido',
                    clientName: latestOtDetails.cliente || 'N/A',
                    taskName: taskLabel,
                    sector: taskLabel.includes('Bobinado') || taskLabel.includes('Cortado') || isVarnishSession ? 'Bobinado' : 'Mecánica',
                    isVarnishSession,
                    varnishBatchOts,
                };
            });
            
            setLiveTasks(aggregatedTasks);
            
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if(storedAvatars) {
                setAvatars(JSON.parse(storedAvatars));
            }

        } catch (error) {
            console.error("Failed to access localStorage:", error);
            setLiveTasks([]);
        }
    }

    useEffect(() => {
        loadData();
        const handleStorageChange = (e: StorageEvent) => {
            if ([OT_STORAGE_KEY, CURRENT_TASKS_KEY, SUSPENDED_TASKS_KEY, AVATAR_STORAGE_KEY, VARNISH_SESSION_OTS_KEY].some(key => e.key?.startsWith(key || ''))) {
                loadData();
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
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

    const renderTask = (task: AggregatedTask) => {
        const isMecanizado = task.details.task === 'mecanizado_torneria';

        if (task.isVarnishSession) {
             return (
                <Dialog>
                    <DialogTrigger asChild>
                        <div className="cursor-pointer">
                            <LiveTaskCard task={task} avatar={avatars[task.userId]} />
                        </div>
                    </DialogTrigger>
                    <VarnishSessionDialogContent task={task} />
                </Dialog>
            );
        }

        if (isMecanizado) {
            return (
                <Dialog>
                    <DialogTrigger asChild>
                        <div className="cursor-pointer">
                            <LiveTaskCard task={task} avatar={avatars[task.userId]} />
                        </div>
                    </DialogTrigger>
                    <MecanizadoDialogContent task={task} />
                </Dialog>
            );
        }

        return (
             <LiveTaskCard task={task} avatar={avatars[task.userId]} />
        );
    }


    const renderLiveView = () => {
        switch (filter) {
            case 'sector': {
                const tasksBySector: Record<string, typeof filteredLiveTasks> = filteredLiveTasks.reduce((acc, task) => {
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
                                        <div className="space-y-4 pointer-events-none grid grid-cols-1">
                                            {tasks.slice(0, 3).map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                                            {tasks.length > 3 && <Card className="p-4 text-center text-sm text-muted-foreground">Y {tasks.length - 3} más...</Card>}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Tareas Activas en {sector}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                        {tasks.map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        ))}
                    </div>
                );
            }
            case 'ot': {
                const tasksByOt: Record<string, typeof filteredLiveTasks> = filteredLiveTasks.reduce((acc, task) => {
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
                                                {tasks.map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                                            </div>
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent>
                                         <DialogHeader>
                                            <DialogTitle>Tareas Activas en {otNumber}</DialogTitle>
                                            <DialogDescription>{clientName}</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                            {tasks.map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            )
                        })}
                    </div>
                );
            }
            case 'usuario': {
                 const tasksByUser: Record<string, typeof filteredLiveTasks> = filteredLiveTasks.reduce((acc, task) => {
                    (acc[task.userName] = acc[task.userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            }
            case 'general':
            default:
                if (filteredLiveTasks.length === 0 && liveSearchQuery === '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No hay tareas activas o en pausa.</p>
                        </div>
                    );
                }
                 if (filteredLiveTasks.length === 0 && liveSearchQuery !== '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No se encontraron tareas con el criterio de búsqueda.</p>
                        </div>
                    );
                }
                
                const allOperators = userDatabase.users.filter(u => u.role === 'Operario');
                const activeOperatorIds = new Set(filteredLiveTasks.filter(t => t.status === 'En Proceso').map(t => t.userId));
                const inactiveOperators = allOperators.filter(op => !activeOperatorIds.has(op.id));
                
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredLiveTasks.map(task => <div key={task.userId + '-' + task.details.id}>{renderTask(task)}</div>)}
                        
                        {inactiveOperators.length > 0 && (
                             <Dialog>
                                <DialogTrigger asChild>
                                    <Card className="border-dashed flex items-center justify-center cursor-pointer hover:border-primary hover:bg-muted/50 transition-colors">
                                        <div className="text-center text-muted-foreground">
                                            <Users className="mx-auto h-8 w-8 mb-2" />
                                            <p>{inactiveOperators.length} operarios inactivos.</p>
                                        </div>
                                    </Card>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Operarios Inactivos</DialogTitle>
                                        <DialogDescription>
                                            Estos operarios no tienen ninguna tarea en estado "En Proceso".
                                        </DialogDescription>
                                    </DialogHeader>
                                    <ul className="list-disc list-inside space-y-2 pt-2">
                                        {inactiveOperators.map(op => <li key={op.id}>{op.name}</li>)}
                                    </ul>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                );
        }
    };

    return (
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
    );
}
