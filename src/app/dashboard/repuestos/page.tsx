
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PackageSearch, Loader2, Info, Calendar, Edit, CheckCircle } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import type { OT } from '../ots/page';
import type { SparePartsVoucher } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';

const VOUCHERS_PER_PAGE = 10;

const getStatusBadgeColor = (status: SparePartsVoucher['status']) => {
    switch (status) {
        case 'Incompleto': return "bg-red-500 hover:bg-red-500 text-white";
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

    const canEdit = user?.role === 'Comprador' || user?.role === 'Administrador';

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
    
    const paginatedVouchers = useMemo(() => {
        const startIndex = (currentPage - 1) * VOUCHERS_PER_PAGE;
        return vouchers.slice(startIndex, startIndex + VOUCHERS_PER_PAGE);
    }, [vouchers, currentPage]);

    const totalPages = Math.ceil(vouchers.length / VOUCHERS_PER_PAGE);
    
    const openEditDialog = (voucher: SparePartsVoucher) => {
        setEditingVoucher(voucher);
        setIsFormOpen(true);
    };
    
    const handleVoucherUpdate = async (updatedVoucher: SparePartsVoucher) => {
        try {
            const voucherRef = doc(db, 'valesRepuestos', updatedVoucher.id);
            await updateDoc(voucherRef, {
                items: updatedVoucher.items,
                status: updatedVoucher.status,
                completedAt: updatedVoucher.completedAt
            });
            toast({
                 title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Vale Actualizado</span></div>,
                description: `El vale para la OT ${updatedVoucher.otId} ha sido actualizado.`
            });
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error updating voucher:", error);
            toast({ title: "Error", description: "No se pudo actualizar el vale.", variant: "destructive"});
        }
    };
    
    const getOtDetails = (otId: string) => ots.find(ot => ot.id === otId);

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <PackageSearch /> Gestión de Repuestos
                    </h1>
                    <p className="text-muted-foreground mt-1 max-w-2xl">
                        Bandeja de entrada para la gestión y seguimiento de vales de repuestos solicitados desde el taller.
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Vales de Repuestos Pendientes y Completados</CardTitle>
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
                                                <Button variant="outline" size="sm" onClick={() => openEditDialog(voucher)}>
                                                    <Edit className="mr-2 h-4 w-4" /> Gestionar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">No hay vales de repuestos solicitados.</TableCell>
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
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Gestionar Vale de Repuestos: OT {editingVoucher.otId}</DialogTitle>
                            <DialogDescription>
                                Marque los repuestos a medida que estén listos y añada notas si es necesario.
                            </DialogDescription>
                        </DialogHeader>
                        <VoucherEditForm voucher={editingVoucher} onUpdate={handleVoucherUpdate} />
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}

// Internal component for the edit form
function VoucherEditForm({ voucher, onUpdate }: { voucher: SparePartsVoucher, onUpdate: (data: SparePartsVoucher) => void }) {
    const [items, setItems] = useState([...voucher.items]);

    const handleCheckChange = (itemId: string, checked: boolean) => {
        setItems(currentItems => currentItems.map(item => item.id === itemId ? { ...item, completed: checked } : item));
    };
    
    const handleNotesChange = (itemId: string, notes: string) => {
        setItems(currentItems => currentItems.map(item => item.id === itemId ? { ...item, notes } : item));
    };
    
    const handleSave = () => {
        const completedCount = items.filter(item => item.completed).length;
        let newStatus: SparePartsVoucher['status'];
        let completedAt: number | undefined = voucher.completedAt;

        if (completedCount === 0) {
            newStatus = 'Incompleto';
            completedAt = undefined;
        } else if (completedCount === items.length) {
            newStatus = 'Completo';
            if (!voucher.completedAt) { // Only set date if it wasn't already completed
                completedAt = Date.now();
            }
        } else {
            newStatus = 'Parcial';
            completedAt = undefined;
        }
        
        onUpdate({ ...voucher, items, status: newStatus, completedAt });
    };

    return (
        <div className="space-y-4 pt-4">
            <div className="max-h-[60vh] overflow-y-auto pr-4 space-y-3">
                {items.map(item => (
                    <div key={item.id} className="p-3 border rounded-lg bg-muted/50">
                        <div className="flex items-start space-x-3">
                            <Checkbox
                                id={`item-${item.id}`}
                                checked={item.completed}
                                onCheckedChange={(checked) => handleCheckChange(item.id, !!checked)}
                                className="mt-1"
                            />
                            <div className="grid gap-1.5 flex-1">
                                <Label htmlFor={`item-${item.id}`} className="font-semibold cursor-pointer">
                                    {item.label}
                                </Label>
                                <p className="text-sm text-primary font-medium bg-background p-2 rounded-md border">{item.value}</p>
                                <Textarea
                                    placeholder="Añadir notas (ej: N° de remito, proveedor...)"
                                    value={item.notes || ''}
                                    onChange={(e) => handleNotesChange(item.id, e.target.value)}
                                    className="text-xs"
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <Separator />
            <Button onClick={handleSave} className="w-full">Guardar Cambios</Button>
        </div>
    );
}
