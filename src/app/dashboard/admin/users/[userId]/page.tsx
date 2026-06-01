
// src/app/dashboard/admin/users/[userId]/page.tsx
'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo, useTransition, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, UserRoundCheck, Coffee, Skull, Utensils, Loader2, Info, History, Search, Filter, Calendar as CalendarIcon, UserRoundMinus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatHoursAndMinutes } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { startOfToday, format, startOfDay, endOfDay, startOfMonth, setDate, lastDayOfMonth } from 'date-fns';
import { getTaskHistoryDetails, getAggregatedActivityForUser, onUserMetadataChange, getTaskIdealTime } from '@/lib/firestore';
import { onSnapshot, query, collection, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { es } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import type { IdealTime, CompletedTask, AggregatedActivity, TaskHistoryDetail } from '@/lib/types';
import Link from 'next/link';

const AVATAR_STORAGE_KEY = 'user_avatars_data';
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

const DateRangePicker = ({ dateRange, onDateRangeChange, className }: { dateRange: DateRange | undefined, onDateRangeChange: (range: DateRange | undefined) => void, className?: string }) => (
    <Popover>
        <PopoverTrigger asChild>
            <Button
                variant={"outline"}
                className={cn("w-full sm:w-[260px] justify-start text-left font-normal bg-white", className)}
            >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                    dateRange.to ? (
                    <>
                        {format(dateRange.from, "dd LLL", { locale: es })} - {format(dateRange.to, "dd LLL, y", { locale: es })}
                    </>
                    ) : (
                    format(dateRange.from, "dd LLL, y", { locale: es })
                    )
                ) : (
                    <span>Rango Personalizado</span>
                )}
            </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
            <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange}
                onSelect={onDateRangeChange}
                numberOfMonths={2}
                locale={es}
            />
        </PopoverContent>
    </Popover>
);

