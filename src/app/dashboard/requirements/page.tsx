// src/app/dashboard/requirements/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle, PackageSearch, ChevronsUpDown, Info, Loader2, CheckCircle } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, doc, setDoc } from 'firebase/firestore';
import type { Priority } from '../ots/page';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { RequirementForm } from '@/components/requirement-form';
import { useToast } from '@/hooks/use-toast';

export interface Requirement {
    id: string;
    type: 'Adquisición' | 'Cotización';
    status: 'Solicitado' | 'En Cotización' | 'Cotizado' | 'Pedido' | 'Recibido';
    description: string;
    requesterId: string;
    requesterName: string;
    createdAt: number;
    
    otId?: string;
    otCliente?: string;
    otDeliveryDate?: number;
    priority: Priority;

    purchaseProvider?: string;
    purchaseCost?: number;
    purchaseNotes?: string;
    receivedAt?: number;
}


const getStatusBadge = (status: Requirement['status']) => {
    switch (status) {
        case 'Solicitado': return "bg-gray-500 text-white";
        case 'En Cotización': return "bg-blue-500 text-white";
        case 'Cotizado': return "bg-purple-500 text-white";
        case 'Pedido': return "bg-yellow-600 text-white";
        case 'Recibido': return "bg-green-600 text-white";
        default: return "bg-gray-400";
    }
}


export default function RequirementsPage() {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [requirements, setRequirements] = useState<Requirement[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRequirement, setEditingRequirement] = useState<Requirement | null>(null);

    const canCreate = user?.role === 'Administrador' || user?.role === 'Coordinador';
    const canEdit = user?.role === 'Comprador';

    useEffect(() => {
        setIsLoading(true);
        const q = query(collection(db, 'requirements'), orderBy('createdAt', 'desc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Requirement));
            setRequirements(reqs);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching requirements: ", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleStatusChange = async (reqId: string, newStatus: Requirement['status']) => {
        try {
            const reqRef = doc(db, 'requirements', reqId);
            await setDoc(reqRef, { status: newStatus }, { merge: true });
            toast({
                 title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Estado Actualizado</span>
                    </div>
                ),
                description: `El estado del requerimiento ha sido cambiado a "${newStatus}".`
            });
        } catch (error) {
            console.error("Error updating status:", error);
            toast({ title: "Error", description: "No se pudo actualizar el estado.", variant: "destructive"});
        }
    };
    
    const openEditDialog = (req: Requirement) => {
        setEditingRequirement(req);
        setIsFormOpen(true);
    };
    
    const openNewDialog = () => {
        setEditingRequirement(null);
        setIsFormOpen(true);
    };

  return (
    <div className="p-4 md:p-8 space-y-8">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <PackageSearch /> Requerimientos de Taller
                </h1>
                <p className="text-muted-foreground mt-1 max-w-2xl">
                    Listado centralizado de cotizaciones y adquisiciones de materiales y servicios.
                </p>
            </div>
            {canCreate && (
             <Button className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={openNewDialog}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Requerimiento
            </Button>
            )}
        </div>
      
        <Card>
            <CardHeader>
                <CardTitle>Lista de Requerimientos</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px]">Prioridad</TableHead>
                            <TableHead className="w-[120px]">Tipo</TableHead>
                            <TableHead className="w-[150px]">Estado</TableHead>
                            <TableHead>Requerimiento</TableHead>
                            <TableHead>Asociado a</TableHead>
                            <TableHead>Fechas Clave</TableHead>
                            <TableHead>Solicitante</TableHead>
                            <TableHead>Info Compra</TableHead>
                            <TableHead className="text-right w-[50px]"><span className="sr-only">Acciones</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {isLoading ? (
                            <TableRow><TableCell colSpan={9} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando requerimientos...</TableCell></TableRow>
                        ) : requirements.length > 0 ? (
                            requirements.map((req) => (
                            <TableRow key={req.id}>
                                <TableCell><PriorityIcon priority={req.priority} className="mx-auto" /></TableCell>
                                <TableCell>
                                    <Badge variant={req.type === 'Adquisición' ? 'default' : 'secondary'}>
                                        {req.type}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    {canEdit ? (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                             <Button variant="outline" size="sm" className="w-full justify-between">
                                                <Badge className={cn("pointer-events-none", getStatusBadge(req.status))}>{req.status}</Badge>
                                                <ChevronsUpDown className="h-4 w-4 opacity-50 ml-1" />
                                             </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'Solicitado')}>Solicitado</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'En Cotización')}>En Cotización</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'Cotizado')}>Cotizado</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'Pedido')}>Pedido</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'Recibido')}>Recibido</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    ) : (
                                         <Badge className={cn(getStatusBadge(req.status))}>{req.status}</Badge>
                                    )}
                                </TableCell>
                                <TableCell className="font-medium">{req.description}</TableCell>
                                <TableCell>
                                    {req.otId ? (
                                        <Link href={`/dashboard/ots`} className="hover:underline text-primary">
                                            <div>{req.otId}</div>
                                            <div className="text-xs text-muted-foreground">{req.otCliente}</div>
                                        </Link>
                                    ) : (
                                        <span className="text-muted-foreground">Taller / Stock</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div><span className="font-semibold text-xs">Solicitado:</span> {format(new Date(req.createdAt), 'dd/MM/yyyy')}</div>
                                    {req.otDeliveryDate && <div><span className="font-semibold text-xs text-red-600">Entrega OT:</span> {format(new Date(req.otDeliveryDate), 'dd/MM/yyyy')}</div>}
                                    {req.receivedAt && <div><span className="font-semibold text-xs text-green-600">Recibido:</span> {format(new Date(req.receivedAt), 'dd/MM/yyyy')}</div>}
                                </TableCell>
                                <TableCell>{req.requesterName}</TableCell>
                                <TableCell>
                                    {req.purchaseProvider ? (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <Info />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent className="max-w-xs">
                                                    <p><span className="font-semibold">Proveedor:</span> {req.purchaseProvider}</p>
                                                    <p><span className="font-semibold">Costo:</span> {req.purchaseCost ? `$${req.purchaseCost.toLocaleString('es-AR')}` : 'N/A'}</p>
                                                    <p className="mt-2"><span className="font-semibold">Notas:</span> {req.purchaseNotes}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    ) : (
                                        <span className="text-muted-foreground text-xs">Sin datos</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" disabled={!canEdit && !canCreate}><MoreHorizontal /></Button>
                                        </DropdownMenuTrigger>
                                         <DropdownMenuContent>
                                            <DropdownMenuItem disabled={!canEdit} onClick={() => openEditDialog(req)}>Editar</DropdownMenuItem>
                                            <DropdownMenuItem className="text-red-500" disabled={!canCreate}>Eliminar</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={9} className="h-24 text-center">
                                    No hay requerimientos cargados. ¡Añada el primero para comenzar!
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
        
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogContent className="sm:max-w-2xl">
                 <DialogHeader>
                    <DialogTitle>{editingRequirement ? 'Editar Requerimiento' : 'Crear Nuevo Requerimiento'}</DialogTitle>
                    <DialogDescription>
                        {editingRequirement 
                            ? `Gestionando el requerimiento: ${editingRequirement.description}`
                            : 'Complete los detalles para solicitar un nuevo material o cotización.'
                        }
                    </DialogDescription>
                </DialogHeader>
                <RequirementForm 
                    onFormSubmit={() => setIsFormOpen(false)} 
                    initialData={editingRequirement} 
                />
            </DialogContent>
        </Dialog>

    </div>
  );
}
