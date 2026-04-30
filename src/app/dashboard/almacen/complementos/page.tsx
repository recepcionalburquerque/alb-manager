// src/app/dashboard/almacen/complementos/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, CheckCircle, Loader2, FileDown, Combine, ChevronDown, History, Package, PenSquare, User } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Complemento, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, Timestamp, query, where, orderBy } from 'firebase/firestore';
import Link from 'next/link';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { RegistrarIngresoComplementoDialog } from '@/components/registrar-ingreso-complemento-dialog';
import { RegistrarConsumoComplementoDialog } from '@/components/registrar-consumo-complemento-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const complementoSchema = z.object({
    nombre: z.string().min(1, "El nombre es requerido."),
    categoria: z.string().optional(),
    descripcion: z.string().optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type ComplementoFormData = z.infer<typeof complementoSchema>;

const ITEMS_PER_PAGE = 10;

// Form Component
const ComplementoForm = ({ complemento, onSave }: { complemento?: Complemento, onSave: (data: Complemento) => Promise<void> }) => {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ComplementoFormData>({
        resolver: zodResolver(complementoSchema),
        defaultValues: complemento || { cantidad: 0, costoUnitario: 0, stockMinimo: 0, categoria: '', descripcion: '' }
    });

    const onSubmit = async (data: ComplementoFormData) => {
        const finalData: Complemento = {
            ...complemento,
            id: complemento?.id || `${Date.now()}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        } as Complemento;
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="nombre">Nombre del Artículo</Label>
                    <Input id="nombre" {...register('nombre')} placeholder="Ej: PTC 130°, AVR..." />
                    {errors.nombre && <p className="text-sm text-destructive">{errors.nombre.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="categoria">Categoría</Label>
                    <Input id="categoria" {...register('categoria')} placeholder="Ej: Selladores, Lubricantes..." />
                    {errors.categoria && <p className="text-sm text-destructive">{errors.categoria.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo</Label>
                    <Input id="stockMinimo" type="number" {...register('stockMinimo')} />
                    {errors.stockMinimo && <p className="text-sm text-destructive">{errors.stockMinimo.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="cantidad">Stock Inicial</Label>
                    <Input id="cantidad" type="number" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo por Unidad (ARS)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="descripcion">Descripción / Notas Adicionales</Label>
                    <Input id="descripcion" {...register('descripcion')} placeholder="Detalles sobre el uso, modelo..." />
                </div>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
            </Button>
        </form>
    );
};

const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Complemento | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HistorialMovimientoAlmacen)));
                setIsLoading(false);
            });
            return () => unsubscribe();
        }
    }, [isOpen, item]);

    const getMovementTypeStyle = (type: HistorialMovimientoAlmacen['tipoMovimiento']) => {
        switch (type) {
            case 'Ingreso por Compra': return 'text-green-600 font-medium';
            case 'Salida por Consumo': return 'text-red-600 font-medium';
            default: return '';
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Historial de Movimientos: {item?.nombre}</DialogTitle>
                    <DialogDescription>Registro de todas las entradas y salidas para este artículo.</DialogDescription>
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
                                    <TableHead>Detalles / OT</TableHead>
                                    <TableHead>Admin</TableHead>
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
                                            <div className="flex flex-col gap-0.5">
                                                {mov.otInfo && (
                                                    <span className="text-xs font-semibold text-primary">
                                                        OT: {mov.otInfo.id} - {mov.otInfo.cliente}
                                                    </span>
                                                )}
                                                <p className="text-xs text-muted-foreground">{mov.notas || 'Sin notas'}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs">{mov.userName}</TableCell>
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


export default function ComplementosPage() {
    const [articulos, setArticulos] = useState<Complemento[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedArticulo, setSelectedArticulo] = useState<Complemento | null>(null);
    const [editingArticulo, setEditingArticulo] = useState<Complemento | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_complementos'), snapshot => {
            setArticulos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complemento)));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredArticulos = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return articulos.filter(item =>
            item.nombre.toLowerCase().includes(query) ||
            (item.categoria && item.categoria.toLowerCase().includes(query))
        ).sort((a, b) => a.nombre.localeCompare(b.nombre));
    }, [articulos, searchQuery]);

    const paginatedArticulos = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredArticulos.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredArticulos, currentPage]);

    const totalPages = Math.ceil(filteredArticulos.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Complemento) => {
        try {
            const docRef = doc(db, 'almacen_complementos', data.id);
            await setDoc(docRef, data, { merge: true });
            toast({
                title: "Guardado",
                description: `El artículo ${data.nombre} ha sido guardado exitosamente.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el artículo.', variant: 'destructive' });
        }
    };

    const handleDelete = async (item: Complemento) => {
        try {
            await deleteDoc(doc(db, 'almacen_complementos', item.id));
            toast({
                title: "Eliminado",
                description: `El artículo ${item.nombre} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredArticulos.map(item => ({
            'Nombre': item.nombre,
            'Categoría': item.categoria || 'N/A',
            'Stock Actual': item.cantidad,
            'Stock Mínimo': item.stockMinimo,
            'Costo Unitario (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));

        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Inventario Complementos");
        XLSX.writeFile(wb, "export_inventario_complementos.xlsx");
    };

    const handleRowClick = (item: Complemento) => {
        setSelectedArticulo(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <TooltipProvider>
            <div className="p-4 md:p-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Combine /> Inventario: Complementos</h1>
                        <p className="text-muted-foreground">Artículos vinculados directamente al consumo de OTs.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                        <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                        <div className="flex rounded-md shadow-sm">
                            <Button onClick={() => { setEditingArticulo(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Artículo
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="default" size="icon" className="rounded-l-none w-10 border-l border-primary-foreground/20">
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onSelect={() => setIsIngresoOpen(true)}>
                                        <Package className="mr-2 h-4 w-4" /> Ingresar Stock
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/dashboard/almacen/complementos/history" className="flex w-full items-center">
                                            <History className="mr-2 h-4 w-4" /> Ver Historial Completo
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por nombre o categoría..."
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
                                        <TableHead>Nombre</TableHead>
                                        <TableHead>Categoría</TableHead>
                                        <TableHead className="text-center">Stock Actual</TableHead>
                                        <TableHead className="text-right">Costo (ARS)</TableHead>
                                        <TableHead className="text-center">Stock Mínimo</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedArticulos.map((item) => (
                                        <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                            <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.nombre}</TableCell>
                                            <TableCell className="text-muted-foreground">{item.categoria || '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-center gap-2">
                                                    <span>{item.cantidad} ud.</span>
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
                                                            <DropdownMenuItem onSelect={() => { setEditingArticulo(item); setIsFormOpen(true); }}>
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
                                                                Esta acción no se puede deshacer. Se eliminará el registro de "{item.nombre}".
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
                            Mostrando {paginatedArticulos.length} de {filteredArticulos.length} artículos.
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
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{editingArticulo ? 'Editar Artículo' : 'Añadir Nuevo Artículo'}</DialogTitle>
                            <DialogDescription>Defina el nombre, categoría y parámetros de stock.</DialogDescription>
                        </DialogHeader>
                        <ComplementoForm complemento={editingArticulo} onSave={handleSave} />
                    </DialogContent>
                </Dialog>

                <RegistrarIngresoComplementoDialog
                    isOpen={isIngresoOpen}
                    onOpenChange={setIsIngresoOpen}
                    complementos={articulos}
                />

                <RegistrarConsumoComplementoDialog
                    isOpen={isConsumoOpen}
                    onOpenChange={setIsConsumoOpen}
                    complementos={articulos}
                />

                <HistoryDialog
                    item={selectedArticulo}
                    isOpen={isHistoryOpen}
                    onOpenChange={setIsHistoryOpen}
                />
            </div>
        </TooltipProvider>
    );
}
