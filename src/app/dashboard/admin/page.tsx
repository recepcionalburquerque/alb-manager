'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ChevronDown, User, Users, Clock, Edit } from 'lucide-react';
import { Input } from '@/components/ui/input';


// --- START: MOCK DATA ---

const users = [
    { id: 'admin01', name: 'Admin', role: 'Administrador' },
    { id: 'user01', name: 'Juan Perez', role: 'Operario' },
    { id: 'user02', name: 'Maria Garcia', role: 'Operario' },
    { id: 'user03', name: 'Carlos Lopez', role: 'Operario' },
    { id: 'user04', name: 'Ana Martinez', role: 'Operario' },
    { id: 'user05', name: 'Luis Rodriguez', role: 'Operario' },
    { id: 'user06', name: 'Elena Sanchez', role: 'Operario' },
    { id: 'user07', name: 'David Gomez', role: 'Operario' },
    { id: 'user08', name: 'Laura Fernandez', role: 'Operario' },
    { id: 'user09', name: 'Miguel Diaz', role: 'Operario' },
    { id: 'user10', name: 'Sofia Moreno', role: 'Operario' },
];

const tasks = [
    "Presupuesto", "Cortado y Aislado", "Bobinado", 
    "Limpieza / Armado / Ensayos", "Raspado y Armado Bornera", "Pintura", "Barnizado"
];

const ots = Array.from({ length: 20 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);

// Function to generate random tasks for users
const generateUserTasks = () => {
    let allTasks: any[] = [];
    users.slice(1).forEach(user => { // All users except admin
        for (let i = 0; i < 10; i++) {
            const taskName = tasks[Math.floor(Math.random() * tasks.length)];
            const otNumber = ots[Math.floor(Math.random() * ots.length)];
            const expectedTime = Math.round((Math.random() * 8 + 1) * 100) / 100; // 1 to 9 hours
            const performanceFactor = 0.7 + Math.random() * 0.8; // 0.7 to 1.5
            const realTime = Math.round(expectedTime * performanceFactor * 100) / 100;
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
                taskName,
                expectedTime,
                realTime,
                performance,
                sector: taskName.includes('Bobinado') || taskName.includes('Cortado') ? 'Bobinado' : (taskName.includes('Armado') ? 'Mecánica' : 'General'),
                status: 'Finalizada',
                date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-AR')
            });
        }
    });
    return allTasks;
};

const completedTasks = generateUserTasks();

// Simulate some live tasks for the "Plano en vivo"
const liveTasks = [
    { userId: 'user01', otNumber: 'OT-003', taskName: 'Bobinado', status: 'En curso', performance: 'Normal', startTime: '08:03', sector: 'Bobinado' },
    { userId: 'user04', otNumber: 'OT-005', taskName: 'Limpieza / Armado / Ensayos', status: 'En curso', performance: 'Eficiente', startTime: '08:15', sector: 'Mecánica' },
    { userId: 'user07', otNumber: 'OT-002', taskName: 'Pintura', status: 'Pausada', performance: 'Lento', startTime: '09:01', sector: 'Pintura' },
];

const workOrders = ots.slice(0, 10).map(otId => {
    const otTasks = completedTasks.filter(t => t.otNumber === otId);
    if (otTasks.length === 0) return null;

    const totalExpectedTime = otTasks.reduce((acc, t) => acc + t.expectedTime, 0);
    const totalRealTime = otTasks.reduce((acc, t) => acc + t.realTime, 0);
    const ratio = totalRealTime / totalExpectedTime;
    let performance;
    if (ratio < 0.9) {
        performance = 'Eficiente';
    } else if (ratio <= 1.1) {
        performance = 'Normal';
    } else {
        performance = 'Lento';
    }
    
    const interventions = [...new Set(otTasks.map(t => t.userName))];

    return {
        id: otId,
        tasks: otTasks,
        totalExpectedTime: totalExpectedTime.toFixed(2),
        totalRealTime: totalRealTime.toFixed(2),
        performance,
        status: otTasks.every(t => t.status === 'Finalizada') ? 'Finalizada' : 'En Proceso',
        interventions
    };
}).filter(ot => ot !== null);


const idealTimesData = [
    { hp: '10 HP', task: 'Bobinado', time: '6.0h' },
    { hp: '10 HP', task: 'Cortado y Aislado', time: '2.5h' },
    { hp: '25 HP', task: 'Pintura', time: '1.5h' },
    { hp: '50 HP', task: 'Limpieza / Armado / Ensayos', time: '6.0h' },
    { hp: '75 HP', task: 'Barnizado', time: '2.0h' },
];

// --- END: MOCK DATA ---


const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En curso': return "bg-blue-500 text-white";
        case 'Pausada': return "bg-orange-500 text-white";
        case 'Finalizada': return "bg-gray-700 text-white";
        default: return "bg-gray-400";
    }
};

