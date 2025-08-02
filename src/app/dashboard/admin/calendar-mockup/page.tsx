// src/app/dashboard/admin/calendar-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { format, startOfMonth, addMonths, subMonths, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay, getDay } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from '@/lib/utils';
import { PriorityIcon } from '@/components/priority-icon';

// Mock data de OTs con fechas de entrega
const mockOts = [
  { id: 'OT-24001', cliente: 'Acindar', status: 'En Proceso', prioridad: 'Alto', deliveryDate: new Date(2024, 7, 15) },
  { id: 'OT-24003', cliente: 'Arcor', status: 'En Proceso', prioridad: 'Urgente', deliveryDate: new Date(2024, 7, 9) },
  { id: 'OT-24002', cliente: 'Loma Negra', status: 'Finalizado', prioridad: 'Normal', deliveryDate: new Date(2024, 7, 9) },
  { id: 'OT-24005', cliente: 'Techint', status: 'En Proceso', prioridad: 'Normal', deliveryDate: new Date(2024, 7, 22) },
  { id: 'OT-24004', cliente: 'Siderar', status: 'En Proceso', prioridad: 'Alto', deliveryDate: new Date(2024, 8, 5) },
  { id: 'OT-24006', cliente: 'YPF', status: 'Finalizado', prioridad: 'Normal', deliveryDate: new Date(2024, 7, 29) },
];

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 border-blue-600 text-white";
        case 'Finalizado': return "bg-green-600 border-green-700 text-white";
        default: return "bg-gray-400";
    }
};

export default function CalendarMockupPage() {
    const [currentMonth, setCurrentMonth] = useState(new Date(2024, 7, 1)); // Agosto 2024 para el ejemplo
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date(2024, 7, 9));
    const [filters, setFilters] = useState({
        'En Proceso': true,
        'Finalizado': true,
    });

    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(addMonths(startOfMonth(currentMonth), 1), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    const filteredOts = mockOts.filter(ot => filters[ot.status as keyof typeof filters]);
    const selectedDateOts = filteredOts.filter(ot => ot.deliveryDate && isSameDay(ot.deliveryDate, selectedDate || new Date()));

    return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
       <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-2"><CalendarIcon /> Simulación: Calendario de Entregas</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una propuesta visual para la nueva vista de calendario. Permitirá a coordinadores y administradores planificar y visualizar la carga de trabajo futura. Nada aquí es funcional.
            </p>
        </div>
        
        <div className="w-full max-w-7xl flex flex-col lg:flex-row gap-8">
            {/* Panel de Filtros y Detalles */}
            <div className="w-full lg:w-1/4 lg:max-w-xs flex-shrink-0 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Filtros</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Label>Mostrar por Estado:</Label>
                         <div className="flex items-center space-x-2">
                            <Checkbox id="en-proceso" checked={filters['En Proceso']} onCheckedChange={(checked) => setFilters(f => ({ ...f, 'En Proceso': !!checked }))} />
                            <Label htmlFor="en-proceso" className="font-normal flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-blue-500"></span> En Proceso
                            </Label>
                        </div>
                         <div className="flex items-center space-x-2">
                            <Checkbox id="finalizado" checked={filters.Finalizado} onCheckedChange={(checked) => setFilters(f => ({ ...f, Finalizado: !!checked }))} />
                            <Label htmlFor="finalizado" className="font-normal flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-green-600"></span> Finalizado
                            </Label>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Entregas del Día</CardTitle>
                        <CardDescription>
                            {selectedDate ? format(selectedDate, "dd 'de' LLLL, yyyy", { locale: es }) : 'Seleccione un día'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {selectedDateOts.length > 0 ? (
                            <ul className="space-y-3">
                                {selectedDateOts.map(ot => (
                                    <li key={ot.id} className="p-2 rounded-md border bg-card hover:bg-muted/50 cursor-pointer">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-semibold text-sm">{ot.id}</p>
                                                <p className="text-xs text-muted-foreground">{ot.cliente}</p>
                                            </div>
                                            <PriorityIcon priority={ot.prioridad as any} className="h-6 w-6" />
                                        </div>
                                        <Badge variant="outline" className={cn("mt-2 text-xs", getStatusColor(ot.status))}>{ot.status}</Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">No hay entregas programadas para este día.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
            
            {/* Calendario Principal */}
            <div className="flex-1">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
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
                        </div>
                        <Button variant="outline" onClick={() => setCurrentMonth(new Date())}>Hoy</Button>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-7 gap-1 text-center font-semibold text-muted-foreground text-sm">
                            {weekDays.map(day => <div key={day}>{day}</div>)}
                        </div>
                        <div className="grid grid-cols-7 grid-rows-6 gap-1 mt-2">
                            {days.map(day => {
                                const otsForDay = filteredOts.filter(ot => ot.deliveryDate && isSameDay(ot.deliveryDate, day));
                                return (
                                <div 
                                    key={day.toString()} 
                                    className={cn(
                                        "h-28 border rounded-md p-1.5 flex flex-col cursor-pointer transition-colors",
                                        !isSameMonth(day, currentMonth) && "bg-muted/50 text-muted-foreground",
                                        isSameDay(day, new Date()) && "bg-blue-100 border-blue-300",
                                        selectedDate && isSameDay(day, selectedDate) && "bg-primary/10 border-primary ring-2 ring-primary",
                                        "hover:bg-accent/50"
                                    )}
                                    onClick={() => setSelectedDate(day)}
                                >
                                    <time dateTime={format(day, "yyyy-MM-dd")} className="font-medium text-sm">
                                        {format(day, "d")}
                                    </time>
                                    <div className="flex-1 overflow-y-auto space-y-1 mt-1 text-left text-xs">
                                        {otsForDay.map(ot => (
                                            <div key={ot.id} className={cn("p-1 rounded-sm text-white", getStatusColor(ot.status))}>
                                                <p className="font-bold truncate">{ot.id}</p>
                                                <p className="truncate">{ot.cliente}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
    );
}
