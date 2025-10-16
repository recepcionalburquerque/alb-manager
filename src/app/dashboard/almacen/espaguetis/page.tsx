// src/app/dashboard/almacen/espaguetis/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, Loader2, FileDown, AudioWaveform, PenSquare, History, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Espagueti, HistorialMovimientoAlmacen } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { EspaguetiForm } from '@/components/espagueti-form';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { RegistrarConsumoEspaguetiDialog } from '@/components/registrar-consumo-espagueti-dialog';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { RegistrarIngresoEspaguetiDialog } from '@/components/registrar-ingreso-espagueti-dialog';
import { EspaguetiImporter } from '@/components/espagueti-importer';


const ITEMS_PER_PAGE = 10;

// New component for showing history
const HistoryDialog = ({ item, isOpen, onOpenChange }: { item: Espagueti | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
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
                    <DialogTitle>Historial de Movimientos: Espagueti Ø{item?.diametro}mm Clase {item?.clase}</DialogTitle>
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
                                        <TableCell className={mov.cantidad > 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                                            {mov.cantidad > 0 ? `+${mov.cantidad}` : mov.cantidad} ud.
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


export default function EspaguetisPage() {
    const [espaguetis, setEspaguetis] = useState<Espagueti[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isIngresoOpen, setIsIngresoOpen] = useState(false);
    const [selectedEspagueti, setSelectedEspagueti] = useState<Espagueti | null>(null);
    const [editingEspagueti, setEditingEspagueti] = useState<Espagueti | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_espaguetis'), snapshot => {
            setEspaguetis(snapshot.docs.map(doc => doc.data() as Espagueti));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredEspaguetis = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return espaguetis.filter(item => 
            String(item.diametro).toLowerCase().includes(query) ||
            item.clase.toLowerCase().includes(query)
        ).sort((a, b) => a.diametro - b.diametro || a.clase.localeCompare(b.clase));
    }, [espaguetis, searchQuery]);

    const paginatedEspaguetis = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredEspaguetis.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredEspaguetis, currentPage]);

    const totalPages = Math.ceil(filteredEspaguetis.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Espagueti) => {
        try {
            const docRef = doc(db, 'almacen_espaguetis', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `El espagueti Ø${data.diametro}mm Clase ${data.clase} ha sido guardado.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar el espagueti.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Espagueti) => {
        try {
            await deleteDoc(doc(db, 'almacen_espaguetis', item.id));
            toast({
                title: "Eliminado",
                description: `El espagueti Ø${item.diametro}mm Clase ${item.clase} fue eliminado.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredEspaguetis.map(item => ({
            'Diámetro (mm)': item.diametro.toFixed(2),
            'Clase': item.clase,
            'Cantidad (unidades)': item.cantidad,
            'Stock Mínimo': item.stockMinimo,
            'Costo Unitario (AR$)': item.costoUnitario,
        }));
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Espaguetis");
        XLSX.writeFile(wb, "export_espaguetis.xlsx");
    };

    const handleRowClick = (item: Espagueti) => {
        setSelectedEspagueti(item);
        setIsHistoryOpen(true);
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><AudioWaveform /> Gestión de Espaguetis</h1>
                    <p className="text-muted-foreground">Inventario de espaguetis aislantes por diámetro y clase térmica.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                     <div className="flex rounded-md shadow-sm">
                        <Button onClick={() => { setEditingEspagueti(undefined); setIsFormOpen(true); }} className="rounded-r-none">
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Espagueti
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
                            placeholder="Buscar por diámetro o clase..." 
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
                                <TableHead>Diámetro (mm)</TableHead>
                                <TableHead>Clase Térmica</TableHead>
                                <TableHead className="text-center">Cantidad (unidades)</TableHead>
                                <TableHead className="text-right">Costo Unitario</TableHead>
                                <TableHead className="text-center">Stock Mínimo</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedEspaguetis.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => handleRowClick(item)}>Ø {item.diametro}</TableCell>
                                    <TableCell className="cursor-pointer hover:underline" onClick={() => handleRowClick(item)}><Badge variant="outline">Clase {item.clase}</Badge></TableCell>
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
                                                    <DropdownMenuItem onSelect={() => { setEditingEspagueti(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro del espagueti Ø{item.diametro}mm Clase {item.clase}.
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
                        Mostrando {paginatedEspaguetis.length} de {filteredEspaguetis.length} tipos de espagueti.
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
                        <DialogTitle>{editingEspagueti ? 'Editar Espagueti' : 'Añadir Nuevo Espagueti'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <EspaguetiForm espagueti={editingEspagueti} onSave={handleSave} />
                </DialogContent>
            </Dialog>

            <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Espaguetis</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <EspaguetiImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarConsumoEspaguetiDialog 
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                espaguetis={espaguetis}
            />

            <HistoryDialog 
                item={selectedEspagueti}
                isOpen={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
            />
            
            <RegistrarIngresoEspaguetiDialog
                isOpen={isIngresoOpen}
                onOpenChange={setIsIngresoOpen}
                espaguetis={espaguetis}
            />

        </div>
        </TooltipProvider>
    );
}
