// src/app/dashboard/almacen/aislantes/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, PenSquare, CheckCircle, Loader2, FileDown, ZapOff, History, ChevronDown, Calendar as CalendarIcon } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Aislante, OT, HistorialMovimientoAlmacen, AislanteIngresoData } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, getDocs, query, where, orderBy } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { AislanteForm } from '@/components/aislante-form';
import { AislanteImporter } from '@/components/aislante-importer';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { RegistrarConsumoAislanteDialog } from '@/components/registrar-consumo-aislante-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { registerIngresoAislante } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';

const ITEMS_PER_PAGE = 10;

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Aislante | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                    <DialogTitle>Historial de Movimientos: {item?.tipo} {item?.espesor}mm</DialogTitle>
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
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.map(mov => (
                                    <TableRow key={mov.id}>
                                        <TableCell>{format(new Date(mov.fecha), 'dd/MM/yyyy HH:mm', { locale: es })}</TableCell>
                                        <TableCell>{mov.tipoMovimiento}</TableCell>
                                        <TableCell className={getMovementTypeStyle(mov.tipoMovimiento)}>
                                            {mov.cantidad > 0 ? `+${mov.cantidad.toFixed(3)}` : mov.cantidad.toFixed(3)} Kg
                                        </TableCell>
                                        <TableCell>
                                            <p className="font-mono text-xs">{mov.otInfo?.id || mov.notas || 'N/A'}</p>
                                            <p className="text-xs text-muted-foreground">{mov.otInfo?.cliente}</p>
                                        </TableCell>
                                        <TableCell>{mov.userName}</TableCell>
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

const RegistrarIngresoDialog = ({ isOpen, onOpenChange, aislantes }: { isOpen: boolean, onOpenChange: (open: boolean) => void, aislantes: Aislante[] }) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const [selectedAislanteId, setSelectedAislanteId] = useState('');
    const [cantidad, setCantidad] = useState('');
    const [costo, setCosto] = useState('');
    const [proveedor, setProveedor] = useState('');
    const [remito, setRemito] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    
    const selectedAislante = useMemo(() => aislantes.find(a => a.id === selectedAislanteId), [aislantes, selectedAislanteId]);

    useEffect(() => {
        if (selectedAislante) {
            setCosto(String(selectedAislante.costoUnitario));
            setProveedor(selectedAislante.proveedor);
        } else {
            setCosto('');
            setProveedor('');
        }
    }, [selectedAislante]);

    const resetForm = () => {
        setSelectedAislanteId('');
        setCantidad('');
        setCosto('');
        setProveedor('');
        setRemito('');
        setFecha(new Date());
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedAislanteId || !cantidad || !fecha) {
            toast({ title: "Datos incompletos", description: "Seleccione un aislante e ingrese la cantidad y fecha.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours());
            finalDate.setMinutes(new Date().getMinutes());
            finalDate.setSeconds(new Date().getSeconds());

            const data: AislanteIngresoData = {
                aislanteId: selectedAislanteId,
                cantidad: parseFloat(cantidad),
                fecha: finalDate.getTime(),
                costoUnitario: costo ? parseFloat(costo) : undefined,
                proveedor: proveedor || undefined,
                notas: remito || undefined,
            };
            await registerIngresoAislante(data, user);
            toast({ title: "Ingreso Registrado", description: "El stock ha sido actualizado correctamente."});
            resetForm();
            onOpenChange(false);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error al Guardar", description: errorMessage, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Ingresar Stock de Aislante</DialogTitle>
                    <DialogDescription>Añada una nueva entrada de material al inventario.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="aislante-ingreso-select">Aislante</Label>
                        <Select value={selectedAislanteId} onValueChange={setSelectedAislanteId}>
                            <SelectTrigger id="aislante-ingreso-select"><SelectValue placeholder="Seleccione un ítem..." /></SelectTrigger>
                            <SelectContent>
                                {aislantes.map(a => (
                                    <SelectItem key={a.id} value={a.id}>
                                        {`${a.tipo} ${a.espesor}mm (${a.proveedor}) - Stock: ${a.cantidad.toFixed(2)} Kg`}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cantidad-ingreso">Cantidad a Ingresar (Kg)</Label>
                            <Input id="cantidad-ingreso" type="number" value={cantidad} onChange={e => setCantidad(e.target.value)} placeholder="Ej: 10.5" />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fecha-ingreso">Fecha de Ingreso</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fecha && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {fecha ? format(fecha, "dd/MM/yyyy") : <span>Seleccione fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar locale={es} mode="single" selected={fecha} onSelect={setFecha} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label>Datos de Compra (Opcional - Actualizará el ítem)</Label>
                        <div className="grid grid-cols-2 gap-4 p-3 border rounded-md">
                            <div className="space-y-1.5">
                                <Label htmlFor="costo-ingreso">Nuevo Costo por Kg</Label>
                                <Input id="costo-ingreso" type="number" value={costo} onChange={e => setCosto(e.target.value)} />
                            </div>
                             <div className="space-y-1.5">
                                <Label htmlFor="proveedor-ingreso">Nuevo Proveedor</Label>
                                <Input id="proveedor-ingreso" value={proveedor} onChange={e => setProveedor(e.target.value)} />
                            </div>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="remito-ingreso">Nº Remito o Factura (Opcional)</Label>
                        <Input id="remito-ingreso" value={remito} onChange={e => setRemito(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedAislanteId || !cantidad} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                        Confirmar Ingreso
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};


export default function AislantesPage() {
    const [aislantes, setAislantes] = useState<Aislante[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedAislante, setSelectedAislante] = useState<Aislante | null>(null);
    const [editingAislante, setEditingAislante] = useState<Aislante | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_aislantes'), snapshot => {
            setAislantes(snapshot.docs.map(doc => doc.data() as Aislante));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredAislantes = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return aislantes.filter(item => 
            item.tipo.toLowerCase().includes(query) ||
            String(item.espesor).toLowerCase().includes(query) ||
            item.proveedor.toLowerCase().includes(query)
        ).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.espesor - b.espesor);
    }, [aislantes, searchQuery]);

    const paginatedAislantes = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAislantes.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAislantes, currentPage]);

    const totalPages = Math.ceil(filteredAislantes.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Aislante) => {
        try {
            const docRef = doc(db, 'almacen_aislantes', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El aislante ${data.tipo} de ${data.espesor}mm ha sido guardado.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el aislante.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Aislante) => {
        try {
            await deleteDoc(doc(db, 'almacen_aislantes', item.id));
            toast({
                title: "Eliminado",
                description: `El aislante ${item.tipo} de ${item.espesor}mm fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredAislantes.map(item => ({
            'Tipo': item.tipo,
            'Espesor (mm)': item.espesor.toFixed(2),
            'Proveedor': item.proveedor,
            'Cantidad (Kg)': item.cantidad.toFixed(2),
            'Stock Mínimo (Kg)': item.stockMinimo.toFixed(2),
            'Costo por Kg (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));
        
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Aislantes");
        XLSX.writeFile(wb, "export_aislantes.xlsx");
    };

    const handleRowClick = (item: Aislante) => {
        setSelectedAislante(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
    const formatWeight = (amount: number) => `${amount.toFixed(2)} Kg`;

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><ZapOff /> Gestión de Aislantes</h1>
                    <p className="text-muted-foreground">Inventario de aislantes por tipo, espesor y proveedor.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <DropdownMenu>
                        <div className="flex rounded-md shadow-sm">
                            <Button onClick={() => { setEditingAislante(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Aislante
                            </Button>
                            <DropdownMenuTrigger asChild>
                                <Button variant="default" size="icon" className="rounded-l-none w-10 border-l border-primary-foreground/20">
                                    <ChevronDown className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                        </div>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setIsIngresoOpen(true)}>
                                Ingresar Stock
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por tipo, espesor o proveedor..." 
                            className="pl-8 sm:w-[300px]" 
                            value={searchQuery}
                            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        />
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
                                <TableHead>Espesor (mm)</TableHead>
                                <TableHead>Proveedor</TableHead>
                                <TableHead className="text-center">Cantidad (Kg)</TableHead>
                                <TableHead className="text-right">Costo por Kg</TableHead>
                                <TableHead className="text-center">Stock Mínimo (Kg)</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedAislantes.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.tipo}</TableCell>
                                    <TableCell className="cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.espesor.toFixed(2)}</TableCell>
                                    <TableCell className="cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.proveedor}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{formatWeight(item.cantidad)}</span>
                                            {item.cantidad <= item.stockMinimo && (
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <AlertTriangle className="h-4 w-4 text-destructive" />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Stock bajo, se recomienda repedir.</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.costoUnitario)}</TableCell>
                                    <TableCell className="text-center">{formatWeight(item.stockMinimo)}</TableCell>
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
                                                    <DropdownMenuItem onSelect={() => { setEditingAislante(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro del aislante {item.tipo} {item.espesor}mm.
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
                        Mostrando {paginatedAislantes.length} de {filteredAislantes.length} tipos de aislante.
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
                        <DialogTitle>{editingAislante ? 'Editar Aislante' : 'Añadir Nuevo Aislante'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <AislanteForm aislante={editingAislante} onSave={handleSave} />
                </DialogContent>
            </Dialog>

             <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Aislantes</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <AislanteImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarConsumoAislanteDialog 
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                aislantes={aislantes}
            />

             <RegistrarIngresoDialog 
                isOpen={isIngresoOpen}
                onOpenChange={setIsIngresoOpen}
                aislantes={aislantes}
            />

            <HistoryDialog 
                item={selectedAislante}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
        </div>
        </TooltipProvider>
    );
}
