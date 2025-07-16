
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, Building, Briefcase, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';


// --- START: MOCK DATA ---

const users = [
    { id: 'admin01', name: 'Admin', role: 'Administrador' },
    ...Array.from({ length: 15 }, (_, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: `Operario ${i + 1}`,
        role: 'Operario',
    })),
];

const tasks = [
    { id: 'presupuesto', label: 'Presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'limpieza_armado_ensayos', label: 'Limpieza / Armado / Ensayos'},
    { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera'},
    { id: 'pintura', label: 'Pintura' },
    { id: 'barnizado', label: 'Barnizado' }
];

const ots = Array.from({ length: 50 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);
const hpOptions = [
    '0.5 HP', '0.75 HP', '1 HP', '1.5 HP', '2 HP', '3 HP', '4 HP', '5.5 HP', 
    '7.5 HP', '10 HP', '13.5 HP', '15 HP', '20 HP', '25 HP', '30 HP', '40 HP', 
    '50 HP', '60 HP', '75 HP', '100 HP', '125 HP'
];


// Function to generate random tasks for users
const generateUserTasks = () => {
    let allTasks: any[] = [];
    users.slice(1).forEach(user => { // All users except admin
        for (let i = 0; i < 20; i++) { // Increased to 20 tasks per user for a month's data
            const task = tasks[Math.floor(Math.random() * tasks.length)];
            const otNumber = ots[Math.floor(Math.random() * ots.length)];
            const hp = hpOptions[Math.floor(Math.random() * hpOptions.length)];
            const expectedTime = Math.random() * 8 + 1; // 1 to 9 hours (decimal)
            const performanceFactor = 0.7 + Math.random() * 0.8; // 0.7 to 1.5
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

// Simulate some live tasks for the "Plano en vivo"
const liveTasks = [
    { userId: 'user01', otNumber: 'OT-003', taskName: 'Bobinado', status: 'En curso', performance: 'Normal', startTime: '08:03', sector: 'Bobinado' },
    { userId: 'user04', otNumber: 'OT-005', taskName: 'Limpieza / Armado / Ensayos', status: 'En curso', performance: 'Eficiente', startTime: '08:15', sector: 'Mecánica' },
    { userId: 'user07', otNumber: 'OT-002', taskName: 'Pintura', status: 'Pausada', performance: 'Lento', startTime: '09:01', sector: 'Pintura' },
    { userId: 'user02', otNumber: 'OT-003', taskName: 'Barnizado', status: 'En curso', performance: 'Eficiente', startTime: '09:30', sector: 'Pintura' },
    { userId: 'user05', otNumber: 'OT-008', taskName: 'Cortado y Aislado', status: 'En curso', performance: 'Normal', startTime: '08:45', sector: 'Bobinado' },
    { userId: 'user11', otNumber: 'OT-015', taskName: 'Bobinado', status: 'En curso', performance: 'Normal', startTime: '08:12', sector: 'Bobinado' },
    { userId: 'user14', otNumber: 'OT-021', taskName: 'Limpieza / Armado / Ensayos', status: 'En curso', performance: 'Eficiente', startTime: '08:30', sector: 'Mecánica' },
    { userId: 'user09', otNumber: 'OT-018', taskName: 'Pintura', status: 'En curso', performance: 'Lento', startTime: '09:05', sector: 'Pintura' },

];

const workOrders = ots.map(otId => {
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
        totalExpectedTime: totalExpectedTime,
        totalRealTime: totalRealTime,
        performance,
        status: otTasks.every(t => t.status === 'Finalizada') ? 'Finalizada' : 'En Proceso',
        interventions
    };
}).filter(ot => ot !== null);


const idealTimesRaw = {
  '0.5 HP': { 'Presupuesto': '0.50h', 'Cortado y Aislado': '1.5h', 'Bobinado': '3.5h', 'Limpieza / Armado / Ensayos': '1.5h', 'Raspado y Armado Bornera': '0.58h', 'Pintura': '0.50h', 'Barnizado': '0.25h' },
  '0.75 HP': { 'Presupuesto': '0.50h', 'Cortado y Aislado': '1.5h', 'Bobinado': '3.5h', 'Limpieza / Armado / Ensayos': '1.5h', 'Raspado y Armado Bornera': '0.58h', 'Pintura': '0.50h', 'Barnizado': '0.25h' },
  '1 HP': { 'Presupuesto': '0.50h', 'Cortado y Aislado': '1.5h', 'Bobinado': '3.5h', 'Limpieza / Armado / Ensayos': '1.5h', 'Raspado y Armado Bornera': '0.58h', 'Pintura': '0.50h', 'Barnizado': '0.25h' },
  '1.5 HP': { 'Presupuesto': '0.50h', 'Cortado y Aislado': '1.5h', 'Bobinado': '4.0h', 'Limpieza / Armado / Ensayos': '1.5h', 'Raspado y Armado Bornera': '0.58h', 'Pintura': '0.50h', 'Barnizado': '0.25h' },
  '2 HP': { 'Presupuesto': '0.50h', 'Cortado y Aislado': '1.5h', 'Bobinado': '4.0h', 'Limpieza / Armado / Ensayos': '1.5h', 'Raspado y Armado Bornera': '0.58h', 'Pintura': '0.50h', 'Barnizado': '0.25h' },
  '3 HP': { 'Presupuesto': '0.67h', 'Cortado y Aislado': '2.0h', 'Bobinado': '4.5h', 'Limpieza / Armado / Ensayos': '2.0h', 'Raspado y Armado Bornera': '0.67h', 'Pintura': '0.58h', 'Barnizado': '0.33h' },
  '4 HP': { 'Presupuesto': '0.67h', 'Cortado y Aislado': '2.0h', 'Bobinado': '4.5h', 'Limpieza / Armado / Ensayos': '2.0h', 'Raspado y Armado Bornera': '0.67h', 'Pintura': '0.58h', 'Barnizado': '0.33h' },
  '5.5 HP': { 'Presupuesto': '1.00h', 'Cortado y Aislado': '2.0h', 'Bobinado': '4.5h', 'Limpieza / Armado / Ensayos': '2.0h', 'Raspado y Armado Bornera': '0.67h', 'Pintura': '0.67h', 'Barnizado': '0.33h' },
  '7.5 HP': { 'Presupuesto': '1.00h', 'Cortado y Aislado': '2.0h', 'Bobinado': '5.0h', 'Limpieza / Armado / Ensayos': '2.5h', 'Raspado y Armado Bornera': '0.75h', 'Pintura': '0.67h', 'Barnizado': '0.50h' },
  '10 HP': { 'Presupuesto': '1.00h', 'Cortado y Aislado': '2.5h', 'Bobinado': '5.0h', 'Limpieza / Armado / Ensayos': '2.5h', 'Raspado y Armado Bornera': '0.75h', 'Pintura': '0.67h', 'Barnizado': '0.50h' },
  '13.5 HP': { 'Presupuesto': '1.00h', 'Cortado y Aislado': '2.5h', 'Bobinado': '5.5h', 'Limpieza / Armado / Ensayos': '2.5h', 'Raspado y Armado Bornera': '0.75h', 'Pintura': '0.67h', 'Barnizado': '0.50h' },
  '15 HP': { 'Presupuesto': '1.5h', 'Cortado y Aislado': '3.0h', 'Bobinado': '6.5h', 'Limpieza / Armado / Ensayos': '3.0h', 'Raspado y Armado Bornera': '1.00h', 'Pintura': '1.00h', 'Barnizado': '0.50h' },
  '20 HP': { 'Presupuesto': '1.5h', 'Cortado y Aislado': '3.0h', 'Bobinado': '6.5h', 'Limpieza / Armado / Ensayos': '3.0h', 'Raspado y Armado Bornera': '1.00h', 'Pintura': '1.00h', 'Barnizado': '0.50h' },
  '25 HP': { 'Presupuesto': '1.5h', 'Cortado y Aislado': '3.5h', 'Bobinado': '9.0h', 'Limpieza / Armado / Ensayos': '3.5h', 'Raspado y Armado Bornera': '1.00h', 'Pintura': '1.00h', 'Barnizado': '0.67h' },
  '30 HP': { 'Presupuesto': '1.5h', 'Cortado y Aislado': '3.5h', 'Bobinado': '9.0h', 'Limpieza / Armado / Ensayos': '3.5h', 'Raspado y Armado Bornera': '1.00h', 'Pintura': '1.00h', 'Barnizado': '0.67h' },
  '40 HP': { 'Presupuesto': '2.5h', 'Cortado y Aislado': '4.5h', 'Bobinado': '10.0h', 'Limpieza / Armado / Ensayos': '4.5h', 'Raspado y Armado Bornera': '1.50h', 'Pintura': '1.50h', 'Barnizado': '0.67h' },
  '50 HP': { 'Presupuesto': '2.5h', 'Cortado y Aislado': '7.0h', 'Bobinado': '12.0h', 'Limpieza / Armado / Ensayos': '4.5h', 'Raspado y Armado Bornera': '1.50h', 'Pintura': '1.50h', 'Barnizado': '0.83h' },
  '60 HP': { 'Presupuesto': '2.5h', 'Cortado y Aislado': '7.0h', 'Bobinado': '12.0h', 'Limpieza / Armado / Ensayos': '5.0h', 'Raspado y Armado Bornera': '1.50h', 'Pintura': '1.50h', 'Barnizado': '0.83h' },
  '75 HP': { 'Presupuesto': '3.5h', 'Cortado y Aislado': '8.0h', 'Bobinado': '15.0h', 'Limpieza / Armado / Ensayos': '6.0h', 'Raspado y Armado Bornera': '2.50h', 'Pintura': '2.00h', 'Barnizado': '1.5h' },
  '100 HP': { 'Presupuesto': '3.5h', 'Cortado y Aislado': '10.0h', 'Bobinado': '18.0h', 'Limpieza / Armado / Ensayos': '8.0h', 'Raspado y Armado Bornera': '2.50h', 'Pintura': '2.00h', 'Barnizado': '1.5h' },
  '125 HP': { 'Presupuesto': '3.5h', 'Cortado y Aislado': '10.0h', 'Bobinado': '18.0h', 'Limpieza / Armado / Ensayos': '8.0h', 'Raspado y Armado Bornera': '2.50h', 'Pintura': '2.00h', 'Barnizado': '1.5h' },
};

const idealTimesData = Object.entries(idealTimesRaw).flatMap(([hp, tasks]) => 
    Object.entries(tasks).map(([task, time]) => ({
        hp,
        task,
        time
    }))
);

const idealTimesWithAverages = idealTimesData.map(idealTime => {
    const matchingTasks = completedTasks.filter(
        completed => completed.hp === idealTime.hp && completed.taskName === idealTime.task
    );
    
    if (matchingTasks.length === 0) {
        return { ...idealTime, averageTime: null };
    }

    const totalRealTime = matchingTasks.reduce((acc, task) => acc + task.realTime, 0);
    const averageTime = totalRealTime / matchingTasks.length;

    return { ...idealTime, averageTime: averageTime };
});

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

const getPerformanceFromTimes = (idealTimeStr: string, actualTime: number | null) => {
    if (actualTime === null) return 'N/A';
    const idealTime = parseFloat(idealTimeStr.replace('h', ''));
    if (isNaN(idealTime)) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
}

type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';


const LiveTaskCard = ({ task }: { task: typeof liveTasks[0] }) => {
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
    )
}

export default function AdminDashboardPage() {
    const [filter, setFilter] = useState<LiveViewFilter>('general');

    const renderLiveView = () => {
        switch (filter) {
            case 'sector':
                const tasksBySector: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.sector] = acc[task.sector] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.entries(tasksBySector).map(([sector, tasks]) => (
                            <div key={sector}>
                                <h3 className="text-lg font-semibold mb-3">{sector}</h3>
                                <div className="space-y-4">
                                    {tasks.map(task => <LiveTaskCard key={task.userId} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'ot':
                const tasksByOt: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.otNumber] = acc[task.otNumber] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="space-y-6">
                        {Object.entries(tasksByOt).map(([ot, tasks]) => (
                            <div key={ot}>
                                <h3 className="text-lg font-semibold mb-3 font-mono">{ot}</h3>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={task.userId} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'usuario':
                 const tasksByUser: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    const userName = users.find(u => u.id === task.userId)?.name || 'Desconocido';
                    (acc[userName] = acc[userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={task.userId} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'general':
            default:
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {liveTasks.map(task => <LiveTaskCard key={task.userId} task={task} />)}
                        <Card className="border-dashed flex items-center justify-center">
                            <div className="text-center text-muted-foreground">
                                <Users className="mx-auto h-8 w-8 mb-2" />
                                <p>{users.length - 1 - liveTasks.length} operarios inactivos o en tareas no registradas.</p>
                            </div>
                        </Card>
                    </div>
                );
        }
    };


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
                        <Select onValueChange={(value) => setFilter(value as LiveViewFilter)} defaultValue="general">
                            <SelectTrigger className="w-full md:w-[200px]">
                                <SelectValue placeholder="Filtrar vista..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="general"><Building className="inline h-4 w-4 mr-2"/>Vista General</SelectItem>
                                <SelectItem value="sector"><Briefcase className="inline h-4 w-4 mr-2"/>Por Sector</SelectItem>
                                <SelectItem value="ot"><Briefcase className="inline h-4 w-4 mr-2"/>Por OT</SelectItem>
                                <SelectItem value="usuario"><User className="inline h-4 w-4 mr-2"/>Por Usuario</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    {renderLiveView()}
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
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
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
                                                    <TableCell>{formatHoursAndMinutes(task.realTime)}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.expectedTime)}</TableCell>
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
                    <CardDescription>Modificar los tiempos de trabajo sugeridos y comparar con promedios reales.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Potencia (HP)</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Tiempo Sugerido</TableHead>
                                <TableHead>Promedio Real</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                           {idealTimesWithAverages.map((item, index) => {
                               const avgPerformance = getPerformanceFromTimes(item.time, item.averageTime);
                               return (
                                <TableRow key={index}>
                                   <TableCell>{item.hp}</TableCell>
                                   <TableCell>{item.task}</TableCell>
                                   <TableCell><Input className="max-w-[100px]" defaultValue={item.time} /></TableCell>
                                   <TableCell>
                                        {item.averageTime !== null ? (
                                             <div className="flex items-center gap-2">
                                                <span>{formatHoursAndMinutes(item.averageTime)}</span>
                                                <Badge variant="default" className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                             </div>
                                        ) : (
                                            <span className="text-muted-foreground">N/A</span>
                                        )}
                                   </TableCell>
                                   <TableCell className="text-right">
                                       <Button variant="ghost" size="sm"><Edit className="h-4 w-4 mr-2" />Guardar</Button>
                                   </TableCell>
                               </TableRow>
                           );
                        })}
                        </TableBody>
                    </Table>
                     <Button className="mt-4">Agregar Nuevo Tiempo</Button>
                </CardContent>
            </Card>

        </div>
    );
}
