
'use client';

import { useParams, notFound } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useTabSession, SESSIONS_KEY } from '@/hooks/use-tab-session';


// --- START: MOCK DATA (Should be consistent with admin page) ---
// In a real app, you would fetch this data based on userId
const ots = Array.from({ length: 50 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);
const AVATAR_STORAGE_KEY = 'user_avatars_data';


const generateUserTasks = () => {
    let allTasks: any[] = [];
    userDatabase.users.filter(u => u.role === 'Operario').forEach(user => { 
        for (let i = 0; i < 20; i++) {
            const task = availableTasks[Math.floor(Math.random() * availableTasks.length)];
            const otNumber = ots[Math.floor(Math.random() * ots.length)];
            const hp = hpOptions[Math.floor(Math.random() * hpOptions.length)];
            const expectedTime = Math.random() * 8 + 1;
            const performanceFactor = 0.7 + Math.random() * 0.8; 
            const realTime = expectedTime * performanceFactor;
            const ratio = realTime / expectedTime;
            let performance;
            if (ratio < 0.9) {
                performance = 'Eficiente';
            } else if (ratio <= 1.1) {
                performance = 'Normal';
            } else {
                performance = 'Lento';
            }
            
            allTasks.push({
                id: `${user.id}-task-${i}`,
                userId: user.id,
                userName: user.name,
                otNumber,
                hp: hp,
                taskName: task.label,
                expectedTime,
                realTime,
                performance,
                sector: task.label.includes('Bobinado') || task.label.includes('Cortado') ? 'Bobinado' : (task.label.includes('Armado') ? 'Mecánica' : 'Pintura'),
                status: 'Finalizada',
                date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-AR')
            });
        }
    });
    return allTasks;
};

const completedTasks = generateUserTasks();

// --- END: MOCK DATA ---

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

export default function UserProfilePage() {
    const params = useParams();
    const userId = params.userId as string;
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user: loggedInUser } = useTabSession();
    
    // In a real app, user state would be managed more globally (e.g., context, Zustand)
    const [user, setUser] = useState(() => userDatabase.users.find(u => u.id === userId));
    const [avatar, setAvatar] = useState<string | null>(null);

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    useEffect(() => {
        const foundUser = userDatabase.users.find(u => u.id === userId);
        setUser(foundUser);
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) {
                const avatars = JSON.parse(storedAvatars);
                setAvatar(avatars[userId]);
            }
        } catch (e) { console.error(e); }
    }, [userId]);


    const userTasks = completedTasks.filter(t => t.userId === userId);

    if (!user) {
        notFound();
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

        if (user.name !== updatedUser.name) {
            updatedUser.name = user.name;
            updated = true;
        }
        
        if (updated) {
            userDatabase.users[userIndex] = updatedUser;

            // Update active sessions if data changed
            try {
                const sessionsRaw = localStorage.getItem(SESSIONS_KEY);
                if (sessionsRaw) {
                    const sessions = JSON.parse(sessionsRaw);
                    Object.keys(sessions).forEach(tabId => {
                        if (sessions[tabId].id === userId) {
                            sessions[tabId].name = updatedUser.name;
                            sessions[tabId].password = updatedUser.password;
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

    const totalTasks = userTasks.length;
    const totalHours = userTasks.reduce((acc, task) => acc + task.realTime, 0);
    
    const performanceCounts = userTasks.reduce((acc, task) => {
        acc[task.performance] = (acc[task.performance] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const avgPerformance = Object.keys(performanceCounts).length > 0
        ? Object.keys(performanceCounts).reduce((a, b) => performanceCounts[a] > performanceCounts[b] ? a : b, 'Normal')
        : 'Normal';
        
    const isViewingOwnProfile = loggedInUser?.id === user.id;
    const canEditName = loggedInUser?.role === 'Administrador' || (isViewingOwnProfile && loggedInUser?.role !== 'Coordinador');

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex items-center gap-4">
                 <Button variant="outline" size="icon" asChild>
                    <Link href="/dashboard/admin/users">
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
                        <CardHeader className="flex flex-row items-start gap-6 space-y-0">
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
                             <div className="w-full">
                                <h2 className="text-2xl font-bold">{user.name}</h2>
                                <CardDescription>{user.role}</CardDescription>
                            </div>
                        </CardHeader>
                        {user.role === 'Operario' && (
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <CheckCircle className="h-6 w-6 mx-auto text-primary mb-2" />
                                        <p className="text-2xl font-bold">{totalTasks}</p>
                                        <p className="text-sm text-muted-foreground">Tareas Completadas</p>
                                    </div>
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <Clock className="h-6 w-6 mx-auto text-primary mb-2" />
                                        <p className="text-2xl font-bold">{formatHoursAndMinutes(totalHours)}</p>
                                        <p className="text-sm text-muted-foreground">Horas Registradas</p>
                                    </div>
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <BarChart className="h-6 w-6 mx-auto text-primary mb-2" />
                                        <p className="text-2xl font-bold flex items-center justify-center gap-2">
                                            <Badge className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                        </p>
                                        <p className="text-sm text-muted-foreground">Rendimiento Promedio</p>
                                    </div>
                                </div>
                            </CardContent>
                        )}
                    </Card>

                    {user.role === 'Operario' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Historial de Tareas</CardTitle>
                                <CardDescription>Lista detallada de todas las tareas completadas por el operario.</CardDescription>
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
                                        {userTasks.map(task => (
                                            <TableRow key={task.id}>
                                                <TableCell>{task.date}</TableCell>
                                                <TableCell className="font-mono">{task.otNumber}</TableCell>
                                                <TableCell>{task.taskName}</TableCell>
                                                <TableCell>{formatHoursAndMinutes(task.realTime)}</TableCell>
                                                <TableCell>{formatHoursAndMinutes(task.expectedTime)}</TableCell>
                                                <TableCell><Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge></TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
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

