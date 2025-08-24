// src/app/dashboard/admin/timeline-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Activity, Calendar as CalendarIcon, FileDown, AlertTriangle, Utensils, ClockFading, AlarmClockOff, Play } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { userDatabase } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

const mockTimelineDataMultiDay = {
    'user01': { // PAEZ ALBERTO
        '2024-08-20': [],
        '2024-08-21': [
            { type: 'Productivo', ot: '25-001', cliente: 'Acindar', task: 'Bobinado', start: '08:00', end: '10:30', duration: 2.5 * 60 },
            { type: 'Pausa', motivo: 'Falta de Herramienta', start: '10:30', end: '10:45', duration: 15 },
            { type: 'Productivo', ot: '25-001', cliente: 'Acindar', task: 'Bobinado', start: '10:45', end: '12:30', duration: 1.75 * 60 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 1 * 60 },
            { type: 'Productivo', ot: '25-001', cliente: 'Acindar', task: 'Bobinado', start: '13:30', end: '16:00', duration: 2.5 * 60 },
            { type: 'Tiempo Muerto', start: '16:00', end: '16:15', duration: 15 },
            { type: 'Suspension', motivo: 'Falta de repuestos', start: '16:15', end: '16:15', duration: 0 },
            { type: 'Productivo', ot: '25-002', cliente: 'Loma Negra', task: 'Mecanizado', start: '16:15', end: '18:00', duration: 1.75 * 60 },
        ],
        '2024-08-22': [
            { type: 'Productivo', ot: '25-003', cliente: 'Arcor', task: 'Mecanizado', start: '08:00', end: '12:30', duration: 4.5 * 60 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 1 * 60 },
            { type: 'Productivo', ot: '25-004', cliente: 'Siderar', task: 'Armado', start: '13:30', end: '18:00', duration: 4.5 * 60 },
        ],
    }
};

const getBlockStyle = (block: any) => {
    switch (block.type) {
        case 'Productivo': return 'bg-blue-200 border-blue-400 text-blue-800';
        case 'Pausa': return 'bg-orange-300 border-orange-500 text-orange-800';
        case 'Almuerzo': return 'bg-yellow-300 border-yellow-500 text-yellow-800';
        case 'Tiempo Muerto': return 'bg-red-300 border-red-500 text-red-800';
        case 'Suspension': return 'bg-purple-300 border-purple-500 text-purple-800';
        default: return 'bg-gray-200';
    }
};

const TimeBlock = ({ block, totalDuration }: { block: any, totalDuration: number }) => {
    if (block.duration === 0) return null; // No renderizar bloques sin duración
    
    const widthPercentage = (block.duration / totalDuration) * 100;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div
                        className={cn("h-8 border rounded-md flex items-center justify-center", getBlockStyle(block))}
                        style={{ width: `${widthPercentage}%` }}
                    />
                </TooltipTrigger>
                <TooltipContent>
                    {block.type === 'Productivo' && <p>{block.start} - {block.end} | {block.ot} ({block.cliente}) - {block.task}</p>}
                    {block.type === 'Pausa' && <p>{block.start} - {block.end} | Pausa: {block.motivo}</p>}
                    {block.type === 'Almuerzo' && <p>{block.start} - {block.end} | Almuerzo</p>}
                    {block.type === 'Tiempo Muerto' && <p>{block.start} - {block.end} | Tiempo Muerto</p>}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const Indicator = ({ block }: { block: any }) => {
     let indicatorContent;
     let tooltipContent;
     let className;

    switch (block.type) {
        case 'Pausa':
            indicatorContent = 'P';
            className = 'bg-orange-400 text-white font-bold text-xs';
            tooltipContent = `Pausa: ${block.motivo} (${block.start} - ${block.end})`;
            break;
        case 'Tiempo Muerto':
            indicatorContent = 'T';
            className = 'bg-red-400 text-white font-bold text-xs';
            tooltipContent = `Tiempo Muerto (${block.start} - ${block.end})`;
            break;
        case 'Suspension':
            indicatorContent = <AlertTriangle className="h-4 w-4" />;
            className = 'bg-purple-500 text-white';
            tooltipContent = `Suspendido: ${block.motivo} (a las ${block.start})`;
            break;
        default:
            return null;
    }
    
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className={cn("h-8 w-6 rounded-sm flex items-center justify-center mx-px", className)}>
                        {indicatorContent}
                    </div>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{tooltipContent}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

const Timeline = ({ data }: { data: any[] }) => {
    const jornadaDuration = 10 * 60; // 8:00 to 18:00

    if (data.length === 0) {
        return (
            <div className="text-center text-muted-foreground pt-4 h-20 flex items-center justify-center">
                Sin actividad registrada para este día.
            </div>
        );
    }
    
    const blocksWithIndicators = data.reduce((acc, current, index, array) => {
        acc.push(current);
        const next = array[index + 1];
        if (next && current.end !== next.start) {
            // This is a gap, indicating "Tiempo Muerto"
            const gapDuration = (parseInt(next.start.split(':')[0]) * 60 + parseInt(next.start.split(':')[1])) - (parseInt(current.end.split(':')[0]) * 60 + parseInt(current.end.split(':')[1]));
            if (gapDuration > 0) {
                 acc.push({ type: 'Tiempo Muerto', start: current.end, end: next.start, duration: gapDuration });
            }
        }
        return acc;
    }, [] as any[]);


    return (
        <div className="w-full">
            <div className="relative w-full h-10 flex items-center">
                {blocksWithIndicators.map((block, index) => {
                    if (block.duration > 0) {
                        return <TimeBlock key={index} block={block} totalDuration={jornadaDuration} />;
                    }
                    return <Indicator key={index} block={block} />;
                })}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
                <span>08:00</span>
                <span>10:00</span>
                <span>12:00</span>
                <span>14:00</span>
                <span>16:00</span>
                <span>18:00</span>
            </div>
        </div>
    );
};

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

export default function TimelineMockupPage() {
    const [selectedOperator, setSelectedOperator] = useState<string>(operators[0].id);
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

    useEffect(() => {
        const from = new Date(2024, 7, 20); // August is month 7
        const to = new Date(2024, 7, 22);
        setDateRange({ from, to });
    }, []);

    const datesInRange: Date[] = [];
    if (dateRange?.from) {
        let currentDate = startOfDay(dateRange.from);
        const endDate = startOfDay(dateRange.to || dateRange.from);
        while (currentDate <= endDate) {
            datesInRange.push(new Date(currentDate));
            currentDate = addDays(currentDate, 1);
        }
    }

    const timelineData = mockTimelineDataMultiDay[selectedOperator as keyof typeof mockTimelineDataMultiDay] || {};

    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
       <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold">Simulación: Línea de Tiempo de Actividad</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual para una nueva herramienta de análisis de la jornada laboral de un operario. Nada aquí es funcional.
            </p>
        </div>
        
        <Card className="w-full max-w-5xl">
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle>Filtros de Visualización</CardTitle>
                    <Button variant="outline" size="sm" disabled>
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
                    const dayData = timelineData[dateKey as keyof typeof timelineData] || [];

                    return (
                        <div key={dateKey} className="space-y-3 p-4 rounded-lg bg-muted/30">
                            <h3 className="font-semibold capitalize">{format(date, "eeee, dd 'de' LLLL", { locale: es })}</h3>
                            <Timeline data={dayData} />
                        </div>
                    )
                })}
            </CardContent>
        </Card>
    </div>
    );
}
