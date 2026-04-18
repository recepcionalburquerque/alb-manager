'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Building, Briefcase, User, Search, Users, Wrench, Loader2, Link as LinkIcon, ChevronsUpDown, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, mecanizadoSubTasks as allMecanizadoSubTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { userDatabase } from '@/lib/mock-data';
import { LiveTaskTimer } from '@/components/live-task-timer';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { FuelCanIcon } from './icons/fuel-can-icon';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import type { CurrentTaskInfo, OT } from '@/lib/types';


const AVATAR_STORAGE_KEY = 'user_avatars_data';

const getStatusColor = (status: string, otId?: string) => {
    // Si es una tarea interna en proceso, usamos violeta
    if (otId === 'TAREA-INTERNA' && status === 'En Proceso') return "bg-purple-600 text-white hover:bg-purple-600";
    
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Pausada': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'En Almuerzo': return "bg-yellow-400 text-black hover:bg-yellow-400";
        case 'Suspendida': return "bg-gray-500 text-white hover:bg-gray-500"; // Cambiado de violeta a gris
        case 'Esperando Autorización': return "bg-yellow-600 text-white hover:bg-yellow-600";
        default: return "bg-gray-400";
    }
};

type LiveViewFilter = 'all' | 'active' | 'suspended';

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string,
    isVarnishSession: boolean;
    priorityWeight: number;
};

type CollaborationGroup = {
    isGroup: true;
    leader: AggregatedTask;
    collaborators: AggregatedTask[];
    groupId: string;
    priorityWeight: number;
};

type DisplayItem = AggregatedTask | CollaborationGroup;


const LiveTaskCard = ({ task, avatar }: { task: AggregatedTask, avatar: string | null }) => {
    const isSuspended = task.status === 'Suspendida';
    const subtitle = task.isVarnishSession
        ? `Lote de ${task.varnishBatchOtIds?.length || 0} OTs`
        : `${task.otId} - ${task.clientName}`;

    const dbUser = userDatabase.users.find(u => u.id === task.userId);
    const fallback = task.userName.substring(0, 2).toUpperCase();

    return (
        <Card className={cn("flex flex-col h-full transition-opacity", isSuspended && "opacity-60 grayscale-[0.5] border-dashed")}>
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
                        <Badge variant="default" className={cn(getStatusColor(task.status, task.otId), "whitespace-nowrap")}>{task.status}</Badge>
                        <div className="text-right">
                           <LiveTaskTimer task={task}/>
                           <div className="text-xs text-muted-foreground font-mono min-h-[16px]">
                               { !task.isVarnishSession && task.suggestedTime !== null && `Sugerido: ${formatHoursAndMinutes(task.suggestedTime)}` }
                           </div>
                        </div>
                    </div>
            </CardContent>
        </Card>
    )
}

