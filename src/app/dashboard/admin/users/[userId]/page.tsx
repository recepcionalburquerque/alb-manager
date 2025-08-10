
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Pencil, Timer, Coffee, Skull, PlusCircle, Utensils, Trash2, AlertTriangle, Loader2, Info, Bell, History, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatHoursAndMinutes } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import type { CompletedTask } from '../../../tasks/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subDays, startOfToday, isWithinInterval, format, startOfDay, endOfDay, startOfYesterday, endOfYesterday } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { DailyActivity, IdealTime, TaskHistoryDetail } from '@/lib/firestore';
import { onSnapshot, query, collection, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getTaskHistoryDetails } from '@/lib/firestore'; // Importar la nueva función
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { es } from 'date-fns/locale';

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const NOTIFICATION_SETTINGS_KEY = 'user_notification_settings';
const WORKDAY_HOURS = 9;
const TASKS_PER_PAGE = 5;

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
};

type TimeFilter = 'today' | 'yesterday' | 'last7' | 'all';

export default function UserProfilePage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.userId as string;
    const { toast } = useToast();
    const { user: loggedInUser, loadUser } = useTabSession();
    
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [allUserTasks, setAllUserTasks] = useState<CompletedTask[]>([]); // All tasks for the user from DB
    const [allUserSuspendedTasks, setAllUserSuspendedTasks] = useState<CompletedTask[]>([]);
    const [allDailyActivity, setAllDailyActivity] = useState<DailyActivity[]>([]);
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [avatar, setAvatar] = useState<string | null>(null);
    const [timeFilter, setTimeFilter] = useState<TimeFilter>('today');
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    const [taskSearchQuery, setTaskSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isHistoryDetailOpen, setIsHistoryDetailOpen] = useState(false);
    const [selectedTaskForHistory, setSelectedTaskForHistory] = useState<CompletedTask | null>(null);
    const [taskHistoryDetails, setTaskHistoryDetails] = useState<TaskHistoryDetail[]>([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);

    const handleShowHistory = async (task: CompletedTask) => {
        setSelectedTaskForHistory(task);
        setIsHistoryDetailOpen(true);
        setIsHistoryLoading(true);
        try {
            const details = await getTaskHistoryDetails(task);
            setTaskHistoryDetails(details);
        } catch (error) {
            console.error("Error fetching task history details:", error);
            toast({ title: "Error", description: "No se pudo cargar el desglose de la tarea.", variant: "destructive" });
        } finally {
            setIsHistoryLoading(false);
        }
    };

    const getDateRange = (filter: TimeFilter) => {
        if (filter === 'all') return null;
        const today = startOfToday();
        return {
            today: { start: startOfDay(new Date()), end: endOfDay(new Date()) },
            yesterday: { start: startOfYesterday(), end: endOfYesterday() },
            last7: { start: subDays(today, 6), end: endOfDay(new Date()) },
        }[filter];
    };

    useEffect(() => {
        if (!userId) {
            setIsLoading(false);
            return;
        }
    
        setIsLoading(true);
        
        let q = query(
            collection(db, 'tasks'),
            where('userId', '==', userId),
            where('status', '==', 'Finalizada')
        );
        
        const tasksUnsubscribe = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as CompletedTask);
            setAllUserTasks(tasks);
            setIsLoading(false);
        }, (error) => {
            console.error('Failed to listen to user tasks:', error);
            toast({ title: "Error de Base de Datos", description: "No se pudo cargar el historial de tareas.", variant: "destructive" });
            setIsLoading(false);
        });
        
        const suspendedTasksQuery = query(collection(db, 'tasks'), where('userId', '==', userId), where('status', '==', 'Suspendida'));
        const suspendedUnsubscribe = onSnapshot(suspendedTasksQuery, (snapshot) => {
             setAllUserSuspendedTasks(snapshot.docs.map((doc) => doc.data() as CompletedTask));
        });

        const activityQuery = query(collection(db, 'daily_activity'), where('userId', '==', userId));
        const activityUnsubscribe = onSnapshot(activityQuery, (snapshot) => {
            setAllDailyActivity(snapshot.docs.map((doc) => doc.data() as DailyActivity));
        });

        const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
            setIdealTimes(snapshot.docs.map(doc => doc.data() as IdealTime));
        });

        return () => {
            tasksUnsubscribe();
            suspendedUnsubscribe();
            activityUnsubscribe();
            idealTimesUnsubscribe();
        };
    }, [userId, toast]);

    const filteredTasks = useMemo(() => {
        // 1. Filter by date range
        const range = getDateRange(timeFilter);
        const tasksInPeriod = range
            ? allUserTasks.filter(task => isWithinInterval(new Date(task.completionTimestamp), range))
            : allUserTasks;

        // 2. Filter by search query
        const tasksSearched = taskSearchQuery
            ? tasksInPeriod.filter(task => task.otId.toLowerCase().includes(taskSearchQuery.toLowerCase()))
            : tasksInPeriod;
        
        // 3. Sort the final list
        return tasksSearched.sort((a, b) => b.completionTimestamp - a.completionTimestamp);

    }, [allUserTasks, timeFilter, taskSearchQuery]);

    const totalPages = Math.ceil(filteredTasks.length / TASKS_PER_PAGE);
    const paginatedTasks = useMemo(() => {
        const startIndex = (currentPage - 1) * TASKS_PER_PAGE;
        return filteredTasks.slice(startIndex, startIndex + TASKS_PER_PAGE);
    }, [filteredTasks, currentPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [timeFilter, taskSearchQuery]);

    const idealTimesMap = useMemo(() => {
        const map = new Map<string, IdealTime>();
        idealTimes.forEach(it => map.set(it.id, it));
        return map;
    }, [idealTimes]);

    const filteredSuspendedTasks = useMemo(() => {
        const range = getDateRange(timeFilter);
        if (!range) return allUserSuspendedTasks;
        return allUserSuspendedTasks.filter(task => {
            if (!task.suspensionTimestamp) return false;
            return isWithinInterval(new Date(task.suspensionTimestamp), range);
        });
    }, [allUserSuspendedTasks, timeFilter]);

    const filteredActivity = useMemo(() => {
        const range = getDateRange(timeFilter);
        if (!range) return allDailyActivity;
        return allDailyActivity.filter(activity => {
            if (!activity.timestamp) return false;
            return isWithinInterval(new Date(activity.timestamp), range);
        });
    }, [allDailyActivity, timeFilter]);

    useEffect(() => {
        const foundUser = userDatabase.users.find(u => u.id === userId);
        setUser(foundUser);
        
        try {
            if (foundUser?.avatarUrl) {
                setAvatar(foundUser.avatarUrl);
            } else {
                const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
                if (storedAvatars) {
                    const avatars = JSON.parse(storedAvatars);
                    setAvatar(avatars[userId]);
                }
            }
        } catch (e) { console.error(e); }

        loadUser();
    }, [userId, loadUser]);

    const performanceMetrics = useMemo(() => {
        const range = getDateRange(timeFilter);
        const tasksInPeriod = range
            ? allUserTasks.filter(task => isWithinInterval(new Date(task.completionTimestamp), range))
            : allUserTasks;
        
        const totalProductiveSeconds =
            tasksInPeriod.reduce((acc, task) => acc + (task.actualTime || 0), 0) +
            filteredSuspendedTasks.reduce((acc, task) => acc + (task.elapsedTime || 0), 0);

        const validActivities = filteredActivity.filter(p => typeof p.duration === 'number' && p.duration > 0);
        
        const pauses = validActivities.filter(p => p.type === 'pause');
        const pausesSeconds = pauses.reduce((acc, p) => acc + (p.duration || 0), 0);
        const pausesByReason = pauses.reduce((acc, p) => {
            const reason = p.reason || 'Otro';
            acc[reason] = (acc[reason] || 0) + (p.duration || 0);
            return acc;
        }, {} as Record<string, number>);
    
        const lunchSeconds = validActivities.filter(p => p.type === 'lunch').reduce((acc, p) => acc + (p.duration || 0), 0);
    
        const workDaysInPeriod = new Set();
        [...tasksInPeriod, ...filteredSuspendedTasks, ...filteredActivity].forEach(item => {
            const timestamp = (item as CompletedTask).completionTimestamp || (item as any).suspensionTimestamp || item.timestamp;
            if (timestamp) {
                workDaysInPeriod.add(format(new Date(timestamp), 'yyyy-MM-dd'));
            }
        });
        
        const totalWorkSecondsTheoric = workDaysInPeriod.size * WORKDAY_HOURS * 3600;
        
        const totalAccountedTime = totalProductiveSeconds + pausesSeconds + lunchSeconds;
        const deadTimeSeconds = Math.max(0, totalWorkSecondsTheoric - totalAccountedTime);
    
        const allTasksForPerf = [...tasksInPeriod, ...filteredSuspendedTasks];
        const performanceRatios = allTasksForPerf
            .map(t => (t.suggestedTime ? ((t.actualTime || t.elapsedTime || 0) / 3600) / t.suggestedTime : null))
            .filter((r): r is number => r !== null);
    
        const avgPerformanceRatio = performanceRatios.length > 0 ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length : 1;
        const avgPerformance = getPerformanceFromTimes(1, avgPerformanceRatio);
    
        return {
            operativeTimeHours: totalProductiveSeconds / 3600,
            extraTimeHours: 0,
            pausedTimeHours: pausesSeconds / 3600,
            pausesByReason,
            lunchTimeHours: lunchSeconds / 3600,
            deadTimeHours: deadTimeSeconds / 3600,
            totalTasks: tasksInPeriod.length,
            avgPerformance,
        };
    }, [allUserTasks, filteredSuspendedTasks, filteredActivity, timeFilter]);

    if (!user) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    const isAdminViewing = loggedInUser?.role === 'Administrador';
    
    const metricCards = [
        { icon: CheckCircle, label: "Tareas Completadas", value: performanceMetrics.totalTasks, iconColor: "text-primary" },
        { icon: Timer, label: "T. Operativo", value: formatHoursAndMinutes(performanceMetrics.operativeTimeHours), iconColor: "text-green-600",
          popoverContent: ( <div><p>Tiempo productivo total registrado en tareas.</p></div> )
        },
        { icon: Coffee, label: "T. en Pausa", value: formatHoursAndMinutes(performanceMetrics.pausedTimeHours), iconColor: "text-yellow-600",
          popoverContent: (
                <div>
                  <p className="font-semibold">Desglose Tiempo en Pausa:</p>
                  {Object.keys(performanceMetrics.pausesByReason).length > 0 ? (
                    <ul className="list-disc list-inside text-sm mt-1">
                        {Object.entries(performanceMetrics.pausesByReason).map(([reason, time]) => (
                            <li key={reason}>{reason}: {formatHoursAndMinutes(time / 3600)}</li>
                        ))}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground mt-1">No hay pausas registradas.</p>}
                </div>
            )
        },
        { icon: Utensils, label: "T. de Almuerzo", value: formatHoursAndMinutes(performanceMetrics.lunchTimeHours), iconColor: "text-indigo-500" },
        ...(isAdminViewing ? [{ icon: PlusCircle, label: "T. Extra", value: formatHoursAndMinutes(performanceMetrics.extraTimeHours), iconColor: "text-blue-600",
            popoverContent: ( <div><p>Tiempo productivo registrado fuera de la jornada laboral estándar.</p></div> )
        }] : []),
        { icon: Skull, label: "T. Muerto", value: formatHoursAndMinutes(performanceMetrics.deadTimeHours), iconColor: "text-red-600",
            popoverContent: ( <div><p>Tiempo dentro de la jornada no justificado por tareas, pausas o almuerzo.</p></div> )
        },
    ];

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex items-center gap-4">
                 <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-headline font-bold">Perfil de Usuario</h1>
                    <p className="text-muted-foreground">
                        Historial y datos de {user.name}.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-3 space-y-8">
                     <Card>
                        <CardHeader className="flex flex-col md:flex-row items-start gap-6 space-y-0">
                            <div className="relative group">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={avatar || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${(user.name || 'U').substring(0, 2).toUpperCase()}`} data-ai-hint="user avatar" />
                                    <AvatarFallback>{(user.name || 'U').substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                            </div>
                            <div className="w-full flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold">{user.name}</h2>
                                    <CardDescription>{user.role}</CardDescription>
                                </div>
                                {user.role === 'Operario' && (
                                    <Select value={timeFilter} onValueChange={(value) => startTransition(() => setTimeFilter(value as TimeFilter))}>
                                        <SelectTrigger className="w-full md:w-[180px]">
                                            <SelectValue placeholder="Filtrar período" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="today">Hoy</SelectItem>
                                            <SelectItem value="yesterday">Ayer</SelectItem>
                                            <SelectItem value="last7">Últimos 7 días</SelectItem>
                                            <SelectItem value="all">Todo el Historial</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>
                        </CardHeader>
                        {user.role === 'Operario' && (
                            <CardContent className="space-y-4">
                               { (isPending || isLoading) ? (
                                    <div className="flex justify-center items-center h-40">
                                        <Loader2 className="h-8 w-8 animate-spin" />
                                    </div>
                               ) : (
                                <>
                               <div className="p-4 bg-muted/50 rounded-lg text-center">
                                     <BarChart className="h-6 w-6 mx-auto text-primary mb-2" />
                                    <div className="text-2xl font-bold flex items-center justify-center gap-2">
                                        <Badge className={getPerformanceColor(performanceMetrics.avgPerformance)}>{performanceMetrics.avgPerformance}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground">Rendimiento Promedio</p>
                                </div>
                                <div className="flex flex-wrap gap-4 justify-center">
                                    {metricCards.map((metric) => {
                                        const Icon = metric.icon;
                                        const cardContent = (
                                            <div className="p-4 bg-muted/50 rounded-lg text-center h-full flex flex-col justify-center min-w-[160px] flex-1">
                                                <Icon className={`h-6 w-6 mx-auto mb-2 ${metric.iconColor}`} />
                                                <p className="text-2xl font-bold">{metric.value}</p>
                                                <p className="text-sm text-muted-foreground">{metric.label}</p>
                                            </div>
                                        );
                                        return metric.popoverContent ? (
                                            <Popover key={metric.label}>
                                                <PopoverTrigger className="text-left cursor-pointer flex-grow">{cardContent}</PopoverTrigger>
                                                <PopoverContent className="text-sm w-auto">{metric.popoverContent}</PopoverContent>
                                            </Popover>
                                        ) : (
                                            <div key={metric.label} className="flex-grow">{cardContent}</div>
                                        );
                                    })}
                                </div>
                                </>
                               )}
                            </CardContent>
                        )}
                    </Card>

                    {user.role === 'Operario' && (
                        <Card>
                            <CardHeader>
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                    <CardTitle>Historial de Tareas</CardTitle>
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            type="search"
                                            placeholder="Buscar por OT..."
                                            className="pl-8 sm:w-[250px]"
                                            value={taskSearchQuery}
                                            onChange={(e) => startTransition(() => setTaskSearchQuery(e.target.value))}
                                        />
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Fecha</TableHead>
                                            <TableHead>OT / Cliente / Equipo</TableHead>
                                            <TableHead>Tarea</TableHead>
                                            <TableHead>T. Real</TableHead>
                                            <TableHead className="hidden md:table-cell">T. Esperado</TableHead>
                                            <TableHead>Rendimiento</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow><TableCell colSpan={6} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                                        ) : paginatedTasks.length > 0 ? (
                                            paginatedTasks.map((task: CompletedTask) => {
                                                const performanceLabel = getPerformanceFromTimes(task.suggestedTime, task.actualTime / 3600);
                                                const idealTimeId = `${task.details.power}-${task.details.task}`;
                                                const currentIdealTime = idealTimesMap.get(idealTimeId)?.time;
                                                const isOutdated = typeof currentIdealTime === 'number' && currentIdealTime !== task.suggestedTime;

                                                return(
                                                <TableRow key={task.uniqueId}>
                                                    <TableCell>{format(new Date(task.completionTimestamp), "dd/MM/yy HH:mm", { locale: es })}</TableCell>
                                                    <TableCell>
                                                        <div className="font-mono font-medium">{task.otId}</div>
                                                        <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                                        <div className="text-xs text-muted-foreground">{task.details.type} {task.details.power}</div>
                                                    </TableCell>
                                                    <TableCell>{task.taskName}</TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <span>{formatHoursAndMinutes(task.actualTime / 3600)}</span>
                                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleShowHistory(task)}>
                                                                <History className="h-4 w-4 text-muted-foreground" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell">
                                                        <div className="flex items-center gap-1">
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
                                                        </div>
                                                    </TableCell>
                                                    <TableCell><Badge variant="default" className={getPerformanceColor(performanceLabel)}>{performanceLabel}</Badge></TableCell>
                                                </TableRow>
                                            )})
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-24 text-center">
                                                    No hay tareas completadas en este período.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                                </div>
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-end space-x-2 pt-4">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                        >
                                            Anterior
                                        </Button>
                                        <span className="text-sm text-muted-foreground">
                                            Página {currentPage} de {totalPages}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                            disabled={currentPage >= totalPages}
                                        >
                                            Siguiente
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                     {user.role !== 'Operario' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Actividad del Usuario</CardTitle>
                                <CardDescription>No hay historial de tareas productivas para este rol.</CardDescription>
                            </CardHeader>
                             <CardContent>
                                <div className="text-center py-12 text-muted-foreground">
                                    <p>Los perfiles de {user.role} no registran tiempos de tareas.</p>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

             <Dialog open={isHistoryDetailOpen} onOpenChange={setIsHistoryDetailOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Desglose de Tiempo: {selectedTaskForHistory?.taskName}</DialogTitle>
                        {selectedTaskForHistory && (
                             <DialogDescription>
                                OT: {selectedTaskForHistory.otId} | Tiempo Total: {formatHoursAndMinutes((selectedTaskForHistory.actualTime || 0) / 3600)}
                            </DialogDescription>
                        )}
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto pr-4">
                        {isHistoryLoading ? (
                            <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                        ) : taskHistoryDetails.length > 0 ? (
                            <div className="space-y-2">
                                {taskHistoryDetails.map((detail, index) => (
                                    <div key={index} className="flex justify-between text-sm p-2 rounded-md bg-muted/50">
                                        <div className="font-mono">
                                            {format(new Date(detail.startTime), "dd/MM HH:mm", { locale: es })} - {format(new Date(detail.endTime), "HH:mm", { locale: es })}
                                        </div>
                                        <div className="font-semibold">
                                            ({formatHoursAndMinutes(detail.duration / 3600)})
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                             <div className="text-center text-muted-foreground py-10">
                                 <p className="font-semibold">No hay desglose de sesiones disponible.</p>
                                 <p className="text-xs mt-1">Esta es una tarea histórica registrada antes de la implementación del seguimiento detallado.</p>
                             </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

        </div>
    );
}
