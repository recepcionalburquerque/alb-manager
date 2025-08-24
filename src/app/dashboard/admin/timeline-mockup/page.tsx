// src/app/dashboard/admin/timeline-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Activity, Calendar as CalendarIcon, FileDown, AlertTriangle, Utensils, ClockFading, AlarmClockOff } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { userDatabase } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

// --- DATOS DE EJEMPLO RESTAURADOS ---
const mockTimelineDataMultiDay = {
    'user01': { // PAEZ ALBERTO
        '2025-08-21': [
            { type: 'Jornada', start: '08:00', end: '18:00', duration: 10 * 60 },
            { type: 'Productivo', ot: '25-001', task: 'Bobinado', start: '08:00', end: '10:30', duration: 2.5 * 60 },
            { type: 'Pausa', start: '10:30', end: '10:45', duration: 15 },
            { type: 'Productivo', ot: '25-001', task: 'Bobinado', start: '10:45', end: '12:30', duration: 1.75 * 60 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 1 * 60 },
            { type: 'Productivo', ot: '25-002', task: 'Desarmado', start: '13:30', end: '16:00', duration: 2.5 * 60 },
            { type: 'Muerto', start: '16:00', end: '16:30', duration: 30 },
            { type: 'Productivo', ot: '25-002', task: 'Desarmado', start: '16:30', end: '18:00', duration: 1.5 * 60 },
        ],
        '2025-08-22': [
            { type: 'Jornada', start: '08:00', end: '18:00', duration: 10 * 60 },
            { type: 'Productivo', ot: '25-003', task: 'Mecanizado', start: '08:00', end: '12:30', duration: 4.5 * 60 },
            { type: 'Almuerzo', start: '12:30', end: '13:30', duration: 1 * 60 },
            { type: 'Suspension', reason: 'Falta de repuestos', start: '13:30', end: '14:30', duration: 1 * 60 },
            { type: 'Productivo', ot: '25-004', task: 'Limpieza', start: '14:30', end: '18:00', duration: 3.5 * 60 },
        ],
        '2025-08-23': [],
    }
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

const getBlockInfo = (block: any) => {
    switch (block.type) {
        case 'Productivo': return { color: 'bg-green-500', icon: Activity, label: `${block.ot} - ${block.task}` };
        case 'Pausa': return { color: 'bg-yellow-500', icon: ClockFading, label: 'Pausa' };
        case 'Almuerzo': return { color: 'bg-indigo-500', icon: Utensils, label: 'Almuerzo' };
        case 'Muerto': return { color: 'bg-red-500', icon: AlarmClockOff, label: 'Tiempo Muerto' };
        case 'Suspension': return { color: 'bg-purple-600', icon: AlertTriangle, label: `Suspendido: ${block.reason}` };
        default: return { color: 'bg-gray-200', icon: null, label: '' };
    }
};

const TimeBlock = ({ block, totalDuration }: { block: any, totalDuration: number }) => {
    const { color, icon: Icon, label } = getBlockInfo(block);
    
    const timeToMinutes = (timeStr: string) => {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    };

    const jornadaStartMinutes = timeToMinutes('08:00');
    const startMinutes = timeToMinutes(block.start);
    
    const leftPercentage = ((startMinutes - jornadaStartMinutes) / totalDuration) * 100;
    const widthPercentage = (block.duration / totalDuration) * 100;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div
                        className={cn("absolute h-full rounded-md flex items-center justify-center text-white", color)}
                        style={{
                            left: `${leftPercentage}%`,
                            width: `${widthPercentage}%`,
                        }}
                    >
                        {Icon && <Icon className="h-5 w-5 text-white/90" />}
                    </div>
                </TooltipTrigger>
                <TooltipContent>
                    <p className="font-semibold">{label}</p>
                    <p className="text-sm text-muted-foreground">{block.start} - {block.end}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const Timeline = ({ data }: { data: any[] }) => {
    const jornada = data.find(b => b.type === 'Jornada');
    if (!jornada) return <div className="text-center text-muted-foreground py-4">Sin actividad registrada para este día.</div>;

    const totalDuration = jornada.duration;
    const blocks = data.filter(b => b.type !== 'Jornada');

    return (
        <div className="relative w-full h-8 bg-muted/30 rounded-lg">
            {blocks.map((block, index) => (
                <TimeBlock key={index} block={block} totalDuration={totalDuration} />
            ))}
        </div>
    );
};


export default function TimelineMockupPage() {
    const [selectedOperator, setSelectedOperator] = useState<string>(operators[0].id);
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

    useEffect(() => {
        // Set the date only on the client side after hydration to avoid mismatch
        const from = new Date(2025, 7, 21);
        const to = new Date(2025, 7, 23);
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
                    const dayData = timelineData[dateKey as keyof typeof timelineData] || [];

                    return (
                        <div key={dateKey} className="space-y-4">
                            <h3 className="font-semibold capitalize">{format(date, "eeee, dd 'de' LLLL", { locale: es })}</h3>
                            <div className="space-y-2">
                                {dayData.length > 0 ? (
                                    <Timeline data={dayData} />
                                ) : (
                                    <div className="text-center text-muted-foreground py-4">
                                        Sin actividad registrada para este día.
                                    </div>
                                )}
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
