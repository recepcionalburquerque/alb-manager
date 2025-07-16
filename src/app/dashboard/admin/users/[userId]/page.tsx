
'use client';

import { useParams, notFound } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { initialUsers } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';


// --- START: MOCK DATA (Should be consistent with admin page) ---
const allUsers = initialUsers;
const ots = Array.from({ length: 50 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);


const generateUserTasks = () => {
    let allTasks: any[] = [];
    allUsers.filter(u => u.role === 'Operario').forEach(user => { 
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

    const user = allUsers.find(u => u.id === userId);
    
    const [userName, setUserName] = useState(user?.name || '');
    const [userImage, setUserImage] = useState<string | null>(`https://i.pravatar.cc/150?u=${userId}`);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');


    const userTasks = completedTasks.filter(t => t.userId === userId);

    if (!user) { // Simplified check as only operators have profile pages
        notFound();
    }
    
    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                setUserImage(e.target?.result as string);
            };
            reader.readAsDataURL(event.target.files[0]);
        }
    };
    
    const handleSaveChanges = () => {
        // Here you would typically save the data to a backend.
        // For this mock, we can just log it and show a toast.
        console.log("Saving changes:", { id: userId, name: userName, image: userImage });
        toast({
            title: "Cambios Guardados",
            description: `El perfil de ${userName} ha sido actualizado.`
        });
    }
    
     const handleUpdatePassword = () => {
        if (!newPassword || !confirmPassword) {
            toast({ title: "Error", description: "Por favor, complete ambos campos de contraseña.", variant: "destructive" });
            return;
        }
        if (newPassword !== confirmPassword) {
            toast({ title: "Error", description: "Las contraseñas no coinciden.", variant: "destructive" });
            return;
        }
        // In a real app, you would make an API call here.
        console.log("Updating password for", userId, "to", newPassword);
        toast({
            title: "Contraseña Actualizada",
            description: `La contraseña para ${user.name} ha sido actualizada con éxito.`
        });
        setNewPassword('');
        setConfirmPassword('');
    }

    const totalTasks = userTasks.length;
    const totalHours = userTasks.reduce((acc, task) => acc + task.realTime, 0);
    
    const performanceCounts = userTasks.reduce((acc, task) => {
        acc[task.performance] = (acc[task.performance] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const avgPerformance = Object.keys(performanceCounts).length > 0
        ? Object.keys(performanceCounts).reduce((a, b) => performanceCounts[a] > performanceCounts[b] ? a : b, 'Normal')
        : 'Normal';

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex items-center gap-4">
                 <Button variant="outline" size="icon" asChild>
                    <Link href="/dashboard/admin/users">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-headline font-bold">Perfil de Operario</h1>
                    <p className="text-muted-foreground">
                        Historial y estadísticas de rendimiento para {user.name}.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                     <Card>
                        <CardHeader className="flex flex-row items-start gap-6 space-y-0">
                             <div className="relative">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={userImage || `https://i.pravatar.cc/150?u=${user.id}`} data-ai-hint="user avatar" />
                                    <AvatarFallback>{(userName || 'U').substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <input 
                                    type="file" 
                                    ref={fileInputRef}
                                    onChange={handleImageChange}
                                    className="hidden"
                                    accept="image/*"
                                />
                                <Button 
                                    size="sm" 
                                    variant="outline" 
                                    className="absolute -bottom-2 -right-8"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <Upload className="h-4 w-4"/>
                                </Button>
                             </div>
                             <div className="w-full">
                                <Label htmlFor="user-name">Nombre Completo</Label>
                                <Input 
                                    id="user-name"
                                    value={userName}
                                    onChange={(e) => setUserName(e.target.value)}
                                    className="text-2xl font-bold h-auto p-0 border-0 shadow-none focus-visible:ring-0"
                                />
                                <CardDescription>{user.role}</CardDescription>
                            </div>
                        </CardHeader>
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
                    </Card>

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

                </div>

                <div className="lg:col-span-1 space-y-4">
                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center gap-2"><User/> Perfil</CardTitle>
                            <CardDescription>Gestionar los datos del operario.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Button className="w-full" onClick={handleSaveChanges}>Guardar Cambios</Button>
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
                                    placeholder="••••••••"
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
                             <Button className="w-full" onClick={handleUpdatePassword}>Actualizar Contraseña</Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
