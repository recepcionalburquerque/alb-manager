
// src/app/dashboard/admin/records-editor-operator/page.tsx
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, User } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { userDatabase } from '@/lib/mock-data';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';


const operators = userDatabase.users.filter(u => u.role === 'Operario');

export default function RecordsEditorByOperatorPage() {
    const [selectedOperatorId, setSelectedOperatorId] = useState<string>('');
    const [dateRange, setDateRange] = useState<DateRange | undefined>();

    const handleSearch = () => {
        // Logic to fetch and display data will be added in the next phase
        console.log("Buscando registros para:", selectedOperatorId, dateRange);
    };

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
                        Seleccione un operario y un rango de fechas para ver su actividad.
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
                        <Label>Rango de Fechas</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn("w-full sm:w-[300px] justify-start text-left font-normal")}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {dateRange?.from ? (
                                        dateRange.to ? (
                                            <>
                                                {format(dateRange.from, "dd 'de' LLL, y", { locale: es })} -{' '}
                                                {format(dateRange.to, "dd 'de' LLL, y", { locale: es })}
                                            </>
                                        ) : (
                                            format(dateRange.from, "dd 'de' LLL, y", { locale: es })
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
                                    defaultMonth={dateRange?.from}
                                    selected={dateRange}
                                    onSelect={setDateRange}
                                    numberOfMonths={2}
                                    locale={es}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Button onClick={handleSearch} disabled={!selectedOperatorId || !dateRange?.from}>
                        Buscar Registros
                    </Button>
                </CardContent>
            </Card>

            {/* This section will be populated in the next phases */}
            <Card>
                <CardHeader>
                    <CardTitle>Resultados</CardTitle>
                </CardHeader>
                <CardContent className="h-48 flex items-center justify-center text-muted-foreground">
                    <p>Seleccione un operario y un rango de fechas para comenzar.</p>
                </CardContent>
            </Card>
        </div>
    );
}
