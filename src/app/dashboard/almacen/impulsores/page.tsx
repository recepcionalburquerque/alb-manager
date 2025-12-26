// src/app/dashboard/almacen/impulsores/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, CheckCircle, Loader2, FileDown, LoaderPinwheel, PenSquare, History, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Impulsor, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { ImpulsorForm } from '@/components/impulsor-form';
// import { ImpulsorImporter } from '@/components/impulsor-importer'; // To be created
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { RegistrarConsumoImpulsorDialog } from '@/components/registrar-consumo-impulsor-dialog';
import { RegistrarIngresoImpulsorDialog } from '@/components/registrar-ingreso-impulsor-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const ITEMS_PER_PAGE = 10;

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Impulsor | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                    <DialogTitle>Historial de Movimientos: Impulsor {item?.codigoInterno}</DialogTitle>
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
                                            {mov.tipoMovimiento === 'Ingreso por Compra' ? `+${mov.cantidad}` : mov.cantidad} ud.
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


export default function ImpulsoresPage() {
    const [impulsores, setImpulsores] = useState<Impulsor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    // const [isImportOpen, setIsImportOpen] = useState(false); // To be enabled
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedImpulsor, setSelectedImpulsor] = useState<Impulsor | null>(null);
    const [editingImpulsor, setEditingImpulsor] = useState<Impulsor | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_impulsores'), snapshot => {
            setImpulsores(snapshot.docs.map(doc => doc.data() as Impulsor));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredImpulsores = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return impulsores.filter(item => 
            item.codigoInterno.toLowerCase().includes(query) ||
            item.modelosCompatibles?.toLowerCase().includes(query) ||
            item.marca?.toLowerCase().includes(query)
        ).sort((a, b) => a.codigoInterno.localeCompare(b.codigoInterno));
    }, [impulsores, searchQuery]);

    const paginatedImpulsores = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredImpulsores.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredImpulsores, currentPage]);

    const totalPages = Math.ceil(filteredImpulsores.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Impulsor) => {
        try {
            const docRef = doc(db, 'almacen_impulsores', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El impulsor ${data.codigoInterno} ha sido guardado.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el impulsor.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Impulsor) => {
        try {
            await deleteDoc(doc(db, 'almacen_impulsores', item.id));
            toast({
                title: "Eliminado",
                description: `El impulsor ${item.codigoInterno} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        toast({ title: "Próximamente", description: "La función de exportar estará disponible en futuras actualizaciones." });
    };

    const handleRowClick = (item: Impulsor) => {
        setSelectedImpulsor(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><LoaderPinwheel /> Gestión de Impulsores</h1>
                    <p className="text-muted-foreground">Inventario de impulsores por código interno y modelos compatibles.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport} disabled><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" disabled><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <div className="flex rounded-md shadow-sm">
                        <Button onClick={() => { setEditingImpulsor(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Impulsor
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
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por modelo, compatibilidad o marca..." 
                            className="pl-8 sm:w-[350px]" 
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
                                <TableHead>Modelo Principal</TableHead>
                                <TableHead>Modelos Compatibles</TableHead>
                                <TableHead>Ø Ext. (mm)</TableHead>
                                <TableHead>Material</TableHead>
                                <TableHead className="text-center">Cantidad</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedImpulsores.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium font-mono cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.codigoInterno}</TableCell>
                                    <TableCell className="max-w-xs truncate">
                                        <Tooltip>
                                            <TooltipTrigger>
                                                <span>{item.modelosCompatibles || 'N/A'}</span>
                                            </TooltipTrigger>
                                            {item.modelosCompatibles && (
                                                <TooltipContent>
                                                    <p className="max-w-md">{item.modelosCompatibles}</p>
                                                </TooltipContent>
                                            )}
                                        </Tooltip>
                                    </TableCell>
                                    <TableCell>{item.diametroExterior}</TableCell>
                                    <TableCell>
                                        <Badge variant={item.material === 'Bronce' ? 'default' : 'secondary'}>
                                            {item.material}
                                        </Badge>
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
                                                    <DropdownMenuItem onSelect={() => { setEditingImpulsor(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro del impulsor {item.codigoInterno}.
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
                        Mostrando {paginatedImpulsores.length} de {filteredImpulsores.length} tipos de impulsor.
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
                        <DialogTitle>{editingImpulsor ? 'Editar Impulsor' : 'Añadir Nuevo Impulsor'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <ImpulsorForm impulsor={editingImpulsor} onSave={handleSave} />
                </DialogContent>
            </Dialog>
            
            <RegistrarConsumoImpulsorDialog 
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                impulsores={impulsores}
            />

            <HistoryDialog 
                item={selectedImpulsor}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
            
            <RegistrarIngresoImpulsorDialog
                isOpen={isIngresoOpen}
                onOpenChange={setIsIngresoOpen}
                impulsores={impulsores}
            />

            {/*
             <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Impulsores</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <ImpulsorImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>
            */}
        </div>
        </TooltipProvider>
    );
}
