// src/app/dashboard/almacen/varios/history/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Calendar as CalendarIcon, FileDown, LibraryBig, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ArticuloVario, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { onUserMetadataChange } from '@/lib/firestore';
import { collection, onSnapshot, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import * as XLSX from 'xlsx';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { userDatabase } from '@/lib/mock-data';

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

export default function VariosHistoryPage() {
    const [history, setHistory] = useState<HistorialMovimientoAlmacen[]>([]);
    const [articulos, setArticulos] = useState<ArticuloVario[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const { toast } = useToast();

    // Filters and pagination
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [otIdFilter, setOtIdFilter] = useState('');
    const [movementTypeFilter, setMovementTypeFilter] = useState<'all' | HistorialMovimientoAlmacen['tipoMovimiento']>('all');
    const [itemFilter, setItemFilter] = useState('all');
    const [operarioFilter, setOperarioFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);

    const operariosList = useMemo(() => {
        return userDatabase.users.filter(u => {
            const isVisible = userMetadata[u.id]?.visibleEnTotem ?? u.visibleEnTotem ?? false;
            return u.role === 'Operario' && isVisible;
        });
    }, [userMetadata]);
    
    useEffect(() => {
        setIsLoading(true);
        const q = query(
            collection(db, 'historial_movimientos_almacen'), 
            where('categoria', '==', 'varios'),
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

        const unsubscribeArticulos = onSnapshot(collection(db, 'almacen_varios'), snapshot => {
            setArticulos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ArticuloVario)));
        });

        const unsubMetadata = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });

        return () => {
            unsubMetadata();
            unsubscribeHistory();
            unsubscribeArticulos();
        };
    }, [toast]);

    const filteredHistory = useMemo(() => {
        return history.filter(mov => {
            const dateMatch = !dateRange?.from || (mov.fecha >= dateRange.from.getTime() && mov.fecha <= (dateRange.to || dateRange.from).setHours(23, 59, 59, 999));
            const otMatch = !otIdFilter || (mov.otInfo?.id || '').toLowerCase().includes(otIdFilter.toLowerCase());
            const typeMatch = movementTypeFilter === 'all' || mov.tipoMovimiento === movementTypeFilter;
            const itemMatch = itemFilter === 'all' || mov.itemId === itemFilter;
            const operarioMatch = operarioFilter === 'all' || mov.operarioInfo?.id === operarioFilter;
            return dateMatch && otMatch && typeMatch && itemMatch && operarioMatch;
        });
    }, [history, dateRange, otIdFilter, movementTypeFilter, itemFilter, operarioFilter]);

    const paginatedHistory = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredHistory.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredHistory, currentPage]);

    const totalPages = Math.ceil(filteredHistory.length / ITEMS_PER_PAGE);

    const handleExport = () => {
        const dataToExport = filteredHistory.map(item => ({
            'Fecha': format(new Date(item.fecha), 'dd/MM/yyyy HH:mm', { locale: es }),
            'Ítem': item.itemLabel,
            'Tipo Movimiento': item.tipoMovimiento,
            'Cantidad (unidades)': item.cantidad,
            'Operario': item.operarioInfo?.name || 'N/A',
            'OT Asociada': item.otInfo?.id || 'N/A',
            'Cliente OT': item.otInfo?.cliente || 'N/A',
            'Admin': item.userName,
            'Notas': item.notas || '',
        }));
        
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Historial Varios");
        XLSX.writeFile(wb, "historial_varios.xlsx");
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <LibraryBig className="h-8 w-8 text-primary" /> Historial de Movimientos: Varios
                    </h1>
                    <p className="text-muted-foreground">Auditoría completa de todas las entradas y salidas de EPP, suministros y consumibles.</p>
                </div>
                 <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar a Excel</Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Filtros de Búsqueda</CardTitle>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 items-end">
                        <div className="grid gap-2"><Label>Rango de Fechas</Label><DateRangePicker dateRange={dateRange} onDateRangeChange={setDateRange} /></div>
                        <div className="grid gap-2"><Label>Tipo Movimiento</Label>
                            <Select value={movementTypeFilter} onValueChange={(v) => setMovementTypeFilter(v as any)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="Ingreso por Compra">Ingreso por Compra</SelectItem>
                                    <SelectItem value="Salida por Consumo">Salida por Consumo</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2"><Label>Ítem</Label>
                             <Select value={itemFilter} onValueChange={setItemFilter}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los ítems</SelectItem>
                                    {articulos.map(a => <SelectItem key={a.id} value={a.id}>{a.nombre}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2"><Label>Operario</Label>
                             <Select value={operarioFilter} onValueChange={setOperarioFilter}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los operarios</SelectItem>
                                    {operariosList.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2"><Label>Buscar por OT</Label><Input placeholder="Ej: 25-0123" value={otIdFilter} onChange={e => setOtIdFilter(e.target.value)} /></div>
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
                                <TableHead>Operario / OT</TableHead>
                                <TableHead>Admin</TableHead>
                                <TableHead>Notas</TableHead>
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
                                        <div className="flex flex-col gap-0.5">
                                            {mov.operarioInfo ? (
                                                <span className="text-xs font-semibold text-primary flex items-center gap-1">
                                                    <User className="h-3 w-3" /> {mov.operarioInfo.name}
                                                </span>
                                            ) : mov.otInfo?.id ? (
                                                <Link href={`/dashboard/ots`} className="hover:underline text-primary">
                                                    <p className="font-mono text-xs">{mov.otInfo.id}</p>
                                                    <p className="text-xs text-muted-foreground">{mov.otInfo.cliente}</p>
                                                </Link>
                                            ) : (<span className="text-muted-foreground text-xs">N/A</span>)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs">{mov.userName}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{mov.notas}</TableCell>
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
