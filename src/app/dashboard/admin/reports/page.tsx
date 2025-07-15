
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowUp, ArrowDown, TrendingUp, TrendingDown, Star, Trophy, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

// --- MOCK DATA (re-using some logic from admin page for consistency) ---

const users = Array.from({ length: 15 }, (_, i) => ({
    id: `user${String(i + 1).padStart(2, '0')}`,
    name: `Operario ${i + 1}`,
    role: 'Operario',
}));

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
    mostEfficient: { name: "Operario 4", efficiency: 82 }, // percentage below expected time
    leastEfficient: { name: "Operario 7", efficiency: 125 }, // percentage above expected time
    topOt: { id: "OT-005", performance: "Eficiente", realTime: 25.5, expectedTime: 29.0 },
    slowestOt: { id: "OT-002", performance: "Lento", realTime: 40.0, expectedTime: 31.0 },
};

const operatorPerformance = users.map(user => ({
    ...user,
    tasksCompleted: Math.floor(Math.random() * 15 + 10), // More tasks for a month
    avgPerformance: ['Eficiente', 'Normal', 'Lento'][Math.floor(Math.random() * 3)],
    totalHours: (Math.random() * 100 + 60).toFixed(1) // More hours for a month
}));

// --- END MOCK DATA ---

export default function ReportsPage() {
    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Informe Mensual de Rendimiento</h1>
                <p className="text-muted-foreground">
                    Resumen de la actividad y eficiencia de la planta para el período: {summaryData.period}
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
                    <CardTitle>Rendimiento por Operario</CardTitle>
                    <CardDescription>Resumen individual de tareas completadas y eficiencia.</CardDescription>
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
                                                <AvatarImage src={`https://i.pravatar.cc/40?u=${op.id}`} data-ai-hint="user avatar" />
                                                <AvatarFallback>{op.name.substring(0, 2)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{op.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{op.tasksCompleted}</TableCell>
                                    <TableCell>{op.totalHours} hs</TableCell>
                                    <TableCell>
                                        <Badge className={getPerformanceColor(op.avgPerformance)}>{op.avgPerformance}</Badge>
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
                            <span><Clock className="inline h-4 w-4 mr-1" />{summaryData.topOt.realTime}h / {summaryData.topOt.expectedTime}h</span>
                            <Badge variant="default" className={getPerformanceColor(summaryData.topOt.performance)}>{summaryData.topOt.performance}</Badge>
                        </div>
                    </div>
                     <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                        <h4 className="font-semibold text-red-800 flex items-center gap-2"><TrendingDown />OT con mayor demora: {summaryData.slowestOt.id}</h4>
                        <div className="flex items-center gap-4 text-sm mt-2">
                            <span><Clock className="inline h-4 w-4 mr-1" />{summaryData.slowestOt.realTime}h / {summaryData.slowestOt.expectedTime}h</span>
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
