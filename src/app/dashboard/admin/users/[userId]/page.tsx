
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Pencil, Timer, Coffee, Skull, Bone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession, SESSIONS_KEY } from '@/hooks/use-tab-session';
import type { CompletedTask } from '../../../tasks/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subDays, startOfToday, isWithinInterval } from 'date-fns';

const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const AVATAR_STORAGE_KEY = 'user_avatars_data';
const WORKDAY_HOURS = 9;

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

const DeadTimeIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="currentColor" 
        {...props}
    >
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9v-2h2v2zm0-4H9V8h2v4zm4 4h-2v-2h2v2zm0-4h-2V8h2v4z"/>
        <path d="M0 0h24v24H0z" fill="none"/>
        <path d="M12,4c-4.41,0-8,3.59-8,8s3.59,8,8,8s8-3.59,8-8S16.41,4,12,4z M13,17h-2v-2h2V17z M13,13h-2V8h2V13z" opacity="0.3"/>
        <path d="M19.07,4.93C17.58,3.44,15.4,2.5,13,2.18V2c0-0.55-0.45-1-1-1s-1,0.45-1,1v0.18C8.6,2.5,6.42,3.44,4.93,4.93 C3.44,6.42,2.5,8.6,2.18,11H2c-0.55,0-1,0.45-1,1s0.45,1,1,1h0.18c0.32,2.4,1.26,4.58,2.75,6.07c1.49,1.49,3.67,2.43,6.07,2.75V22 c0,0.55,0.45,1,1,1s1-0.45,1-1v-0.18c2.4-0.32,4.58-1.26,6.07-2.75c1.49-1.49,2.43-3.67,2.75-6.07H22c0.55,0,1-0.45,1-1 s-0.45-1-1-1h-0.18C21.5,8.6,20.56,6.42,19.07,4.93z M12,20c-4.41,0-8-3.59-8-8s3.59-8,8-8s8,3.59,8,8S16.41,20,12,20z"/>
        <path d="M13,12c0-0.55-0.45-1-1-1s-1,0.45-1,1v5h2V12z M11,8h2v2h-2V8z"/>
        <path d="M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10c5.52,0,10-4.48,10-10S17.52,2,12,2z M12,20c-4.41,0-8-3.59-8-8s3.59-8,8-8 s8,3.59,8,8S16.41,20,12,20z M13,12v5h-2v-5c0-0.55,0.45-1,1-1S13,11.45,13,12z M11,8h2v2h-2V8z" opacity="0.3"/>
        <path d="M4.93,19.07C6.42,20.56,8.6,21.5,11,21.82V22c0,0.55,0.45,1,1,1s1-0.45,1-1v-0.18c2.4-0.32,4.58-1.26,6.07-2.75 c1.49-1.49,2.43-3.67,2.75-6.07H22c0.55,0,1-0.45,1-1s-0.45-1-1-1h-0.18c-0.32-2.4-1.26-4.58-2.75-6.07 C17.58,3.44,15.4,2.5,13,2.18V2c0-0.55-0.45-1-1-1s-1,0.45-1,1v0.18C8.6,2.5,6.42,3.44,4.93,4.93C3.44,6.42,2.5,8.6,2.18,11H2 c-0.55,0-1,0.45-1,1s0.45,1,1,1h0.18c0.32,2.4,1.26,4.58,2.75,6.07z M12,4c4.41,0,8,3.59,8,8s-3.59,8-8,8s-8-3.59-8-8 S7.59,4,12,4z M11,12v5h2v-5c0-0.55-0.45-1-1-1S11,11.45,11,12z M11,8h2v2h-2V8z"/>
    </svg>
);