function UserProfileContent() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const userId = params.userId as string;
    const { toast } = useToast();
    const { user: loggedInUser, loadUser } = useTabSession();
    
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [allUserTasks, setAllUserTasks] = useState<(CompletedTask)[]>([]); 
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [avatar, setAvatar] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    const [taskSearchQuery, setTaskSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isHistoryDetailOpen, setIsHistoryDetailOpen] = useState(false);
    const [selectedTaskForHistory, setSelectedTaskForHistory] = useState<CompletedTask | null>(null);
    const [taskHistoryDetails, setTaskHistoryDetails] = useState<TaskHistoryDetail[]>([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [performanceMetrics, setPerformanceMetrics] = useState<AggregatedActivity | null>(null);
    const [resolvedIdealTimes, setResolvedIdealTimes] = useState<Record<string, { time: number | null, isV2: boolean }>>({});

    useEffect(() => {
        if (allUserTasks.length === 0) return;

        let active = true;
        const fetchIdealTimes = async () => {
            const tempMap: Record<string, { time: number | null, isV2: boolean }> = {};
            for (const task of allUserTasks) {
                if (task.otId === 'TAREA-INTERNA') continue;
                
                const key = task.uniqueId;
                const ot = task.details;
                const taskId = task.details.task;
                if (ot && taskId) {
                    const res = await getTaskIdealTime(ot as any, taskId);
                    tempMap[key] = { time: res.time, isV2: res.isV2 };
                }
            }
            if (active) {
                setResolvedIdealTimes(tempMap);
            }
        };

        fetchIdealTimes();

        return () => {
            active = false;
        };
    }, [allUserTasks]);

    const [reportDateRange, setReportDateRange] = useState<DateRange | undefined>(undefined);
    const [selectedPeriod, setSelectedPeriod] = useState<string>('month_to_date');

    const handlePeriodChange = (periodId: string) => {
        setSelectedPeriod(periodId);
        const today = new Date();
        const start = startOfMonth(today);
        let from = start;
        let to = today;

        switch (periodId) {
            case 'week_1':
                from = startOfMonth(today);
                to = endOfDay(setDate(new Date(start), 7));
                break;
            case 'week_2':
                from = startOfDay(setDate(new Date(start), 8));
                to = endOfDay(setDate(new Date(start), 14));
                break;
            case 'week_3':
                from = startOfDay(setDate(new Date(start), 15));
                to = endOfDay(setDate(new Date(start), 21));
                break;
            case 'week_4':
                from = startOfDay(setDate(new Date(start), 22));
                to = endOfDay(lastDayOfMonth(today));
                break;
            case 'month_to_date':
            default:
                from = startOfMonth(today);
                to = today;
                break;
        }
        setReportDateRange({ from, to });
    };

    const handleShowHistory = async (task: CompletedTask) => {
        setSelectedTaskForHistory(task);
        setIsHistoryDetailOpen(true);
        setIsHistoryLoading(true);
        try {
            const details = await getTaskHistoryDetails(task.uniqueId);
            setTaskHistoryDetails(details);
        } catch (error) {
            console.error("Error fetching task history details:", error);
            toast({ title: "Error", description: "No se pudo cargar el desglose de la tarea.", variant: "destructive" });
        } finally {
            setIsHistoryLoading(false);
        }
    };

    useEffect(() => {
        if (!userId) {
            setIsLoading(false);
            return;
        }
    
        const tasksQuery = query(
            collection(db, 'tasks'), 
            where('userId', '==', userId), 
        );
        const tasksUnsubscribe = onSnapshot(tasksQuery, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as CompletedTask);
            setAllUserTasks(tasks);
        }, (error) => {
            console.error('Failed to listen to user tasks:', error);
            toast({ title: "Error de Base de Datos", description: "No se pudo cargar el historial de tareas.", variant: "destructive" });
        });
        
        const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
            setIdealTimes(snapshot.docs.map(doc => doc.data() as IdealTime));
        });

        // Parse URL parameters for time filters
        const periodParam = searchParams.get('period');
        const fromParam = searchParams.get('from');
        const toParam = searchParams.get('to');

        if (periodParam) {
            handlePeriodChange(periodParam);
        } else if (fromParam && !isNaN(parseInt(fromParam))) {
            const fromDate = new Date(parseInt(fromParam));
            const toDate = (toParam && !isNaN(parseInt(toParam))) ? new Date(parseInt(toParam)) : fromDate;
            setReportDateRange({ from: fromDate, to: toDate });
            setSelectedPeriod('');
        } else {
            handlePeriodChange('month_to_date');
        }

        return () => {
            tasksUnsubscribe();
            idealTimesUnsubscribe();
        };
    }, [userId, toast, searchParams]);
    
    useEffect(() => {
        if (userId && reportDateRange?.from) {
            setIsLoading(true);
            const from = startOfDay(reportDateRange.from);
            const to = endOfDay(reportDateRange.to || reportDateRange.from);

            startTransition(async () => {
                const metrics = await getAggregatedActivityForUser(userId, { from, to });
                setPerformanceMetrics(metrics);
                setIsLoading(false);
            });
        }
    }, [reportDateRange, userId]);

    const filteredTasks = useMemo(() => {
        if (!reportDateRange?.from) return [];
        
        const from = startOfDay(reportDateRange.from);
        const to = endOfDay(reportDateRange.to || reportDateRange.from);
        
        const tasksInPeriod = allUserTasks.filter(task => {
            if (task.status !== 'Finalizada' || task.completionStatus === 'Transferida') return false;
            return task.completionTimestamp && task.completionTimestamp >= from.getTime() && task.completionTimestamp <= to.getTime();
        });

        const tasksSearched = taskSearchQuery
            ? tasksInPeriod.filter(task => task.otId.toLowerCase().includes(taskSearchQuery.toLowerCase()))
            : tasksInPeriod;
        
        return tasksSearched.sort((a, b) => b.completionTimestamp - a.completionTimestamp);

    }, [allUserTasks, reportDateRange, taskSearchQuery]);


    const totalPages = Math.ceil(filteredTasks.length / TASKS_PER_PAGE);
    const paginatedTasks = useMemo(() => {
        const startIndex = (currentPage - 1) * TASKS_PER_PAGE;
        return filteredTasks.slice(startIndex, startIndex + TASKS_PER_PAGE);
    }, [filteredTasks, currentPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [reportDateRange, taskSearchQuery]);

    const idealTimesMap = useMemo(() => {
        const map = new Map<string, IdealTime>();
        idealTimes.forEach(it => map.set(it.id, it));
        return map;
    }, [idealTimes]);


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


    if (!user) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    const metricCards = performanceMetrics ? [
        { icon: CheckCircle, label: "Tareas Completadas", value: performanceMetrics.totalTasks, iconColor: "text-primary" },
        { icon: UserRoundCheck, label: "T. Producción", value: formatHoursAndMinutes(performanceMetrics.operativeTimeHours), iconColor: "text-green-600",
          popoverContent: ( <div><p>Tiempo dedicado exclusivamente a la reparación de OTs de clientes.</p></div> )
        },
        { icon: UserRoundMinus, label: "T. Interno", value: formatHoursAndMinutes(performanceMetrics.internalTimeHours), iconColor: "text-purple-600",
          popoverContent: ( <div><p>Tiempo dedicado a tareas de soporte (Limpieza, Mantenimiento, etc.).</p></div> )
        },
        { icon: Coffee, label: "T. en Pausa", value: formatHoursAndMinutes(performanceMetrics.pausedTimeHours), iconColor: "text-yellow-600",
          popoverContent: (
                <div>
                  <p className="font-semibold">Desglose Tiempo en Pausa:</p>
                  {Object.entries(performanceMetrics.pausesByReason).length > 0 ? (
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
        { icon: Skull, label: "T. Muerto", value: formatHoursAndMinutes(performanceMetrics.deadTimeHours), iconColor: "text-red-600",
            popoverContent: ( <div><p>Tiempo dentro de la jornada no justificado por tareas, pausas o almuerzo.</p></div> )
        },
    ] : [];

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
                            <div className="w-full flex flex-col sm:flex-row justify-between items-start gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold">{user.name}</h2>
                                    <CardDescription>{user.role}</CardDescription>
                                </div>
                                {user.role === 'Operario' && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Select value={selectedPeriod} onValueChange={handlePeriodChange}>
                                            <SelectTrigger className="w-[180px] bg-white">
                                                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                                                <SelectValue placeholder="Período" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="month_to_date">Mes en Curso</SelectItem>
                                                <SelectItem value="week_1">Semana 1 (01-07)</SelectItem>
                                                <SelectItem value="week_2">Semana 2 (08-14)</SelectItem>
                                                <SelectItem value="week_3">Semana 3 (15-21)</SelectItem>
                                                <SelectItem value="week_4">Semana 4/Cierre (22+)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <DateRangePicker 
                                            dateRange={reportDateRange} 
                                            onDateRangeChange={(range) => {
                                                setReportDateRange(range);
                                                setSelectedPeriod('');
                                            }} 
                                        />
                                    </div>
                                )}
                            </div>
                        </CardHeader>
                        {user.role === 'Operario' && (
                            <CardContent className="space-y-4">
                               { (isPending || isLoading || !performanceMetrics) ? (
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
                                    <p className="text-sm text-muted-foreground">Rendimiento Promedio (Producción)</p>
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
                                                const isInternal = task.otId === 'TAREA-INTERNA';
                                                const resolvedInfo = resolvedIdealTimes[task.uniqueId];
                                                const currentIdealTime = resolvedInfo ? resolvedInfo.time : null;
                                                const originalSuggestedTime = task.originalSuggestedTime ?? task.suggestedTime ?? null;
                                                
                                                const suggestedToDisplay = currentIdealTime ?? originalSuggestedTime;
                                                const performanceLabel = getPerformanceFromTimes(suggestedToDisplay, task.actualTime / 3600);
                                                
                                                const isOutdated = currentIdealTime !== null && currentIdealTime !== originalSuggestedTime;

                                                return(
                                                <TableRow key={task.uniqueId}>
                                                    <TableCell>{format(new Date(task.completionTimestamp), "dd/MM/yy HH:mm", { locale: es })}</TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-medium">{task.otId}</span>
                                                            {isInternal && <Badge className="bg-purple-500 text-white hover:bg-purple-600 text-[10px] h-5 px-1.5 uppercase font-bold">Interno</Badge>}
                                                        </div>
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
                                                        {isInternal ? (
                                                            <span className="text-muted-foreground text-xs">—</span>
                                                        ) : (
                                                            <div className="flex items-center gap-1">
                                                                {formatHoursAndMinutes(suggestedToDisplay)}
                                                                {isOutdated && (
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <button>
                                                                                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                                                                                </button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>
                                                                                    {originalSuggestedTime === null 
                                                                                        ? `Referencia establecida: ${formatHoursAndMinutes(currentIdealTime)}`
                                                                                        : `Tiempo ideal actualizado. Original: ${formatHoursAndMinutes(originalSuggestedTime)}`}
                                                                                </p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                )}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {isInternal ? (
                                                            <Badge variant="outline" className="border-purple-200 text-purple-700 bg-purple-50">Soporte</Badge>
                                                        ) : (
                                                            <Badge variant="default" className={getPerformanceColor(performanceLabel)}>{performanceLabel}</Badge>
                                                        )}
                                                    </TableCell>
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
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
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
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabled={currentPage === totalPages}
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

export default function UserProfilePage() {
    return (
        <Suspense fallback={<div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
            <UserProfileContent />
        </Suspense>
    );
}
