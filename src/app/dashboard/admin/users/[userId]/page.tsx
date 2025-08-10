
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useRef, useMemo, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Pencil, Timer, Coffee, Skull, PlusCircle, Utensils, Trash2, AlertTriangle, Loader2, Info, Bell, History, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession, SESSIONS_KEY } from '@/hooks/use-tab-session';
import type { CompletedTask } from '../../../tasks/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subDays, startOfToday, isWithinInterval, format, startOfDay, endOfDay, startOfYesterday, endOfYesterday } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { DailyActivity, IdealTime, TaskHistoryDetail } from '@/lib/firestore';
import { onSnapshot, query, collection, where, getDocs, limit, orderBy, startAfter, endBefore, limitToLast, DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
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
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user: loggedInUser, loadUser } = useTabSession();
    
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [userTasks, setUserTasks] = useState<CompletedTask[]>([]);
    const [allUserSuspendedTasks, setAllUserSuspendedTasks] = useState<CompletedTask[]>([]);
    const [allDailyActivity, setAllDailyActivity] = useState<DailyActivity[]>([]);
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);

    const [avatar, setAvatar] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [timeFilter, setTimeFilter] = useState<TimeFilter>('last7');
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
    const [showAvatarActions, setShowAvatarActions] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    
    const [taskSearchQuery, setTaskSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageDocs, setPageDocs] = useState<(QueryDocumentSnapshot<DocumentData> | null)[]>([null]);
    const [totalTasks, setTotalTasks] = useState(0);

    const [isHistoryDetailOpen, setIsHistoryDetailOpen] = useState(false);
    const [selectedTaskForHistory, setSelectedTaskForHistory] = useState<CompletedTask | null>(null);
    const [taskHistoryDetails, setTaskHistoryDetails] = useState<TaskHistoryDetail[]>([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);

    const totalPages = Math.ceil(totalTasks / TASKS_PER_PAGE);

    const handleShowHistory = async (task: CompletedTask) => {
        setSelectedTaskForHistory(task);
        setIsHistoryDetailOpen(true);
        setIsHistoryLoading(true);
        try {
            // This logic now assumes a single continuous session for simplicity,
            // as requested, to avoid querying daily_activity.
            const session: TaskHistoryDetail = {
                type: 'session',
                duration: task.actualTime,
                endTime: task.completionTimestamp,
                startTime: task.completionTimestamp - (task.actualTime * 1000), // Approximate start time
            };
            setTaskHistoryDetails([session]);
        } catch (error) {
            console.error("Error generating task history details:", error);
            toast({ title: "Error", description: "No se pudo generar el detalle de la tarea.", variant: "destructive" });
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
    
        const range = getDateRange(timeFilter);
    
        let countQuery = query(
            collection(db, 'tasks'),
            where('userId', '==', userId),
            where('status', '==', 'Finalizada')
        );
        let baseQuery = query(
            collection(db, 'tasks'),
            where('userId', '==', userId),
            where('status', '==', 'Finalizada')
        );
    
        if (range) {
            const rangeFilter = where('completionTimestamp', '>=', range.start.getTime());
            const rangeFilterEnd = where('completionTimestamp', '<=', range.end.getTime());
            countQuery = query(countQuery, rangeFilter, rangeFilterEnd);
            baseQuery = query(baseQuery, rangeFilter, rangeFilterEnd);
        }

        if (taskSearchQuery) {
            const upperQuery = taskSearchQuery.toUpperCase();
            const searchQueryFilter = where('otId', '>=', upperQuery);
            const searchQueryFilterEnd = where('otId', '<=', upperQuery + '\uf8ff');
            countQuery = query(countQuery, searchQueryFilter, searchQueryFilterEnd);
            baseQuery = query(baseQuery, searchQueryFilter, searchQueryFilterEnd);
        }
    
        const countUnsubscribe = onSnapshot(countQuery, (snapshot) => {
            setTotalTasks(snapshot.size);
        });
        
        startTransition(() => {
            setIsLoading(true);
            let finalQuery = query(baseQuery, orderBy('completionTimestamp', 'desc'));

            if (currentPage > 1 && pageDocs[currentPage - 1]) {
                finalQuery = query(finalQuery, startAfter(pageDocs[currentPage - 1]));
            }
            
            finalQuery = query(finalQuery, limit(TASKS_PER_PAGE));

            const tasksUnsubscribe = onSnapshot(finalQuery, (snapshot) => {
                setUserTasks(snapshot.docs.map(doc => doc.data() as CompletedTask));
                if (snapshot.docs.length > 0) {
                    const newPageDocs = [...pageDocs];
                    newPageDocs[currentPage] = snapshot.docs[snapshot.docs.length - 1];
                    setPageDocs(newPageDocs);
                } else if (currentPage > 1) {
                    // It might be that we are on a page that is now empty
                }
                setIsLoading(false);
            }, (error) => {
                console.error('Failed to listen to user tasks:', error);
                toast({ title: "Error de Base de Datos", description: "Se requiere un índice. Por favor, contacte a soporte.", variant: "destructive" });
                setIsLoading(false);
            });

            return () => tasksUnsubscribe();
        });
        
        // Other data fetching remains the same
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
            suspendedUnsubscribe();
            activityUnsubscribe();
            idealTimesUnsubscribe();
            countUnsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, timeFilter, taskSearchQuery, currentPage]);

    useEffect(() => {
        // Reset pagination when filters change
        setCurrentPage(1);
        setPageDocs([null]);
    }, [timeFilter, taskSearchQuery]);


    const handleNotificationToggle = async (enabled: boolean) => {
        if (enabled && 'Notification' in window && Notification.permission !== 'granted') {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                toast({
                    title: "Permiso Denegado",
                    description: "No se podrán mostrar notificaciones. Puede cambiar esto en la configuración de su navegador.",
                    variant: "destructive",
                });
                return; 
            }
        }
    
        setNotificationsEnabled(enabled);
        try {
            const settings = JSON.parse(localStorage.getItem(NOTIFICATION_SETTINGS_KEY) || '{}');
            settings[userId] = enabled;
            localStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
            toast({
                title: `Notificaciones ${enabled ? 'Activadas' : 'Desactivadas'}`,
                description: `Los avisos en tiempo real han sido ${enabled ? 'habilitados' : 'deshabilitados'} para este usuario.`,
            });
            window.location.reload();
        } catch (e) {
            console.error("Failed to save notification settings:", e);
            toast({ title: "Error", description: "No se pudo guardar la configuración de notificaciones.", variant: "destructive" });
        }
    };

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

     const handleUpdateUser = () => {
        if (!user) return;
        let updated = false;

        const userIndex = userDatabase.users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            toast({ title: "Error", description: "No se pudo encontrar el usuario para actualizar.", variant: "destructive" });
            return;
        }

        const updatedUser = { ...userDatabase.users[userIndex] };

        if (newPassword || confirmPassword) {
            if (!newPassword || !confirmPassword) {
                toast({ title: "Error", description: "Por favor, complete ambos campos de contraseña para actualizarla.", variant: "destructive" });
                return;
            }
            if (newPassword !== confirmPassword) {
                toast({ title: "Error", description: "Las contraseñas no coinciden.", variant: "destructive" });
                return;
            }
            updatedUser.password = newPassword;
            updated = true;
        }
        
        const currentName = userDatabase.users[userIndex].name;
        if (user.name !== currentName) {
            updatedUser.name = user.name;
            updated = true;
        }
        
        if (updated) {
            userDatabase.users[userIndex] = updatedUser;

            try {
                const sessionsRaw = localStorage.getItem(SESSIONS_KEY);
                if (sessionsRaw) {
                    const sessions = JSON.parse(sessionsRaw);
                    Object.keys(sessions).forEach(tabId => {
                        if (sessions[tabId].id === userId) {
                            sessions[tabId].name = updatedUser.name;
                            if (updatedUser.password) {
                               sessions[tabId].password = updatedUser.password;
                            }
                        }
                    });
                    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
                    window.dispatchEvent(new StorageEvent('storage', { key: SESSIONS_KEY }));
                }
            } catch (e) { console.error(e); }


            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Perfil Actualizado</span>
                    </div>
                ),
                description: `Los datos de ${user.name} han sido actualizados con éxito.`
            });
            setNewPassword('');
            setConfirmPassword('');
        }
    }
    
    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result as string;
            setAvatar(dataUrl);
            try {
                const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
                const avatars = storedAvatars ? JSON.parse(storedAvatars) : {};
                avatars[userId] = dataUrl;
                localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatars));
                window.dispatchEvent(new StorageEvent('storage', { key: AVATAR_STORAGE_KEY }));
                toast({ 
                    title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Avatar actualizado</span>
                        </div>
                    ),
                    description: 'La foto de perfil ha sido cambiada.'
                });
            } catch (err) {
                console.error("Failed to save avatar", err);
                toast({ title: 'Error', description: 'No se pudo guardar la foto de perfil.', variant: 'destructive' });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveAvatar = () => {
        try {
            setAvatar(null);
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) {
                const avatars = JSON.parse(storedAvatars);
                delete avatars[userId];
                localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatars));
                window.dispatchEvent(new StorageEvent('storage', { key: AVATAR_STORAGE_KEY }));
            }
             toast({ 
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Avatar eliminado</span>
                    </div>
                ),
                description: 'Se ha restaurado la imagen por defecto.'
            });
        } catch (err) {
            console.error("Failed to remove avatar", err);
            toast({ title: 'Error', description: 'No se pudo eliminar la foto de perfil.', variant: 'destructive' });
        }
        setIsDeleteAlertOpen(false);
    };

    const performanceMetrics = useMemo(() => {
        const tasksInPeriod = userTasks.filter(t => {
            const range = getDateRange(timeFilter);
            if (!range) return true;
            return t.completionTimestamp && isWithinInterval(new Date(t.completionTimestamp), range);
        });
        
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
    }, [userTasks, filteredSuspendedTasks, filteredActivity, timeFilter]);

    if (!user) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    const canEditName = loggedInUser?.role === 'Administrador';
    const canEditAvatar = loggedInUser?.role === 'Administrador';
    const isAdminViewing = loggedInUser?.role === 'Administrador';
    const canToggleNotifications = user.role === 'Administrador' || user.role === 'Coordinador';
    
    const metricCards = [
        { icon: CheckCircle, label: "Tareas Completadas", value: totalTasks, iconColor: "text-primary" },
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
                <div className="lg:col-span-2 space-y-8">
                     <Card>
                        <CardHeader className="flex flex-col md:flex-row items-start gap-6 space-y-0">
                            <div 
                                className="relative group"
                                onMouseEnter={() => setShowAvatarActions(true)}
                                onMouseLeave={() => setShowAvatarActions(false)}
                                onClick={() => setShowAvatarActions(prev => !prev)}
                            >
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={avatar || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${(user.name || 'U').substring(0, 2).toUpperCase()}`} data-ai-hint="user avatar" />
                                    <AvatarFallback>{(user.name || 'U').substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                {canEditAvatar && (
                                    <>
                                        <div className={`absolute inset-0 bg-black/50 flex items-center justify-center rounded-full transition-opacity ${showAvatarActions ? 'opacity-100' : 'opacity-0 md:group-hover:opacity-100'}`}>
                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                className="p-2 text-white hover:bg-white/20 rounded-full"
                                                aria-label="Cambiar foto"
                                            >
                                                <Pencil className="h-5 w-5" />
                                            </button>
                                            {avatar && (
                                                <button
                                                    onClick={() => setIsDeleteAlertOpen(true)}
                                                    className="p-2 text-white hover:bg-white/20 rounded-full"
                                                    aria-label="Eliminar foto"
                                                >
                                                    <Trash2 className="h-5 w-5" />
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleAvatarChange}
                                            className="hidden"
                                            accept="image/png, image/jpeg"
                                        />
                                    </>
                                )}
                            </div>
                            <div className="w-full flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold">{user.name}</h2>
                                    <CardDescription>{user.role}</CardDescription>
                                </div>
                                {user.role === 'Operario' && (
                                    <Select value={timeFilter} onValueChange={(value) => setTimeFilter(value as TimeFilter)}>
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
                               { (isPending) ? (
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
                                            onChange={(e) => setTaskSearchQuery(e.target.value)}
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
                                        ) : userTasks.length > 0 ? (
                                            userTasks.map((task: CompletedTask) => {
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
                                            onClick={() => setCurrentPage(prev => prev + 1)}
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

                <div className="lg:col-span-1 space-y-4">
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><User /> Datos del Perfil</CardTitle>
                            <CardDescription>Gestionar los datos del usuario.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="grid gap-2">
                                <Label htmlFor="user-name">Nombre Completo</Label>
                                <Input 
                                    id="user-name" 
                                    type="text"
                                    value={user.name}
                                    onChange={(e) => setUser(prev => prev ? {...prev, name: e.target.value} : null)}
                                    disabled={!canEditName}
                                />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="user-email">Email</Label>
                                <Input 
                                    id="user-email" 
                                    type="email"
                                    disabled
                                    readOnly
                                    value={user.email}
                                />
                            </div>
                        </CardContent>
                    </Card>
                    {canToggleNotifications && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Bell/> Notificaciones</CardTitle>
                                <CardDescription>Controlar las alertas en tiempo real para este usuario.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center justify-between rounded-lg border p-3">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="notifications-switch">Notificaciones Activas</Label>
                                        <p className="text-xs text-muted-foreground">
                                            Recibir alertas de escritorio.
                                        </p>
                                    </div>
                                    <Switch
                                        id="notifications-switch"
                                        checked={notificationsEnabled}
                                        onCheckedChange={handleNotificationToggle}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center gap-2"><KeyRound/> Seguridad</CardTitle>
                            <CardDescription>Gestionar la contraseña del usuario.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="new-password">Nueva Contraseña</Label>
                                <Input 
                                    id="new-password" 
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Dejar en blanco para no cambiar"
                                />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
                                <Input 
                                    id="confirm-password" 
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                />
                            </div>
                        </CardContent>
                    </Card>
                    <Button className="w-full" onClick={handleUpdateUser}>Actualizar Perfil</Button>
                </div>
            </div>

            <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                           <AlertTriangle className="text-destructive"/> ¿Eliminar foto de perfil?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción es irreversible. Se quitará la foto de perfil actual y se restaurará el avatar por defecto con las iniciales del usuario.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRemoveAvatar} className="bg-destructive hover:bg-destructive/90">
                            Sí, eliminar foto
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

             <Dialog open={isHistoryDetailOpen} onOpenChange={setIsHistoryDetailOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Desglose de Tiempo: {selectedTaskForHistory?.taskName}</DialogTitle>
                        <DialogDescription>
                            OT: {selectedTaskForHistory?.otId} - {selectedTaskForHistory?.details.cliente} | Tiempo Total: {formatHoursAndMinutes((selectedTaskForHistory?.actualTime || 0) / 3600)}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto pr-4">
                        {isHistoryLoading ? (
                            <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                        ) : taskHistoryDetails.length > 0 ? (
                            <div className="space-y-4">
                                {taskHistoryDetails.map((detail, index) => (
                                    <div key={index} className="flex gap-4">
                                        <div className="flex flex-col items-center">
                                            <div className={cn("rounded-full h-8 w-8 flex items-center justify-center bg-primary text-primary-foreground")}>
                                                <Timer className="h-4 w-4" />
                                            </div>
                                            {index < taskHistoryDetails.length - 1 && <div className="w-px flex-grow bg-border my-1"></div>}
                                        </div>
                                        <div className="flex-1 pb-2">
                                            <div className="font-semibold">Sesión de Trabajo #{index + 1}</div>
                                            <p className="text-sm text-muted-foreground">
                                                {format(new Date(detail.startTime), "dd/MM/yy HH:mm", { locale: es })} - {format(new Date(detail.endTime), "HH:mm", { locale: es })}
                                            </p>
                                            <p className="text-sm font-semibold mt-1">Duración: {formatHoursAndMinutes(detail.duration / 3600)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center text-muted-foreground py-10">No se encontró un desglose de sesiones para esta tarea.</p>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

        </div>
    );
}
