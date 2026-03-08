
// src/app/dashboard/ots/page.tsx
'use client';

import { useState, useEffect, useMemo, useTransition, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, FileEdit, Trash2, FileUp, Search, SlidersHorizontal, FileDown, Loader2, CheckCircle, History, User, Calendar as CalendarIcon, Truck, PenSquare, ChevronDown, Wrench, CopyPlus, Info, Clock, Handshake, Camera, X, Phone, DollarSign, Tag, Check, MoreHorizontal } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { OtImporter } from "@/components/ot-importer";
import { SparePartsForm } from '@/components/spare-parts-form';
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import * as XLSX from 'xlsx';
import { addOt as addOtToDb, updateOt, deleteOtWithTasks, getIdealTimes, forceOtStatus, addDoc, collection as firestoreCollection, doc, setDoc, addExternalService, addReworkTask, reEvaluateOtStatus, markOtAsOutsourced, updateOtAdministrativeData } from '@/lib/firestore';
import { onSnapshot, collection, query, where, orderBy, limit, getDocs, DocumentData, or, and, deleteField as firestoreDeleteField } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useTabSession } from '@/hooks/use-tab-session';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { userDatabase } from '@/lib/mock-data';
import { PriorityIcon } from '@/components/priority-icon';
import { ServiceForm } from '@/components/service-form';
import { SparePartsVoucher, IdealTime, CurrentTaskInfo, OT, Priority, OTMilestones } from '@/lib/types';
import { availableTasks as allAvailableTasks, internalTasks } from '@/lib/constants';
import { cn, normalizeText } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Calendar } from '@/components/ui/calendar';


const OTS_PER_PAGE = 10;
const operators = userDatabase.users.filter(u => u.role === 'Operario');


function PageActions({ canCreateAndImport, onImport, onNewOt, onNewService, onNewInternalTask }: {
    canCreateAndImport: boolean | undefined;
    onImport: (open: boolean) => void;
    onNewOt: () => void;
    onNewService: () => void;
    onNewInternalTask: () => void;
}) {
    const [isClient, setIsClient] = useState(false);
    useEffect(() => {
        setIsClient(true);
    }, []);

    if (!isClient || !canCreateAndImport) return null;

    return (
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onImport(true)}>
                <FileUp className="mr-2 h-4 w-4" />
                Importar
            </Button>
            <Button variant="outline" >
                <FileDown className="mr-2 h-4 w-4" />
                Exportar
            </Button>
            <div className="flex rounded-md shadow-sm">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-r-none" onClick={onNewOt}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Crear Nueva OT
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="default" size="icon" className="rounded-l-none w-10 border-l border-primary-foreground/20 bg-primary hover:bg-primary/90 text-primary-foreground">
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={onNewService}>
                            <Truck className="mr-2 h-4 w-4" />
                            <span>Crear Servicio Externo</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={onNewInternalTask}>
                            <PenSquare className="mr-2 h-4 w-4" />
                            <span>Asignar Tarea Interna</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}


