// src/app/dashboard/admin/calendar/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Filter, X, SlidersHorizontal, Loader2, PlusCircle, Handshake, Truck, Settings2, Star, Clock, Trash2, Edit, ArrowLeft } from "lucide-react";
import { format, startOfMonth, addMonths, subMonths, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay, isToday, isBefore, startOfDay, parse } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from '@/lib/utils';
import { PriorityIcon } from '@/components/priority-icon';
import { onSnapshot, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import type { CalendarEvent, EventType, OT } from '@/lib/types';
import { saveCalendarEvent, deleteCalendarEvent } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

type DisplayItem = 
    | { type: 'ot', data: OT }
    | { type: 'event', data: CalendarEvent };

const getStatusColor = (status: string, isOverdue: boolean) => {
    if (isOverdue) return "bg-destructive border-destructive/80 text-destructive-foreground";
    switch (status) {
        case 'En Proceso': return "bg-blue-500 border-blue-600 text-white";
        case 'Finalizado': return "bg-green-600 border-green-700 text-white";
        case 'Ingresado': return "bg-gray-600 border-gray-700 text-white";
        default: return "bg-gray-400";
    }
};

type StatusFilter = 'En Proceso' | 'Finalizado' | 'Ingresado';

export default function CalendarPage() {
    const router = useRouter();
    const [ots, setOts] = useState<OT[]>([]);
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [isReprogramDialogOpen, setIsReprogramDialogOpen] = useState(false);
    const [reprogramOt, setReprogramOt] = useState<OT | null>(null);
    const [newDeliveryDate, setNewDeliveryDate] = useState<Date | undefined>(undefined);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
    const [dateForNewEvent, setDateForNewEvent] = useState<Date | null>(null);


    const [filters, setFilters] = useState<Record<StatusFilter, boolean>>({
        'En Proceso': true,
        'Finalizado': false,
        'Ingresado': true,
    });

    useEffect(() => {
        setIsLoading(true);
        const otsUnsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
            const firestoreOts = snapshot.docs.map(doc => doc.data() as OT);
            setOts(firestoreOts.filter(ot => ot.deliveryDate));
            if(isLoading) setIsLoading(false);
        }, (error) => {
            console.error("Failed to fetch OTs:", error);
            if(isLoading) setIsLoading(false);
        });

        const eventsUnsubscribe = onSnapshot(collection(db, 'calendarEvents'), (snapshot) => {
            const firestoreEvents = snapshot.docs.map(doc => doc.data() as CalendarEvent);
            setEvents(firestoreEvents);
        });

        return () => {
            otsUnsubscribe();
            eventsUnsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleReprogramSubmit = async () => {
        if (!reprogramOt || !newDeliveryDate) return;
        setIsSaving(true);
        try {
            const otRef = doc(db, 'ots', reprogramOt.id);
            await updateDoc(otRef, { deliveryDate: newDeliveryDate.getTime() });
            toast({
                title: "Fecha Actualizada",
                description: `La entrega de la OT ${reprogramOt.id} fue reprogramada.`,
            });
            setIsReprogramDialogOpen(false);
            setReprogramOt(null);
            setNewDeliveryDate(undefined);
        } catch (error) {
            toast({ title: "Error", description: "No se pudo actualizar la fecha.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(addMonths(startOfMonth(currentMonth), 1), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    const combinedItems = useMemo(() => {
        const filteredOts = ots
            .filter(ot => filters[ot.status as keyof typeof filters])
            .map(ot => ({ type: 'ot', data: ot })) as DisplayItem[];
        
        const eventItems = events.map(event => ({ type: 'event', data: event })) as DisplayItem[];

        return [...filteredOts, ...eventItems];
    }, [ots, events, filters]);


    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="rounded-full h-10 w-10 flex-shrink-0" onClick={() => router.push('/dashboard/ots')}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><CalendarIcon /> Calendario de Taller</h1>
                    <p className="text-muted-foreground">Planificación de entregas, reuniones y eventos clave.</p>
                </div>
            </div>
             <Button onClick={() => { setDateForNewEvent(new Date()); setEditingEvent(null); setIsEventDialogOpen(true); }}>
                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Evento
            </Button>
        </div>
        
        <Card className="flex-1 flex flex-col">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                 <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="text-xl font-semibold text-center w-48 capitalize">
                        {format(currentMonth, "LLLL yyyy", { locale: es })}
                    </h2>
                    <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" onClick={() => setCurrentMonth(new Date())}>Hoy</Button>
                </div>
                
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline"><SlidersHorizontal className="mr-2 h-4 w-4" /> Filtrar OTs por Estado</Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4 space-y-3">
                        <Label>Mostrar OTs por Estado:</Label>
                         <div className="flex items-center space-x-2">
                            <Checkbox id="en-proceso" checked={filters['En Proceso']} onCheckedChange={(checked) => setFilters(f => ({ ...f, 'En Proceso': !!checked }))} />
                            <Label htmlFor="en-proceso" className="font-normal flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-blue-500"></span> En Proceso
                            </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox id="ingresado" checked={filters['Ingresado']} onCheckedChange={(checked) => setFilters(f => ({ ...f, 'Ingresado': !!checked }))} />
                            <Label htmlFor="ingresado" className="font-normal flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-gray-600"></span> Ingresado
                            </Label>
                        </div>
                         <div className="flex items-center space-x-2">
                            <Checkbox id="finalizado" checked={filters.Finalizado} onCheckedChange={(checked) => setFilters(f => ({ ...f, Finalizado: !!checked }))} />
                            <Label htmlFor="finalizado" className="font-normal flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-green-600"></span> Finalizado
                            </Label>
                        </div>
                    </PopoverContent>
                </Popover>

            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
                 {isLoading ? (
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    </div>
                 ) : (
                    <>
                    <div className="grid grid-cols-7 gap-1 text-center font-semibold text-muted-foreground text-sm">
                        {weekDays.map(day => <div key={day}>{day}</div>)}
                    </div>
                    <div className="grid grid-cols-7 grid-rows-6 gap-2 mt-2 flex-1">
                        {days.map(day => {
                            const itemsForDay = combinedItems.filter(item => {
                                const itemDate = item.type === 'ot' ? item.data.deliveryDate : item.data.eventDate;
                                return itemDate && isSameDay(new Date(itemDate), day);
                            });
                            
                            return (
                            <Dialog key={day.toString()}>
                                <DialogTrigger asChild>
                                    <div 
                                        className={cn(
                                            "border rounded-lg p-1.5 flex flex-col cursor-pointer transition-colors min-h-[120px]",
                                            !isSameMonth(day, currentMonth) && "bg-muted/50 text-muted-foreground",
                                            isToday(day) && "bg-blue-100 border-blue-300",
                                            "hover:bg-accent/50"
                                        )}
                                        onClick={() => setSelectedDate(day)}
                                    >
                                        <time dateTime={format(day, "yyyy-MM-dd")} className="font-medium text-sm">
                                            {format(day, "d")}
                                        </time>
                                        <div className="flex-1 overflow-y-auto space-y-1.5 mt-1 text-left text-xs">
                                             {itemsForDay.slice(0, 2).map((item, index) => (
                                                item.type === 'ot'
                                                    ? <OtBadge key={index} ot={item.data} />
                                                    : <EventBadge key={index} event={item.data} />
                                            ))}
                                            {itemsForDay.length > 2 && (
                                                <p className="text-center font-bold text-muted-foreground mt-2 text-xs">
                                                    +{itemsForDay.length - 2} ítem(s) más
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                <DayDetailsDialog 
                                    day={day} 
                                    items={itemsForDay} 
                                    onReprogram={(ot) => { setReprogramOt(ot); setNewDeliveryDate(ot.deliveryDate ? new Date(ot.deliveryDate) : undefined); setIsReprogramDialogOpen(true); }}
                                    onEditEvent={(event) => { setEditingEvent(event); setDateForNewEvent(new Date(event.eventDate)); setIsEventDialogOpen(true); }}
                                    onNewEvent={(date) => { setDateForNewEvent(date); setEditingEvent(null); setIsEventDialogOpen(true); }}
                                />
                            </Dialog>
                            );
                        })}
                    </div>
                    </>
                )}
            </CardContent>
        </Card>

        <Dialog open={isReprogramDialogOpen} onOpenChange={setIsReprogramDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reprogramar Entrega OT: {reprogramOt?.id}</DialogTitle>
                    <CardDescription>Seleccione la nueva fecha de entrega para notificar la planificación.</CardDescription>
                </DialogHeader>
                <div className="py-4 flex justify-center">
                    <Calendar
                        mode="single"
                        selected={newDeliveryDate}
                        onSelect={setNewDeliveryDate}
                        initialFocus
                        locale={es}
                    />
                </div>
                <Button onClick={handleReprogramSubmit} disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Nueva Fecha
                </Button>
            </DialogContent>
        </Dialog>
        
        <EventFormDialog 
            isOpen={isEventDialogOpen}
            onOpenChange={setIsEventDialogOpen}
            event={editingEvent}
            selectedDate={dateForNewEvent}
        />

    </div>
    );
}

// Sub-components for better organization

const OtBadge = ({ ot }: { ot: OT }) => {
    const isOverdue = isBefore(new Date(ot.deliveryDate!), startOfDay(new Date())) && ot.status !== 'Finalizado';
    return (
        <div className={cn("p-1.5 rounded-md text-white shadow", getStatusColor(ot.status, isOverdue))}>
            <div className="flex justify-between items-start">
                <p className="font-bold truncate">{ot.id}</p>
                <PriorityIcon priority={ot.prioridad} className="h-5 w-5 flex-shrink-0" />
            </div>
            <p className="truncate text-white/90">{ot.cliente}</p>
        </div>
    );
};

const getEventIcon = (type: EventType) => {
    switch(type) {
        case 'Reunion': return <Handshake className="h-4 w-4" />;
        case 'Material/Equipos': return <Truck className="h-4 w-4" />;
        case 'Mantenimiento': return <Settings2 className="h-4 w-4" />;
        case 'Destacado': return <Star className="h-4 w-4" />;
        default: return <CalendarIcon className="h-4 w-4" />;
    }
}

const EventBadge = ({ event }: { event: CalendarEvent }) => (
    <div className="p-1.5 rounded-md border border-primary/20 bg-primary/5 text-primary">
        <div className="flex justify-between items-center">
            <p className="font-bold truncate">{event.title}</p>
            {getEventIcon(event.type)}
        </div>
        {event.startTime && <p className="text-xs">{event.startTime}</p>}
    </div>
);


const DayDetailsDialog = ({ day, items, onReprogram, onEditEvent, onNewEvent }: {
    day: Date,
    items: DisplayItem[],
    onReprogram: (ot: OT) => void,
    onEditEvent: (event: CalendarEvent) => void,
    onNewEvent: (date: Date) => void,
}) => {
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Eventos del {format(day, "dd 'de' LLLL", { locale: es })}</DialogTitle>
                 <DialogDescription>
                    {items.length > 0 ? "Listado de entregas y eventos programados." : "Este día está libre. Puede añadir un nuevo evento."}
                 </DialogDescription>
            </DialogHeader>
            <ul className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                {items.map((item, index) => 
                    item.type === 'ot' 
                        ? <OtDetailsItem key={index} ot={item.data} onReprogram={onReprogram} />
                        : <EventDetailsItem key={index} event={item.data} onEdit={onEditEvent} />
                )}
            </ul>
             <DialogFooter>
                <Button variant="outline" onClick={() => onNewEvent(day)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Evento a este día
                </Button>
            </DialogFooter>
        </DialogContent>
    )
}

const OtDetailsItem = ({ ot, onReprogram }: { ot: OT, onReprogram: (ot: OT) => void }) => {
    const isOverdue = isBefore(new Date(ot.deliveryDate!), startOfDay(new Date())) && ot.status !== 'Finalizado';
    return (
        <li className="p-3 rounded-lg border bg-card hover:bg-muted/50">
            <div className="flex justify-between items-start gap-4">
                <div>
                    <p className="font-semibold">{ot.id} - <span className="font-normal">{ot.cliente}</span></p>
                    <p className="text-xs text-muted-foreground">{ot.type} {ot.power} {ot.rpm} RPM</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <Badge variant="outline" className={cn("text-xs", getStatusColor(ot.status, isOverdue))}>{isOverdue ? "VENCIDA" : ot.status}</Badge>
                    <PriorityIcon priority={ot.prioridad} className="h-7 w-7" />
                </div>
            </div>
            <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => onReprogram(ot)}>
                Reprogramar
            </Button>
        </li>
    )
}

const EventDetailsItem = ({ event, onEdit }: { event: CalendarEvent, onEdit: (event: CalendarEvent) => void }) => {
    return (
        <li className="p-3 rounded-lg border bg-card hover:bg-muted/50">
            <div className="flex justify-between items-start gap-4">
                <div>
                    <p className="font-semibold flex items-center gap-2">{getEventIcon(event.type)} {event.title}</p>
                     {event.startTime && <p className="text-sm text-muted-foreground ml-6"><Clock className="inline h-3 w-3 mr-1" /> {event.startTime} {event.endTime && `- ${event.endTime}`}</p>}
                    {event.description && <p className="text-sm text-muted-foreground mt-2 ml-6">{event.description}</p>}
                </div>
                 <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onEdit(event)}>
                    <Edit className="h-4 w-4" />
                </Button>
            </div>
        </li>
    );
};

const EventFormDialog = ({ isOpen, onOpenChange, event, selectedDate }: {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    event: CalendarEvent | null;
    selectedDate: Date | null;
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState<Date | undefined>();
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [type, setType] = useState<EventType>('Destacado');

    useEffect(() => {
        if (isOpen) {
            setTitle(event?.title || '');
            setDescription(event?.description || '');
            setDate(event ? new Date(event.eventDate) : selectedDate || new Date());
            setStartTime(event?.startTime || '');
            setEndTime(event?.endTime || '');
            setType(event?.type || 'Destacado');
        }
    }, [isOpen, event, selectedDate]);

    const handleSubmit = async () => {
        if (!user || !title || !date) {
            toast({ title: "Error", description: "El título y la fecha son obligatorios.", variant: "destructive" });
            return;
        }
        setIsSaving(true);
        try {
            await saveCalendarEvent({
                title,
                description,
                eventDate: date.getTime(),
                startTime,
                endTime,
                type,
            }, event?.id);
            toast({ title: "Evento Guardado", description: "El calendario ha sido actualizado." });
            onOpenChange(false);
        } catch (error) {
            toast({ title: "Error", description: "No se pudo guardar el evento.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleDelete = async () => {
        if (!event) return;
        setIsSaving(true);
        try {
            await deleteCalendarEvent(event.id);
            toast({ title: "Evento Eliminado", description: "El evento fue eliminado del calendario." });
            onOpenChange(false);
        } catch (error) {
            toast({ title: "Error", description: "No se pudo eliminar el evento.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{event ? 'Editar Evento' : 'Crear Nuevo Evento'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="event-title">Título del Evento</Label>
                        <Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="grid gap-2">
                        <Label>Fecha</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? format(date, "PPP", { locale: es }) : <span>Seleccione fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={date} onSelect={setDate} initialFocus locale={es} />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2"><Label htmlFor="start-time">Hora Inicio (Opc)</Label><Input id="start-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></div>
                        <div className="grid gap-2"><Label htmlFor="end-time">Hora Fin (Opc)</Label><Input id="end-time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></div>
                    </div>
                    <div className="grid gap-2">
                        <Label>Tipo de Evento</Label>
                        <Select value={type} onValueChange={(v) => setType(v as EventType)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Reunion"><Handshake className="inline h-4 w-4 mr-2" />Reunión</SelectItem>
                                <SelectItem value="Material/Equipos"><Truck className="inline h-4 w-4 mr-2" />Material/Equipos</SelectItem>
                                <SelectItem value="Mantenimiento"><Settings2 className="inline h-4 w-4 mr-2" />Mantenimiento</SelectItem>
                                <SelectItem value="Destacado"><Star className="inline h-4 w-4 mr-2" />Destacado</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="event-description">Descripción (Opcional)</Label>
                        <Textarea id="event-description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>
                </div>
                <DialogFooter className="justify-between">
                    {event ? (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" disabled={isSaving}>
                                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                                    <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará permanentemente el evento "{event.title}".</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    ) : <div></div>}
                     <Button onClick={handleSubmit} disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {event ? 'Guardar Cambios' : 'Crear Evento'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
