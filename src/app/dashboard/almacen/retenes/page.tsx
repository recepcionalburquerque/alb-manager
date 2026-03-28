// src/app/dashboard/almacen/retenes/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, CheckCircle, Loader2, FileDown, Torus, ChevronDown, History } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Reten, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, Timestamp, query, where, orderBy } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { RetenImporter } from '@/components/reten-importer';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RegistrarIngresoRetenDialog } from '@/components/registrar-ingreso-reten-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';


const retenSchema = z.object({
    tipo: z.enum(['Retén', 'V-Ring']),
    diametroInterior: z.coerce.number().positive("Debe ser un número positivo."),
    diametroExterior: z.coerce.number().optional(),
    espesor: z.coerce.number().optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
}).refine(data => {
    if (data.tipo === 'Retén') {
        return data.diametroExterior && data.diametroExterior > 0 && data.espesor && data.espesor > 0;
    }
    return true;
}, {
    message: "Para 'Retén', el Ø Exterior y el Espesor son requeridos.",
    path: ["diametroExterior"],
});


type RetenFormData = z.infer<typeof retenSchema>;

const ITEMS_PER_PAGE = 10;

// Form Component
const RetenForm = ({ reten, onSave }: { reten?: Reten, onSave: (data: Reten) => Promise<void> }) => {
    const { register, handleSubmit, watch, control, formState: { errors, isSubmitting } } = useForm<RetenFormData>({
        resolver: zodResolver(retenSchema),
        defaultValues: reten || { tipo: 'Retén', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const tipoSeleccionado = watch('tipo');

    const onSubmit = async (data: RetenFormData) => {
        const esReten = data.tipo === 'Retén';
        const medidas = esReten
          ? `${data.diametroInterior}-${data.diametroExterior}-${data.espesor}`
          : `V-${data.diametroInterior}`;
        
        const finalData: Reten = {
            ...reten,
            id: reten?.id || medidas,
            medidas: medidas,
            tipo: data.tipo,
            diametroInterior: data.diametroInterior,
            diametroExterior: esReten ? data.diametroExterior || 0 : 0,
            espesor: esReten ? data.espesor || 0 : 0,
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario,
            stockMinimo: data.stockMinimo,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-1">
                    <Label htmlFor="tipo">Tipo de Sello</Label>
                    <Controller
                        name="tipo"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="tipo"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Retén">Retén (3 medidas)</SelectItem>
                                    <SelectItem value="V-Ring">V-Ring (1 medida)</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="diametroInterior">Ø Interior</Label>
                    <Input id="diametroInterior" type="number" step="any" {...register('diametroInterior')} />
                    {errors.diametroInterior && <p className="text-sm text-destructive">{errors.diametroInterior.message}</p>}
                </div>
            </div>
            
            {tipoSeleccionado === 'Retén' && (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in-50">
                     <div className="space-y-1">
                        <Label htmlFor="diametroExterior">Ø Exterior</Label>
                        <Input id="diametroExterior" type="number" step="any" {...register('diametroExterior')} />
                        {errors.diametroExterior && <p className="text-sm text-destructive">{errors.diametroExterior.message}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="espesor">Espesor</Label>
                        <Input id="espesor" type="number" step="any" {...register('espesor')} />
                        {errors.espesor && <p className="text-sm text-destructive">{errors.espesor.message}</p>}
                    </div>
                </div>
            )}
           
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
                <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad</Label>
                    <Input id="cantidad" type="number" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo Unitario (AR$)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo</Label>
                    <Input id="stockMinimo" type="number" {...register('stockMinimo')} />
                    {errors.stockMinimo && <p className="text-sm text-destructive">{errors.stockMinimo.message}</p>}
                </div>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
            </Button>
        </form>
    );
};

const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Reten | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                    <DialogTitle>Historial de Movimientos: Sello {item?.medidas}</DialogTitle>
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
                                            {mov.cantidad > 0 ? `+${mov.cantidad}` : mov.cantidad} ud.
                                        </TableCell>
                                        <TableCell>
                                            <p className="font-mono text-xs">{mov.otInfo?.id || mov.notas || 'Almacén'}</p>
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


export default function RetenesPage() {
    const [retenes, setRetenes] = useState<Reten[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedReten, setSelectedReten] = useState<Reten | null>(null);
    const [editingReten, setEditingReten] = useState<Reten | undefined>(undefined);
    const { toast } = useToast();
    
    const [searchFilters, setSearchFilters] = useState({ interior: '', exterior: '', espesor: '' });
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_retenes'), snapshot => {
            setRetenes(snapshot.docs.map(doc => doc.data() as Reten));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredRetenes = useMemo(() => {
        return retenes.filter(item => {
            const matchInterior = searchFilters.interior === '' || String(item.diametroInterior).startsWith(searchFilters.interior);
            const matchExterior = searchFilters.exterior === '' || String(item.diametroExterior).startsWith(searchFilters.exterior);
            const matchEspesor = searchFilters.espesor === '' || String(item.espesor).startsWith(searchFilters.espesor);
            return matchInterior && matchExterior && matchEspesor;
        }).sort((a,b) => a.diametroInterior - b.diametroInterior || a.diametroExterior - b.diametroExterior || a.espesor - b.espesor);
    }, [retenes, searchFilters]);

    const paginatedRetenes = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredRetenes.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredRetenes, currentPage]);

    const totalPages = Math.ceil(filteredRetenes.length / ITEMS_PER_PAGE);
    
     const handleFilterChange = (field: keyof typeof searchFilters, value: string) => {
        setSearchFilters(prev => ({ ...prev, [field]: value }));
        setCurrentPage(1);
    };

    const handleSave = async (data: Reten) => {
        try {
            const docRef = doc(db, 'almacen_retenes', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El sello ${data.medidas} ha sido guardado exitosamente.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el sello.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Reten) => {
        try {
            await deleteDoc(doc(db, 'almacen_retenes', item.id));
            toast({
                title: "Eliminado",
                description: `El sello ${item.medidas} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };
    
    const handleExport = () => {
        const dataToExport = filteredRetenes.map(item => ({
            'Medidas': item.medidas,
            'Cantidad': item.cantidad,
            'Stock Mínimo': item.stockMinimo,
            'Costo Unitario (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));
        
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Retenes");
        XLSX.writeFile(wb, "export_retenes.xlsx");
    };

    const handleRowClick = (item: Reten) => {
        setSelectedReten(item);
        setIsHistoryOpen(true);
    };


    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Torus /> Gestión de Retenes y V-Rings</h1>
                    <p className="text-muted-foreground">Inventario de sellos por medidas.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                     <div className="flex rounded-md shadow-sm">
                        <Button onClick={() => { setEditingReten(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Sello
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
                        <div className="grid gap-1.5">
                            <Label htmlFor="search-interior">Buscar por Ø Interior</Label>
                            <Input 
                                id="search-interior"
                                placeholder="Ej: 25" 
                                value={searchFilters.interior}
                                onChange={e => handleFilterChange('interior', e.target.value)}
                            />
                        </div>
                         <div className="grid gap-1.5">
                            <Label htmlFor="search-exterior">Buscar por Ø Exterior</Label>
                            <Input 
                                id="search-exterior"
                                placeholder="Ej: 47" 
                                value={searchFilters.exterior}
                                onChange={e => handleFilterChange('exterior', e.target.value)}
                            />
                        </div>
                         <div className="grid gap-1.5">
                            <Label htmlFor="search-espesor">Buscar por Espesor</Label>
                            <Input 
                                id="search-espesor"
                                placeholder="Ej: 7" 
                                value={searchFilters.espesor}
                                onChange={e => handleFilterChange('espesor', e.target.value)}
                            />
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
                                <TableHead>Medidas</TableHead>
                                <TableHead className="text-center">Cantidad</TableHead>
                                <TableHead className="text-right">Costo Unitario</TableHead>
                                <TableHead className="text-center">Stock Mínimo</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedRetenes.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.medidas}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{item.cantidad}</span>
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
                                    <TableCell className="text-center">{item.stockMinimo}</TableCell>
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
                                                    <DropdownMenuItem onSelect={() => { setEditingReten(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro del sello {item.medidas}.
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
                        Mostrando {paginatedRetenes.length} de {filteredRetenes.length} sellos.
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
                        <DialogTitle>{editingReten ? 'Editar Sello' : 'Añadir Nuevo Sello'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <RetenForm reten={editingReten} onSave={handleSave} />
                </DialogContent>
            </Dialog>

            <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Retenes</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <RetenImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarIngresoRetenDialog 
                isOpen={isIngresoOpen}
                onOpenChange={setIsIngresoOpen}
                retenes={retenes}
            />

            <HistoryDialog 
                item={selectedReten}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
        </div>
        </TooltipProvider>
    );
}
