// src/app/dashboard/repuestos/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PackageSearch, Loader2, Info, Calendar, Edit, CheckCircle, Search, Trash2, AlertTriangle, GitCompareArrows, RefreshCw } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteField } from 'firebase/firestore';
import type { OT, SparePartsVoucher, SparePartItem, StockItem } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { deleteSparePartsVoucher, updateSparePartsVoucher, reserveStockItem, returnStockItem, getStockItems, getCollectionForPartLabel } from '@/lib/firestore';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const VOUCHERS_PER_PAGE = 10;

const getStatusBadgeColor = (status: SparePartsVoucher['status']) => {
    switch (status) {
        case 'Pendiente': return "bg-red-500 hover:bg-red-500 text-white";
        case 'Parcial': return "bg-yellow-500 hover:bg-yellow-500 text-black";
        case 'Completo': return "bg-green-600 hover:bg-green-600 text-white";
        default: return "bg-gray-400";
    }
}

export default function RepuestosPage() {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [vouchers, setVouchers] = useState<SparePartsVoucher[]>([]);
    const [ots, setOts] = useState<OT[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingVoucher, setEditingVoucher] = useState<SparePartsVoucher | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    
    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | SparePartsVoucher['status']>('all');

    const canEdit = user?.role === 'Comprador' || user?.role === 'Administrador';
    const canDelete = user?.role === 'Administrador';

    useEffect(() => {
        setIsLoading(true);
        const vouchersQuery = query(collection(db, 'valesRepuestos'), orderBy('createdAt', 'desc'));
        const vouchersUnsubscribe = onSnapshot(vouchersQuery, (snapshot) => {
            setVouchers(snapshot.docs.map(doc => doc.data() as SparePartsVoucher));
            if(isLoading) setIsLoading(false);
        });

        const otsUnsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
            setOts(snapshot.docs.map(doc => doc.data() as OT));
        });
        
        return () => {
            vouchersUnsubscribe();
            otsUnsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    const filteredVouchers = useMemo(() => {
        return vouchers.filter(voucher => {
            const searchLower = searchQuery.toLowerCase();
            const searchMatch = searchQuery === '' ||
                voucher.otId.toLowerCase().includes(searchLower) ||
                voucher.otCliente.toLowerCase().includes(searchLower);

            const statusMatch = statusFilter === 'all' || voucher.status === statusFilter;
            
            return searchMatch && statusMatch;
        });
    }, [vouchers, searchQuery, statusFilter]);

    const paginatedVouchers = useMemo(() => {
        const startIndex = (currentPage - 1) * VOUCHERS_PER_PAGE;
        return filteredVouchers.slice(startIndex, startIndex + VOUCHERS_PER_PAGE);
    }, [filteredVouchers, currentPage]);

    const totalPages = Math.ceil(filteredVouchers.length / VOUCHERS_PER_PAGE);
    
    const openEditDialog = (voucher: SparePartsVoucher) => {
        setEditingVoucher(voucher);
        setIsFormOpen(true);
    };
    
    const handleVoucherUpdate = async (originalVoucher: SparePartsVoucher, updatedItems: SparePartItem[]) => {
        try {
            await updateSparePartsVoucher(originalVoucher, updatedItems);
            toast({
                 title: "Vale Guardado",
                description: `Los cambios en el vale para la OT ${originalVoucher.otId} han sido guardados.`
            });
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error updating voucher:", error);
            const errorMessage = error instanceof Error ? error.message : "No se pudo actualizar el vale.";
            toast({ title: "Error", description: errorMessage, variant: "destructive"});
        }
    };

    const handleDeleteVoucher = async (voucherId: string) => {
        try {
            await deleteSparePartsVoucher(voucherId);
            toast({
                title: "Vale Eliminado",
                description: `El vale de repuestos ha sido eliminado.`
            });
        } catch (error) {
            console.error("Error deleting voucher:", error);
            toast({ title: "Error", description: "No se pudo eliminar el vale.", variant: "destructive"});
        }
    };
    
    const getOtDetails = (otId: string) => ots.find(ot => ot.id === otId);

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <PackageSearch /> Repuestos
                    </h1>
                    <p className="text-muted-foreground mt-1 max-w-2xl">
                        Bandeja de entrada para la gestión y seguimiento de vales de repuestos solicitados desde el taller.
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Vales de Repuestos</CardTitle>
                    <div className="flex flex-col sm:flex-row gap-2 pt-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar por OT o cliente..."
                                className="pl-8 sm:w-[300px]"
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value as any); setCurrentPage(1); }}>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Estados</SelectItem>
                                <SelectItem value="Pendiente">Pendiente</SelectItem>
                                <SelectItem value="Parcial">Parcial</SelectItem>
                                <SelectItem value="Completo">Completo</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Prioridad</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>OT / Equipo</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Solicitante</TableHead>
                                <TableHead>Fechas Clave</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={7} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando vales...</TableCell></TableRow>
                            ) : paginatedVouchers.length > 0 ? (
                                paginatedVouchers.map(voucher => {
                                    const ot = getOtDetails(voucher.otId);
                                    return (
                                        <TableRow key={voucher.id}>
                                            <TableCell><PriorityIcon priority={ot?.prioridad} /></TableCell>
                                            <TableCell><Badge className={cn(getStatusBadgeColor(voucher.status))}>{voucher.status}</Badge></TableCell>
                                            <TableCell>
                                                <p className="font-semibold">{voucher.otId}</p>
                                                <p className="text-xs text-muted-foreground">{voucher.otEquipo}</p>
                                            </TableCell>
                                            <TableCell>{voucher.otCliente}</TableCell>
                                            <TableCell>{voucher.requesterName}</TableCell>
                                            <TableCell className="text-xs">
                                                <p>Solicitado: {format(new Date(voucher.createdAt), 'dd/MM/yy')}</p>
                                                {ot?.deliveryDate && <p className="text-red-600">Entrega OT: {format(new Date(ot.deliveryDate), 'dd/MM/yy')}</p>}
                                                {voucher.completedAt && <p className="text-green-600">Completado: {format(new Date(voucher.completedAt), 'dd/MM/yy')}</p>}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                 <div className="flex items-center justify-end gap-2">
                                                    {canEdit && (
                                                         <Button variant="outline" size="sm" onClick={() => openEditDialog(voucher)}>
                                                            <Edit className="mr-2 h-4 w-4" /> Gestionar
                                                        </Button>
                                                    )}
                                                    {canDelete && (
                                                        <AlertDialog>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent>
                                                                     <AlertDialogTrigger asChild>
                                                                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={e => e.preventDefault()}>
                                                                            <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                                        </DropdownMenuItem>
                                                                    </AlertDialogTrigger>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>¿Está seguro de eliminar este vale?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        Esta acción es permanente y no se puede deshacer. Se eliminará el vale de repuestos para la OT {voucher.otId}.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteVoucher(voucher.id)} className="bg-destructive hover:bg-destructive/90">
                                                                        Sí, eliminar
                                                                    </AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">No hay vales de repuestos que coincidan con los filtros.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-end space-x-2 py-4 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {currentPage} de {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            Siguiente
                        </Button>
                    </CardFooter>
                )}
            </Card>
            
            {editingVoucher && (
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent 
                        className="sm:max-w-3xl" 
                        onPointerDownOutside={(e) => e.preventDefault()}
                        onEscapeKeyDown={(e) => e.preventDefault()}
                        showCloseButton={false}
                    >
                        <DialogHeader>
                            <DialogTitle>Gestionar Vale de Repuestos: OT {editingVoucher.otId}</DialogTitle>
                            <DialogDescription>
                                Confirme o reemplace los repuestos solicitados. Las acciones de reserva de stock son inmediatas.
                            </DialogDescription>
                        </DialogHeader>
                        <VoucherEditForm 
                            voucher={editingVoucher} 
                            onUpdate={handleVoucherUpdate}
                        />
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}

// Internal component for the edit form
interface Suggestion {
    id: string;
    label: string;
    stock: number;
    isLowStock: boolean;
}

function VoucherEditForm({ voucher, onUpdate }: { 
    voucher: SparePartsVoucher, 
    onUpdate: (voucher: SparePartsVoucher, updatedItems: SparePartItem[]) => void
}) {
    const { user } = useTabSession();
    const [editableItems, setEditableItems] = useState<SparePartItem[]>(() => JSON.parse(JSON.stringify(voucher.items))); 
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [activeInput, setActiveInput] = useState<string | null>(null);
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const originalItems = useMemo(() => JSON.parse(JSON.stringify(voucher.items)) as SparePartItem[], [voucher.items]);

    const handleItemChange = (itemId: string, field: keyof SparePartItem, value: any) => {
        setEditableItems(currentItems => currentItems.map(item => item.id === itemId ? { ...item, [field]: value } : item));
    };

    const handleValueChange = async (itemId: string, value: string) => {
        handleItemChange(itemId, 'entregado_value', value);
        
        const query = value.trim();
        if (query.length < 2) {
            setSuggestions([]);
            return;
        }

        const itemTypeLabel = editableItems.find(i => i.id === itemId)?.solicitado_label || '';
        const collectionName = getCollectionForPartLabel(itemTypeLabel);
        
        if (!collectionName) {
            setSuggestions([]);
            return;
        }

        try {
            const fetchedItems = await getStockItems(collectionName, query);
            const suggestionList: Suggestion[] = fetchedItems.map(item => {
                let label = item.id;
                if ('numeracion' in item && 'marca' in item) label = `${item.numeracion} ${item.marca}`;
                else if ('medidas' in item) label = item.medidas;
                else if ('diametro' in item && 'proveedor' in item) label = `Ø ${item.diametro} (${item.proveedor})`;
                else if ('codigoInterno' in item) label = item.codigoInterno;

                return {
                    id: item.id,
                    label: label,
                    stock: item.cantidad,
                    isLowStock: item.cantidad <= item.stockMinimo,
                };
            });
            setSuggestions(suggestionList);
        } catch (error) {
            console.error("Error fetching suggestions:", error);
            setSuggestions([]);
        }
    };
    
     const handleSuggestionClick = (itemId: string, suggestion: Suggestion) => {
        handleItemChange(itemId, 'entregado_value', suggestion.label);
        handleItemChange(itemId, 'entregado_stockId', suggestion.id);
        setSuggestions([]);
        setActiveInput(null);
    };

    const handleReserveToggle = async (itemId: string) => {
        const item = editableItems.find(i => i.id === itemId);
        if (!item || !user) return;

        const collectionName = getCollectionForPartLabel(item.solicitado_label);
        setIsLoading(true);
        try {
            if (collectionName) {
                const stockId = item.entregado_stockId;
                
                if (!stockId) {
                    toast({ title: "Repuesto no seleccionado", description: "Por favor, seleccione un ítem de la lista de sugerencias para reservar stock.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                
                await reserveStockItem(
                    collectionName, 
                    stockId,
                    {
                        id: voucher.otId,
                        cliente: voucher.otCliente,
                        equipo: voucher.otEquipo
                    },
                    user.id,
                    user.name,
                    item.entregado_value,
                    item.id
                );
                
                setEditableItems(currentItems => currentItems.map(i => 
                    i.id === itemId ? { ...i, reservado: true } : i
                ));

                toast({
                    title: "Stock Reservado",
                    description: `Se ha descontado una unidad de "${item.entregado_value}" y registrado en el historial.`
                });
            } else {
                 setEditableItems(currentItems => currentItems.map(i => 
                    i.id === itemId ? { ...i, reservado: true } : i
                ));
                 toast({
                    title: "Ítem Confirmado",
                    description: `El ítem "${item.entregado_value}" ha sido marcado como gestionado.`
                });
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error de Stock", description: errorMessage, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };
    
     const handleReturnItem = async (itemId: string) => {
        const item = editableItems.find(i => i.id === itemId);
        if (!item) return;

        setIsLoading(true);
        try {
            const collectionName = getCollectionForPartLabel(item.solicitado_label);
            
            if (item.entregado_stockId && collectionName) {
                await returnStockItem(collectionName, item.entregado_stockId, item.id);
                toast({
                    title: "Stock Devuelto",
                    description: `Se ha devuelto la unidad al inventario y eliminado el registro del historial.`
                });
            }
            
            setEditableItems(currentItems => currentItems.map(i =>
                i.id === itemId ? { ...i, reservado: false, entregado_stockId: null } : i
            ));

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error de Stock", description: errorMessage, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSave = async () => {
        onUpdate(voucher, editableItems);
    };

    return (
        <div className="space-y-4 pt-4 relative">
             {isLoading && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-20">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            )}
            <div className="max-h-[60vh] overflow-y-auto pr-4 space-y-3">
                {editableItems.map((item, index) => {
                    const originalRequestedValue = item.solicitado_value || item.solicitado_label;
                    const isStockManaged = getCollectionForPartLabel(item.solicitado_label) !== null;

                    return (
                    <div key={item.id} className="p-3 border rounded-lg space-y-3">
                        <div className="flex items-center gap-2">
                           <Checkbox
                                id={`item-check-${item.id}`}
                                checked={item.reservado}
                                onCheckedChange={() => handleReserveToggle(item.id)}
                                disabled={isLoading || item.reservado || !item.entregado_value}
                            />
                            <Label htmlFor={`item-check-${item.id}`} className="font-semibold text-xs text-muted-foreground uppercase tracking-tight">
                                {`${index + 1}. ${item.solicitado_label}`}
                            </Label>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="flex-1 space-y-1">
                                <Label className="text-[10px] uppercase opacity-60">Solicitado</Label>
                                <Input
                                    value={originalRequestedValue}
                                    readOnly
                                    disabled
                                    className="bg-muted/80 h-9 text-sm font-medium"
                                />
                            </div>
                            <div className="pt-5">
                                <GitCompareArrows className="text-muted-foreground flex-shrink-0" />
                            </div>
                            <div className="flex-1 space-y-1 relative">
                                <Label className="text-[10px] uppercase text-primary font-bold">Entregado</Label>
                                <Input
                                    placeholder="Confirmar repuesto..."
                                    value={item.entregado_value}
                                    onChange={(e) => handleValueChange(item.id, e.target.value)}
                                    onFocus={(e) => { setActiveInput(item.id); handleValueChange(item.id, e.target.value); }}
                                    onBlur={() => setTimeout(() => setActiveInput(null), 150)}
                                    autoComplete="off"
                                    disabled={item.reservado || isLoading}
                                    className="h-9 text-sm"
                                />
                                {activeInput === item.id && suggestions.length > 0 && isStockManaged && (
                                    <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg max-h-40 overflow-y-auto">
                                        {suggestions.map((s, idx) => (
                                            <div
                                                key={idx}
                                                className="p-2 hover:bg-muted cursor-pointer text-sm"
                                                onMouseDown={() => handleSuggestionClick(item.id, s)}
                                            >
                                                <div className="flex justify-between items-center">
                                                    <p className="font-medium">{s.label}</p>
                                                    <div className="flex items-center gap-2">
                                                        {s.isLowStock && 
                                                            <TooltipProvider>
                                                                <Tooltip>
                                                                    <TooltipTrigger>
                                                                        <AlertTriangle className="h-4 w-4 text-destructive" />
                                                                    </TooltipTrigger>
                                                                    <TooltipContent><p>Stock bajo</p></TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        }
                                                        <span className="text-xs text-muted-foreground">Stock: {s.stock}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                             {item.reservado && (
                                <div className="pt-5">
                                    <Button variant="secondary" size="sm" onClick={() => handleReturnItem(item.id)} disabled={isLoading} className="h-9 px-3">
                                        <RefreshCw className="h-4 w-4" />
                                    </Button>
                                </div>
                            )}
                        </div>
                        <Textarea
                            placeholder="Añadir notas (ej: N° de remito, reemplazo aprobado...)"
                            value={item.notas || ''}
                            onChange={(e) => handleItemChange(item.id, 'notas', e.target.value)}
                            className="text-xs mt-2 min-h-[40px]"
                            disabled={item.reservado || isLoading}
                        />
                    </div>
                )})}
            </div>
            <Separator />
            <Button onClick={handleSave} className="w-full" disabled={isLoading}>
                Guardar Cambios y Actualizar Estado
            </Button>
        </div>
    );
}
