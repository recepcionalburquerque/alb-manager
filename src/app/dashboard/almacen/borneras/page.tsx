// src/app/dashboard/almacen/borneras/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, CheckCircle, Loader2, FileDown, Dice6, PenSquare } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Bornera } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { BorneraForm } from '@/components/bornera-form';
import { BorneraImporter } from '@/components/bornera-importer';
import * as XLSX from 'xlsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { RegistrarConsumoBorneraDialog } from '@/components/registrar-consumo-bornera-dialog';


const ITEMS_PER_PAGE = 10;

export default function BornerasPage() {
    const [borneras, setBorneras] = useState<Bornera[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isConsumoOpen, setIsConsumoOpen] = useState(false);
    const [editingBornera, setEditingBornera] = useState<Bornera | undefined>(undefined);
    const { toast } = useToast();

    // Filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'almacen_borneras'), snapshot => {
            setBorneras(snapshot.docs.map(doc => doc.data() as Bornera));
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredBorneras = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return borneras.filter(item => 
            item.modelo.toLowerCase().includes(query) ||
            item.marca.toLowerCase().includes(query)
        ).sort((a, b) => a.modelo.localeCompare(b.modelo) || a.marca.localeCompare(b.marca));
    }, [borneras, searchQuery]);

    const paginatedBorneras = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredBorneras.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredBorneras, currentPage]);

    const totalPages = Math.ceil(filteredBorneras.length / ITEMS_PER_PAGE);

    const handleSave = async (data: Bornera) => {
        try {
            const docRef = doc(db, 'almacen_borneras', data.id);
            await setDoc(docRef, data, { merge: true });
             toast({
                title: "Guardado",
                description: `La bornera ${data.modelo} - ${data.marca} ha sido guardada.`,
            });
            setIsFormOpen(false);
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo guardar la bornera.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (item: Bornera) => {
        try {
            await deleteDoc(doc(db, 'almacen_borneras', item.id));
            toast({
                title: "Eliminada",
                description: `La bornera ${item.modelo} - ${item.marca} fue eliminada.`,
            });
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudo eliminar el ítem.', variant: 'destructive' });
        }
    };

    const handleExport = () => {
        const dataToExport = filteredBorneras.map(item => ({
            'Modelo': item.modelo,
            'Marca': item.marca,
            'Alto (mm)': item.alto,
            'Largo (mm)': item.largo,
            'Ancho (mm)': item.ancho,
            'Anclaje (mm)': item.distanciaAnclaje,
            'Cantidad': item.cantidad,
            'Stock Mínimo': item.stockMinimo,
            'Costo Unitario (AR$)': item.costoUnitario,
            'Última Actualización': item.ultimaActualizacion ? item.ultimaActualizacion.toDate().toLocaleDateString('es-AR') : 'N/A',
        }));
        
        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Borneras");
        XLSX.writeFile(wb, "export_borneras.xlsx");
    };

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
    const formatDimension = (dim: number) => `${dim.toFixed(2)}mm`;

    return (
        <TooltipProvider>
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Dice6 /> Gestión de Borneras</h1>
                    <p className="text-muted-foreground">Inventario de borneras por modelo, marca y dimensiones.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsConsumoOpen(true)}><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <Button onClick={() => { setEditingBornera(undefined); setIsFormOpen(true); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Bornera
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por modelo o marca..." 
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
                                <TableHead>Modelo</TableHead>
                                <TableHead>Marca</TableHead>
                                <TableHead>Dimensiones (A x L x A)</TableHead>
                                <TableHead className="text-center">Cantidad</TableHead>
                                <TableHead className="text-right">Costo Unitario</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedBorneras.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium">{item.modelo}</TableCell>
                                    <TableCell>
                                        <Badge variant={item.marca === 'WEG' ? 'secondary' : 'outline'}>
                                            {item.marca}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">
                                        {formatDimension(item.alto)} x {formatDimension(item.largo)} x {formatDimension(item.ancho)}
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
                                                    <DropdownMenuItem onSelect={() => { setEditingBornera(item); setIsFormOpen(true); }}>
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
                                                        Esta acción no se puede deshacer. Se eliminará el registro de la bornera {item.modelo} - {item.marca}.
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
                        Mostrando {paginatedBorneras.length} de {filteredBorneras.length} tipos de bornera.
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
                        <DialogTitle>{editingBornera ? 'Editar Bornera' : 'Añadir Nueva Bornera'}</DialogTitle>
                        <DialogDescription>Complete los detalles del ítem de stock.</DialogDescription>
                    </DialogHeader>
                    <BorneraForm bornera={editingBornera} onSave={handleSave} />
                </DialogContent>
            </Dialog>

             <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Importar Borneras</DialogTitle>
                        <DialogDescription>Suba un archivo Excel (.xlsx) para cargar el inventario.</DialogDescription>
                    </DialogHeader>
                    <BorneraImporter onImport={() => setIsImportOpen(false)} />
                </DialogContent>
            </Dialog>

            <RegistrarConsumoBorneraDialog 
                isOpen={isConsumoOpen}
                onOpenChange={setIsConsumoOpen}
                borneras={borneras}
            />
        </div>
        </TooltipProvider>
    );
}