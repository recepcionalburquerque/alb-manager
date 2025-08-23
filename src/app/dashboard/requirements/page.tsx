// src/app/dashboard/requirements/page.tsx
'use client';

import { useState, useEffect, useMemo, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle, PackageSearch, ChevronsUpDown, Info, Loader2, CheckCircle, Search, Trash2, Edit, Truck, DollarSign } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, doc, setDoc, addDoc, collection as firestoreCollection } from 'firebase/firestore';
import type { Priority, OT } from '../ots/page';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RequirementForm } from '@/components/requirement-form';
import { useToast } from '@/hooks/use-toast';
import { deleteRequirement } from '@/lib/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { userDatabase } from '@/lib/mock-data';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CurrentTaskInfo } from '../tasks/current/page';
import { Separator } from '@/components/ui/separator';

export interface Requirement {
    id: string;
    type: 'Adquisición' | 'Cotización';
    status: 'Solicitado' | 'En Cotización' | 'Cotizado' | 'Pedido' | 'Recibido';
    description: string;
    requesterId: string;
    requesterName: string;
    createdAt: number;
    
    otId?: string | null;
    otCliente?: string | null;
    otDeliveryDate?: number | null;
    priority: Priority;

    purchaseProvider?: string;
    purchaseCost?: number;
    purchaseNotes?: string;
    receivedAt?: number;
}