const CollaborationCard = ({ group, avatars }: { group: CollaborationGroup, avatars: Record<string, string> }) => {
    const { leader, collaborators } = group;
    const allParticipants = [leader, ...collaborators];
    const isSuspended = leader.status === 'Suspendida';
    
    const isAnyParticipantActive = allParticipants.some(p => p.status === 'En Proceso');

    const totalElapsedTime = useMemo(() => {
        return allParticipants.reduce((sum, p) => {
            const theirTime = (p.accumulatedTime || 0) + 
                              (p.status === 'En Proceso' && p.lastStartTime ? (Date.now() - p.lastStartTime) / 1000 : 0);
            return sum + theirTime;
        }, 0);
    }, [allParticipants]);

    const getAvatar = (user: AggregatedTask) => {
        const dbUser = userDatabase.users.find(u => u.id === user.userId);
        const fallback = user.userName.substring(0, 2).toUpperCase();
        return avatars[user.userId] || dbUser?.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${fallback}`;
    };

    return (
        <Card className={cn("flex flex-col h-full transition-opacity", isSuspended && "opacity-60 grayscale-[0.5] border-dashed")}>
            <Collapsible>
                <div className="flex flex-col h-full">
                    <CollapsibleTrigger asChild>
                        <div className="cursor-pointer flex flex-col flex-grow">
                             <CardHeader className="flex flex-row items-start justify-between pb-2">
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-4">
                                        {allParticipants.slice(0, 2).map(p => (
                                            <Avatar key={p.userId} className="h-9 w-9 border-2 border-card">
                                                <AvatarImage src={getAvatar(p)} data-ai-hint="user avatar" />
                                                <AvatarFallback>{p.userName.substring(0, 2)}</AvatarFallback>
                                            </Avatar>
                                        ))}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-base">{leader.userName} +{collaborators.length}</p>
                                        <p className="text-sm text-muted-foreground">{leader.otId} - {leader.clientName}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                    <Users className="h-5 w-5 text-blue-600" />
                                    <ChevronsUpDown className="h-4 w-4" />
                                </div>
                            </CardHeader>
                           <CardContent className="space-y-2 flex flex-col flex-grow">
                                <div className="flex justify-between items-start pt-2 flex-grow min-h-10">
                                    <p className="font-medium flex items-center">{leader.taskName}</p>
                                    <PriorityIcon priority={leader.details.prioridad} />
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <Badge variant="default" className={cn(getStatusColor(leader.status, leader.otId))}>{leader.status}</Badge>
                                    <div className="text-right">
                                        <LiveTaskTimer task={{
                                            ...leader,
                                            status: isAnyParticipantActive ? 'En Proceso' : 'Pausada', 
                                            accumulatedTime: totalElapsedTime,
                                            lastStartTime: isAnyParticipantActive ? Date.now() : null 
                                        }}/>
                                        <p className="text-xs text-muted-foreground font-mono">Sugerido: {formatHoursAndMinutes(leader.suggestedTime)}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                        <Separator />
                        <div className="p-4 pt-3 space-y-3 bg-muted/50 rounded-b-lg">
                            {allParticipants.map(participant => (
                                <div key={participant.uniqueId} className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={getAvatar(participant)} data-ai-hint="user avatar" />
                                        <AvatarFallback>{participant.userName.substring(0, 2)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-medium text-sm">
                                            {participant.userName} 
                                            {participant.uniqueId === leader.uniqueId && <span className="text-xs text-muted-foreground"> (Líder)</span>}
                                        </p>
                                        <Badge variant="default" className={cn("text-xs", getStatusColor(participant.status, participant.otId))}>
                                            {participant.status}
                                        </Badge>
                                    </div>
                                    <div className="font-mono text-sm">
                                        <LiveTaskTimer task={participant}/>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CollapsibleContent>
                </div>
            </Collapsible>
        </Card>
    );
};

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
    const [filter, setFilter] = useState<LiveViewFilter>('all');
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

    const getPriorityWeight = (priority?: 'Normal' | 'Alto' | 'Urgente') => {
        if (priority === 'Urgente') return 3;
        if (priority === 'Alto') return 2;
        if (priority === 'Normal') return 1;
        return 0;
    };

    const aggregatedLiveTasks = useMemo(() => {
        const otsMap = new Map(allOts.map(ot => [ot.id, ot]));

        return liveTasks.map(taskInfo => {
            const user = userDatabase.users.find(u => u.id === taskInfo.userId);
            const otDetails = otsMap.get(taskInfo.otId);
            const isVarnishSession = taskInfo.details.task === VARNISH_SESSION_TASK_ID;
            const priority = otDetails?.prioridad || taskInfo.details.prioridad;
            
            let taskLabel;
            if (isVarnishSession) {
                taskLabel = 'Sesión de Barnizado';
            } else {
                taskLabel = taskInfo.taskName || availableTasks.find(t => t.id === taskInfo.details.task)?.label || 'Tarea no definida';
            }
            
            return {
                ...taskInfo,
                details: {
                    ...taskInfo.details,
                    ...(otDetails || {}),
                },
                userName: user?.name || 'Usuario Desconocido',
                clientName: otDetails?.cliente || taskInfo.details.cliente || 'N/A',
                taskName: taskLabel,
                sector: taskLabel.includes('Bobinado') || taskLabel.includes('Cortado') || isVarnishSession ? 'Bobinado' : 'Mecánica',
                isVarnishSession,
                priorityWeight: getPriorityWeight(priority),
            };
        });
    }, [liveTasks, allOts]);
    
    const inactiveUsers = useMemo(() => {
        const occupiedStatuses: CurrentTaskInfo['status'][] = ['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'];
        const activeUserIds = new Set(liveTasks.filter(task => occupiedStatuses.includes(task.status)).map(task => task.userId));
        
        return userDatabase.users
            .filter(user => 
                user.role === 'Operario' && 
                !activeUserIds.has(user.id) &&
                !user.name.toLowerCase().startsWith('test operario')
            )
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [liveTasks]);


    const groupedAndFilteredTasks: DisplayItem[] = useMemo(() => {
        const queryTerm = liveSearchQuery.toLowerCase();
        const activeStatuses = ['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'];
        
        const filteredTasks = aggregatedLiveTasks.filter(task => {
            // Search filter
            const searchMatch = !liveSearchQuery || (
                task.otId.toLowerCase().includes(queryTerm) ||
                task.userName.toLowerCase().includes(queryTerm) ||
                task.clientName?.toLowerCase().includes(queryTerm)
            );
            if (!searchMatch) return false;

            // Status filter
            if (filter === 'active') return activeStatuses.includes(task.status);
            if (filter === 'suspended') return task.status === 'Suspendida';
            
            return true; // 'all'
        });

        const collaboratorTaskIds = new Set<string>();
        const collaboratorsByLeader = new Map<string, AggregatedTask[]>();

        filteredTasks.forEach(task => {
            const leaderId = task.collaborationInfo?.leaderTaskId;
            if (leaderId) {
                if (!collaboratorsByLeader.has(leaderId)) {
                    collaboratorsByLeader.set(leaderId, []);
                }
                collaboratorsByLeader.get(leaderId)!.push(task);
                collaboratorTaskIds.add(task.uniqueId);
            }
        });

        const items: DisplayItem[] = [];

        filteredTasks.forEach(task => {
            if (collaboratorTaskIds.has(task.uniqueId)) return;

            const collaborators = collaboratorsByLeader.get(task.uniqueId) || [];
            if (collaborators.length > 0) {
                items.push({
                    isGroup: true,
                    leader: task,
                    collaborators: collaborators,
                    groupId: task.uniqueId,
                    priorityWeight: task.priorityWeight
                });
            } else {
                items.push(task);
            }
        });
        
        // Final Sort: Priority Weight (Descending)
        return items.sort((a, b) => b.priorityWeight - a.priorityWeight);

    }, [aggregatedLiveTasks, liveSearchQuery, filter]);


    const renderDisplayItem = (item: DisplayItem) => {
        if ('isGroup' in item) {
            return <CollaborationCard group={item} avatars={avatars} />;
        }
        
        const task = item;
        const isMecanizado = task.details.task === 'mecanizado_torneria';

        if (task.isVarnishSession) {
             return (
                <Dialog>
                    <DialogTrigger asChild>
                        <div className="cursor-pointer h-full">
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
                        <div className="cursor-pointer h-full">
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
        if (isLoading) {
            return (
                <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            );
        }
        
        if (groupedAndFilteredTasks.length === 0 && inactiveUsers.length === 0) {
            return (
                <div className="text-center text-muted-foreground py-10">
                    <p>{liveSearchQuery ? 'No se encontraron tareas con el criterio de búsqueda.' : 'No hay operarios activos o inactivos.'}</p>
                </div>
            );
        }
        
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {groupedAndFilteredTasks.map(item => <div key={'groupId' in item ? item.groupId : item.uniqueId}>{renderDisplayItem(item)}</div>)}
                </div>
                {inactiveUsers.length > 0 && liveSearchQuery === '' && filter !== 'suspended' && (
                     <Collapsible>
                        <CollapsibleTrigger asChild>
                           <Card className="cursor-pointer hover:bg-muted/50 border-dashed">
                               <CardHeader className="py-4">
                                   <div className="flex justify-between items-center">
                                       <CardTitle className="text-lg flex items-center gap-2">
                                           <Users className="text-green-600 h-5 w-5"/>
                                           Operarios Libres ({inactiveUsers.length})
                                       </CardTitle>
                                       <ChevronsUpDown className="h-5 w-5 text-muted-foreground" />
                                   </div>
                               </CardHeader>
                           </Card>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <Card className="border-t-0 rounded-t-none border-dashed bg-muted/20">
                                <CardContent className="pt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                     {inactiveUsers.map(user => (
                                         <div key={user.id} className="flex flex-col items-center text-center gap-2">
                                            <Avatar>
                                                <AvatarImage src={avatars[user.id] || user.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${user.name.substring(0, 2)}`} data-ai-hint="user avatar" />
                                                <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
                                            </Avatar>
                                            <p className="text-xs font-medium">{user.name}</p>
                                         </div>
                                     ))}
                                </CardContent>
                            </Card>
                        </CollapsibleContent>
                    </Collapsible>
                )}
            </div>
        );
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
                        <Select onValueChange={(value) => setFilter(value as LiveViewFilter)} defaultValue="all">
                            <SelectTrigger className="w-full md:w-[200px]">
                                <SelectValue placeholder="Filtrar vista..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all"><Building className="inline h-4 w-4 mr-2"/>Vista General</SelectItem>
                                <SelectItem value="active"><Clock className="inline h-4 w-4 mr-2 text-blue-600"/>Solo en Curso</SelectItem>
                                <SelectItem value="suspended"><LinkIcon className="inline h-4 w-4 mr-2 text-purple-600"/>Solo Suspendidas</SelectItem>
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
