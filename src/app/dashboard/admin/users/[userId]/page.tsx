'use client';

import { useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, BarChart, CheckCircle, Clock, KeyRound, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';


// --- START: MOCK DATA (Should be consistent with admin page) ---

const allUsers = [
    { id: 'admin01', name: 'Admin Principal', role: 'Administrador' },
    ...Array.from({ length: 15 }, (_, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: `Operario ${i + 1}`,
        role: 'Operario' as const,
    })),
];

const ots = Array.from({ length: 50 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);
const hpOptions = [
    '0.5 HP', '0.75 HP', '1 HP', '1.5 HP', '2 HP', '3 HP', '4 HP', '5.5 HP', 
    '7.5 HP', '10 HP', '13.5 HP', '15 HP', '20 HP', '25 HP', '30 HP', '40 HP', 
    '50 HP', '60 HP', '75 HP', '100 HP', '125 HP'
];

const generateUserTasks = () => {
    let allTasks: any[] = [];
    allUsers.slice(1).forEach(user => { 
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

    const user = allUsers.find(u => u.id === userId);
    const userTasks = completedTasks.filter(t => t.userId === userId);

    if (!user || user.role !== 'Operario') {
        notFound();
    }

    const totalTasks = userTasks.length;
    const totalHours = userTasks.reduce((acc, task) => acc + task.realTime, 0);
    
    const performanceCounts = userTasks.reduce((acc, task) => {
        acc[task.performance] = (acc[task.performance] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const avgPerformance = Object.keys(performanceCounts).reduce((a, b) => performanceCounts[a] > performanceCounts[b] ? a : b, 'Normal');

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
                        <CardHeader className="flex flex-row items-center gap-6 space-y-0">
                             <Avatar className="h-20 w-20">
                                <AvatarImage src={`https://i.pravatar.cc/150?u=${user.id}`} data-ai-hint="user avatar" />
                                <AvatarFallback>{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                             <div>
                                <CardTitle className="text-2xl">{user.name}</CardTitle>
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

                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center gap-2"><KeyRound/> Seguridad</CardTitle>
                            <CardDescription>Gestionar la contraseña del usuario.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="new-password">Nueva Contraseña</Label>
                                <Input id="new-password" type="password" />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
                                <Input id="confirm-password" type="password" />
                            </div>
                             <Button className="w-full">Actualizar Contraseña</Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
