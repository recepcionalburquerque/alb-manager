
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Building, Briefcase, User, Search, Users, Wrench, Loader2, Link as LinkIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, mecanizadoSubTasks as allMecanizadoSubTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { userDatabase } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/current/page';
import { LiveTaskTimer } from '@/components/live-task-timer';
import type { OT } from '@/app/dashboard/ots/page';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { FuelCanIcon } from './icons/fuel-can-icon';


const AVATAR_STORAGE_KEY = 'user_avatars_data';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; 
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
};


const LiveTaskCard = ({ task, avatar }: { task: AggregatedTask, avatar: string | null }) => {
    const subtitle = task.isVarnishSession
        ? `Lote de ${task.varnishBatchOtIds?.length || 0} OTs`
        : `${task.otId} - ${task.clientName}`;

    const dbUser = userDatabase.users.find(u => u.id === task.userId);
    const fallback = task.userName.substring(0, 2).toUpperCase();

    return (
        <Card className="flex flex-col h-full">
            <CardHeader className="flex flex-row items-start gap-4 pb-2">
                 <Avatar>
                    <AvatarImage src={avatar || dbUser?.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${fallback}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{fallback}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{subtitle}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 flex flex-col flex-grow">
                    <div className="flex justify-between items-start pt-2 flex-grow min-h-10">
                      <p className="font-medium flex items-center">{task.taskName}</p>
                      {!task.isVarnishSession && <PriorityIcon priority={task.details.prioridad} />}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <Badge variant="default" className={cn(getStatusColor(task.status), "whitespace-nowrap")}>{task.status}</Badge>
                        <div className="text-right">
                           <LiveTaskTimer task={{ status: task.status, accumulatedTime: task.accumulatedTime, lastStartTime: task.lastStartTime }}/>
                           <div className="text-xs text-muted-foreground font-mono min-h-[16px]">
                               { !task.isVarnishSession && `Sugerido: ${formatHoursAndMinutes(task.suggestedTime)}` }
                           </div>
                        </div>
                    </div>
            </CardContent>
        </Card>
    )
}

const VarnishSessionDialogContent = ({ task, allOts }: { task: AggregatedTask, allOts: OT[] }) => {
    const batchOts = useMemo(() => {
        return allOts.filter(ot => task.varnishBatchOtIds?.includes(ot.id));
    }, [allOts, task.varnishBatchOtIds]);

    return (
        <DialogContent className="sm:max-w-[625px]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><FuelCanIcon /> Sesión de Barnizado en Curso</DialogTitle>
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
                        {batchOts.length > 0 ? (
                            batchOts.map(ot => (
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
                <DialogTitle>Detalle de Mecanizado: {task.otId}</DialogTitle>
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
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [filter, setFilter] = useState<LiveViewFilter>('general');
    const [liveSearchQuery, setLiveSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const loadAvatars = useCallback(() => {
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if(storedAvatars) {
                setAvatars(JSON.parse(storedAvatars));
            }
        } catch (error) {
            console.error("Failed to parse avatars from localStorage:", error);
        }
    }, []);

    useEffect(() => {
        const tasksQuery = query(
            collection(db, 'tasks'), 
            where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Suspendida", "Esperando Autorización"])
        );

        const tasksUnsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
            const tasksFromDb = querySnapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
            setLiveTasks(tasksFromDb);
            if (isLoading) setIsLoading(false);
        }, (error) => {
            console.error("Error fetching live tasks from Firestore:", error);
            if (isLoading) setIsLoading(false);
        });

        const otsUnsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
            const otsFromDb = snapshot.docs.map(doc => doc.data() as OT);
            setAllOts(otsFromDb);
        }, (error) => {
            console.error("Error fetching OTs from Firestore:", error);
        });

        loadAvatars();
        window.addEventListener('storage', loadAvatars);

        return () => {
            tasksUnsubscribe();
            otsUnsubscribe();
            window.removeEventListener('storage', loadAvatars);
        };
    }, [loadAvatars, isLoading]);

    const aggregatedLiveTasks = useMemo(() => {
        const otsMap = new Map(allOts.map(ot => [ot.id, ot]));

        return liveTasks.map(taskInfo => {
            const user = userDatabase.users.find(u => u.id === taskInfo.userId);
            const otDetails = otsMap.get(taskInfo.otId);
            const isVarnishSession = taskInfo.details.task === VARNISH_SESSION_TASK_ID;
            
            let taskLabel = 'Tarea no definida';
            if (isVarnishSession) {
                taskLabel = 'Sesión de Barnizado';
            } else {
                taskLabel = availableTasks.find(t => t.id === taskInfo.details.task)?.label || 'Tarea no definida';
            }
            
            return {
                ...taskInfo,
                // Overwrite the details with the latest from the OT collection for consistency
                details: {
                    ...taskInfo.details,
                    ...(otDetails || {}),
                },
                userName: user?.name || 'Usuario Desconocido',
                clientName: otDetails?.cliente || taskInfo.details.cliente || 'N/A',
                taskName: taskLabel,
                sector: taskLabel.includes('Bobinado') || taskLabel.includes('Cortado') || isVarnishSession ? 'Bobinado' : 'Mecánica',
                isVarnishSession,
            };
        });
    }, [liveTasks, allOts]);


    const filteredLiveTasks = aggregatedLiveTasks.filter(task => {
        if (!liveSearchQuery) return true;
        const query = liveSearchQuery.toLowerCase();
        return (
            task.otId.toLowerCase().includes(query) ||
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
                    <VarnishSessionDialogContent task={task} allOts={allOts} />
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
    
    // MOCKUP DATA para simulación de colaboración
    const collaborationMock = {
        otId: 'OT-24001',
        clientName: 'Acindar',
        taskName: 'Bobinado',
        collaborators: [
            { 
                uniqueId: 'mock-leader',
                userId: 'user01',
                userName: 'PAEZ ALBERTO',
                status: 'En Proceso' as const,
                accumulatedTime: 5400, // 1h 30min
                lastStartTime: Date.now() - 1800 * 1000, // started 30 mins ago
                suggestedTime: 8,
            },
            {
                uniqueId: 'mock-collaborator',
                userId: 'user02',
                userName: 'PAEZ GABRIEL',
                status: 'En Proceso' as const,
                accumulatedTime: 1800, // 30min
                lastStartTime: Date.now() - 900 * 1000, // started 15 mins ago
                suggestedTime: 8,
            }
        ]
    };
    const showCollaborationMock = true; // Cambiar a false para ocultar el mockup


    const renderLiveView = () => {
        if (isLoading) {
            return (
                <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            );
        }
        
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
                                            {tasks.slice(0, 3).map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
                                            {tasks.length > 3 && <Card className="p-4 text-center text-sm text-muted-foreground">Y {tasks.length - 3} más...</Card>}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Tareas Activas en {sector}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                        {tasks.map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        ))}
                    </div>
                );
            }
            case 'ot': {
                const tasksByOt: Record<string, typeof filteredLiveTasks> = filteredLiveTasks.reduce((acc, task) => {
                    (acc[task.otId] = acc[task.otId] || []).push(task);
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
                                                {tasks.map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
                                            </div>
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent>
                                         <DialogHeader>
                                            <DialogTitle>Tareas Activas en {otNumber}</DialogTitle>
                                            <DialogDescription>{clientName}</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                            {tasks.map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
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
                                    {tasks.map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            }
            case 'general':
            default:
                if (filteredLiveTasks.length === 0 && liveSearchQuery === '' && !showCollaborationMock) {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No hay tareas activas o en pausa.</p>
                        </div>
                    );
                }
                 if (filteredLiveTasks.length === 0 && liveSearchQuery !== '' && !showCollaborationMock) {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No se encontraron tareas con el criterio de búsqueda.</p>
                        </div>
                    );
                }
                
                const allOperators = userDatabase.users.filter(u => u.role === 'Operario' && !u.name.startsWith('Test'));
                const activeOperatorIds = new Set(filteredLiveTasks.filter(t => t.status === 'En Proceso').map(t => t.userId));
                const inactiveOperators = allOperators.filter(op => !activeOperatorIds.has(op.id));
                
                return (
                    <div className="space-y-6">
                        {showCollaborationMock && (
                            <div>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                    <span className="font-mono">{collaborationMock.otId}</span>
                                    <span className="text-sm font-sans font-normal text-muted-foreground">({collaborationMock.clientName})</span>
                                    <Badge variant="secondary" className="border-blue-500 text-blue-600">
                                        <LinkIcon className="h-3 w-3 mr-1"/> Colaborando
                                    </Badge>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {collaborationMock.collaborators.map(mockTask => (
                                        <LiveTaskCard key={mockTask.uniqueId} avatar={avatars[mockTask.userId]} task={{
                                            ...mockTask,
                                            otId: collaborationMock.otId,
                                            clientName: collaborationMock.clientName,
                                            taskName: collaborationMock.taskName,
                                            details: {} as any, 
                                            sector: 'Bobinado',
                                            isVarnishSession: false,
                                        } as AggregatedTask} />
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {filteredLiveTasks.map(task => <div key={task.uniqueId}>{renderTask(task)}</div>)}
                            
                            {inactiveOperators.length > 0 && liveSearchQuery === '' && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Card className="border-dashed flex items-center justify-center cursor-pointer hover:border-primary hover:bg-muted/50 transition-colors min-h-[160px]">
                                            <div className="text-center text-muted-foreground p-4">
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