export default function UserProfilePage() {
    const params = useParams();
    const userId = params.userId as string;
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user: loggedInUser, loadUser } = useTabSession();
    
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [allUserTasks, setAllUserTasks] = useState<CompletedTask[]>([]);
    const [avatar, setAvatar] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');


    useEffect(() => {
        const foundUser = userDatabase.users.find(u => u.id === userId);
        setUser(foundUser);
        
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) {
                const avatars = JSON.parse(storedAvatars);
                setAvatar(avatars[userId]);
            }
            const storedTasks = localStorage.getItem(COMPLETED_TASKS_KEY);
            if(storedTasks) {
                const allTasks: CompletedTask[] = JSON.parse(storedTasks);
                setAllUserTasks(allTasks.filter(t => t.userId === userId));
            }
        } catch (e) { console.error(e); }
    }, [userId]);

    useEffect(() => {
      // Ensure the loggedInUser is loaded from the session
      loadUser();
    }, [loadUser]);


    const filteredUserTasks = useMemo(() => {
        const today = startOfToday();
        let startDate: Date;

        switch(timeFilter) {
            case 'today':
                startDate = today;
                break;
            case 'last7':
                startDate = subDays(today, 6);
                break;
            case 'last30':
                startDate = subDays(today, 29);
                break;
            case 'all':
            default:
                return allUserTasks;
        }

        return allUserTasks.filter(task => {
            if (!task.date) return false;
            const [day, month, year] = task.date.split('/').map(Number);
            const taskDate = new Date(year, month - 1, day);
            return isWithinInterval(taskDate, { start: startDate, end: new Date() });
        });

    }, [allUserTasks, timeFilter]);


    if (!user) {
        // Since this is a client component, returning null during the initial render
        // while waiting for useEffect to set the user is a common pattern.
        return null; 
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

    // Performance Calculations for Operators
    const { operativeTimeHours, pausedTimeHours, deadTimeHours, totalTasks, avgPerformance } = useMemo(() => {
        const operativeTime = filteredUserTasks.reduce((acc, task) => acc + (task.actualTime / 3600), 0);
        // TODO: Paused time needs to be implemented by tracking pauses. For now, it's 0.
        const pausedTime = 0; 
        
        const numDaysInFilter = () => {
            switch(timeFilter) {
                case 'today': return 1;
                case 'last7': return 7;
                case 'last30': return 30;
                case 'all': 
                default:
                    if (filteredUserTasks.length === 0) return 0;
                    const dates = filteredUserTasks.map(t => {
                         const [day, month, year] = t.date.split('/').map(Number);
                         return new Date(year, month - 1, day).toDateString();
                    });
                    return new Set(dates).size;
            }
        };
        
        const totalWorkHours = WORKDAY_HOURS * numDaysInFilter();
        const deadTime = Math.max(0, totalWorkHours - operativeTime - pausedTime);

        const tasksCount = filteredUserTasks.length;
        const performanceRatios = filteredUserTasks
            .map(t => (t.suggestedTime ? (t.actualTime / 3600) / t.suggestedTime : null))
            .filter((r): r is number => r !== null);
        
        const avgPerformanceRatio = performanceRatios.length > 0 ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length : 1;
        const perfLabel = getPerformanceFromTimes(1, avgPerformanceRatio);

        return {
            operativeTimeHours: operativeTime,
            pausedTimeHours: pausedTime,
            deadTimeHours: deadTime,
            totalTasks: tasksCount,
            avgPerformance: perfLabel,
        }
    }, [filteredUserTasks, timeFilter]);


    const isViewingOwnProfile = loggedInUser?.id === user.id;
    const canEditName = loggedInUser?.role === 'Administrador' || (isViewingOwnProfile && user.role === 'Operario');

    const backPath = useMemo(() => {
        if (!loggedInUser) return '#';
        if (loggedInUser.role === 'Administrador') return '/dashboard/admin/users';
        if (loggedInUser.role === 'Coordinador') return '/dashboard/overview';
        if (loggedInUser.role === 'Operario') return '/dashboard/tasks';
        return '#';
    }, [loggedInUser]);

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex items-center gap-4">
                 <Button variant="outline" size="icon" asChild>
                    <Link href={backPath}>
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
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
                            <div className="relative group">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={avatar || `https://i.pravatar.cc/150?u=${user.id}`} data-ai-hint="user avatar" />
                                    <AvatarFallback>{(user.name || 'U').substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Pencil className="h-6 w-6 text-white" />
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleAvatarChange}
                                    className="hidden"
                                    accept="image/png, image/jpeg"
                                />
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
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <CheckCircle className="h-6 w-6 mx-auto text-primary mb-2" />
                                        <p className="text-2xl font-bold">{totalTasks}</p>
                                        <p className="text-sm text-muted-foreground">Tareas Completadas</p>
                                    </div>
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <Timer className="h-6 w-6 mx-auto text-green-600 mb-2" />
                                        <p className="text-2xl font-bold">{formatHoursAndMinutes(operativeTimeHours)}</p>
                                        <p className="text-sm text-muted-foreground">T. Operativo</p>
                                    </div>
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <Coffee className="h-6 w-6 mx-auto text-yellow-600 mb-2" />
                                        <p className="text-2xl font-bold">{formatHoursAndMinutes(pausedTimeHours)}</p>
                                        <p className="text-sm text-muted-foreground">T. en Pausa</p>
                                    </div>
                                     <div className="p-4 bg-muted/50 rounded-lg">
                                        <DeadTimeIcon className="h-6 w-6 mx-auto mb-2 text-red-600" />
                                        <p className="text-2xl font-bold">{formatHoursAndMinutes(deadTimeHours)}</p>
                                        <p className="text-sm text-muted-foreground">T. Muerto</p>
                                    </div>
                                </div>
                                <div className="mt-4 p-4 bg-muted/50 rounded-lg text-center">
                                     <BarChart className="h-6 w-6 mx-auto text-primary mb-2" />
                                    <p className="text-2xl font-bold flex items-center justify-center gap-2">
                                        <Badge className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                    </p>
                                    <p className="text-sm text-muted-foreground">Rendimiento Promedio</p>
                                </div>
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
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Fecha</TableHead>
                                            <TableHead>OT Nº</TableHead>
                                            <TableHead>Tarea</TableHead>
                                            <TableHead>T. Real</TableHead>
                                            <TableHead>T. Esperado</TableHead>
                                            <TableHead>Rendimiento</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredUserTasks.length > 0 ? (
                                            filteredUserTasks.map((task: CompletedTask, index) => {
                                                const performanceLabel = getPerformanceFromTimes(task.suggestedTime, task.actualTime / 3600);
                                                return(
                                                <TableRow key={`${task.details.id}-${index}`}>
                                                    <TableCell>{task.date}</TableCell>
                                                    <TableCell className="font-mono">{task.details.id}</TableCell>
                                                    <TableCell>{task.taskName}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.actualTime / 3600)}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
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
        </div>
    );
}
