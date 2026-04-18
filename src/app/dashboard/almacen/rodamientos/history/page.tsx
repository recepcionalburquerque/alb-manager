// src/app/dashboard/almacen/rodamientos/history/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Calendar as CalendarIcon, FileDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Rodamiento, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { cn, formatCurrencyARS } from '@/lib/utils';
import Link from 'next/link';

const ITEMS_PER_PAGE = 15;

const getMovementTypeStyle = (type: HistorialMovimientoAlmacen['tipoMovimiento']) => {
    switch(type) {
        case 'Ingreso por Compra': return 'text-green-600 font-medium';
        case 'Salida por Consumo': return 'text-red-600 font-medium';
        default: return '';
    }
};

const DateRangePicker = ({ dateRange, onDateRangeChange }: { dateRange: DateRange | undefined, onDateRangeChange: (range: DateRange | undefined) => void }) => (
    <Popover>
        <PopoverTrigger asChild>
            <Button
                variant={"outline"}
                className={cn("w-full sm:w-[280px] justify-start text-left font-normal bg-white")}
            >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                    dateRange.to ? (
                        <>{format(dateRange.from, "dd LLL, y", { locale: es })} - {format(dateRange.to, "dd LLL, y", { locale: es })}</>
                    ) : (
                        format(dateRange.from, "dd LLL, y", { locale: es })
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
                onSelect={onDateRangeChange}
                numberOfMonths={2}
                locale={es}
            />
        </PopoverContent>
    </Popover>
);

export default function RodamientosHistoryPage() {
    const [history, setHistory] = useState<HistorialMovimientoAlmacen[]>([]);
    const [rodamientos, setRodamientos] = useState<Rodamiento[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    // Filters and pagination
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [otIdFilter, setOtIdFilter] = useState('');
    const [movementTypeFilter, setMovementTypeFilter] = useState<'all' | HistorialMovimientoAlmacen['tipoMovimiento']>('all');
    const [itemFilter, setItemFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const q = query(
            collection(db, 'historial_movimientos_almacen'), 
            where('categoria', '==', 'rodamiento'),
            orderBy('fecha', 'desc')
        );

        const unsubscribeHistory = onSnapshot(q, snapshot => {
            const data = snapshot.docs.map(doc => {
                const docData = doc.data() as { fecha: Timestamp | number } & Omit<HistorialMovimientoAlmacen, 'fecha'>;
                let fechaMillis: number;
                if (docData.fecha instanceof Timestamp) {
                    fechaMillis = docData.fecha.toMillis();
                } else if (typeof docData.fecha === 'number') {
                    fechaMillis = docData.fecha;
                } else {
                    fechaMillis = new Date().getTime(); // Fallback
                }
                return { ...docData, fecha: fechaMillis } as HistorialMovimientoAlmacen;
            });
            setHistory(data);
            setIsLoading(false);
        }, (error) => {
            toast({ title: 'Error', description: 'No se pudo cargar el historial.', variant: 'destructive' });
            console.error("Error fetching history:", error);
            setIsLoading(false);
        });

        const unsubscribeRodamientos = onSnapshot(collection(db, 'almacen_rodamientos'), snapshot => {
            setRodamientos(snapshot.docs.map(doc => doc.data() as Rodamiento));
        });

        return () => {
            unsubscribeHistory();
            unsubscribeRodamientos();
        };
    }, [toast]);

    const filteredHistory = useMemo(() => {
        return history.filter(mov => {
            const dateMatch = !dateRange?.from || (mov.fecha >= dateRange.from.getTime() && mov.fecha <= (dateRange.to || dateRange.from).setHours(23, 59, 59, 999));
            const otMatch = !otIdFilter || mov.otInfo?.id.toLowerCase().includes(otIdFilter.toLowerCase());
            const typeMatch = movementTypeFilter === 'all' || mov.tipoMovimiento === movementTypeFilter;
            const itemMatch = itemFilter === 'all' || mov.itemId === itemFilter;
            return dateMatch && otMatch && typeMatch && itemMatch;
        });
    }, [history, dateRange, otIdFilter, movementTypeFilter, itemFilter]);

    const paginatedHistory = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredHistory.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredHistory, currentPage]);

    const totalPages = Math.ceil(filteredHistory.length / ITEMS_PER_PAGE);

    const handleExport = async () => {
        try {
            const XLSX = await import('xlsx');
            const dataToExport = filteredHistory.map(item => ({
                'Fecha': format(new Date(item.fecha), 'dd/MM/yyyy HH:mm', { locale: es }),
                'Ítem': item.itemLabel,
                'Tipo Movimiento': item.tipoMovimiento,
                'Cantidad': item.cantidad,
                'OT Asociada': item.otInfo?.id || 'N/A',
                'Cliente OT': item.otInfo?.cliente || 'N/A',
                'Usuario': item.userName,
                'Costo ARS': item.costoUnitario,
                'Notas': item.notas || '',
            }));
            
            const ws = XLSX.utils.json_to_sheet(dataToExport);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Historial Rodamientos");
            XLSX.writeFile(wb, "historial_rodamientos.xlsx");
        } catch (error) {
            toast({ title: "Error", description: "No se pudo generar el archivo Excel.", variant: "destructive" });
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        Historial de Movimientos: Rodamientos
                    </h1>
                    <p className="text-muted-foreground">Auditoría completa de todas las entregas a OT e ingresos de stock.</p>
                </div>
                 <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar a Excel</Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Filtros de Búsqueda</CardTitle>
                    <div className="flex flex-col sm:flex-row gap-4 pt-4 items-end">
                        <div className="grid gap-2 w-full sm:w-auto"><Label>Rango de Fechas</Label><DateRangePicker dateRange={dateRange} onDateRangeChange={setDateRange} /></div>
                        <div className="grid gap-2 w-full sm:w-auto"><Label>Buscar por OT</Label><Input placeholder="Ej: 25-0123" value={otIdFilter} onChange={e => setOtIdFilter(e.target.value)} /></div>
                        <div className="grid gap-2 w-full sm:w-auto"><Label>Tipo de Movimiento</Label>
                            <Select value={movementTypeFilter} onValueChange={(v) => setMovementTypeFilter(v as any)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="Ingreso por Compra">Ingreso por Compra</SelectItem>
                                    <SelectItem value="Salida por Consumo">Salida por Consumo (Vale)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2 w-full sm:w-auto"><Label>Ítem Específico</Label>
                             <Select value={itemFilter} onValueChange={setItemFilter}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los ítems</SelectItem>
                                    {rodamientos.map(r => <SelectItem key={r.id} value={r.id}>{r.numeracion} ({r.marca})</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Ítem</TableHead>
                                <TableHead>Movimiento</TableHead>
                                <TableHead>Cantidad</TableHead>
                                <TableHead>Asociado a</TableHead>
                                <TableHead>Usuario</TableHead>
                                <TableHead>Costo ARS</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedHistory.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.fecha), 'dd/MM/yy HH:mm', { locale: es })}</TableCell>
                                    <TableCell className="font-medium">{mov.itemLabel}</TableCell>
                                    <TableCell>{mov.tipoMovimiento}</TableCell>
                                    <TableCell className={getMovementTypeStyle(mov.tipoMovimiento)}>
                                        {mov.tipoMovimiento === 'Ingreso por Compra' ? `+${mov.cantidad}` : mov.cantidad} ud.
                                    </TableCell>
                                    <TableCell>
                                        {mov.otInfo?.id ? (
                                            <Link href={`/dashboard/ots`} className="hover:underline text-primary">
                                                <p className="font-mono text-xs">{mov.otInfo.id}</p>
                                                <p className="text-xs">{mov.otInfo.cliente}</p>
                                            </Link>
                                        ) : (<span className="text-muted-foreground">Almacén</span>)}
                                    </TableCell>
                                    <TableCell>{mov.userName}</TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {mov.costoUnitario ? formatCurrencyARS(mov.costoUnitario) : '-'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    )}
                     {filteredHistory.length === 0 && !isLoading && (
                        <div className="text-center py-10 text-muted-foreground">
                            No se encontraron movimientos para los filtros seleccionados.
                        </div>
                     )}
                </CardContent>
                 <CardFooter className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                        Mostrando {paginatedHistory.length} de {filteredHistory.length} movimientos.
                    </span>
                    {totalPages > 1 && (
                    <div className="flex items-center gap-4">
                        <span>Página {currentPage} de {totalPages}</span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Anterior</Button>
                            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Siguiente</Button>
                        </div>
                    </div>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
}