export default function AdminDashboardPage() {
    const [filter, setFilter] = useState('general');

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            {/* Live Status Panel */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <CardTitle>Plano en Vivo de la Empresa</CardTitle>
                            <CardDescription>Estado actual de los operarios y tareas en curso.</CardDescription>
                        </div>
                        <Select onValueChange={setFilter} defaultValue="general">
                            <SelectTrigger className="w-full md:w-[200px]">
                                <SelectValue placeholder="Filtrar vista..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="general">Vista General</SelectItem>
                                <SelectItem value="sector">Por Sector</SelectItem>
                                <SelectItem value="ot">Por OT</SelectItem>
                                <SelectItem value="usuario">Por Usuario</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {liveTasks.map(task => {
                            const user = users.find(u => u.id === task.userId);
                            return (
                            <Card key={task.userId} className="flex flex-col justify-between">
                                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                                    <Avatar>
                                        <AvatarImage src={`https://i.pravatar.cc/40?u=${user?.id}`} data-ai-hint="user avatar" />
                                        <AvatarFallback>{user?.name.substring(0, 2)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold">{user?.name}</p>
                                        <p className="text-xs text-muted-foreground">{task.otNumber} - {task.sector}</p>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                     <p className="font-medium">{task.taskName}</p>
                                     <div className="flex items-center justify-between text-sm">
                                         <Badge variant="default" className={getStatusColor(task.status)}>{task.status}</Badge>
                                         <Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge>
                                     </div>
                                </CardContent>
                            </Card>
                        )})}
                         <Card className="border-dashed flex items-center justify-center">
                            <div className="text-center text-muted-foreground">
                                <Users className="mx-auto h-8 w-8 mb-2" />
                                <p>{users.length - 1 - liveTasks.length} operarios inactivos o en tareas no registradas.</p>
                            </div>
                        </Card>
                    </div>
                </CardContent>
            </Card>
            
            {/* Work Orders Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Resumen de Órdenes de Trabajo</CardTitle>
                    <CardDescription>Seguimiento del progreso y rendimiento general por OT.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Accordion type="single" collapsible className="w-full">
                        {workOrders.map(ot => ot && (
                            <AccordionItem value={ot.id} key={ot.id}>
                                <AccordionTrigger>
                                    <div className="flex items-center justify-between w-full pr-4">
                                        <div className="flex items-center gap-4">
                                            <span className="font-mono font-semibold">{ot.id}</span>
                                            <Badge variant="outline">{ot.status}</Badge>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{ot.totalRealTime}h / {ot.totalExpectedTime}h</span>
                                            <Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-4 bg-muted/50 rounded-md">
                                    <h4 className="font-semibold mb-2">Detalles de la OT:</h4>
                                    <div className='mb-4'>
                                        <p className='text-sm'><Users className="inline h-4 w-4 mr-1" /> <strong>Intervinieron:</strong> {ot.interventions.join(', ')}</p>
                                         <p className='text-sm'><Clock className="inline h-4 w-4 mr-1" /> <strong>Estado:</strong> {ot.status}</p>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Tarea</TableHead>
                                                <TableHead>Usuario</TableHead>
                                                <TableHead>T. Real</TableHead>
                                                <TableHead>T. Esperado</TableHead>
                                                <TableHead>Rendimiento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {ot.tasks.map(task => (
                                                <TableRow key={task.id}>
                                                    <TableCell>{task.taskName}</TableCell>
                                                    <TableCell>{task.userName}</TableCell>
                                                    <TableCell>{task.realTime.toFixed(2)}h</TableCell>
                                                    <TableCell>{task.expectedTime.toFixed(2)}h</TableCell>
                                                    <TableCell><Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge></TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                     </Accordion>
                </CardContent>
            </Card>

            {/* Ideal Times Table */}
             <Card>
                <CardHeader>
                    <CardTitle>Gestión de Tiempos Ideales</CardTitle>
                    <CardDescription>Modificar los tiempos de trabajo sugeridos para las tareas.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Potencia (HP)</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Tiempo Sugerido</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                           {idealTimesData.map((item, index) => (
                               <TableRow key={index}>
                                   <TableCell>{item.hp}</TableCell>
                                   <TableCell>{item.task}</TableCell>
                                   <TableCell><Input className="max-w-[100px]" defaultValue={item.time} /></TableCell>
                                   <TableCell className="text-right">
                                       <Button variant="ghost" size="sm"><Edit className="h-4 w-4 mr-2" />Guardar</Button>
                                   </TableCell>
                               </TableRow>
                           ))}
                        </TableBody>
                    </Table>
                     <Button className="mt-4">Agregar Nuevo Tiempo</Button>
                </CardContent>
            </Card>

        </div>
    );
}
