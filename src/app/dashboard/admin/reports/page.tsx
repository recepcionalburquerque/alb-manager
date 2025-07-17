
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowUp, ArrowDown, TrendingUp, TrendingDown, Star, Trophy, Clock, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { formatHoursAndMinutes } from '@/lib/utils';

// --- MOCK DATA (re-using some logic from admin page for consistency) ---
const operatorNames = [
    'PAEZ ALBERTO', 'PAEZ GABRIEL', 'OSCARI LUIS', 'PEDERNERA WALTER', 'SANCHEZ GONZALO',
    'CORONEL DANIEL', 'NUÑEZ VICTOR', 'FIGUEROA EMMANUEL', 'LEGUIZAMON GONZALO', 'GRAMAJO MATIAS',
    'PEDERNERA MATIAS', 'ARROYO JONATHAN', 'PEDERNERA FERMIN', 'RODRIGUEZ LEANDRO', 'MIANA GABRIEL'
];

const users = operatorNames.map((name, i) => ({
    id: `user${String(i + 1).padStart(2, '0')}`,
    name: name,
    role: 'Operario',
}));

const AVATAR_STORAGE_KEY = 'user_avatars_data';

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const summaryData = {
    period: "01/07/2024 - 31/07/2024",
    overallPerformance: "Normal",
    performanceChange: 5, // percentage
    totalOts: 50,
    completedOts: 42,
    mostEfficient: { name: "SANCHEZ GONZALO", efficiency: 82 }, // percentage below expected time
    leastEfficient: { name: "NUÑEZ VICTOR", efficiency: 125 }, // percentage above expected time
    topOt: { id: "OT-005", performance: "Eficiente", realTime: 25.5, expectedTime: 29.0 },
    slowestOt: { id: "OT-002", performance: "Lento", realTime: 40.0, expectedTime: 31.0 },
};

// Generate more realistic task data with dates for filtering
const generateOperatorTasks = () => {
    let tasks: any[] = [];
    users.forEach(user => {
        const taskCount = Math.floor(Math.random() * 15 + 10);
        for(let i=0; i<taskCount; i++) {
            const date = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000); // within last 30 days
            tasks.push({
                userId: user.id,
                date: date,
                hours: Math.random() * 8 + 1, // hours in decimal
                performance: ['Eficiente', 'Normal', 'Lento'][Math.floor(Math.random() * 3)],
            })
        }
    });
    return tasks;
}

const allTasks = generateOperatorTasks();


