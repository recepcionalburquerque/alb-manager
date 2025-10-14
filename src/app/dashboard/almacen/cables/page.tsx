// src/app/dashboard/almacen/cables/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, PenSquare, CheckCircle, Loader2, FileDown, Cable as CableIcon, History } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Cable, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { CableForm } from '@/components/cable-form';
import { CableImporter } from '@/components/cable-importer';
import { RegistrarConsumoCableDialog } from '@/components/registrar-consumo-cable-dialog';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const ITEMS_PER_PAGE = 10;

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Cable | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Historial de Movimientos: Cable {item?.seccion}</DialogTitle>
                    <DialogDescription>Registro de todas las salidas por consumo para este ítem.</DialogDescription>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                    {isLoading ? (
                         <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : history.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Cantidad</TableHead>
                                    <TableHead>OT Asociada</TableHead>
                                    <TableHead>Usuario</TableHead>
                                    <TableHead>Notas</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.map(mov => (
                                    <TableRow key={mov.id}>
                                        <TableCell>{format(new Date(mov.fecha), 'dd/MM/yyyy HH:mm', { locale: es })}</TableCell>
                                        <TableCell className="font-medium text-red-600">{mov.cantidad.toFixed(2)} m</TableCell>
                                        <TableCell>
                                            <p className="font-mono">{mov.otInfo?.id || 'N/A'}</p>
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


export default function CablesPage() {
    const [cables, setCables] = useState<Cable[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedCable, setSelectedCable] = useState<Cable | null>(null);
    const [editingCable, setEditingCable] = useState<Cable | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_cables'), snapshot => {
            setCables(snapshot.docs.map(doc => doc.data() as Cable));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredCables = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return cables.filter(item => 
            item.seccion.toLowerCase().includes(query) ||
            item.aplicacion?.toLowerCase().includes(query)
        ).sort((a, b) => a.seccion.localeCompare(b.seccion));
    }, [cables, searchQuery]);

    const paginatedCables = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredCables.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredCables, currentPage]);

    const totalPages = Math.ceil(filteredCables.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Cable) => {
        try {
            const docRef = doc(db, 'almacen_cables', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El cable de sección ${data.seccion} ha sido guardado.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el cable.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Cable) => {
        try {
            await deleteDoc(doc(db, 'almacen_cables', item.id));
            toast({
                title: "Eliminado",
                description: `El cable de sección ${item.seccion} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredCables.map(item => ({
            'Sección': item.seccion,
            'Aplicación': item.aplicacion || 'N/A',
            'Cantidad (m)': item.cantidad.toFixed(2),
            'Stock Mínimo (m)': item.stockMinimo.toFixed(2),
            'Costo por Metro (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));
        
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Cables");
        XLSX.writeFile(wb, "export_cables.xlsx");
    };

    const handleRowClick = (item: Cable) => {
        setSelectedCable(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
    const formatLength = (amount: number) => `${amount.toFixed(2)} m`;

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><CableIcon /> Gestión de Cables</h1>
                    <p className="text-muted-foreground">Inventario de cables por sección y aplicación.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <Button onClick={() => { setEditingCable(undefined); setIsFormOpen(true); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Cable
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por sección o aplicación..." 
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
                                <TableHead>Sección</TableHead>
                                <TableHead>Aplicación</TableHead>
                                <TableHead className="text-center">Cantidad (m)</TableHead>
                                <TableHead className="text-right">Costo por Metro</TableHead>
                                <TableHead className="text-center">Stock Mínimo (m)</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedCables.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>{item.seccion}</TableCell>
                                    <TableCell>
                                        {item.aplicacion ? <Badge variant="secondary">{item.aplicacion}</Badge> : <span className="text-muted-foreground">N/A</span>}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{formatLength(item.cantidad)}</span>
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
                                    <TableCell className="text-center">{formatLength(item.stockMinimo)}</TableCell>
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
                                                    <DropdownMenuItem onSelect={() => { setEditingCable(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro del cable {item.seccion}.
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
                        Mostrando {paginatedCables.length} de {filteredCables.length} tipos de cable.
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
                        <DialogTitle>{editingCable ? 'Editar Cable' : 'Añadir Nuevo Cable'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <CableForm cable={editingCable} onSave={handleSave} />
                </DialogContent>
            </Dialog>

             <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Cables</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <CableImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarConsumoCableDialog 
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                cables={cables}
            />

            <HistoryDialog 
                item={selectedCable}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
        </div>
        </TooltipProvider>
    );
}
