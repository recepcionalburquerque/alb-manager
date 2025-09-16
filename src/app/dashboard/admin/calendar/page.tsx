
// src/app/dashboard/admin/calendar/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Filter, X, SlidersHorizontal, Loader2 } from "lucide-react";
import { format, startOfMonth, addMonths, subMonths, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay, isToday, isBefore, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from '@/lib/utils';
import { PriorityIcon } from '@/components/priority-icon';
import { onSnapshot, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { OT } from '../../ots/page';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';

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
    const [ots, setOts] = useState<OT[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [isReprogramDialogOpen, setIsReprogramDialogOpen] = useState(false);
    const [reprogramOt, setReprogramOt] = useState<OT | null>(null);
    const [newDeliveryDate, setNewDeliveryDate] = useState<Date | undefined>(undefined);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const [filters, setFilters] = useState<Record<StatusFilter, boolean>>({
        'En Proceso': true,
        'Finalizado': false, // Changed default to false
        'Ingresado': true,
    });

    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
            const firestoreOts = snapshot.docs.map(doc => doc.data() as OT);
            setOts(firestoreOts.filter(ot => ot.deliveryDate));
            setIsLoading(false);
        }, (error) => {
            console.error("Failed to fetch OTs:", error);
            setIsLoading(false);
        });
        return () => unsubscribe();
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

    const filteredOts = useMemo(() => {
        return ots.filter(ot => filters[ot.status as keyof typeof filters]);
    }, [ots, filters]);

    const selectedDateOts = useMemo(() => {
        if (!selectedDate) return [];
        return filteredOts.filter(ot => ot.deliveryDate && isSameDay(new Date(ot.deliveryDate), selectedDate));
    }, [filteredOts, selectedDate]);

    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><CalendarIcon /> Calendario de Entregas</h1>
                <p className="text-muted-foreground">Planificación y seguimiento visual de las fechas de entrega de las OTs.</p>
            </div>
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
                        <Button variant="outline"><SlidersHorizontal className="mr-2 h-4 w-4" /> Filtrar por Estado</Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4 space-y-3">
                        <Label>Mostrar por Estado:</Label>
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
                            const otsForDay = filteredOts.filter(ot => ot.deliveryDate && isSameDay(new Date(ot.deliveryDate), day));
                            const isOverdueAndNotFinished = (ot: OT) => isBefore(new Date(ot.deliveryDate!), startOfDay(new Date())) && ot.status !== 'Finalizado';
                            const otsToShow = otsForDay.slice(0, 2);
                            const remainingOts = otsForDay.length - otsToShow.length;

                            return (
                            <Dialog key={day.toString()}>
                                <DialogTrigger asChild>
                                    <div 
                                        className={cn(
                                            "border rounded-lg p-1.5 flex flex-col cursor-pointer transition-colors min-h-[120px]",
                                            !isSameMonth(day, currentMonth) && "bg-muted/50 text-muted-foreground",
                                            isToday(day) && "bg-blue-100 border-blue-300",
                                            selectedDate && isSameDay(day, selectedDate) && "bg-primary/10 border-primary ring-2 ring-primary",
                                            "hover:bg-accent/50"
                                        )}
                                        onClick={() => setSelectedDate(day)}
                                    >
                                        <time dateTime={format(day, "yyyy-MM-dd")} className="font-medium text-sm">
                                            {format(day, "d")}
                                        </time>
                                        <div className="flex-1 overflow-y-auto space-y-1.5 mt-1 text-left text-xs">
                                            {otsToShow.map(ot => {
                                                const isOverdue = isOverdueAndNotFinished(ot);
                                                return (
                                                <div key={ot.id} className={cn("p-1.5 rounded-md text-white shadow", getStatusColor(ot.status, isOverdue))}>
                                                    <div className="flex justify-between items-start">
                                                        <p className="font-bold truncate">{ot.id}</p>
                                                        <PriorityIcon priority={ot.prioridad} className="h-5 w-5 flex-shrink-0" />
                                                    </div>
                                                    <p className="truncate text-white/90">{ot.cliente}</p>
                                                </div>
                                            )})}
                                            {remainingOts > 0 && (
                                                <p className="text-center font-bold text-muted-foreground mt-2 text-xs">
                                                    +{remainingOts} OT(s) más
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                {otsForDay.length > 0 && (
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Entregas del {format(day, "dd 'de' LLLL", { locale: es })}</DialogTitle>
                                        </DialogHeader>
                                        <ul className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                                            {otsForDay.map(ot => {
                                                 const isOverdue = isOverdueAndNotFinished(ot);
                                                 return(
                                                    <li key={ot.id} className="p-3 rounded-lg border bg-card hover:bg-muted/50">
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
                                                        <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => { setReprogramOt(ot); setNewDeliveryDate(ot.deliveryDate ? new Date(ot.deliveryDate) : undefined); setIsReprogramDialogOpen(true); }}>
                                                            Reprogramar
                                                        </Button>
                                                    </li>
                                                )
                                            })}
                                        </ul>
                                    </DialogContent>
                                )}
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
    </div>
    );
}
