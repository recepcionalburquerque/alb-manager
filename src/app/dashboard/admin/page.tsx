
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, Building, Briefcase, User, FileUp, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';


// --- START: MOCK DATA ---
const operatorNames = [
    'PAEZ ALBERTO', 'PAEZ GABRIEL', 'OSCARI LUIS', 'PEDERNERA WALTER', 'SANCHEZ GONZALO',
    'CORONEL DANIEL', 'NUÑEZ VICTOR', 'FIGUEROA EMMANUEL', 'LEGUIZAMON GONZALO', 'GRAMAJO MATIAS',
    'PEDERNERA MATIAS', 'ARROYO JONATHAN', 'PEDERNERA FERMIN', 'RODRIGUEZ LEANDRO', 'MIANA GABRIEL'
];

const users = [
    { id: 'admin01', name: 'Admin', role: 'Administrador' },
    ...operatorNames.map((name, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: name,
        role: 'Operario',
    })),
];

const ots = Array.from({ length: 50 }, (_, i) => `OT-${String(i + 1).padStart(3, '0')}`);


// Function to generate random tasks for users
const generateUserTasks = () => {
    let allTasks: any[] = [];
    users.slice(1).forEach(user => { // All users except admin
        for (let i = 0; i < 20; i++) { // Increased to 20 tasks per user for a month's data
            const task = availableTasks[Math.floor(Math.random() * availableTasks.length)];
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
const liveTasksData = [
    { userId: 'user01', otNumber: 'OT-003', clientName: "Aceitera General Deheza", taskName: 'Bobinado', status: 'En curso', performance: 'Normal', startTime: '08:03', sector: 'Bobinado' },
    { userId: 'user04', otNumber: 'OT-005', clientName: "Frigorífico Paladini", taskName: 'Armado / ensayos', status: 'En curso', performance: 'Eficiente', startTime: '08:15', sector: 'Mecánica' },
    { userId: 'user07', otNumber: 'OT-002', clientName: "Metalúrgica Acindar", taskName: 'Pintura', status: 'Pausada', performance: 'Lento', startTime: '09:01', sector: 'Pintura' },
    { userId: 'user02', otNumber: 'OT-003', clientName: "Aceitera General Deheza", taskName: 'Barnizado', status: 'En curso', performance: 'Eficiente', startTime: '09:30', sector: 'Pintura' },
    { userId: 'user05', otNumber: 'OT-008', clientName: "Molinos Río de la Plata", taskName: 'Cortado y Aislado', status: 'En curso', performance: 'Normal', startTime: '08:45', sector: 'Bobinado' },
    { userId: 'user11', otNumber: 'OT-015', clientName: "John Deere", taskName: 'Bobinado', status: 'En curso', performance: 'Normal', startTime: '08:12', sector: 'Bobinado' },
    { userId: 'user14', otNumber: 'OT-021', clientName: "Cargill", taskName: 'Armado / ensayos', status: 'En curso', performance: 'Eficiente', startTime: '08:30', sector: 'Mecánica' },
    { userId: 'user09', otNumber: 'OT-018', clientName: "Ledesma", taskName: 'Pintura', status: 'En curso', performance: 'Lento', startTime: '09:05', sector: 'Pintura' },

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


const idealTimesRaw: Record<string, Record<string, number>> = {
  '0.5 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '0.75 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '1 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '1.5 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 4.0, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '2 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 4.0, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '3 HP': { 'Desarmado y presupuesto': 0.67, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.58, 'Barnizado': 0.33 },
  '4 HP': { 'Desarmado y presupuesto': 0.67, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.58, 'Barnizado': 0.33 },
  '5.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.67, 'Barnizado': 0.33 },
  '7.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.0, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '10 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.5, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '13.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.5, 'Bobinado': 5.5, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '15 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.0, 'Bobinado': 6.5, 'Armado / ensayos': 3.0, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.5 },
  '20 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.0, 'Bobinado': 6.5, 'Armado / ensayos': 3.0, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.5 },
  '25 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.5, 'Bobinado': 9.0, 'Armado / ensayos': 3.5, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.67 },
  '30 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.5, 'Bobinado': 9.0, 'Armado / ensayos': 3.5, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.67 },
  '40 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 4.5, 'Bobinado': 10.0, 'Armado / ensayos': 4.5, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.67 },
  '50 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 7.0, 'Bobinado': 12.0, 'Armado / ensayos': 4.5, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.83 },
  '60 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 7.0, 'Bobinado': 12.0, 'Armado / ensayos': 5.0, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.83 },
  '75 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 8.0, 'Bobinado': 15.0, 'Armado / ensayos': 6.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
  '100 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 10.0, 'Bobinado': 18.0, 'Armado / ensayos': 8.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
  '125 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 10.0, 'Bobinado': 18.0, 'Armado / ensayos': 8.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
};

const idealTimesData = hpOptions.flatMap(hp => 
    availableTasks.map(task => {
        const time = idealTimesRaw[hp]?.[task.label] ?? null;
        return {
            hp,
            task: task.label,
            time
        };
    })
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

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
}

type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';

const enrichedLiveTasks = liveTasksData.map(task => ({
    ...task,
    userName: users.find(u => u.id === task.userId)?.name || 'Desconocido',
}));


const LiveTaskCard = ({ task }: { task: typeof enrichedLiveTasks[0] }) => {
    return (
        <Card key={task.userId} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${task.userId}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{task.userName.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{task.otNumber} - {task.clientName}</p>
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
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [liveSearchQuery, setLiveSearchQuery] = useState('');

    const filteredLiveTasks = enrichedLiveTasks.filter(task => {
        if (!liveSearchQuery) return true;
        const query = liveSearchQuery.toLowerCase();
        return (
            task.otNumber.toLowerCase().includes(query) ||
            task.userName.toLowerCase().includes(query) ||
            task.clientName.toLowerCase().includes(query)
        );
    });

    const renderLiveView = () => {
        const liveTasks = filteredLiveTasks;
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
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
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
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'usuario':
                 const tasksByUser: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.userName] = acc[task.userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'general':
            default:
                if (liveTasks.length === 0) {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No se encontraron tareas con el criterio de búsqueda.</p>
                        </div>
                    );
                }
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {liveTasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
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
                         <div className="flex flex-col sm:flex-row gap-2">
                             <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar OT, operario, cliente..."
                                    className="pl-8 sm:w-[300px]"
                                    value={liveSearchQuery}
                                    onChange={(e) => setLiveSearchQuery(e.target.value)}
                                />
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
                <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <CardTitle>Gestión de Tiempos Ideales</CardTitle>
                        <CardDescription>Modificar los tiempos de trabajo sugeridos y comparar con promedios reales.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar Tiempos</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Importar Tiempos Ideales desde Excel</DialogTitle>
                                    <DialogDescription>
                                        Suba un archivo .xlsx para cargar o actualizar los tiempos ideales en lote.
                                    </DialogDescription>
                                </DialogHeader>
                                <IdealTimeImporter onImport={() => {
                                    // In a real app, you would re-fetch or update the state.
                                    // For now, we just close the dialog.
                                    setImportDialogOpen(false);
                                }}/>
                            </DialogContent>
                        </Dialog>
                         <Button>Agregar Nuevo Tiempo</Button>
                    </div>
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
                                   <TableCell><Input className="max-w-[120px]" defaultValue={formatHoursAndMinutes(item.time)} /></TableCell>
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
                </CardContent>
            </Card>

        </div>
    );
}
