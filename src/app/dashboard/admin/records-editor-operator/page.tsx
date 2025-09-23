// src/app/dashboard/admin/records-editor-operator/page.tsx
'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, User, Search, Loader2, Clock, Pause, Utensils, Bolt, ServerCrash, AlertTriangle } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { userDatabase } from '@/lib/mock-data';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { formatHoursAndMinutes } from '@/lib/utils';
import { getOperatorDailyTimeline } from '@/lib/firestore';
import type { TimelineEvent, OT } from '@/lib/types';


const operators = userDatabase.users.filter(u => u.role === 'Operario');

const EventIcon = ({ type }: { type: TimelineEvent['type'] }) => {
    switch(type) {
        case 'task': return <Bolt className="h-5 w-5 text-blue-600" />;
        case 'pause': return <Pause className="h-5 w-5 text-orange-500" />;
        case 'lunch': return <Utensils className="h-5 w-5 text-yellow-600" />;
        case 'suspension': return <AlertTriangle className="h-5 w-5 text-purple-600" />;
        default: return null;
    }
}

// Helper to get equipment details from a task event
const getEquipmentDetails = (event: TimelineEvent): string => {
    if (event.type !== 'task' && event.type !== 'suspension') return '';
    
    const details = (event as any).details as OT; 
    if (!details) return event.otId;

    const rpmDisplay = details.rpm === 'Otras' && details.customRpm ? details.customRpm : details.rpm;

    return `${details.id} - ${details.cliente} (${details.type} ${details.power} ${rpmDisplay} RPM)`;
};


export default function RecordsEditorByOperatorPage() {
    const [selectedOperatorId, setSelectedOperatorId] = useState<string>('');
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [timelineData, setTimelineData] = useState<TimelineEvent[]>([]);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    
    // Set initial date on client to avoid hydration mismatch
    useEffect(() => {
        setSelectedDate(new Date());
    }, []);

    const handleSearch = () => {
        if (!selectedOperatorId || !selectedDate) {
            setTimelineData([]);
            return;
        }
        startTransition(async () => {
            setError(null);
            try {
                const data = await getOperatorDailyTimeline(selectedOperatorId, selectedDate);
                const filteredData = data.filter(event => event.duration === null || event.duration > 0);
                setTimelineData(filteredData);
            } catch (err) {
                console.error("Failed to fetch timeline:", err);
                setError("No se pudo cargar la línea de tiempo. Intente de nuevo.");
                setTimelineData([]);
            }
        });
    };

    const getEventLabel = (event: TimelineEvent): string => {
        if (event.type === 'task') return event.taskName || 'Tarea';
        if (event.type === 'suspension') return 'Tarea Suspendida';
        if (event.type === 'lunch') return 'Almuerzo';
        return event.type.charAt(0).toUpperCase() + event.type.slice(1);
    }

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <User /> Editor de Registros (por Operario)
                </h1>
                <p className="text-muted-foreground mt-1">
                    Herramienta para visualizar y corregir la línea de tiempo completa de un operario.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filtros de Búsqueda</CardTitle>
                    <CardDescription>
                        Seleccione un operario y una fecha para ver su actividad.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-end gap-4">
                    <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Operario</Label>
                        <Select value={selectedOperatorId} onValueChange={setSelectedOperatorId}>
                            <SelectTrigger className="w-full sm:w-[250px]"><SelectValue placeholder="Seleccione un operario" /></SelectTrigger>
                            <SelectContent>
                                {operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Fecha</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn("w-full sm:w-[240px] justify-start text-left font-normal")}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {selectedDate ? format(selectedDate, "dd 'de' LLL, y", { locale: es }) : <span>Seleccione una fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={setSelectedDate}
                                    initialFocus
                                    locale={es}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Button onClick={handleSearch} disabled={!selectedOperatorId || !selectedDate || isPending}>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                        Buscar Registros
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Línea de Tiempo del Día</CardTitle>
                    <CardDescription>
                        {selectedDate ? `Mostrando actividad para el ${format(selectedDate, "dd 'de' LLLL 'de' yyyy", { locale: es })}` : "Seleccione un operario y una fecha para comenzar."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isPending ? (
                        <div className="h-48 flex items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : error ? (
                         <div className="h-48 flex flex-col items-center justify-center text-destructive bg-destructive/10 rounded-md">
                             <ServerCrash className="h-8 w-8 mb-2" />
                            <p className="font-semibold">{error}</p>
                        </div>
                    ) : timelineData.length > 0 ? (
                        <div className="space-y-2">
                             {timelineData.map((event) => (
                                <div key={event.id} className="flex items-center gap-4 p-3 rounded-md border bg-card hover:bg-muted/50">
                                    <EventIcon type={event.type} />
                                    <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 items-center text-sm">
                                        <div>
                                            <p className="font-semibold capitalize">
                                                {getEventLabel(event)}
                                            </p>
                                            {(event.type === 'task' || event.type === 'suspension') && <p className="text-xs text-muted-foreground">{getEquipmentDetails(event)}</p>}
                                            {(event.type === 'pause' || event.type === 'suspension') && event.reason && <p className="text-xs text-muted-foreground capitalize">{event.reason}</p>}
                                        </div>
                                         <div className="flex items-center gap-2 text-muted-foreground">
                                            <Clock className="h-4 w-4" />
                                            <span>{format(new Date(event.startTime), 'HH:mm')} - {event.endTime ? format(new Date(event.endTime), 'HH:mm') : 'En curso'}</span>
                                        </div>
                                        <div className="font-mono font-semibold">
                                            {formatHoursAndMinutes((event.duration || 0) / 3600)}
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm" disabled>Editar</Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-48 flex items-center justify-center text-muted-foreground">
                            <p>No se encontró actividad para la fecha seleccionada.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
