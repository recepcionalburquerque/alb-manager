// src/app/dashboard/admin/timeline-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Activity, FileDown, AlertTriangle, Utensils, ClockFading, AlarmClockOff } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { userDatabase } from '@/lib/mock-data';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

// Mock data for multiple days
const mockTimelineDataMultiDay = {
    '2024-08-21': [
        { type: 'productivo', start: '08:00', end: '10:30', duration: '2h 30min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
        { type: 'pausa', start: '10:30', end: '10:45', duration: '15min' },
        { type: 'productivo', start: '10:45', end: '12:30', duration: '1h 45min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
        { type: 'almuerzo', start: '12:30', end: '13:30', duration: '1h 0min' },
        { type: 'productivo', start: '13:30', end: '16:00', duration: '2h 30min', ot: 'OT-24001', task: 'Bobinado', cliente: 'Acindar' },
        { type: 'suspension', time: '16:00', reason: 'Falta de material/repuesto', ot: 'OT-24001', task: 'Bobinado' },
        { type: 'muerto', start: '16:00', end: '16:15', duration: '15min' },
        { type: 'productivo', start: '16:15', end: '18:00', duration: '1h 45min', ot: 'OT-24002', task: 'Mecanizado', cliente: 'Loma Negra' },
    ],
    '2024-08-22': [
        { type: 'productivo', start: '08:00', end: '12:30', duration: '4h 30min', ot: 'OT-24002', task: 'Mecanizado', cliente: 'Loma Negra' },
        { type: 'almuerzo', start: '12:30', end: '13:30', duration: '1h 0min' },
        { type: 'productivo', start: '13:30', end: '18:00', duration: '4h 30min', ot: 'OT-24003', task: 'Armado', cliente: 'Arcor' },
    ],
    '2024-08-20': [], // Day with no activity
};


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
        case 'productivo': return { style: 'border-blue-500 bg-blue-500/10 text-blue-800', icon: Activity, label: `Productivo: ${item.task}` };
        case 'pausa': return { style: 'border-orange-400 bg-orange-400/10 text-orange-800', icon: ClockFading, label: `Pausa` };
        case 'almuerzo': return { style: 'border-yellow-400 bg-yellow-400/10 text-yellow-800', icon: Utensils, label: 'Almuerzo' };
        case 'muerto': return { style: 'border-red-300 bg-red-300/10 text-red-800', icon: AlarmClockOff, label: 'Tiempo Muerto' };
        case 'suspension': return { style: 'text-purple-600', icon: AlertTriangle, label: `Suspendido: ${item.reason}` };
        default: return { style: 'border-gray-400 bg-gray-100/80 text-gray-800', icon: Activity, label: 'Desconocido' };
    }
}

const DateRangePicker = ({ date, onDateChange }: { date: DateRange | undefined, onDateChange: (range: DateRange | undefined) => void }) => {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    id="date"
                    variant={"outline"}
                    className={cn(
                        "w-full sm:w-[300px] justify-start text-left font-normal",
                        !date && "text-muted-foreground"
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                        date.to ? (
                            <>
                                {format(date.from, "LLL dd, y", { locale: es })} -{" "}
                                {format(date.to, "LLL dd, y", { locale: es })}
                            </>
                        ) : (
                            format(date.from, "LLL dd, y", { locale: es })
                        )
                    ) : (
                        <span>Seleccione un rango</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={date?.from}
                    selected={date}
                    onSelect={onDateChange}
                    numberOfMonths={2}
                    locale={es}
                />
            </PopoverContent>
        </Popover>
    )
}

const Timeline = ({ data }: { data: any[] }) => {
     if (!data || data.length === 0) {
        return <div className="text-center text-muted-foreground py-4">Sin actividad registrada para este día.</div>;
    }

    return (
        <div className="relative w-full h-12 flex items-center pt-4">
            {/* Background bar */}
            <div className="absolute top-1/2 -translate-y-1/2 w-full h-8 bg-muted rounded-lg"></div>

            <TooltipProvider delayDuration={0}>
                {/* Time Blocks */}
                {data.filter(i => i.type !== 'suspension').map((item, index) => {
                    const style = getBlockStyle(item);
                    const info = getBlockInfo(item);
                    const Icon = info.icon;
                    return (
                        <Tooltip key={index}>
                            <TooltipTrigger asChild>
                                <div 
                                    className={cn("absolute h-8 top-1/2 -translate-y-1/2 rounded-md transition-all duration-300 flex items-center justify-center text-xs px-2 overflow-hidden border", info.style)}
                                    style={style}
                                >
                                   <Icon className="h-4 w-4 mr-1 flex-shrink-0" />
                                   <span className="truncate font-medium">{info.label}</span>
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
                 {data.filter(i => i.type === 'suspension').map((item, index) => {
                    const style = getMilestoneStyle(item);
                    const info = getBlockInfo(item);
                    const Icon = info.icon;
                    return (
                        <Tooltip key={`milestone-${index}`}>
                            <TooltipTrigger asChild>
                                <div 
                                    className="absolute top-0 -translate-y-full h-7 w-7 flex items-center justify-center z-10 cursor-pointer"
                                    style={{...style, transform: 'translateX(-50%)'}}
                                >
                                   <div className={cn("h-7 w-7 rounded-full flex items-center justify-center shadow-md border-2 border-white", info.style)}>
                                       <Icon className="h-5 w-5" />
                                   </div>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-sm space-y-1">
                                    <p className="font-bold">{info.label}</p>
                                    <p><strong>Hora:</strong> {item.time}</p>
                                    {item.ot && <p><strong>Tarea:</strong> {item.task} ({item.ot})</p>}
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    )
                })}
            </TooltipProvider>
        </div>
    )
}

export default function TimelineMockupPage() {
    const [selectedOperator, setSelectedOperator] = useState<string>(operators[0].id);
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

    useEffect(() => {
        // Initialize date range on client-side to avoid hydration mismatch
        const today = new Date();
        const from = startOfDay(addDays(today, -2)); // Start 2 days ago
        const to = startOfDay(today); // End today
        
        setDateRange({ from, to });
    }, []);
    
    // Generate an array of dates from the selected range
    const datesInRange: Date[] = [];
    if (dateRange?.from) {
        let currentDate = new Date(dateRange.from);
        const endDate = dateRange.to || dateRange.from;
        while (currentDate <= endDate) {
            datesInRange.push(new Date(currentDate));
            currentDate = addDays(currentDate, 1);
        }
    }


    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
       <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-2"><Activity /> Simulación: Línea de Tiempo de Actividad</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una propuesta visual para una nueva herramienta de análisis. Permitiría a los coordinadores ver la jornada laboral completa de un operario de forma gráfica y multi-día. Nada aquí es funcional.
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
                        <Label>Seleccionar Rango de Fechas</Label>
                        <DateRangePicker date={dateRange} onDateChange={setDateRange} />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-8">
                {datesInRange.map(date => {
                    const dateKey = format(date, 'yyyy-MM-dd');
                    const dataForDay = (mockTimelineDataMultiDay as any)[dateKey];
                    return (
                        <div key={dateKey} className="space-y-4">
                            <h3 className="font-semibold capitalize">{format(date, "eeee, dd 'de' LLLL", { locale: es })}</h3>
                            <div className="space-y-2">
                                <Timeline data={dataForDay} />
                                {/* Time Scale */}
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>08:00</span>
                                    <span>10:00</span>
                                    <span>12:00</span>
                                    <span>14:00</span>
                                    <span>16:00</span>
                                    <span>18:00</span>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </CardContent>
        </Card>
    </div>
    );
}
