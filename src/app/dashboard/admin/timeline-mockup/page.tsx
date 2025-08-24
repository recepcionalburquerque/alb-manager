// src/app/dashboard/admin/timeline-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL DETALLADA Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, FileDown, CirclePause, Skull, ClockAlert } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { userDatabase } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

// --- Mock Data ---
const mockTimelineDataMultiDay = {
    'user01': { // PAEZ ALBERTO
        '2024-08-20': [],
        '2024-08-21': [
            { type: 'Productivo', ot: '25-001', cliente: 'Acindar', task: 'Bobinado', start: '08:00', end: '12:30', duration: 270 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 60 },
            { type: 'Suspension', motivo: 'Falta de repuestos', time: '16:00', duration: 0 },
            { type: 'Productivo', ot: '25-001', cliente: 'Acindar', task: 'Bobinado', start: '13:30', end: '16:00', duration: 150 },
            { type: 'Productivo', ot: '25-002', cliente: 'Loma Negra', task: 'Mecanizado', start: '16:00', end: '18:00', duration: 120 },
        ],
        '2024-08-22': [
            { type: 'Productivo', ot: '25-003', cliente: 'Arcor', task: 'Mecanizado', start: '08:00', end: '10:30', duration: 150 },
            { type: 'Pausa', start: '10:30', end: '10:45', duration: 15 },
            { type: 'Productivo', ot: '25-003', cliente: 'Arcor', task: 'Mecanizado', start: '10:45', end: '12:30', duration: 105 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 60 },
            { type: 'Tiempo Muerto', start: '13:30', end: '14:00', duration: 30 },
            { type: 'Productivo', ot: '25-004', cliente: 'Siderar', task: 'Armado', start: '14:00', end: '18:00', duration: 240 },
        ],
    }
};

const getBlockStyle = (type: string) => {
    switch (type) {
        case 'Productivo': return "bg-blue-200 border-blue-400 text-blue-800";
        case 'Almuerzo': return "bg-yellow-300 border-yellow-500 text-yellow-800";
        case 'Pausa': return "bg-orange-300 border-orange-500 text-orange-800";
        case 'Tiempo Muerto': return "bg-red-300 border-red-500 text-red-800";
        default: return "bg-gray-200";
    }
};

const TimeBlock = ({ block, totalDuration }: { block: any, totalDuration: number }) => {
    if (block.duration === 0) return null;
    
    const widthPercentage = (block.duration / totalDuration) * 100;
    const style = getBlockStyle(block.type);

    let tooltipContent;
    switch (block.type) {
        case 'Productivo':
            tooltipContent = (
                <TooltipContent>
                    <p><strong>Inicio:</strong> {block.start} - <strong>Fin:</strong> {block.end}</p>
                    <p><strong>OT:</strong> {block.ot} ({block.cliente})</p>
                </TooltipContent>
            );
            break;
        case 'Almuerzo':
            tooltipContent = <TooltipContent><p><strong>Inicio:</strong> {block.start} - <strong>Fin:</strong> {block.end}</p></TooltipContent>;
            break;
        case 'Pausa':
            tooltipContent = <TooltipContent><p><strong>Inicio:</strong> {block.start} - <strong>Fin:</strong> {block.end}</p></TooltipContent>;
            break;
        default:
            tooltipContent = null;
    }

    const Icon = block.type === 'Pausa' ? CirclePause : null;
    const text = block.type === 'Productivo' ? `${block.type}: ${block.task}` : block.type;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div
                    className={cn("h-10 border rounded-md flex items-center justify-center p-2 text-xs font-medium", style)}
                    style={{ width: `${widthPercentage}%` }}
                >
                    {Icon && <Icon className="h-4 w-4 mr-1.5 flex-shrink-0" />}
                    <span className="truncate">{text}</span>
                </div>
            </TooltipTrigger>
            {tooltipContent}
        </Tooltip>
    );
};

