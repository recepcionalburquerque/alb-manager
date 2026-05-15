// src/app/dashboard/almacen/alambres/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, PenSquare, CheckCircle, Loader2, FileDown, Calendar as CalendarIcon, Check, History, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Alambre, OT, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, Timestamp, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { AlambreImporter } from '@/components/alambre-importer';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { registerAlambreConsumption } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { SpoolIcon } from '@/components/icons/spool-icon';
import { RegistrarIngresoAlambreDialog } from '@/components/registrar-ingreso-alambre-dialog';


const alambreSchema = z.object({
    diametro: z.coerce.number().positive("El diámetro debe ser un número positivo."),
    proveedor: z.string().min(1, "El proveedor es requerido."),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
    calidad: z.enum(['APR', 'EDFLEX'], { required_error: "La calidad es requerida." }),
});

type AlambreFormData = z.infer<typeof alambreSchema>;

const ITEMS_PER_PAGE = 10;

// Form Component
const AlambreForm = ({ alambre, onSave }: { alambre?: Alambre, onSave: (data: Alambre) => Promise<void> }) => {
    const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch } = useForm<AlambreFormData>({
        resolver: zodResolver(alambreSchema),
        defaultValues: alambre || { cantidad: 0, costoUnitario: 0, stockMinimo: 0, calidad: 'APR' }
    });

    const calidadValue = watch('calidad');

    const onSubmit = async (data: AlambreFormData) => {
        const finalData: Alambre = {
            ...alambre,
            id: alambre?.id || `${data.diametro}-${data.calidad}-${data.proveedor.replace(/\s+/g, '_')}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="diametro">Diámetro (mm)</Label>
                    <Input id="diametro" type="number" step="0.01" {...register('diametro')} />
                    {errors.diametro && <p className="text-sm text-destructive">{errors.diametro.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="calidad">Calidad</Label>
                    <Select value={calidadValue} onValueChange={(val: any) => setValue('calidad', val)}>
                        <SelectTrigger id="calidad">
                            <SelectValue placeholder="Seleccione calidad..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="APR">APR</SelectItem>
                            <SelectItem value="EDFLEX">EDFLEX</SelectItem>
                        </SelectContent>
                    </Select>
                    {errors.calidad && <p className="text-sm text-destructive">{errors.calidad.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="proveedor">Proveedor</Label>
                    <Input id="proveedor" {...register('proveedor')} />
                    {errors.proveedor && <p className="text-sm text-destructive">{errors.proveedor.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad (Kg)</Label>
                    <Input id="cantidad" type="number" step="0.01" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo por Kg (AR$)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo (Kg)</Label>
                    <Input id="stockMinimo" type="number" step="0.01" {...register('stockMinimo')} />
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

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Alambre | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                    <DialogTitle>Historial de Movimientos: Alambre Ø{item?.diametro}mm {item?.calidad || 'APR'}</DialogTitle>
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
                                            {mov.tipoMovimiento === 'Ingreso por Compra' ? `+${mov.cantidad.toFixed(3)}` : mov.cantidad.toFixed(3)} Kg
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


export default function AlambresPage() {
    const [alambres, setAlambres] = useState<Alambre[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [selectedAlambre, setSelectedAlambre] = useState<Alambre | null>(null);
    const [editingAlambre, setEditingAlambre] = useState<Alambre | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [qualityFilter, setQualityFilter] = useState<'ALL' | 'APR' | 'EDFLEX'>('ALL');
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_alambres'), snapshot => {
            setAlambres(snapshot.docs.map(doc => doc.data() as Alambre));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredAlambres = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return alambres.filter(item => {
            const matchesSearch = String(item.diametro).toLowerCase().includes(query) ||
                item.proveedor.toLowerCase().includes(query);
            const matchesQuality = qualityFilter === 'ALL' || (item.calidad || 'APR') === qualityFilter;
            return matchesSearch && matchesQuality;
        }).sort((a, b) => a.diametro - b.diametro);
    }, [alambres, searchQuery, qualityFilter]);

    const paginatedAlambres = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAlambres.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAlambres, currentPage]);

    const totalPages = Math.ceil(filteredAlambres.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Alambre) => {
        try {
            const docRef = doc(db, 'almacen_alambres', data.id);
            await setDoc(docRef, data, { merge: true });
            toast({
                title: "Guardado",
                description: `El alambre Ø ${data.diametro} ha sido guardado exitosamente.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el alambre.', variant: 'destructive' });
        }
    };

    const handleDelete = async (item: Alambre) => {
        try {
            await deleteDoc(doc(db, 'almacen_alambres', item.id));
            toast({
                title: "Eliminado",
                description: `El alambre Ø ${item.diametro} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredAlambres.map(item => ({
            'Diámetro (mm)': item.diametro.toFixed(2),
            'Calidad': item.calidad || 'APR',
            'Proveedor': item.proveedor,
            'Cantidad (Kg)': item.cantidad.toFixed(2),
            'Stock Mínimo (Kg)': item.stockMinimo.toFixed(2),
            'Costo por Kg (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));

        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Alambres");
        XLSX.writeFile(wb, "export_alambres.xlsx");
    };

    const handleRowClick = (item: Alambre) => {
        setSelectedAlambre(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
    const formatWeight = (amount: number) => `${amount.toFixed(2)} Kg`;

    return (
        <TooltipProvider>
            <div className="p-4 md:p-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><SpoolIcon /> Gestión de Alambre de Cobre</h1>
                        <p className="text-muted-foreground">Inventario de alambre de cobre por diámetro y proveedor.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                        <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                        <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                        <div className="flex rounded-md shadow-sm">
                            <Button onClick={() => { setEditingAlambre(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Alambre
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
                        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                            <div className="flex flex-col sm:flex-row gap-4 items-center w-full sm:w-auto">
                                <div className="relative w-full sm:w-[350px]">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Buscar por diámetro o proveedor..."
                                        className="pl-8 w-full"
                                        value={searchQuery}
                                        onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                                    />
                                </div>
                                <div className="w-full sm:w-[200px]">
                                    <Select value={qualityFilter} onValueChange={(val: any) => { setQualityFilter(val); setCurrentPage(1); }}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filtrar por calidad" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">Todas las Calidades</SelectItem>
                                            <SelectItem value="APR">APR</SelectItem>
                                            <SelectItem value="EDFLEX">EDFLEX</SelectItem>
                                        </SelectContent>
                                    </Select>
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
                                        <TableHead>Diámetro (mm)</TableHead>
                                        <TableHead>Calidad</TableHead>
                                        <TableHead>Proveedor</TableHead>
                                        <TableHead className="text-center">Cantidad (Kg)</TableHead>
                                        <TableHead className="text-right">Costo por Kg</TableHead>
                                        <TableHead className="text-center">Stock Mínimo (Kg)</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedAlambres.map((item) => (
                                        <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                            <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>Ø {item.diametro.toFixed(2)}</TableCell>
                                            <TableCell>
                                                <Badge variant={item.calidad === 'EDFLEX' ? 'default' : 'outline'} className={item.calidad === 'EDFLEX' ? 'bg-purple-600 hover:bg-purple-700' : ''}>
                                                    {item.calidad || 'APR'}
                                                </Badge>
                                            </TableCell>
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
                                                            <DropdownMenuItem onSelect={() => { setEditingAlambre(item); setIsFormOpen(true); }}>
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
                                                                Esta acción no se puede deshacer. Se eliminará el registro del alambre Ø {item.diametro}.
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
                            Mostrando {paginatedAlambres.length} de {filteredAlambres.length} tipos de alambre.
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
                            <DialogTitle>{editingAlambre ? 'Editar Alambre' : 'Añadir Nuevo Alambre'}</DialogTitle>
                            <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                        </DialogHeader>
                        <AlambreForm alambre={editingAlambre} onSave={handleSave} />
                    </DialogContent>
                </Dialog>

                <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Importar Alambres</DialogTitle>
                            <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                        </DialogHeader>
                        <AlambreImporter onImport={() => setIsImportOpen(false)} />
                    </DialogContent>
                </Dialog>

                <RegistrarConsumoDialog
                    isOpen={isConsumoOpen}
                    onOpenChange={setIsConsumoOpen}
                    alambres={alambres}
                />

                <HistoryDialog
                    item={selectedAlambre}
                    isOpen={isHistoryOpen}
                    onOpenChange={setIsHistoryOpen}
                />

                <RegistrarIngresoAlambreDialog
                    isOpen={isIngresoOpen}
                    onOpenChange={setIsIngresoOpen}
                    alambres={alambres}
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
const RegistrarConsumoDialog = ({ isOpen, onOpenChange, alambres }: { isOpen: boolean, onOpenChange: (open: boolean) => void, alambres: Alambre[] }) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [ots, setOts] = useState<OT[]>([]);
    const [otSearch, setOtSearch] = useState('');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [selectedAlambreId, setSelectedAlambreId] = useState('');
    const [pesoInicial, setPesoInicial] = useState('');
    const [pesoFinal, setPesoFinal] = useState('');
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

    const consumoCalculado = useMemo(() => {
        const inicial = parseFloat(pesoInicial);
        const final = parseFloat(pesoFinal);
        if (!isNaN(inicial) && !isNaN(final) && inicial >= final) {
            return inicial - final;
        }
        return 0;
    }, [pesoInicial, pesoFinal]);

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
        setSelectedAlambreId('');
        setPesoInicial('');
        setPesoFinal('');
        setFecha(new Date());
        setNotas('');
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedOt || !selectedAlambreId || consumoCalculado <= 0) {
            toast({ title: "Datos incompletos", description: "Por favor, complete todos los campos requeridos.", variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha || new Date();
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

            await registerAlambreConsumption({
                otInfo: {
                    id: selectedOt.id,
                    cliente: selectedOt.cliente || 'N/A',
                    equipo: `${selectedOt.type} ${selectedOt.power} ${selectedOt.rpm} RPM`,
                },
                alambreId: selectedAlambreId,
                consumoKg: consumoCalculado,
                fecha: finalDate.getTime(),
                notas,
            }, user);

            toast({
                title: "Consumo Registrado",
                description: `Se descontaron ${consumoCalculado.toFixed(3)} Kg de alambre.`,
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

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg flex flex-col max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Registrar Consumo de Alambre</DialogTitle>
                    <DialogDescription>
                        Seleccione la OT, el tipo de alambre y los pesos para registrar el consumo.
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
                        <Label htmlFor="alambre-select">Tipo de Alambre</Label>
                        <Select value={selectedAlambreId} onValueChange={setSelectedAlambreId}>
                            <SelectTrigger id="alambre-select">
                                <SelectValue placeholder="Seleccione un alambre..." />
                            </SelectTrigger>
                            <SelectContent>
                                {alambres.map(alambre => (
                                    <SelectItem key={alambre.id} value={alambre.id}>
                                        <span className={cn(alambre.calidad === 'EDFLEX' ? "font-bold" : "font-normal")}>
                                            Ø {alambre.diametro.toFixed(2)} {alambre.calidad || 'APR'} ({alambre.proveedor})
                                        </span>
                                        <span className="ml-2 text-muted-foreground">- Stock: {alambre.cantidad.toFixed(2)} Kg</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="peso-inicial">Peso Inicial Carretel (Kg)</Label>
                            <Input id="peso-inicial" type="number" placeholder="Ej: 50.5" value={pesoInicial} onChange={(e) => setPesoInicial(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="peso-final">Peso Final Carretel (Kg)</Label>
                            <Input id="peso-final" type="number" placeholder="Ej: 48.2" value={pesoFinal} onChange={(e) => setPesoFinal(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label>Consumo Calculado (Kg)</Label>
                        <Input value={consumoCalculado > 0 ? consumoCalculado.toFixed(3) : '0.000'} readOnly disabled className="font-bold text-lg" />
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
                                <Calendar mode="single" selected={fecha} onSelect={setFecha} initialFocus locale={es} />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="notas-consumo">Notas (Opcional)</Label>
                        <Textarea id="notas-consumo" placeholder="Ej: Se descartaron 250g por enredo..." value={notas} onChange={(e) => setNotas(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedOt || !selectedAlambreId || consumoCalculado <= 0} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Consumo
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