const REQUIREMENTS_PER_PAGE = 10;
const operators = userDatabase.users.filter(u => u.role === 'Operario');
const internalTasks = [
    { id: 'retiro_materiales_equipos', label: 'Retiro de materiales/equipos' },
];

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
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRequirement, setEditingRequirement] = useState<Requirement | null>(null);
    const [isClient, setIsClient] = useState(false);

    // New state for internal task assignment
    const [internalTaskDialogOpen, setInternalTaskDialogOpen] = useState(false);
    const [internalTaskData, setInternalTaskData] = useState({ task: 'retiro_materiales_equipos', userId: '', destination: '' });
    const [busyOperators, setBusyOperators] = useState<string[]>([]);
    const [isProcessing, startTransition] = useTransition();

    // Filters and Pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<'all' | Requirement['type']>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | Requirement['status']>('all');
    const [filterPriority, setFilterPriority] = useState<'all' | Priority>('all');
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const canCreate = user?.role === 'Administrador' || user?.role === 'Coordinador';
    const canEdit = user?.role === 'Comprador' || user?.role === 'Administrador';
    const canDelete = user?.role === 'Administrador' || user?.role === 'Coordinador';
    const canAssignPickup = user?.role === 'Comprador' || user?.role === 'Administrador';

    useEffect(() => {
        setIsLoading(true);
        const reqQuery = query(collection(db, 'requirements'), orderBy('createdAt', 'desc'));
        const reqUnsubscribe = onSnapshot(reqQuery, (snapshot) => {
            setRequirements(snapshot.docs.map(doc => doc.data() as Requirement));
            if(isLoading) setIsLoading(false);
        });

        const otsUnsubscribe = onSnapshot(collection(db, 'ots'), (snapshot) => {
            setAllOts(snapshot.docs.map(doc => doc.data() as OT));
        });

        const liveTasksUnsubscribe = onSnapshot(collection(db, 'tasks'), (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
            setLiveTasks(tasks);
            setBusyOperators(tasks.filter(t => ['En Proceso', 'En Almuerzo'].includes(t.status)).map(t => t.userId));
        });

        return () => {
            reqUnsubscribe();
            otsUnsubscribe();
            liveTasksUnsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleDelete = async (reqId: string, reqDesc: string) => {
        try {
            await deleteRequirement(reqId);
            toast({
                 title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Requerimiento Eliminado</span>
                    </div>
                ),
                description: `El requerimiento "${reqDesc}" ha sido eliminado.`,
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo eliminar el requerimiento.", variant: "destructive" });
        }
    };
    
    const filteredRequirements = useMemo(() => {
        const otsMap = new Map(allOts.map(ot => [ot.id, ot]));
        
        return requirements
            .map(req => {
                if (req.otId) {
                    const ot = otsMap.get(req.otId);
                    return {
                        ...req,
                        otDeliveryDate: ot?.deliveryDate || req.otDeliveryDate,
                        priority: ot?.prioridad || req.priority,
                    };
                }
                return req;
            })
            .filter(req => {
                const searchMatch = searchQuery === '' ||
                    req.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    req.otId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    req.otCliente?.toLowerCase().includes(searchQuery.toLowerCase());
                
                const typeMatch = filterType === 'all' || req.type === filterType;
                const statusMatch = filterStatus === 'all' || req.status === filterStatus;
                const priorityMatch = filterPriority === 'all' || req.priority === filterPriority;

                return searchMatch && typeMatch && statusMatch && priorityMatch;
            });
    }, [requirements, allOts, searchQuery, filterType, filterStatus, filterPriority]);

    const paginatedRequirements = useMemo(() => {
        const startIndex = (currentPage - 1) * REQUIREMENTS_PER_PAGE;
        return filteredRequirements.slice(startIndex, startIndex + REQUIREMENTS_PER_PAGE);
    }, [filteredRequirements, currentPage]);

    const totalPages = Math.ceil(filteredRequirements.length / REQUIREMENTS_PER_PAGE);

    const handleStatusChange = async (reqId: string, newStatus: Requirement['status']) => {
        try {
            const reqRef = doc(db, 'requirements', reqId);
            const updates: Partial<Requirement> = { status: newStatus };
            if (newStatus === 'Recibido') {
                updates.receivedAt = Date.now();
            }
            await setDoc(reqRef, updates, { merge: true });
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

    const handleAssignInternalTask = async () => {
      startTransition(async () => {
        if (!internalTaskData.userId) {
          toast({ title: "Error", description: "Debe seleccionar un operario.", variant: "destructive" });
          return;
        }
        if (!internalTaskData.destination.trim()) {
          toast({ title: "Error", description: "Debe especificar el destino para el retiro.", variant: "destructive" });
          return;
        }
        
        const taskDef = internalTasks.find(t => t.id === internalTaskData.task);
        if (!taskDef) return;
  
        const newPendingTaskRef = doc(firestoreCollection(db, 'tasks'));
        const taskData: Partial<CurrentTaskInfo> = {
            uniqueId: newPendingTaskRef.id,
            otId: "TAREA-INTERNA",
            details: { 
              cliente: "ALB Taller", 
              task: taskDef.id,
              destination: internalTaskData.destination || '' 
            } as any,
            taskName: `${taskDef.label}: ${internalTaskData.destination}`,
            suggestedTime: null,
            status: 'Pendiente' as const,
            userId: internalTaskData.userId,
        };
  
        try {
          await setDoc(newPendingTaskRef, taskData);
          setInternalTaskDialogOpen(false);
          setInternalTaskData({ task: 'retiro_materiales_equipos', userId: '', destination: '' });
          toast({
              title: "Tarea de Retiro Asignada",
              description: `Se ha asignado la tarea a ${operators.find(o => o.id === internalTaskData.userId)?.name}.`
          });
        } catch (error) {
          console.error("Error creating internal task:", error);
          toast({ title: "Error", description: "No se pudo asignar la tarea interna.", variant: "destructive" });
        }
      });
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
            {isClient && (
                <div className="flex items-center gap-2">
                {canAssignPickup && (
                    <Button variant="outline" onClick={() => setInternalTaskDialogOpen(true)}>
                        <Truck className="mr-2 h-4 w-4" /> Asignar Retiro
                    </Button>
                )}
                {canCreate && (
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={openNewDialog}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir Requerimiento
                </Button>
                )}
                </div>
            )}
        </div>
      
        <Card>
            <CardHeader>
                <CardTitle>Lista de Requerimientos</CardTitle>
                <div className="flex flex-col sm:flex-row gap-2 pt-4">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar por OT, cliente o descripción..."
                            className="pl-8 sm:w-[300px]"
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        />
                    </div>
                    <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v as any); setCurrentPage(1); }}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los Estados</SelectItem>
                            <SelectItem value="Solicitado">Solicitado</SelectItem>
                            <SelectItem value="En Cotización">En Cotización</SelectItem>
                            <SelectItem value="Cotizado">Cotizado</SelectItem>
                            <SelectItem value="Pedido">Pedido</SelectItem>
                            <SelectItem value="Recibido">Recibido</SelectItem>
                        </SelectContent>
                    </Select>
                     <Select value={filterPriority} onValueChange={(v) => { setFilterPriority(v as any); setCurrentPage(1); }}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todas las Prioridades</SelectItem>
                            <SelectItem value="Normal">Normal</SelectItem>
                            <SelectItem value="Alto">Alto</SelectItem>
                            <SelectItem value="Urgente">Urgente</SelectItem>
                        </SelectContent>
                    </Select>
                     <Select value={filterType} onValueChange={(v) => { setFilterType(v as any); setCurrentPage(1); }}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los Tipos</SelectItem>
                            <SelectItem value="Adquisición">Adquisición</SelectItem>
                            <SelectItem value="Cotización">Cotización</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                {/* Desktop Table */}
                <div className="hidden md:block">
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
                            ) : paginatedRequirements.length > 0 ? (
                                paginatedRequirements.map((req) => (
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
                                                        {req.purchaseNotes && <p className="mt-2"><span className="font-semibold">Notas:</span> {req.purchaseNotes}</p>}
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        ) : (
                                            <span className="text-muted-foreground text-xs">Sin datos</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    {canEdit && <DropdownMenuItem onClick={() => openEditDialog(req)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>}
                                                    {canDelete && (
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem className="text-red-500" onSelect={e => e.preventDefault()}>
                                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                            </DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Está seguro de eliminar este requerimiento?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta acción no se puede deshacer. Se eliminará permanentemente el requerimiento: "{req.description}".
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(req.id, req.description)} className="bg-destructive hover:bg-destructive/90">
                                                        Sí, eliminar
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={9} className="h-24 text-center">
                                        No hay requerimientos que coincidan con los filtros. ¡Añada el primero para comenzar!
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                 {/* Mobile Card List */}
                 <div className="md:hidden space-y-4">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
                    ) : paginatedRequirements.length > 0 ? (
                        paginatedRequirements.map((req) => (
                           <Card key={req.id}>
                               <CardHeader className="p-4 pb-2">
                                   <div className="flex justify-between items-start">
                                       <div>
                                            <CardTitle className="text-base leading-tight">{req.description}</CardTitle>
                                            <CardDescription className="mt-1">
                                                {req.otId ? `${req.otId} (${req.otCliente})` : 'Taller / Stock'}
                                            </CardDescription>
                                       </div>
                                       <PriorityIcon priority={req.priority} />
                                   </div>
                               </CardHeader>
                               <CardContent className="p-4 pt-2">
                                    <div className="flex flex-col space-y-3 text-sm">
                                        <div className="flex justify-between items-center">
                                            <Badge variant={req.type === 'Adquisición' ? 'default' : 'secondary'}>{req.type}</Badge>
                                            <Badge className={cn(getStatusBadge(req.status))}>{req.status}</Badge>
                                        </div>
                                         <div>
                                            <p><span className="font-semibold text-xs">Solicitado:</span> {format(new Date(req.createdAt), 'dd/MM/yyyy')} por {req.requesterName}</p>
                                            {req.otDeliveryDate && <p><span className="font-semibold text-xs text-red-600">Entrega OT:</span> {format(new Date(req.otDeliveryDate), 'dd/MM/yyyy')}</p>}
                                         </div>
                                        {req.purchaseProvider && (
                                            <>
                                                <Separator />
                                                <div className="space-y-1 text-xs p-2 bg-muted/50 rounded-md">
                                                    <p className="font-semibold">Info. de Compra:</p>
                                                    <p><span className="text-muted-foreground">Proveedor:</span> {req.purchaseProvider}</p>
                                                    <p><span className="text-muted-foreground">Costo:</span> {req.purchaseCost ? `$${req.purchaseCost.toLocaleString('es-AR')}` : 'N/A'}</p>
                                                    {req.purchaseNotes && <p><span className="text-muted-foreground">Notas:</span> {req.purchaseNotes}</p>}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                    <div className="flex justify-end mt-2">
                                        <AlertDialog>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    {canEdit && <DropdownMenuItem onClick={() => openEditDialog(req)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>}
                                                    {canDelete && (
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem className="text-red-500" onSelect={e => e.preventDefault()}>
                                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                            </DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Está seguro de eliminar este requerimiento?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta acción no se puede deshacer. Se eliminará permanentemente el requerimiento: "{req.description}".
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(req.id, req.description)} className="bg-destructive hover:bg-destructive/90">
                                                        Sí, eliminar
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                               </CardContent>
                           </Card>
                        ))
                    ) : (
                        <p className="text-center text-muted-foreground py-10">No hay requerimientos que coincidan con los filtros.</p>
                    )}
                </div>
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

        <Dialog open={internalTaskDialogOpen} onOpenChange={setInternalTaskDialogOpen}>
          <DialogContent className="sm:max-w-md">
              <DialogHeader>
                  <DialogTitle>Asignar Tarea de Retiro</DialogTitle>
                  <DialogDescription>
                      Asigne la tarea de retiro a un operario que se encuentre libre.
                  </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                      <Label htmlFor="internal-task-destination">Destino / Motivo</Label>
                      <Textarea 
                          id="internal-task-destination"
                          placeholder="Ej: Retirar rodamientos en proveedor SKF."
                          value={internalTaskData.destination}
                          onChange={(e) => setInternalTaskData(prev => ({...prev, destination: e.target.value}))}
                      />
                  </div>
                  <div className="grid gap-2">
                      <Label htmlFor="operator-select">Asignar a Operario</Label>
                      <Select value={internalTaskData.userId} onValueChange={(value) => setInternalTaskData(prev => ({...prev, userId: value}))}>
                          <SelectTrigger id="operator-select">
                              <SelectValue placeholder="Seleccione un operario" />
                          </SelectTrigger>
                          <SelectContent>
                              {operators.map(op => (
                                  <SelectItem key={op.id} value={op.id}>
                                      <div className="flex items-center justify-between w-full">
                                          <span>{op.name}</span>
                                          {busyOperators.includes(op.id) && <Badge variant="destructive">Ocupado</Badge>}
                                      </div>
                                  </SelectItem>
                              ))}
                          </SelectContent>
                      </Select>
                  </div>
                  <Button onClick={handleAssignInternalTask} disabled={isProcessing || !internalTaskData.destination || !internalTaskData.userId}>
                      {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Confirmar Asignación
                  </Button>
              </div>
          </DialogContent>
        </Dialog>

    </div>
  );
}