const calculateOperatorPerformance = (tasks: any[]) => {
    const performanceByOperator = users.map(user => {
        const userTasks = tasks.filter(t => t.userId === user.id);
        if (userTasks.length === 0) {
            return {
                ...user,
                tasksCompleted: 0,
                avgPerformance: 'N/A',
                totalHours: 0,
            };
        }

        const totalHours = userTasks.reduce((acc, task) => acc + task.hours, 0);
        const performanceCounts = userTasks.reduce((acc, task) => {
            acc[task.performance] = (acc[task.performance] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const avgPerformance = Object.keys(performanceCounts).length > 0
            ? Object.keys(performanceCounts).reduce((a, b) => performanceCounts[a] > performanceCounts[b] ? a : b)
            : 'N/A';

        return {
            ...user,
            tasksCompleted: userTasks.length,
            avgPerformance,
            totalHours: totalHours
        }
    });
    return performanceByOperator;
};


// --- END MOCK DATA ---

export default function ReportsPage() {
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: lastMonth, to: today });
    const [performanceFilter, setPerformanceFilter] = useState<string>('all');

    useEffect(() => {
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) {
                setAvatars(JSON.parse(storedAvatars));
            }
        } catch (e) { console.error(e); }
    }, []);

    const filteredTasks = allTasks.filter(task => {
        const taskDate = task.date;
        if (!dateRange?.from || !dateRange?.to) return true;
        return taskDate >= dateRange.from && taskDate <= dateRange.to;
    });
    
    const operatorPerformance = calculateOperatorPerformance(filteredTasks).filter(op => {
        if (performanceFilter === 'all') return true;
        return op.avgPerformance === performanceFilter;
    });

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Informe Mensual de Rendimiento</h1>
                <p className="text-muted-foreground">
                    Resumen de la actividad y eficiencia de la planta para el período seleccionado.
                </p>
            </div>

            {/* KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Rendimiento General</CardTitle>
                        <Badge variant="default" className={getPerformanceColor(summaryData.overallPerformance)}>{summaryData.overallPerformance}</Badge>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {summaryData.performanceChange > 0 ? <ArrowUp className="text-green-500 inline" /> : <ArrowDown className="text-red-500 inline" />}
                            {summaryData.performanceChange}%
                        </div>
                        <p className="text-xs text-muted-foreground">
                            vs. el mes anterior
                        </p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">OTs Completadas</CardTitle>
                        <Trophy className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryData.completedOts} / {summaryData.totalOts}</div>
                        <p className="text-xs text-muted-foreground">
                           {((summaryData.completedOts/summaryData.totalOts)*100).toFixed(0)}% de OTs finalizadas
                        </p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Top Rendimiento</CardTitle>
                        <Star className="h-4 w-4 text-yellow-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryData.mostEfficient.name}</div>
                        <p className="text-xs text-muted-foreground">
                           Más eficiente del mes
                        </p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">A Mejorar</CardTitle>
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryData.leastEfficient.name}</div>
                        <p className="text-xs text-muted-foreground">
                            Con mayor tiempo promedio por tarea
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Operator Performance Table */}
            <Card>
                <CardHeader>
                    <div className='flex flex-col md:flex-row md:justify-between md:items-center gap-4'>
                        <div>
                            <CardTitle>Rendimiento por Operario</CardTitle>
                            <CardDescription>Resumen individual de tareas completadas y eficiencia.</CardDescription>
                        </div>
                         <div className="flex items-center gap-2">
                            <Select value={performanceFilter} onValueChange={setPerformanceFilter}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Filtrar por rendimiento" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="Eficiente">Eficiente</SelectItem>
                                    <SelectItem value="Normal">Normal</SelectItem>
                                    <SelectItem value="Lento">Lento</SelectItem>
                                </SelectContent>
                            </Select>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className="w-[280px] justify-start text-left font-normal"
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {dateRange?.from ? (
                                        dateRange.to ? (
                                        <>
                                            {format(dateRange.from, "LLL dd, y", { locale: es })} -{" "}
                                            {format(dateRange.to, "LLL dd, y", { locale: es })}
                                        </>
                                        ) : (
                                        format(dateRange.from, "LLL dd, y", { locale: es })
                                        )
                                    ) : (
                                        <span>Seleccione un rango de fechas</span>
                                    )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <Calendar
                                    initialFocus
                                    mode="range"
                                    defaultMonth={dateRange?.from}
                                    selected={dateRange}
                                    onSelect={setDateRange}
                                    numberOfMonths={2}
                                    locale={es}
                                    />
                                </PopoverContent>
                            </Popover>
                         </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Operario</TableHead>
                                <TableHead>Tareas Completadas</TableHead>
                                <TableHead>Horas Registradas</TableHead>
                                <TableHead>Rendimiento Promedio</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {operatorPerformance.map(op => (
                                <TableRow key={op.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8">
                                                <AvatarImage src={avatars[op.id] || `https://i.pravatar.cc/40?u=${op.id}`} data-ai-hint="user avatar" />
                                                <AvatarFallback>{op.name.substring(0, 2)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{op.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{op.tasksCompleted}</TableCell>
                                    <TableCell>{formatHoursAndMinutes(op.totalHours)}</TableCell>
                                    <TableCell>
                                        {op.avgPerformance !== 'N/A' ? (
                                            <Badge className={getPerformanceColor(op.avgPerformance)}>{op.avgPerformance}</Badge>
                                        ) : (
                                            <span className="text-muted-foreground">N/A</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* OT Highlights */}
             <Card>
                <CardHeader>
                    <CardTitle>Órdenes de Trabajo Destacadas</CardTitle>
                    <CardDescription>Las OTs con mejor y peor rendimiento del mes.</CardDescription>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                    <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                        <h4 className="font-semibold text-green-800 flex items-center gap-2"><TrendingUp />OT más eficiente: {summaryData.topOt.id}</h4>
                         <div className="flex items-center gap-4 text-sm mt-2">
                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(summaryData.topOt.realTime)} / {formatHoursAndMinutes(summaryData.topOt.expectedTime)}</span>
                            <Badge variant="default" className={getPerformanceColor(summaryData.topOt.performance)}>{summaryData.topOt.performance}</Badge>
                        </div>
                    </div>
                     <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                        <h4 className="font-semibold text-red-800 flex items-center gap-2"><TrendingDown />OT con mayor demora: {summaryData.slowestOt.id}</h4>
                        <div className="flex items-center gap-4 text-sm mt-2">
                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(summaryData.slowestOt.realTime)} / {formatHoursAndMinutes(summaryData.slowestOt.expectedTime)}</span>
                            <Badge variant="default" className={getPerformanceColor(summaryData.slowestOt.performance)}>{summaryData.slowestOt.performance}</Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

             <div className="text-center">
                <Button>Exportar Informe como PDF</Button>
            </div>

        </div>
    )
}