export default function OTsPage() {
  const [ots, setOts] = useState<OT[]>([]);
  const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
  const [allTasks, setAllTasks] = useState<(CurrentTaskInfo)[]>([]);
  const [sparePartsVouchers, setSparePartsVouchers] = useState<SparePartsVoucher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<Record<OT['status'], boolean>>({
    Ingresado: true,
    'En Proceso': true,
    Finalizado: false,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [isLastPage, setIsLastPage] = useState(false);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [sparePartsDialogOpen, setSparePartsDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [forceStatusDialogOpen, setForceStatusDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [internalTaskDialogOpen, setInternalTaskDialogOpen] = useState(false);
  const [reworkDialogOpen, setReworkDialogOpen] = useState(false);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  
  const [internalTaskData, setInternalTaskData] = useState({ task: '', userId: '', destination: '' });
  const [reworkData, setReworkData] = useState({ taskId: '', userId: '' });
  const [busyOperators, setBusyOperators] = useState<string[]>([]);
  const [selectedOt, setSelectedOt] = useState<OT | null>(null);
  const [editingOt, setEditingOt] = useState<OT | null>(null);
  const [forceStatusData, setForceStatusData] = useState<{ newStatus: OT['status']; justification: string }>({ newStatus: 'Ingresado', justification: '' });

  const { toast } = useToast();
  const { user } = useTabSession();

  const fetchOts = useCallback(() => {
    setIsLoading(true);

    const activeStatusFilters = (Object.keys(statusFilter) as Array<OT['status']>)
      .filter(status => statusFilter[status]);
    
    let q = query(collection(db, 'ots'));

    // Base sorting: Newest first
    if (!searchQuery) {
        q = query(q, orderBy('id', 'desc'));
    }

    if (searchQuery) {
        const queryUpper = searchQuery.toUpperCase().trim();
        const normalizedWords = normalizeText(searchQuery).split(/\s+/).filter(w => w.length > 0);
        
        if (normalizedWords.length > 0) {
            // Firestore OR handles ID prefix OR first word match in keywords array
            q = query(q, or(
                and(where('id', '>=', queryUpper), where('id', '<=', queryUpper + '\uf8ff')),
                where('keywords', 'array-contains', normalizedWords[0])
            ));
        }
    } else {
        if (priorityFilter !== 'all') {
            q = query(q, where('prioridad', '==', priorityFilter));
        }
        if (activeStatusFilters.length > 0 && activeStatusFilters.length < 3) {
            q = query(q, where('status', 'in', activeStatusFilters));
        }
    }
    
    // Applying limit to the DB query to improve performance and cost
    const dbLimit = searchQuery ? 100 : (OTS_PER_PAGE * currentPage) + 1;
    q = query(q, limit(dbLimit));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        let newOts = snapshot.docs.map(doc => doc.data() as OT);
        
        // Secondary filtering for multi-word search in memory
        if (searchQuery) {
            const normalizedWords = normalizeText(searchQuery).split(/\s+/).filter(w => w.length > 0);
            if (normalizedWords.length > 1) {
                newOts = newOts.filter(ot => {
                    const clientLower = normalizeText(ot.cliente || '');
                    return normalizedWords.every(word => clientLower.includes(word));
                });
            }
        }

        // Sorting in memory to ensure ID DESC even after OR queries
        newOts.sort((a, b) => b.id.localeCompare(a.id));

        const startIndex = (currentPage - 1) * OTS_PER_PAGE;
        const endIndex = startIndex + OTS_PER_PAGE;
        
        setOts(newOts.slice(startIndex, endIndex));
        setIsLastPage(endIndex >= newOts.length);
        setIsLoading(false);
    }, (error) => {
        console.error("Error fetching OTs:", error);
        setIsLoading(false);
    });
    return unsubscribe;
  }, [currentPage, priorityFilter, statusFilter, searchQuery]);


  useEffect(() => {
    const unsubscribe = fetchOts();
    return () => { if(unsubscribe) unsubscribe(); }
  }, [fetchOts]);

  useEffect(() => {
    getIdealTimes().then(setIdealTimes);
    const tasksUnsubscribe = onSnapshot(query(collection(db, 'tasks')), (snapshot) => {
        const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
        setAllTasks(tasks);
        setBusyOperators(tasks.filter(t => ['En Proceso', 'En Almuerzo'].includes(t.status)).map(t => t.userId));
    });
    const vouchersUnsubscribe = onSnapshot(collection(db, 'valesRepuestos'), (snapshot) => {
        setSparePartsVouchers(snapshot.docs.map(doc => doc.data() as SparePartsVoucher));
    });
    return () => { tasksUnsubscribe(); vouchersUnsubscribe(); };
  }, []);

  const allTasksByOtId = useMemo(() => {
      const map = new Map<string, (CurrentTaskInfo)[]>();
      allTasks.forEach(task => {
          if (!map.has(task.otId)) { map.set(task.otId, []); }
          map.get(task.otId)!.push(task);
      });
      return map;
  }, [allTasks]);

  const handleNextPage = () => { if (!isLastPage) setCurrentPage(prev => prev + 1); };
  const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(prev => prev - 1); };
  
  useEffect(() => { setCurrentPage(1); }, [priorityFilter, statusFilter, searchQuery]);

  const handleAddOt = useCallback((newOtData: Omit<OT, 'status'>) => {
    startTransition(async () => {
      const newId = newOtData.id || `OT-${(ots.length + 1).toString().padStart(5, '0')}`;
      const otsQuery = query(collection(db, 'ots'), where('id', '==', newId.toUpperCase()));
      const existingOts = await getDocs(otsQuery);
      if (!existingOts.empty) {
        toast({ title: "Error al crear OT", description: "El número de OT ya existe.", variant: "destructive" });
        return;
      }
      try {
        await addOtToDb(newOtData as any, idealTimes);
        setCreateDialogOpen(false);
        toast({ title: "OT Creada", description: `La OT ${newId} ha sido registrada.` });
        setCurrentPage(1);
      } catch (error) {
        toast({ title: "Error", description: "No se pudo guardar la nueva OT.", variant: "destructive" });
      }
    });
  }, [idealTimes, ots.length, toast]);

  const handleUpdateOt = (updatedOtData: OT) => {
    startTransition(async () => {
      if (!editingOt) return;
      try {
        await updateOt(editingOt, updatedOtData, idealTimes);
        setEditingOt(null);
        setEditDialogOpen(false);
        toast({ title: "OT Actualizada", description: `La orden de trabajo ${updatedOtData.id} ha sido modificada.` });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "No se pudo actualizar la OT.";
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
      }
    });
  }
  
  const handleDeleteOt = (otId: string) => {
    startTransition(async () => {
      try {
        await deleteOtWithTasks(otId);
        toast({ title: "OT Eliminada", description: `La OT ${otId} y sus tareas han sido borradas.` });
      } catch (error) {
        toast({ title: "Error al Eliminar", description: "No se pudo completar la operación.", variant: "destructive" });
      }
    });
  };

  const handleConfirmForceStatus = async () => {
    if (!selectedOt || !user) return;
    startTransition(async () => {
      try {
        await forceOtStatus(
          selectedOt.id,
          forceStatusData.newStatus,
          forceStatusData.justification,
          user.id
        );
        toast({
          title: "Estado Actualizado",
          description: `La OT ${selectedOt.id} ha sido movida a ${forceStatusData.newStatus} manualmente.`,
        });
        setForceStatusDialogOpen(false);
        fetchOts();
      } catch (error) {
        console.error("Error forcing status:", error);
        toast({ title: "Error", description: "No se pudo forzar el estado.", variant: "destructive" });
      }
    });
  };

  const handleMarkAsOutsourced = (ot: OT) => {
    startTransition(async () => {
        const tasksToOutsource = allTasksByOtId.get(ot.id)?.filter(t => t.status === 'Pendiente').map(t => t.details.task) || [];
        if (tasksToOutsource.length === 0) {
            toast({ title: "Sin Tareas Pendientes", description: "No hay tareas para tercerizar.", variant: "destructive" });
            return;
        }
        try {
            await markOtAsOutsourced(ot, tasksToOutsource);
            toast({ title: "OT Marcada como Tercerizada", description: `Tareas pendientes bloqueadas para la OT ${ot.id}.` });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo actualizar la OT.", variant: "destructive" });
        }
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
  };

  const getPriorityColor = (priority?: Priority) => {
      switch (priority) {
          case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
          case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
          case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
          default: return "bg-gray-400";
      }
  };

  const vouchersMap = useMemo(() => {
    const map = new Map<string, SparePartsVoucher['status']>();
    sparePartsVouchers.forEach(v => { map.set(v.otId, v.status); });
    return map;
  }, [sparePartsVouchers]);

  const SparePartStatusIcon = ({ otId }: { otId: string }) => {
    const status = vouchersMap.get(otId);
    if (!status) return null;
    return <Wrench className={cn("h-4 w-4", status === 'Completo' ? 'text-primary' : 'text-muted-foreground opacity-50')} />;
  };

  const getHitoActual = (ot: OT) => {
    if (ot.milestones?.retiro) return { label: 'Retirado', date: ot.milestones.retiro, color: 'bg-indigo-600' };
    if (ot.milestones?.reparacion) return { label: 'Reparado', date: ot.milestones.reparacion, color: 'bg-green-600' };
    if (ot.milestones?.aprobacion) return { label: 'Aprobado', date: ot.milestones.aprobacion, color: 'bg-emerald-500' };
    if (ot.milestones?.cotizacion) return { label: 'Cotizado', date: ot.milestones.cotizacion, color: 'bg-purple-500' };
    return { label: 'Ingresado', date: ot.milestones?.ingreso || 0, color: 'bg-gray-500' };
  };

  const canCreateAndImport = user?.role === 'Administrador' || user?.role === 'Coordinador';

  return (
    <TooltipProvider>
    <div className="space-y-8 p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
            <h1 className="text-3xl font-headline font-bold">Gestión de Órdenes de Trabajo</h1>
            <p className="text-muted-foreground">Administre el flujo administrativo y operativo de la planta.</p>
        </div>
        <PageActions 
            canCreateAndImport={canCreateAndImport}
            onImport={setImportDialogOpen}
            onNewOt={() => setCreateDialogOpen(true)}
            onNewService={() => setServiceDialogOpen(true)}
            onNewInternalTask={() => setInternalTaskDialogOpen(true)}
        />
      </div>

      <Card>
        <CardHeader>
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Buscar por OT o Cliente..."
                        className="pl-8 sm:w-[300px]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Prioridad" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todas las prioridades</SelectItem>
                        <SelectItem value="Normal">Normal</SelectItem>
                        <SelectItem value="Alto">Alto</SelectItem>
                        <SelectItem value="Urgente">Urgente</SelectItem>
                    </SelectContent>
                </Select>
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full sm:w-auto">
                            <SlidersHorizontal className="mr-2 h-4 w-4" /> Filtrar por Estado
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4">
                        <div className="grid gap-4">
                            <p className="text-sm font-medium">Estados Operativos</p>
                            {(Object.keys(statusFilter) as Array<OT['status']>).map((status) => (
                                <div key={status} className="flex items-center space-x-2">
                                    <Checkbox id={`status-${status}`} checked={statusFilter[status]} onCheckedChange={(checked) => setStatusFilter(prev => ({ ...prev, [status]: !!checked }))} />
                                    <Label htmlFor={`status-${status}`} className="font-normal">{status}</Label>
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="hidden md:block overflow-x-auto">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>OT Nº</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Especificaciones</TableHead>
                    <TableHead>Prioridad</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Estado Admin</TableHead>
                    <TableHead>Estado Taller</TableHead>
                    <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                    <TableRow><TableCell colSpan={8} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando datos...</TableCell></TableRow>
                ) : ots.length > 0 ? (
                    ots.map((ot) => {
                        const hito = getHitoActual(ot);
                        const isAdmin = user?.role === 'Administrador' || user?.role === 'Comprador';
                        return (
                        <TableRow key={ot.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedOt(ot); setDetailSheetOpen(true); }}>
                            <TableCell className="font-mono font-semibold">{ot.id}</TableCell>
                            <TableCell>{ot.cliente}</TableCell>
                            <TableCell className="max-w-[200px] truncate">
                                {ot.workType === 'external_service' ? ot.serviceDescription : `${ot.type} / ${ot.power} / ${ot.rpm}`}
                            </TableCell>
                            <TableCell><Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge></TableCell>
                            <TableCell className="font-medium">
                                {isAdmin ? (ot.montoCotizado ? `$${ot.montoCotizado.toLocaleString('es-AR')}` : '-') : '***'}
                            </TableCell>
                            <TableCell>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Badge variant="secondary" className={cn("text-white", hito.color)}>
                                            {hito.label} {hito.date ? format(new Date(hito.date), 'dd/MM') : ''}
                                        </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <MilestoneTimeline milestones={ot.milestones || {}} />
                                    </TooltipContent>
                                </Tooltip>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Badge variant='outline' className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                    <SparePartStatusIcon otId={ot.id} />
                                </div>
                            </TableCell>
                            <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                <OtActionsMenu 
                                    ot={ot} 
                                    user={user} 
                                    onEdit={() => { setEditingOt(ot); setEditDialogOpen(true); }}
                                    onSpareParts={() => { setSelectedOt(ot); setSparePartsDialogOpen(true); }}
                                    onForceStatus={() => { setSelectedOt(ot); setForceStatusData({ newStatus: ot.status, justification: '' }); setForceStatusDialogOpen(true); }}
                                    onHistory={() => { setSelectedOt(ot); setHistoryDialogOpen(true); }}
                                    onRework={() => { setSelectedOt(ot); setReworkData({ taskId: '', userId: '' }); setReworkDialogOpen(true); }}
                                    onDelete={() => handleDeleteOt(ot.id)}
                                    onOutsource={() => handleMarkAsOutsourced(ot)}
                                />
                            </TableCell>
                        </TableRow>
                    )})
                ) : (
                    <TableRow><TableCell colSpan={8} className="h-24 text-center">No hay órdenes de trabajo.</TableCell></TableRow>
                )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
         <div className="flex items-center justify-end space-x-2 p-4 border-t">
            <Button variant="outline" size="sm" onClick={handlePrevPage} disabled={currentPage === 1 || isLoading}>Anterior</Button>
            <span className="text-sm text-muted-foreground">Página {currentPage}</span>
            <Button variant="outline" size="sm" onClick={handleNextPage} disabled={isLastPage || isLoading}>Siguiente</Button>
        </div>
      </Card>
      
      {/* Detail Sheet */}
      <OtDetailSheet 
        ot={selectedOt} 
        open={detailSheetOpen} 
        onOpenChange={setDetailSheetOpen} 
        userRole={user?.role}
        onUpdate={fetchOts}
      />

      {/* Dialogs */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Crear Orden de Trabajo</DialogTitle></DialogHeader>
            <OtForm onSubmit={handleAddOt} />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar OT: {editingOt?.id}</DialogTitle></DialogHeader>
          <OtForm onSubmit={handleUpdateOt} initialData={editingOt}/>
        </DialogContent>
      </Dialog>

      <Dialog open={sparePartsDialogOpen} onOpenChange={setSparePartsDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>Vale de Repuestos: {selectedOt?.id}</DialogTitle></DialogHeader>
          {selectedOt && <SparePartsForm ot={selectedOt} onFormSubmit={() => setSparePartsDialogOpen(false)} />}
        </DialogContent>
      </Dialog>

      <Dialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Asignar Servicio Externo</DialogTitle></DialogHeader>
            <ServiceForm onSubmit={(data) => { addExternalService(data); setServiceDialogOpen(false); }} busyOperators={busyOperators} />
        </DialogContent>
      </Dialog>

      <Dialog open={internalTaskDialogOpen} onOpenChange={setInternalTaskDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Asignar Tarea Interna</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
                <Select value={internalTaskData.task} onValueChange={(v) => setInternalTaskData(p => ({...p, task: v}))}>
                    <SelectTrigger><SelectValue placeholder="Tarea..." /></SelectTrigger>
                    <SelectContent>{internalTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={internalTaskData.userId} onValueChange={(v) => setInternalTaskData(p => ({...p, userId: v}))}>
                    <SelectTrigger><SelectValue placeholder="Operario..." /></SelectTrigger>
                    <SelectContent>{operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}</SelectContent>
                </Select>
                <Button onClick={async () => {
                    const t = internalTasks.find(it => it.id === internalTaskData.task);
                    const taskRef = doc(firestoreCollection(db, 'tasks'));
                    await setDoc(taskRef, { uniqueId: taskRef.id, otId: 'TAREA-INTERNA', taskName: t?.label, userId: internalTaskData.userId, status: 'Pendiente', details: { cliente: 'ALB Taller', task: internalTaskData.task } });
                    setInternalTaskDialogOpen(false);
                }}>Confirmar</Button>
            </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={forceStatusDialogOpen} onOpenChange={setForceStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Forzar Estado: {selectedOt?.id}</AlertDialogTitle></AlertDialogHeader>
          <div className="space-y-4 py-4">
            <Select value={forceStatusData.newStatus} onValueChange={(v: any) => setForceStatusData(p => ({ ...p, newStatus: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="Ingresado">Ingresado</SelectItem><SelectItem value="En Proceso">En Proceso</SelectItem><SelectItem value="Finalizado">Finalizado</SelectItem></SelectContent>
            </Select>
            <Textarea value={forceStatusData.justification} onChange={e => setForceStatusData(p => ({...p, justification: e.target.value}))} placeholder="Justificación..." />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmForceStatus}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  );
}

function MilestoneTimeline({ milestones }: { milestones: OTMilestones }) {
    const list = [
        { key: 'ingreso', label: 'Ingreso' },
        { key: 'cotizacion', label: 'Cotización' },
        { key: 'aprobacion', label: 'Aprobación' },
        { key: 'reparacion', label: 'Reparación' },
        { key: 'retiro', label: 'Retiro' },
    ];
    return (
        <div className="p-2 space-y-2 min-w-[150px]">
            <p className="font-bold border-b pb-1 text-xs">Línea de Tiempo</p>
            {list.map(m => {
                const date = milestones[m.key as keyof OTMilestones];
                return (
                    <div key={m.key} className="flex justify-between items-center gap-4 text-xs">
                        <span className={cn(date ? "font-medium" : "text-muted-foreground")}>{m.label}:</span>
                        <span className="font-mono">{date ? format(new Date(date), 'dd/MM/yy') : '--/--/--'}</span>
                    </div>
                );
            })}
        </div>
    );
}

function OtDetailSheet({ ot, open, onOpenChange, userRole, onUpdate }: { 
    ot: OT | null, 
    open: boolean, 
    onOpenChange: (open: boolean) => void, 
    userRole?: string,
    onUpdate: () => void
}) {
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({
        monto: '',
        nroCot: '',
        contactoNombre: '',
        contactoTel: '',
        falla: '',
        obs: '',
        fechaApro: undefined as Date | undefined,
        fechaRetiro: undefined as Date | undefined,
    });
    const { toast } = useToast();

    useEffect(() => {
        if (ot) {
            setFormData({
                monto: ot.montoCotizado?.toString() || '',
                nroCot: ot.nroCotizacion || '',
                contactoNombre: ot.contactoNombre || '',
                contactoTel: ot.contactoTel || '',
                falla: ot.fallaAparente || '',
                obs: ot.observaciones || '',
                fechaApro: ot.milestones?.aprobacion ? new Date(ot.milestones.aprobacion) : undefined,
                fechaRetiro: ot.milestones?.retiro ? new Date(ot.milestones.retiro) : undefined,
            });
        }
    }, [ot]);

    const handleSave = async () => {
        if (!ot) return;
        setIsSaving(true);
        try {
            const updates: any = {
                montoCotizado: formData.monto ? parseFloat(formData.monto) : firestoreDeleteField(),
                nroCotizacion: formData.nroCot || firestoreDeleteField(),
                contactoNombre: formData.contactoNombre || firestoreDeleteField(),
                contactoTel: formData.contactoTel || firestoreDeleteField(),
                fallaAparente: formData.falla || firestoreDeleteField(),
                observaciones: formData.obs || firestoreDeleteField(),
                'milestones.aprobacion': formData.fechaApro ? formData.fechaApro.getTime() : firestoreDeleteField(),
                'milestones.retiro': formData.fechaRetiro ? formData.fechaRetiro.getTime() : firestoreDeleteField(),
            };
            await updateOtAdministrativeData(ot.id, updates);
            toast({ title: "Datos guardados", description: "La información administrativa ha sido actualizada." });
            onUpdate();
            onOpenChange(false);
        } catch (e) {
            toast({ title: "Error", description: "No se pudieron guardar los cambios.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    if (!ot) return null;
    const isAdmin = userRole === 'Administrador' || userRole === 'Comprador';

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <SheetTitle className="font-mono">{ot.id}</SheetTitle>
                    <SheetDescription>Ficha de Detalle Administrativo - {ot.cliente}</SheetDescription>
                </SheetHeader>
                
                <div className="space-y-6 py-6">
                    <div className="grid grid-cols-2 gap-4 text-sm bg-muted/50 p-3 rounded-lg">
                        <div><Label className="text-xs opacity-70">Equipo</Label><p className="font-medium">{ot.type}</p></div>
                        <div><Label className="text-xs opacity-70">Potencia</Label><p className="font-medium">{ot.power}</p></div>
                        <div><Label className="text-xs opacity-70">RPM</Label><p className="font-medium">{ot.rpm}</p></div>
                        <div><Label className="text-xs opacity-70">Marca</Label><p className="font-medium">{ot.marca}</p></div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><DollarSign className="h-4 w-4" /> Información Comercial</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label>Monto Cotizado ($)</Label>
                                <Input type="number" value={formData.monto} onChange={e => setFormData(p => ({...p, monto: e.target.value}))} disabled={!isAdmin} />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Nro de Cotización</Label>
                                <Input value={formData.nroCot} onChange={e => setFormData(p => ({...p, nroCot: e.target.value}))} disabled={!isAdmin} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Fecha de Aprobación</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left", !formData.fechaApro && "text-muted-foreground")} disabled={!isAdmin}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.fechaApro ? format(formData.fechaApro, 'dd/MM/yyyy') : 'Pendiente de aprobación'}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.fechaApro} onSelect={d => setFormData(p => ({...p, fechaApro: d}))} locale={es} /></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><User className="h-4 w-4" /> Contacto de Entrega</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5"><Label>Nombre</Label><Input value={formData.contactoNombre} onChange={e => setFormData(p => ({...p, contactoNombre: e.target.value}))} /></div>
                            <div className="space-y-1.5"><Label>Teléfono</Label><Input value={formData.contactoTel} onChange={e => setFormData(p => ({...p, contactoTel: e.target.value}))} /></div>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><Truck className="h-4 w-4" /> Entrega Final</h4>
                        <div className="space-y-1.5">
                            <Label>Fecha de Retiro</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.fechaRetiro && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.fechaRetiro ? format(formData.fechaRetiro, 'dd/MM/yyyy') : 'No retirado'}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.fechaRetiro} onSelect={d => setFormData(p => ({...p, fechaRetiro: d}))} locale={es} /></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><Tag className="h-4 w-4" /> Observaciones</h4>
                        <div className="space-y-1.5"><Label>Falla Aparente</Label><Textarea value={formData.falla} onChange={e => setFormData(p => ({...p, falla: e.target.value}))} /></div>
                        <div className="space-y-1.5"><Label>Observaciones</Label><Textarea value={formData.obs} onChange={e => setFormData(p => ({...p, obs: e.target.value}))} /></div>
                    </div>
                </div>

                <SheetFooter className="pt-4">
                    <Button className="w-full" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                        Guardar Cambios
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}

function OtActionsMenu({ ot, user, onEdit, onSpareParts, onForceStatus, onHistory, onRework, onDelete, onOutsource }: any) {
    return (
        <AlertDialog>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={onSpareParts}><Wrench className="mr-2 h-4 w-4" /> Vale Repuestos</DropdownMenuItem>
                    <DropdownMenuItem onClick={onEdit}><FileEdit className="mr-2 h-4 w-4" /> Editar Estructura</DropdownMenuItem>
                    <AlertDialogTrigger asChild><DropdownMenuItem onSelect={e => e.preventDefault()}><Handshake className="mr-2 h-4 w-4" /> Tercerizado</DropdownMenuItem></AlertDialogTrigger>
                    {user?.role === 'Administrador' && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={onRework}><CopyPlus className="mr-2 h-4 w-4" /> Añadir Re-trabajo</DropdownMenuItem>
                            <DropdownMenuItem onClick={onForceStatus}><History className="mr-2 h-4 w-4" /> Forzar Estado</DropdownMenuItem>
                            <DropdownMenuItem onClick={onHistory}><History className="mr-2 h-4 w-4 text-blue-500" /> Ver Historial</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-red-600" onSelect={e => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Eliminar OT {ot.id}</AlertDialogTitle></AlertDialogHeader>
                                    <AlertDialogFooter><AlertDialogCancel>No</AlertDialogCancel><AlertDialogAction onClick={onDelete} className="bg-destructive">Sí, eliminar</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>Marcar como Tercerizada</AlertDialogTitle><AlertDialogDescription>Se finalizarán las tareas pendientes marcándolas como externas.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={onOutsource}>Confirmar</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
