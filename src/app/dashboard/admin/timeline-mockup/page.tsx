// src/app/dashboard/admin/timeline-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Activity, Clock, Coffee, Utensils, AlertTriangle, Play, Pause, FileDown } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { userDatabase } from '@/lib/mock-data';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

// Mock data para la línea de tiempo - AHORA MÁS REALISTA
const mockTimelineData = [
    { type: 'productivo', start: '08:00', end: '10:30', duration: '2h 30min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
    { type: 'pausa', start: '10:30', end: '10:45', duration: '15min' },
    { type: 'productivo', start: '10:45', end: '12:30', duration: '1h 45min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
    { type: 'almuerzo', start: '12:30', end: '13:30', duration: '1h 0min' },
    { type: 'productivo', start: '13:30', end: '16:00', duration: '2h 30min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
    { type: 'suspension', time: '16:00', reason: 'Falta de material/repuesto', ot: 'OT-24001', task: 'Bobinado' }, // Hito
    { type: 'muerto', start: '16:00', end: '16:15', duration: '15min' },
    { type: 'productivo', start: '16:15', end: '18:00', duration: '1h 45min', ot: 'OT-24002', task: 'Mecanizado', cliente: 'Loma Negra' },
];

const totalDurationMinutes = 10 * 60; // 8:00 a 18:00

const timeToMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};

const getBlockStyle = (item: any) => {
    const startMinutes = timeToMinutes(item.start) - timeToMinutes('08:00');
    const endMinutes = timeToMinutes(item.end) - timeToMinutes('08:00');
    const width = ((endMinutes - startMinutes) / totalDurationMinutes) * 100;
    const left = (startMinutes / totalDurationMinutes) * 100;
    return { left: `${left}%`, width: `${width}%` };
};

const getMilestoneStyle = (item: any) => {
    const minutes = timeToMinutes(item.time) - timeToMinutes('08:00');
    const left = (minutes / totalDurationMinutes) * 100;
    return { left: `${left}%` };
};

const getBlockInfo = (item: any) => {
    switch(item.type) {
        case 'productivo': return { color: 'bg-blue-500', icon: Play, label: `Productivo: ${item.task}` };
        case 'pausa': return { color: 'bg-orange-500', icon: Pause, label: `Pausa` };
        case 'almuerzo': return { color: 'bg-gray-500', icon: Utensils, label: 'Almuerzo' };
        case 'muerto': return { color: 'bg-red-500', icon: Clock, label: 'Tiempo Muerto' };
        case 'suspension': return { color: 'text-purple-600', icon: AlertTriangle, label: `Suspendido: ${item.reason}` };
        default: return { color: 'bg-gray-300', icon: Clock, label: 'Desconocido' };
    }
}

export default function TimelineMockupPage() {
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [selectedOperator, setSelectedOperator] = useState<string>(operators[0].id);

    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
       <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-2"><Activity /> Simulación: Línea de Tiempo de Actividad</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una propuesta visual para una nueva herramienta de análisis. Permitiría a los coordinadores ver la jornada laboral completa de un operario de forma gráfica. Nada aquí es funcional.
            </p>
        </div>
        
        <Card className="w-full max-w-5xl">
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle>Filtros de Visualización</CardTitle>
                    <Button variant="outline" size="sm">
                        <FileDown className="mr-2 h-4 w-4" /> Exportar PDF
                    </Button>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <div className="grid gap-2">
                        <Label>Seleccionar Operario</Label>
                        <Select value={selectedOperator} onValueChange={setSelectedOperator}>
                            <SelectTrigger className="w-full sm:w-[250px]">
                                <SelectValue placeholder="Seleccione un operario" />
                            </SelectTrigger>
                            <SelectContent>
                                {operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="grid gap-2">
                        <Label>Seleccionar Rango</Label>
                        <Select defaultValue="today">
                            <SelectTrigger className="w-full sm:w-[200px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="today">Hoy</SelectItem>
                                <SelectItem value="yesterday">Ayer</SelectItem>
                                <SelectItem value="last7">Últimos 7 días</SelectItem>
                                <SelectItem value="month">Este mes</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {/* Timeline Bar */}
                    <div className="relative w-full h-12 bg-muted rounded-lg">
                        <TooltipProvider delayDuration={0}>
                            {/* Time Blocks */}
                            {mockTimelineData.filter(i => i.type !== 'suspension').map((item, index) => {
                                const style = getBlockStyle(item);
                                const info = getBlockInfo(item);
                                const Icon = info.icon;
                                return (
                                <Tooltip key={index}>
                                    <TooltipTrigger asChild>
                                        <div 
                                            className={cn("absolute h-full rounded-md transition-all duration-300 flex items-center justify-center text-white text-xs px-2 overflow-hidden", info.color)}
                                            style={style}
                                        >
                                           <Icon className="h-4 w-4 mr-1 shrink-0" />
                                           <span className="truncate">{info.label}</span>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <div className="text-sm space-y-1">
                                            <p className="font-bold">{info.label}</p>
                                            <p><strong>Hora:</strong> {item.start} - {item.end} ({item.duration})</p>
                                            {item.ot && <p><strong>OT:</strong> {item.ot} ({item.cliente})</p>}
                                        </div>
                                    </TooltipContent>
                                </Tooltip>
                                )
                            })}
                            {/* Milestone Markers */}
                             {mockTimelineData.filter(i => i.type === 'suspension').map((item, index) => {
                                const style = getMilestoneStyle(item);
                                const info = getBlockInfo(item);
                                const Icon = info.icon;
                                return (
                                <Tooltip key={`milestone-${index}`}>
                                    <TooltipTrigger asChild>
                                        <div 
                                            className="absolute -top-1 h-14 w-1 flex items-center justify-center"
                                            style={{...style, transform: 'translateX(-50%)'}}
                                        >
                                           <Icon className={cn("h-5 w-5 drop-shadow-lg", info.color)} />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <div className="text-sm space-y-1">
                                            <p className="font-bold">{info.label}</p>
                                            <p><strong>Hora:</strong> {item.time}</p>
                                            {item.ot && <p><strong>OT:</strong> {item.ot}</p>}
                                        </div>
                                    </TooltipContent>
                                </Tooltip>
                                )
                            })}
                        </TooltipProvider>
                    </div>
                    {/* Time Scale */}
                    <div className="flex justify-between text-xs text-muted-foreground">
                        <span>08:00</span>
                        <span>09:00</span>
                        <span>10:00</span>
                        <span>11:00</span>
                        <span>12:00</span>
                        <span>13:00</span>
                        <span>14:00</span>
                        <span>15:00</span>
                        <span>16:00</span>
                        <span>17:00</span>
                        <span>18:00</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
    );
}