const EventIcon = ({ event, totalDuration }: { event: any, totalDuration: number }) => {
    const timeToMinutes = (time: string) => {
        if (!time || typeof time !== 'string') return 0;
        const parts = time.split(':');
        if (parts.length !== 2) return 0;
        return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    };
    
    // Correctly handle events that have a `time` property (Suspension) vs a `start` property (Tiempo Muerto)
    const eventTime = event.time || event.start;
    if (!eventTime) return null;

    const startOffsetMinutes = timeToMinutes(eventTime) - (8 * 60); // 8:00 is the start of the timeline
    const leftPercentage = (startOffsetMinutes / totalDuration) * 100;

    let tooltipContent, icon;
    switch (event.type) {
        case 'Suspension':
            tooltipContent = <TooltipContent><p><strong>Tarea Suspendida:</strong> {event.time}</p><p><strong>Motivo:</strong> {event.motivo}</p></TooltipContent>;
            icon = (
                <div className="h-6 w-6 rounded-full bg-purple-200 border border-purple-400 flex items-center justify-center">
                    <ClockAlert className="h-4 w-4 text-purple-800" />
                </div>
            );
            break;
        case 'Tiempo Muerto':
             tooltipContent = <TooltipContent><p><strong>Tiempo Muerto Registrado</strong></p><p><strong>Inicio:</strong> {event.start} - <strong>Fin:</strong> {event.end}</p></TooltipContent>;
             icon = (
                <div className="h-6 w-6 rounded-md bg-red-200 border border-red-400 flex items-center justify-center">
                    <Skull className="h-4 w-4 text-red-800" />
                </div>
            );
            break;
        default:
            return null;
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10" style={{ left: `${leftPercentage}%` }}>
                    {icon}
                </div>
            </TooltipTrigger>
            {tooltipContent}
        </Tooltip>
    );
};


const Timeline = ({ data }: { data: any[] }) => {
    const jornadaDurationMinutes = 10 * 60; // 8:00 to 18:00
    const timeBlocks = data.filter(d => d.duration > 0 || d.type === 'Tiempo Muerto');
    const eventIcons = data.filter(d => d.duration === 0 && d.type === 'Suspension');

    if (timeBlocks.length === 0 && eventIcons.length === 0) {
        return (
            <div className="text-center text-muted-foreground pt-4 h-20 flex items-center justify-center bg-gray-100 rounded-md">
                Sin actividad registrada para este día.
            </div>
        );
    }
    
    return (
        <div className="w-full">
            <div className="relative w-full h-10 flex items-center rounded-md">
                {timeBlocks.map((block, index) => (
                    <TimeBlock key={index} block={block} totalDuration={jornadaDurationMinutes} />
                ))}
                {eventIcons.map((event, index) => (
                    <EventIcon key={index} event={event} totalDuration={jornadaDurationMinutes} />
                ))}
            </div>
            <div className="relative w-full h-4 mt-1">
                {Array.from({ length: 11 }).map((_, i) => (
                    <div key={`hour-${i}`} className="absolute top-0 text-xs text-muted-foreground" style={{ left: `${i * 10}%`, transform: 'translateX(-50%)' }}>
                        {String(i + 8).padStart(2, '0')}:00
                    </div>
                ))}
                {Array.from({ length: 20 }).map((_, i) => (
                     <div key={`tick-${i}`} className="absolute top-0 h-1 bg-gray-200" style={{ left: `${i * 5}%`, width: '1px' }}/>
                ))}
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
                    className={cn("w-full sm:w-[300px] justify-start text-left font-normal bg-white")}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                        date.to ? (
                            <>
                                {format(date.from, "dd 'de' LLL, y", { locale: es })} -{" "}
                                {format(date.to, "dd 'de' LLLL, y", { locale: es })}
                            </>
                        ) : (
                            format(date.from, "dd 'de' LLL, y", { locale: es })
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
    <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen">
       <div className="text-center max-w-3xl mx-auto mb-4">
            <h1 className="text-3xl font-headline font-bold">Simulación: Línea de Tiempo de Actividad</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual para una nueva herramienta de análisis de la jornada laboral de un operario. Nada aquí es funcional.
            </p>
        </div>
        
        <Card className="w-full max-w-5xl mx-auto">
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle>Filtros de Visualización</CardTitle>
                    <Button variant="outline" size="sm" disabled>
                        <FileDown className="mr-2 h-4 w-4" /> Exportar PDF
                    </Button>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <div className="grid gap-2">
                        <Label className="font-medium text-gray-800">Seleccionar Operario</Label>
                        <Select value={selectedOperator} onValueChange={setSelectedOperator}>
                            <SelectTrigger className="w-full sm:w-[250px] bg-white">
                                <SelectValue placeholder="Seleccione un operario" />
                            </SelectTrigger>
                            <SelectContent>
                                {operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="grid gap-2">
                        <Label className="font-medium text-gray-800">Seleccionar Rango de Fechas</Label>
                        <DateRangePicker date={dateRange} onDateChange={setDateRange} />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-8">
             <TooltipProvider>
                {datesInRange.map(date => {
                    const dateKey = format(date, 'yyyy-MM-dd');
                    const dayData = timelineData[dateKey as keyof typeof timelineData] || [];

                    return (
                        <div key={dateKey} className="space-y-3 p-4 rounded-lg bg-white border">
                            <h3 className="font-bold text-lg capitalize text-gray-800">{format(date, "eeee, dd 'de' LLLL", { locale: es })}</h3>
                            <Timeline data={dayData} />
                        </div>
                    )
                })}
              </TooltipProvider>
            </CardContent>
        </Card>
    </div>
    );
}
