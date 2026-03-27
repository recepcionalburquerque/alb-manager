// src/app/dashboard/almacen/terminales/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, CheckCircle, Loader2, FileDown, Voicemail, PenSquare, ChevronDown, History } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Terminal, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, Timestamp, query, where, orderBy, getDocs } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { TerminalForm } from '@/components/terminal-form';
import { TerminalImporter } from '@/components/terminal-importer';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { RegistrarConsumoTerminalDialog } from '@/components/registrar-consumo-terminal-dialog';
import { RegistrarIngresoTerminalDialog } from '@/components/registrar-ingreso-terminal-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { OT } from '@/lib/types';
import { useTabSession } from '@/hooks/use-tab-session';
import { registerTerminalConsumption } from '@/lib/firestore';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon } from 'lucide-react';

const ITEMS_PER_PAGE = 15;

const getMedidasDisplay = (item: Terminal) => {
    switch (item.tipo) {
        case 'Ojal':
            return `${item.seccion} - Ø${item.diametroOjal}`;
        case 'Pala':
            return `${item.subtipo} ${item.ancho}mm`;
        case 'Tubo de Empalme':
            return `P/ Cable ${item.seccion}`;
        default:
            return 'N/A';
    }
}

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Terminal | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
    const [history, setHistory] = useState<HistorialMovimientoAlmacen[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (isOpen && item) {
            setIsLoading(true);
            const q = query(
                collection(db, 'historial_movimientos_almacen'), 
                where('itemId', '==', item.id),
                orderBy('fecha', 'desc')
            );
            const unsubscribe = onSnapshot(q, (snapshot) => {
                setHistory(snapshot.docs.map(doc => doc.data() as HistorialMovimientoAlmacen));
                setIsLoading(false);
            });
            return () => unsubscribe();
        }
    }, [isOpen, item]);

    const getMovementTypeStyle = (type: HistorialMovimientoAlmacen['tipoMovimiento']) => {
        switch(type) {
            case 'Ingreso por Compra': return 'text-green-600 font-medium';
            case 'Salida por Consumo': return 'text-red-600 font-medium';
            default: return '';
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Historial de Movimientos: Terminal {item ? getMedidasDisplay(item) : ''}</DialogTitle>
                    <DialogDescription>Registro de todas las entradas y salidas para este ítem.</DialogDescription>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                    {isLoading ? (
                         <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : history.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Movimiento</TableHead>
                                    <TableHead>Cantidad</TableHead>
                                    <TableHead>Asociado a</TableHead>
                                    <TableHead>Usuario</TableHead>
                                    <TableHead>Notas</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.map(mov => (
                                    <TableRow key={mov.id}>
                                        <TableCell>{format(new Date(mov.fecha), 'dd/MM/yyyy HH:mm', { locale: es })}</TableCell>
                                        <TableCell>{mov.tipoMovimiento}</TableCell>
                                        <TableCell className={getMovementTypeStyle(mov.tipoMovimiento)}>
                                            {mov.tipoMovimiento === 'Ingreso por Compra' ? `+${mov.cantidad}` : mov.cantidad} ud.
                                        </TableCell>
                                        <TableCell>
                                            <p className="font-mono text-xs">{mov.otInfo?.id || 'N/A'}</p>
                                            <p className="text-xs text-muted-foreground">{mov.otInfo?.cliente}</p>
                                        </TableCell>
                                        <TableCell>{mov.userName}</TableCell>
                                        <TableCell className="text-xs text-muted-foreground">{mov.notas}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center text-muted-foreground py-10">No hay movimientos registrados para este ítem.</p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};


export default function TerminalesPage() {
    const [terminales, setTerminales] = useState<Terminal[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedTerminal, setSelectedTerminal] = useState<Terminal | null>(null);
    const [editingTerminal, setEditingTerminal] = useState<Terminal | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_terminales'), snapshot => {
            setTerminales(snapshot.docs.map(doc => doc.data() as Terminal));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredTerminales = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return terminales.filter(item => 
            (item.seccion && item.seccion.toLowerCase().includes(query)) ||
            (item.tipo && item.tipo.toLowerCase().includes(query)) ||
            (item.subtipo && item.subtipo.toLowerCase().includes(query)) ||
            (item.diametroOjal && item.diametroOjal.toLowerCase().includes(query))
        ).sort((a, b) => {
            const typeCompare = a.tipo.localeCompare(b.tipo);
            if (typeCompare !== 0) return typeCompare;
            const seccionA = parseFloat(a.seccion) || 0;
            const seccionB = parseFloat(b.seccion) || 0;
            return seccionA - seccionB;
        });
    }, [terminales, searchQuery]);

    const paginatedTerminales = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredTerminales.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredTerminales, currentPage]);

    const totalPages = Math.ceil(filteredTerminales.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Terminal) => {
        try {
            const docRef = doc(db, 'almacen_terminales', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El terminal ${data.seccion} ha sido guardado.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el terminal.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Terminal) => {
        try {
            await deleteDoc(doc(db, 'almacen_terminales', item.id));
            toast({
                title: "Eliminado",
                description: `El terminal ha sido eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
         const dataToExport = filteredTerminales.map(item => ({
            'Tipo': item.tipo,
            'Sección (mm²)': item.seccion,
            'Ø Ojal (pulgadas)': item.diametroOjal,
            'Subtipo (Pala)': item.subtipo,
            'Ancho Pala (mm)': item.ancho,
            'Cantidad': item.cantidad,
            'Stock Mínimo': item.stockMinimo,
            'Costo Unitario (AR$)': item.costoUnitario,
        }));
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Terminales");
        XLSX.writeFile(wb, "export_terminales.xlsx");
    };

    const handleRowClick = (item: Terminal) => {
        setSelectedTerminal(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Voicemail /> Gestión de Terminales</h1>
                    <p className="text-muted-foreground">Inventario de terminales, punteras y tubos de empalme.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <div className="flex rounded-md shadow-sm">
                        <Button onClick={() => { setEditingTerminal(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Terminal
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="default" size="icon" className="rounded-l-none w-10 border-l border-primary-foreground/20">
                                    <ChevronDown className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => setIsIngresoOpen(true)}>
                                    Ingresar Stock
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
            <Card>
                <CardHeader>
                     <div className="flex flex-col sm:flex-row gap-4 items-end">
                        <div className="grid gap-1.5 w-full sm:w-auto">
                            <Label htmlFor="search-input">Buscar por Medida o Tipo</Label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    id="search-input"
                                    placeholder="Ej: 4mm, 5/32, Pala..." 
                                    className="pl-8 sm:w-[300px]" 
                                    value={searchQuery}
                                    onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                                />
                            </div>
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
                                <TableHead>Tipo</TableHead>
                                <TableHead>Medidas</TableHead>
                                <TableHead className="text-center">Cantidad</TableHead>
                                <TableHead className="text-right">Costo Unitario</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedTerminales.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell><Badge variant="outline">{item.tipo}</Badge></TableCell>
                                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>
                                        {getMedidasDisplay(item)}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{item.cantidad}</span>
                                            {item.cantidad <= item.stockMinimo && (
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <AlertTriangle className="h-4 w-4 text-destructive" />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Stock bajo ({item.stockMinimo} min), se recomienda repedir.</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.costoUnitario)}</TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem onSelect={() => handleRowClick(item)}>
                                                        <History className="mr-2 h-4 w-4" /> Ver Historial
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onSelect={() => { setEditingTerminal(item); setIsFormOpen(true); }}>
                                                        <Edit className="mr-2 h-4 w-4" /> Editar
                                                    </DropdownMenuItem>
                                                     <AlertDialogTrigger asChild>
                                                        <DropdownMenuItem className="text-red-500" onSelect={e => e.preventDefault()}>
                                                            <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                        </DropdownMenuItem>
                                                    </AlertDialogTrigger>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta acción no se puede deshacer. Se eliminará el registro del terminal.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(item)} className="bg-destructive hover:bg-destructive/90">
                                                        Sí, eliminar
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    )}
                </CardContent>
                 <CardFooter className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                        Mostrando {paginatedTerminales.length} de {filteredTerminales.length} tipos de terminal.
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

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingTerminal ? 'Editar Terminal' : 'Añadir Nuevo Terminal'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <TerminalForm terminal={editingTerminal} onSave={handleSave} />
                </DialogContent>
            </Dialog>
            
            <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Terminales</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <TerminalImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarConsumoTerminalDialog
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                terminales={terminales}
            />

            <RegistrarIngresoTerminalDialog
                isOpen={isIngresoOpen}
                onOpenChange={setIsIngresoOpen}
                terminales={terminales}
            />

            <HistoryDialog 
                item={selectedTerminal}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
        </div>
        </TooltipProvider>
    );
}

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};


// Separate component for the new Dialog
const RegistrarConsumoTerminalDialog = ({ isOpen, onOpenChange, terminales }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    terminales: Terminal[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [ots, setOts] = useState<OT[]>([]);
    const [otSearch, setOtSearch] = useState('');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [selectedTerminalId, setSelectedTerminalId] = useState('');
    const [consumoUnidades, setConsumoUnidades] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    const [notas, setNotas] = useState('');
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const fetchOts = async () => {
                const q = query(collection(db, 'ots'), where('status', 'in', ['En Proceso', 'Finalizado']));
                const snapshot = await getDocs(q);
                setOts(snapshot.docs.map(doc => doc.data() as OT));
            };
            fetchOts();
        }
    }, [isOpen]);

    const otFiltered = useMemo(() => {
        if (!otSearch) return [];
        return ots.filter(ot => ot.id.toLowerCase().includes(otSearch.toLowerCase()));
    }, [otSearch, ots]);
    
    const handleOtSelect = (ot: OT) => {
        setSelectedOt(ot);
        setOtSearch(ot.id);
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setOtSearch('');
        setSelectedOt(null);
        setSelectedTerminalId('');
        setConsumoUnidades('');
        setFecha(new Date());
        setNotas('');
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        const consumoNum = parseInt(consumoUnidades, 10);
        if (!selectedOt || !selectedTerminalId || isNaN(consumoNum) || consumoNum <= 0) {
            toast({ title: "Datos incompletos", description: "Complete todos los campos requeridos.", variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha || new Date();
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

            await registerTerminalConsumption({
                otInfo: {
                    id: selectedOt.id,
                    cliente: selectedOt.cliente || 'N/A',
                    equipo: `${selectedOt.type} ${selectedOt.power} ${selectedOt.rpm} RPM`,
                },
                terminalId: selectedTerminalId,
                consumoUnidades: consumoNum,
                fecha: finalDate.getTime(),
                notas,
            }, user);
            
            toast({
                title: "Consumo Registrado",
                description: `Se descontaron ${consumoNum} ud. de terminal.`,
            });
            resetForm();
            onOpenChange(false);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error al registrar", description: errorMessage, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const selectedTerminal = useMemo(() => terminales.find(e => e.id === selectedTerminalId), [terminales, selectedTerminalId]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg flex flex-col max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Registrar Consumo de Terminal</DialogTitle>
                    <DialogDescription>
                        Seleccione la OT, el tipo de terminal y la cantidad de unidades consumidas.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 overflow-y-auto px-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="ot-consumo">Orden de Trabajo</Label>
                        <div className="relative">
                            <Input 
                                id="ot-consumo" 
                                value={otSearch} 
                                onChange={(e) => { 
                                    setOtSearch(e.target.value); 
                                    setSelectedOt(null);
                                    setIsSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => setIsSuggestionsOpen(true)}
                                placeholder="Buscar OT..."
                                autoComplete="off"
                            />
                             {isSuggestionsOpen && otFiltered.length > 0 && (
                                <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg max-h-40 overflow-y-auto">
                                    {otFiltered.map(ot => (
                                        <div key={ot.id} className="p-2 hover:bg-muted cursor-pointer" onMouseDown={() => handleOtSelect(ot)}>
                                            {ot.id} - {ot.cliente}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {selectedOt && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50 space-y-1">
                            <p><span className="font-semibold">Cliente:</span> {selectedOt.cliente}</p>
                            <p><span className="font-semibold">Equipo:</span> {selectedOt.type} {selectedOt.power} {selectedOt.rpm} RPM</p>
                             <div className="flex items-center gap-2"><span className="font-semibold">Estado:</span> <Badge className={cn(getStatusColor(selectedOt.status))}>{selectedOt.status}</Badge></div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="terminal-select">Tipo de Terminal</Label>
                        <Select value={selectedTerminalId} onValueChange={setSelectedTerminalId}>
                            <SelectTrigger id="terminal-select">
                                <SelectValue placeholder="Seleccione un terminal..." />
                            </SelectTrigger>
                            <SelectContent>
                                {terminales.map(terminal => (
                                    <SelectItem key={terminal.id} value={terminal.id}>
                                        {getMedidasDisplay(terminal)} - Stock: {terminal.cantidad} ud.
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    
                    <div className="space-y-1.5">
                        <Label htmlFor="consumo-unidades">Consumo (unidades)</Label>
                        <Input id="consumo-unidades" type="number" placeholder="Ej: 5" value={consumoUnidades} onChange={(e) => setConsumoUnidades(e.target.value)} />
                         {selectedTerminal && <p className="text-xs text-muted-foreground pt-1">Stock disponible: {selectedTerminal.cantidad} ud.</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="fecha-consumo">Fecha</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fecha && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {fecha ? format(fecha, "dd 'de' LLLL, yyyy", { locale: es }) : <span>Seleccione fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar locale={es} mode="single" selected={fecha} onSelect={setFecha} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="notas-consumo">Notas (Opcional)</Label>
                        <Textarea id="notas-consumo" placeholder="Ej: Consumo para conexiones de bornera." value={notas} onChange={(e) => setNotas(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedOt || !selectedTerminalId || !consumoUnidades} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Consumo
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
