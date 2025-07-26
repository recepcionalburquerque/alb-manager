
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useRef, useMemo, useCallback, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Pencil, Timer, Coffee, Skull, PlusCircle, Utensils, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession, SESSIONS_KEY } from '@/hooks/use-tab-session';
import type { CompletedTask, CurrentTaskInfo } from '../../../tasks/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subDays, startOfToday, isWithinInterval, eachDayOfInterval, format, startOfDay, endOfDay } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { getCompletedTasksForUser, getSuspendedTasksForUser, getDailyActivityForUser, DailyActivity } from '@/lib/firestore';


const AVATAR_STORAGE_KEY = 'user_avatars_data';
const WORKDAY_HOURS = 9;

interface SuspendedTask extends CurrentTaskInfo {
    suspensionTimestamp: number;
}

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

type TimeFilter = 'all' | 'today' | 'last7' | 'last30';


export default function UserProfilePage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.userId as string;
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user: loggedInUser, loadUser } = useTabSession();
    
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [allUserTasks, setAllUserTasks] = useState<CompletedTask[]>([]);
    const [allSuspendedTasks, setAllSuspendedTasks] = useState<SuspendedTask[]>([]);
    const [allDailyActivity, setAllDailyActivity] = useState<DailyActivity[]>([]);
    const [avatar, setAvatar] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
    const [showAvatarActions, setShowAvatarActions] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();

    const timeFilterRange = useMemo(() => {
        const today = startOfToday();
        switch(timeFilter) {
            case 'today': return { start: today, end: endOfDay(new Date()) };
            case 'last7': return { start: subDays(today, 6), end: endOfDay(new Date()) };
            case 'last30': return { start: subDays(today, 29), end: endOfDay(new Date()) };
            case 'all':
            default: return null;
        }
    }, [timeFilter]);

    const loadData = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        try {
            const [completed, suspended] = await Promise.all([
                getCompletedTasksForUser(userId),
                getSuspendedTasksForUser(userId),
            ]);
            setAllUserTasks(completed);
            setAllSuspendedTasks(suspended as SuspendedTask[]);
        } catch (error) {
            console.error("Failed to load user data:", error);
            toast({ title: "Error", description: "No se pudieron cargar los datos del usuario.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [userId, toast]);
    
    useEffect(() => {
        loadData();
    }, [userId, loadData]);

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

     useEffect(() => {
        const fetchActivity = async () => {
            if (!userId || !timeFilterRange) {
                setAllDailyActivity([]);
                return;
            };
            const activity = await getDailyActivityForUser(userId, timeFilterRange.start, timeFilterRange.end);
            setAllDailyActivity(activity);
        };
        startTransition(() => {
            fetchActivity();
        });
    }, [userId, timeFilterRange]);


    const filteredUserTasks = useMemo(() => {
        if (!timeFilterRange) return allUserTasks;
        
        return allUserTasks.filter(task => {
            if (!task.completionTimestamp) return false;
            const taskDate = new Date(task.completionTimestamp);
            return isWithinInterval(taskDate, timeFilterRange);
        });
    }, [allUserTasks, timeFilterRange]);

    const filteredSuspendedTasks = useMemo(() => {
        if (!timeFilterRange) return allSuspendedTasks;

        return allSuspendedTasks.filter(task => 
            isWithinInterval(new Date(task.suspensionTimestamp), timeFilterRange)
        );

    }, [allSuspendedTasks, timeFilterRange]);


    if (!user) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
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
                title: "Perfil Actualizado",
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
                toast({ title: 'Avatar actualizado', description: 'La foto de perfil ha sido cambiada.' });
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
            toast({ title: 'Avatar eliminado', description: 'Se ha restaurado la imagen por defecto.' });
        } catch (err) {
            console.error("Failed to remove avatar", err);
            toast({ title: 'Error', description: 'No se pudo eliminar la foto de perfil.', variant: 'destructive' });
        }
        setIsDeleteAlertOpen(false);
    };


    const performanceMetrics = useMemo(() => {
        const dailyMetrics: Record<string, { operativeTime: number, extraTime: number, deadTime: number, pausedTime: number, lunchTime: number }> = {};
        const range = timeFilterRange ? eachDayOfInterval(timeFilterRange) : [];

        if(timeFilter === 'all' && (filteredUserTasks.length > 0 || filteredSuspendedTasks.length > 0)) {
            const firstDateCompleted = filteredUserTasks.length > 0 ? Math.min(...filteredUserTasks.map(t => t.startTime)) : Infinity;
            const firstDateSuspended = filteredSuspendedTasks.length > 0 ? Math.min(...filteredSuspendedTasks.map(t => t.suspensionTimestamp)) : Infinity;
            const firstDate = startOfDay(new Date(Math.min(firstDateCompleted, firstDateSuspended)));
            const lastDate = startOfDay(new Date());

            if (isFinite(firstDate.getTime()) && firstDate <= lastDate) {
              range.push(...eachDayOfInterval({start: firstDate, end: lastDate}));
            }
        }
        
        for (const day of range) {
            const dateKey = format(day, 'dd/MM/yyyy');
            const isoDateKey = format(day, 'yyyy-MM-dd');

            const tasksForDay = filteredUserTasks.filter(t => format(new Date(t.completionTimestamp), 'dd/MM/yyyy') === dateKey);
            const suspendedForDay = filteredSuspendedTasks.filter(t => format(new Date(t.suspensionTimestamp), 'dd/MM/yyyy') === dateKey);

            if (tasksForDay.length === 0 && suspendedForDay.length === 0) continue;

            const firstActivity = Math.min(
                ...(tasksForDay.length > 0 ? tasksForDay.map(t => t.startTime) : [Infinity]),
                ...(suspendedForDay.length > 0 ? suspendedForDay.map(t => t.startTime) : [Infinity])
            );

            const lastActivity = Math.max(
                ...(tasksForDay.length > 0 ? tasksForDay.map(t => t.completionTimestamp) : [-Infinity]),
                ...(suspendedForDay.length > 0 ? suspendedForDay.map(t => t.suspensionTimestamp) : [-Infinity])
            );

            if (!isFinite(firstActivity) || !isFinite(lastActivity)) continue;

            const jornadaRealSeconds = (lastActivity - firstActivity) / 1000;
            
            const userActivityForDay = allDailyActivity.filter(act => act.date === isoDateKey);
            const dailyPausesSeconds = userActivityForDay.filter(p => p.type === 'pause').reduce((acc, p) => acc + p.duration, 0);
            const dailyLunchSeconds = userActivityForDay.filter(p => p.type === 'lunch').reduce((acc, p) => acc + p.duration, 0);

            const operativeTimeSeconds = tasksForDay.reduce((acc, task) => acc + task.actualTime, 0)
                + suspendedForDay.reduce((acc, task) => acc + (task.elapsedTime || 0), 0);
            
            const tiempoEsperadoSeconds = Math.max(0, jornadaRealSeconds - dailyPausesSeconds - dailyLunchSeconds);
            const deadTimeSeconds = Math.max(0, tiempoEsperadoSeconds - operativeTimeSeconds);

            const extraTimeSeconds = Math.max(0, (operativeTimeSeconds / 3600) - WORKDAY_HOURS) * 3600;
            const normalOperativeTime = operativeTimeSeconds - extraTimeSeconds;
            
            dailyMetrics[dateKey] = {
                operativeTime: normalOperativeTime,
                extraTime: extraTimeSeconds,
                deadTime: deadTimeSeconds,
                pausedTime: dailyPausesSeconds,
                lunchTime: dailyLunchSeconds,
            };
        }

        const totals = Object.values(dailyMetrics).reduce((acc, day) => {
            acc.operativeTime += day.operativeTime;
            acc.extraTime += day.extraTime;
            acc.deadTime += day.deadTime;
            acc.pausedTime += day.pausedTime;
            acc.lunchTime += day.lunchTime;
            return acc;
        }, { operativeTime: 0, extraTime: 0, deadTime: 0, pausedTime: 0, lunchTime: 0 });

        const performanceRatios = filteredUserTasks
            .map(t => (t.suggestedTime ? (t.actualTime / 3600) / t.suggestedTime : null))
            .filter((r): r is number => r !== null);
        
        const avgPerformanceRatio = performanceRatios.length > 0 ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length : 1;
        const avgPerformance = getPerformanceFromTimes(1, avgPerformanceRatio);


        return {
            operativeTimeHours: totals.operativeTime / 3600,
            extraTimeHours: totals.extraTime / 3600,
            pausedTimeHours: totals.pausedTime / 3600,
            lunchTimeHours: totals.lunchTime / 3600,
            deadTimeHours: totals.deadTime / 3600,
            totalTasks: filteredUserTasks.length,
            avgPerformance,
        }

    }, [filteredUserTasks, filteredSuspendedTasks, timeFilterRange, timeFilter, allDailyActivity]);
    

    const canEditName = loggedInUser?.role === 'Administrador';
    const canEditAvatar = loggedInUser?.role === 'Administrador';
    const isAdminViewing = loggedInUser?.role === 'Administrador';
    
    const metricCards = [
        {
            icon: CheckCircle,
            label: "Tareas Completadas",
            value: performanceMetrics.totalTasks,
            iconColor: "text-primary",
        },
        {
            icon: Timer,
            label: "T. Operativo",
            value: formatHoursAndMinutes(performanceMetrics.operativeTimeHours),
            iconColor: "text-green-600",
        },
        ...(isAdminViewing ? [{
            icon: PlusCircle,
            label: "T. Extra",
            value: formatHoursAndMinutes(performanceMetrics.extraTimeHours),
            iconColor: "text-blue-600",
        }] : []),
        {
            icon: Utensils,
            label: "T. de Almuerzo",
            value: formatHoursAndMinutes(performanceMetrics.lunchTimeHours),
            iconColor: "text-orange-600",
        },
        {
            icon: Coffee,
            label: "T. en Pausa",
            value: formatHoursAndMinutes(performanceMetrics.pausedTimeHours),
            iconColor: "text-yellow-600",
        },
        {
            icon: Skull,
            label: "T. Muerto",
            value: formatHoursAndMinutes(performanceMetrics.deadTimeHours),
            iconColor: "text-red-600",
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
                                            <SelectItem value="all">Todo el Historial</SelectItem>
                                            <SelectItem value="today">Hoy</SelectItem>
                                            <SelectItem value="last7">Últimos 7 días</SelectItem>
                                            <SelectItem value="last30">Últimos 30 días</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>
                        </CardHeader>
                        {user.role === 'Operario' && (
                            <CardContent className="space-y-4">
                               { (isLoading || isPending) ? (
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
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                     {metricCards.slice(0, 3).map((metric) => {
                                        const Icon = metric.icon;
                                        return (
                                            <div key={metric.label} className="p-4 bg-muted/50 rounded-lg text-center">
                                                <Icon className={`h-6 w-6 mx-auto mb-2 ${metric.iconColor}`} />
                                                <p className="text-2xl font-bold">{metric.value}</p>
                                                <p className="text-sm text-muted-foreground">{metric.label}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                                 <div className="flex justify-center">
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {metricCards.slice(3).map((metric) => {
                                            const Icon = metric.icon;
                                            return (
                                                <div key={metric.label} className="p-4 bg-muted/50 rounded-lg text-center w-[180px]">
                                                    <Icon className={`h-6 w-6 mx-auto mb-2 ${metric.iconColor}`} />
                                                    <p className="text-2xl font-bold">{metric.value}</p>
                                                    <p className="text-sm text-muted-foreground">{metric.label}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                                </>
                               )}
                            </CardContent>
                        )}
                    </Card>

                    {user.role === 'Operario' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Historial de Tareas</CardTitle>
                                <CardDescription>Lista detallada de las tareas completadas por el operario en el período seleccionado.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Fecha</TableHead>
                                            <TableHead>OT Nº</TableHead>
                                            <TableHead>Tarea</TableHead>
                                            <TableHead>T. Real</TableHead>
                                            <TableHead className="hidden md:table-cell">T. Esperado</TableHead>
                                            <TableHead>Rendimiento</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(isLoading || isPending) ? (
                                            <TableRow><TableCell colSpan={6} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin" /></TableCell></TableRow>
                                        ) : filteredUserTasks.length > 0 ? (
                                            filteredUserTasks.map((task: CompletedTask, index) => {
                                                const performanceLabel = getPerformanceFromTimes(task.suggestedTime, task.actualTime / 3600);
                                                return(
                                                <TableRow key={`${task.details.id}-${index}`}>
                                                    <TableCell>{task.date}</TableCell>
                                                    <TableCell className="font-mono">{task.details.id}</TableCell>
                                                    <TableCell>{task.taskName}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.actualTime / 3600)}</TableCell>
                                                    <TableCell className="hidden md:table-cell">{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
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

        </div>
    );
}
