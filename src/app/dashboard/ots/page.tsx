
'use client';

import { useState, useEffect, useMemo, useTransition, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, FileEdit, Trash2, FileUp, Search, SlidersHorizontal, FileDown, Loader2, CheckCircle, History, User, Calendar, Truck, PenSquare, ChevronDown, Wrench, CopyPlus, Info, Clock, Handshake, Camera } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { OtImporter } from "@/components/ot-importer";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import * as XLSX from 'xlsx';
import { addOt as addOtToDb, updateOt, deleteOtWithTasks, getIdealTimes, IdealTime, forceOtStatus, addDoc, collection as firestoreCollection, doc, setDoc, addExternalService, addReworkTask, reEvaluateOtStatus, markOtAsOutsourced } from '@/lib/firestore';
import { onSnapshot, collection, query, where, orderBy, limit, getDocs, DocumentData } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useTabSession } from '@/hooks/use-tab-session';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { userDatabase } from '@/lib/mock-data';
import { PriorityIcon } from '@/components/priority-icon';
import { ServiceForm } from '@/components/service-form';
import type { CurrentTaskInfo, TaskWithImages } from '../tasks/current/page';
import { availableTasks as allAvailableTasks, internalTasks } from '@/lib/constants';
import { SparePartsForm } from '@/components/spare-parts-form';
import type { SparePartsVoucher } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ImageGalleryDialog } from '@/components/ImageGalleryDialog';


export type Priority = 'Normal' | 'Alto' | 'Urgente';
export type WorkType = 'standard' | 'external_service';

export interface OT {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tension: string;
  status: 'Ingresado' | 'En Proceso' | 'Finalizado';
  workType?: WorkType;
  serviceDescription?: string;
  tasks?: string[]; // Now stores unique task IDs
  mecanizadoSubTasks?: string[];
  mecanizadoOtros?: string;
  customRpm?: string;
  cliente?: string;
  marca?: string;
  observaciones?: string;
  fallaAparente?: string;
  prioridad?: Priority;
  deliveryDate?: number; // Timestamp
  history?: {
    adminId: string;
    newStatus: string;
    justification: string;
    timestamp: number;
  }[];
  isOutsourced?: boolean;
}

const OTS_PER_PAGE = 10;
const operators = userDatabase.users.filter(u => u.role === 'Operario');


function PageActions({ canCreateAndImport, onImport, onNewOt, onNewService, onNewInternalTask }: {
    canCreateAndImport: boolean | undefined;
    onImport: (open: boolean) => void;
    onNewOt: () => void;
    onNewService: () => void;
    onNewInternalTask: () => void;
}) {
    // Client-side rendering guard to prevent hydration mismatch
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
  const [allTasks, setAllTasks] = useState<(CurrentTaskInfo & TaskWithImages)[]>([]);
  const [sparePartsVouchers, setSparePartsVouchers] = useState<SparePartsVoucher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<Record<OT['status'], boolean>>({
    Ingresado: true,
    'En Proceso': true,
    Finalizado: false, // Default to not showing finalized OTs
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
  const [reworkDialogOpen, setReworkDialogOpen] = useState(false); // New state for rework dialog
  const [internalTaskData, setInternalTaskData] = useState({ task: '', userId: '', destination: '' });
  const [reworkData, setReworkData] = useState({ taskId: '', userId: '' }); // New state for rework data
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
    
    if (activeStatusFilters.length === 0 && !searchQuery) {
      setOts([]);
      setIsLoading(false);
      setIsLastPage(true);
      return () => {};
    }

    let q = query(collection(db, 'ots'));

    if (searchQuery) {
        q = query(q, where('id', '>=', searchQuery.toUpperCase()), where('id', '<=', searchQuery.toUpperCase() + '\uf8ff'));
    } else {
        if (priorityFilter !== 'all') {
            q = query(q, where('prioridad', '==', priorityFilter));
        }
        if (activeStatusFilters.length > 0 && activeStatusFilters.length < 3) {
            q = query(q, where('status', 'in', activeStatusFilters));
        }
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const newOts = snapshot.docs.map(doc => doc.data() as OT);
        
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
    return () => {
      if(unsubscribe) unsubscribe();
    }
  }, [fetchOts]);

  useEffect(() => {
    getIdealTimes().then(setIdealTimes);
    
    const tasksUnsubscribe = onSnapshot(query(collection(db, 'tasks')), (snapshot) => {
        const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo & TaskWithImages);
        setAllTasks(tasks);
        setBusyOperators(tasks.filter(t => ['En Proceso', 'En Almuerzo'].includes(t.status)).map(t => t.userId));
    });

    const vouchersUnsubscribe = onSnapshot(collection(db, 'valesRepuestos'), (snapshot) => {
        setSparePartsVouchers(snapshot.docs.map(doc => doc.data() as SparePartsVoucher));
    });

    return () => {
        tasksUnsubscribe();
        vouchersUnsubscribe();
    };
  }, []);

  const allTasksByOtId = useMemo(() => {
      const map = new Map<string, (CurrentTaskInfo & TaskWithImages)[]>();
      allTasks.forEach(task => {
          if (!map.has(task.otId)) {
              map.set(task.otId, []);
          }
          map.get(task.otId)!.push(task);
      });
      return map;
  }, [allTasks]);

  const otsWithImages = useMemo(() => {
    const otIds = new Set<string>();
    allTasks.forEach(task => {
        if (task.imageUrls && task.imageUrls.length > 0) {
            otIds.add(task.otId);
        }
    });
    return otIds;
  }, [allTasks]);


  const handleNextPage = () => {
    if (!isLastPage) {
        setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
      if (currentPage > 1) {
          setCurrentPage(prev => prev - 1);
      }
  };
  
  useEffect(() => {
    setCurrentPage(1);
  }, [priorityFilter, statusFilter, searchQuery]);


  const handleAddOt = useCallback((newOtData: Omit<OT, 'status'>) => {
    startTransition(async () => {
      const newId = newOtData.id || `OT-${(ots.length + 1).toString().padStart(5, '0')}`;
      const otsQuery = query(collection(db, 'ots'), where('id', '==', newId.toUpperCase()));
      const existingOts = await getDocs(otsQuery);
      if (!existingOts.empty) {
        toast({
            title: "Error al crear OT",
            description: "El número de OT ya existe. Por favor, ingrese un número único.",
            variant: "destructive",
        });
        return;
      }

      const newOt: OT = { ...newOtData, id: newId, status: 'Ingresado', prioridad: newOtData.prioridad || 'Normal' };
      
      try {
        await addOtToDb(newOt, idealTimes);
        setCreateDialogOpen(false);
        toast({ 
            title: (
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">OT Creada</span>
                </div>
            ),
            description: `La OT ${newOt.id} ha sido creada exitosamente.` 
        });
        setCurrentPage(1);
      } catch (error) {
        console.error("Error adding OT to Firestore:", error);
        toast({ title: "Error", description: "No se pudo guardar la nueva OT.", variant: "destructive" });
      }
    });
  }, [idealTimes, ots.length, toast]);

  const handleAddService = (serviceData: any) => {
    startTransition(async () => {
        const otsQuery = query(collection(db, 'ots'), where('id', '==', serviceData.id.toUpperCase()));
        const existingOts = await getDocs(otsQuery);
        if (!existingOts.empty) {
            toast({
                title: "Error al crear Servicio",
                description: "El número de OT para el servicio ya existe. Intente nuevamente.",
                variant: "destructive",
            });
            return;
        }

        try {
            await addExternalService(serviceData);
            setServiceDialogOpen(false);
            toast({
                title: (
                    <div className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <span className="font-semibold">Servicio Externo Asignado</span>
                    </div>
                ),
                description: `El servicio para la OT ${serviceData.id} ha sido registrado y asignado.`,
            });
             setCurrentPage(1);
        } catch (error) {
             console.error("Error adding Service OT to Firestore:", error);
             toast({ title: "Error", description: "No se pudo guardar el nuevo servicio.", variant: "destructive" });
        }
    });
  };
  
  const handleUpdateOt = (updatedOtData: OT) => {
    startTransition(async () => {
      if (!editingOt) return;

      try {
        await updateOt(editingOt, updatedOtData, idealTimes);
        setEditingOt(null);
        setEditDialogOpen(false);
        toast({
            title: (
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">OT Actualizada</span>
                </div>
            ),
            description: `La orden de trabajo ${updatedOtData.id} ha sido modificada.`,
        });
      } catch (error) {
        console.error("Error updating OT in Firestore:", error);
        const errorMessage = error instanceof Error ? error.message : "No se pudo actualizar la OT.";
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
      }
    });
  }
  
  const handleEditClick = (ot: OT) => {
    setEditingOt(ot);
    setEditDialogOpen(true);
  }

  const handleSparePartsClick = (ot: OT) => {
    setSelectedOt(ot);
    setSparePartsDialogOpen(true);
  };

  const handleAddImportedOts = (importedOts: Omit<OT, 'status'>[]) => {
    startTransition(async () => {
        const newOts = importedOts.map((ot, index) => ({
            ...ot,
            id: ot.id || `TEMP-ID-${Date.now() + index}`,
            status: 'Ingresado' as const
        }));

        try {
            for (const ot of newOts) {
                await addOtToDb(ot, idealTimes);
            }
            setImportDialogOpen(false);
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Importación Exitosa</span>
                    </div>
                ),
                description: `${newOts.length} nuevas órdenes de trabajo han sido añadidas.`,
            });
            setCurrentPage(1);
        } catch(e) {
            toast({ title: "Error de Importación", description: "Algunas OTs no pudieron ser importadas.", variant: "destructive" });
        }
    });
  }

  const handleDeleteOt = (otId: string) => {
    startTransition(async () => {
      try {
        await deleteOtWithTasks(otId);
        toast({
          title: (
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-semibold">OT Eliminada</span>
            </div>
          ),
          description: `La OT ${otId} y todas sus tareas asociadas han sido eliminadas.`,
        });
      } catch (error) {
        console.error("Error deleting OT with tasks:", error);
        toast({
          title: "Error al Eliminar",
          description: "No se pudo eliminar la OT y sus tareas. Por favor, intente de nuevo.",
          variant: "destructive",
        });
      }
    });
  };

  const handleForceStatusClick = (ot: OT) => {
    setSelectedOt(ot);
    setForceStatusData({ newStatus: ot.status, justification: '' });
    setForceStatusDialogOpen(true);
  };
  
  const handleConfirmForceStatus = () => {
    if (!selectedOt || !forceStatusData.justification.trim() || !user) return;
    startTransition(async () => {
      try {
        await forceOtStatus(selectedOt.id, forceStatusData.newStatus, forceStatusData.justification, user.id);
        setForceStatusDialogOpen(false);
        setSelectedOt(null);
        toast({
          title: (
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">Estado Forzado</span>
                </div>
            ),
          description: `El estado de la OT ${selectedOt.id} ha sido cambiado a ${forceStatusData.newStatus}.`,
        });
      } catch (error) {
        console.error("Error forcing OT status:", error);
        toast({
          title: "Error al Forzar Estado",
          description: "No se pudo completar la operación.",
          variant: "destructive",
        });
      }
    });
  };
  
  const handleHistoryClick = (ot: OT) => {
    setSelectedOt(ot);
    setHistoryDialogOpen(true);
  };

  const handleReworkClick = (ot: OT) => {
    setSelectedOt(ot);
    setReworkData({ taskId: '', userId: '' });
    setReworkDialogOpen(true);
  };
  
  const handleConfirmRework = () => {
    if (!selectedOt || !reworkData.taskId || !reworkData.userId) {
      toast({ title: "Datos incompletos", description: "Debe seleccionar una tarea y un operario.", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        await addReworkTask(selectedOt, reworkData.taskId, reworkData.userId);
        setReworkDialogOpen(false);
        setSelectedOt(null);
        toast({
          title: (
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-semibold">Re-trabajo Asignado</span>
            </div>
          ),
          description: `Se ha añadido una nueva tarea a la OT ${selectedOt.id}.`,
        });
      } catch (error) {
        console.error("Error adding re-work task:", error);
        const errorMessage = error instanceof Error ? error.message : "No se pudo asignar el re-trabajo.";
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
      }
    });
  };

  const handleAssignInternalTask = async () => {
    startTransition(async () => {
      if (!internalTaskData.task || !internalTaskData.userId) {
        toast({ title: "Error", description: "Debe seleccionar una tarea y un operario.", variant: "destructive" });
        return;
      }
      if (internalTaskData.task === 'retiro_materiales_equipos' && !internalTaskData.destination.trim()) {
        toast({ title: "Error", description: "Debe especificar el destino para el retiro de materiales.", variant: "destructive" });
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
          } as any,
          taskName: taskDef.label,
          suggestedTime: null,
          status: 'Pendiente' as const,
          userId: internalTaskData.userId,
      };

      if (internalTaskData.task === 'retiro_materiales_equipos') {
        taskData.details.destination = internalTaskData.destination;
        taskData.taskName = `${taskDef.label}: ${internalTaskData.destination}`;
      }

      try {
        await setDoc(newPendingTaskRef, taskData);
        setInternalTaskDialogOpen(false);
        setInternalTaskData({ task: '', userId: '', destination: '' });
        toast({
            title: "Tarea Interna Asignada",
            description: `Se ha asignado la tarea "${taskDef.label}" a ${operators.find(o => o.id === internalTaskData.userId)?.name}.`
        });
      } catch (error) {
        console.error("Error creating internal task:", error);
        toast({ title: "Error", description: "No se pudo asignar la tarea interna.", variant: "destructive" });
      }
    });
  };

    const handleMarkAsOutsourced = (ot: OT) => {
    startTransition(async () => {
        const tasksToOutsource = allTasksByOtId.get(ot.id)?.filter(t => t.status === 'Pendiente').map(t => t.details.task) || [];
        
        if (tasksToOutsource.length === 0) {
            toast({ title: "Sin Tareas Pendientes", description: "No hay tareas pendientes para marcar como tercerizadas. Las tareas en curso o finalizadas no se pueden tercerizar.", variant: "destructive" });
            return;
        }

        try {
            await markOtAsOutsourced(ot, tasksToOutsource);
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">OT Marcada como Tercerizada</span>
                    </div>
                ),
                description: `Las tareas pendientes para la OT ${ot.id} han sido bloqueadas y marcadas como finalizadas.`,
            });
        } catch (error) {
            console.error("Error marking OT as outsourced:", error);
            const errorMessage = error instanceof Error ? error.message : "No se pudo actualizar la OT.";
            toast({ title: "Error", description: errorMessage, variant: "destructive" });
        }
    });
  };

  const getDisplayRpm = (ot: OT) => {
    if (ot.rpm === 'Otras' && ot.customRpm) {
      return `${ot.customRpm} RPM`;
    }
    if (ot.rpm === 'N/A') {
        return 'N/A';
    }
    return `${ot.rpm} RPM`;
  }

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

  const handleExport = () => {
    const dataToExport = ots.map(ot => ({
        'OT Nº': ot.id,
        'Cliente': ot.cliente || 'N/A',
        'Marca': ot.marca || 'N/A',
        'Tipo': ot.type,
        'Potencia': ot.power,
        'RPM': getDisplayRpm(ot),
        'Tension': ot.tension,
        'Prioridad': ot.prioridad || 'Normal',
        'Estado': ot.status,
        'Fecha Entrega': ot.deliveryDate ? format(new Date(ot.deliveryDate), 'dd/MM/yyyy') : '',
        'Falla Aparente': ot.fallaAparente || '',
        'Observaciones': ot.observaciones || '',
    }));
    
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Órdenes de Trabajo");
    XLSX.writeFile(wb, "export_ots.xlsx");
    
    toast({ 
        title: (
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-semibold">Exportación Exitosa</span>
            </div>
        ),
        description: `${dataToExport.length} OTs han sido exportadas.` 
    });
  };

  const getUserName = (userId: string) => userDatabase.users.find(u => u.id === userId)?.name || 'Desconocido';

  const canCreateAndImport = user?.role === 'Administrador' || user?.role === 'Coordinador';

  const vouchersMap = useMemo(() => {
    const map = new Map<string, SparePartsVoucher['status']>();
    sparePartsVouchers.forEach(v => {
        map.set(v.otId, v.status);
    });
    return map;
  }, [sparePartsVouchers]);

  const SparePartStatusIcon = ({ otId }: { otId: string }) => {
    const status = vouchersMap.get(otId);
    if (!status) return null;
    
    const isComplete = status === 'Completo';

    return (
        <Wrench className={cn("h-4 w-4", isComplete ? 'text-primary' : 'text-muted-foreground opacity-50')} />
    );
  };
  
  const OutsourcedIcon = ({ ot }: { ot: OT }) => {
    if (!ot.isOutsourced) return null;
    
    return (
        <Handshake className="h-4 w-4 text-primary" />
    );
  };

  const OtActionsMenu = ({ ot }: { ot: OT }) => (
    <AlertDialog>
     <DropdownMenu>
        <DropdownMenuTrigger asChild>
        <Button aria-haspopup="true" size="icon" variant="ghost" disabled={isProcessing}>
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Toggle menu</span>
        </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleSparePartsClick(ot)}>
            <Wrench className="mr-2 h-4 w-4" />
            Vale de Repuestos
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleEditClick(ot)}>
            <FileEdit className="mr-2 h-4 w-4" />
            Editar
        </DropdownMenuItem>
        <AlertDialogTrigger asChild>
          <DropdownMenuItem onSelect={(e) => { e.preventDefault() }}>
            <Handshake className="mr-2 h-4 w-4" />
            Tercerizado
          </DropdownMenuItem>
        </AlertDialogTrigger>
        {user?.role === 'Administrador' && (
            <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleReworkClick(ot); }}>
                <CopyPlus className="mr-2 h-4 w-4" />
                Añadir Tarea / Re-trabajo
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleForceStatusClick(ot); }}>
                <History className="mr-2 h-4 w-4" />
                Forzar Estado
            </DropdownMenuItem>
            {ot.history && ot.history.length > 0 && (
                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleHistoryClick(ot); }}>
                <History className="mr-2 h-4 w-4 text-blue-500" />
                Ver Historial
            </DropdownMenuItem>
            )}
            </>
        )}
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={(e) => e.preventDefault()}>
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar
                </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Está seguro de eliminar la OT {ot.id}?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción no se puede deshacer. Se eliminará permanentemente la orden de trabajo y todas sus tareas asociadas.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteOt(ot.id)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                    </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </DropdownMenuContent>
    </DropdownMenu>
     <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>Marcar OT como Tercerizada</AlertDialogTitle>
            <AlertDialogDescription>
                Esta acción creará registros de tareas finalizadas para todas las tareas pendientes, indicando que serán realizadas por un proveedor externo. ¿Desea continuar?
            </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleMarkAsOutsourced(ot)}>Sí, marcar como tercerizado</AlertDialogAction>
        </AlertDialogFooter>
    </AlertDialogContent>
    </AlertDialog>
  );
  
  const OtTaskTooltipContent = ({ ot }: { ot: OT }) => {
    const otTasks = allTasksByOtId.get(ot.id) || [];

    return (
      <div className="p-1 space-y-1 text-sm">
        <p className="font-semibold border-b pb-1 mb-1">Tareas Asignadas:</p>
        {(otTasks && otTasks.length > 0) ? (
          <ul className="space-y-1">
            {otTasks.map(task => {
              let Icon = Clock;
              let iconColor = "text-muted-foreground";
              if (['En Proceso', 'Pausada', 'En Almuerzo', 'Esperando Autorización'].includes(task.status)) {
                  Icon = Loader2;
                  iconColor = "text-blue-500 animate-spin";
              } else if (task.status === 'Finalizada') {
                  Icon = CheckCircle;
                  iconColor = "text-green-600";
              }

              return (
                <li key={task.uniqueId} className="flex items-center gap-2">
                  <Icon className={cn("h-4 w-4", iconColor)} />
                  <span>{task.taskName}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No hay tareas asignadas.</p>
        )}
      </div>
    );
  };


  return (
    <TooltipProvider>
    <div className="space-y-8 p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
            <h1 className="text-3xl font-headline font-bold">Gestión de Órdenes de Trabajo</h1>
            <p className="text-muted-foreground">Cree, importe y administre las OTs de la planta desde la nube.</p>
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
                        placeholder="Buscar por OT..."
                        className="pl-8 sm:w-[300px]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filtrar por prioridad" />
                    </SelectTrigger>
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
                            <SlidersHorizontal className="mr-2 h-4 w-4" />
                            Filtrar por Estado
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4">
                        <div className="grid gap-4">
                            <p className="text-sm font-medium">Estados a mostrar</p>
                            {(Object.keys(statusFilter) as Array<OT['status']>).map((status) => (
                                <div key={status} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`status-${status}`}
                                        checked={statusFilter[status]}
                                        onCheckedChange={(checked) => {
                                            setStatusFilter(prev => ({ ...prev, [status]: !!checked }))
                                        }}
                                    />
                                    <Label htmlFor={`status-${status}`} className="font-normal">{status}</Label>
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>
            </div>
        </CardHeader>
        <CardContent className="p-0 md:p-0">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>OT Nº</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Especificaciones</TableHead>
                    <TableHead>Prioridad</TableHead>
                    <TableHead>Fecha Entrega</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                    <TableRow><TableCell colSpan={7} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando datos...</TableCell></TableRow>
                ) : ots.length > 0 ? (
                    ots.map((ot) => (
                    <TableRow key={ot.id}>
                        <TableCell className="font-mono font-semibold">
                            <div className="flex items-center gap-2">
                                <span>{ot.id}</span>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button className="cursor-pointer"><Info className="h-4 w-4 text-muted-foreground" /></button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <OtTaskTooltipContent ot={ot} />
                                    </TooltipContent>
                                </Tooltip>
                            </div>
                        </TableCell>
                        <TableCell>{ot.cliente}</TableCell>
                        <TableCell>
                            {ot.workType === 'external_service' 
                                ? <span className="text-muted-foreground italic truncate">{ot.serviceDescription}</span>
                                : `${ot.type} / ${ot.power} / ${getDisplayRpm(ot)}`
                            }
                        </TableCell>
                        <TableCell><Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge></TableCell>
                        <TableCell>
                        {ot.deliveryDate ? (
                            <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span>{format(new Date(ot.deliveryDate), 'dd/MM/yyyy')}</span>
                            </div>
                        ) : (
                            <span className="text-muted-foreground">N/A</span>
                        )}
                        </TableCell>
                        <TableCell>
                            <div className="flex items-center gap-2">
                                <Badge variant='outline' className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                <SparePartStatusIcon otId={ot.id} />
                                <OutsourcedIcon ot={ot} />
                                {otsWithImages.has(ot.id) && (
                                    <ImageGalleryDialog ot={ot} trigger={
                                        <Button variant="ghost" size="icon" className="h-6 w-6">
                                            <Camera className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    }/>
                                )}
                            </div>
                        </TableCell>
                        <TableCell className="text-right">
                            <OtActionsMenu ot={ot} />
                        </TableCell>
                    </TableRow>
                    ))
                ) : (
                    <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                        No se encontraron órdenes de trabajo para los filtros seleccionados.
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
          </div>

          {/* Mobile Card List */}
          <div className="block md:hidden space-y-4 p-4">
             {isLoading ? (
                 <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
             ) : ots.length > 0 ? (
                ots.map((ot) => (
                    <Card key={ot.id}>
                        <CardHeader className="p-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="text-base font-mono flex items-center gap-2">
                                      {ot.id}
                                      <Tooltip>
                                          <TooltipTrigger asChild>
                                              <button className="cursor-pointer"><Info className="h-4 w-4 text-muted-foreground" /></button>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                              <OtTaskTooltipContent ot={ot} />
                                          </TooltipContent>
                                      </Tooltip>
                                    </CardTitle>
                                    <CardDescription>{ot.cliente}</CardDescription>
                                </div>
                                <PriorityIcon priority={ot.prioridad} />
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 space-y-3">
                            <p className="text-sm text-muted-foreground">
                               {ot.workType === 'external_service' 
                                    ? <span className="italic truncate">{ot.serviceDescription}</span>
                                    : `${ot.type} / ${ot.power} / ${getDisplayRpm(ot)}`
                                }
                            </p>
                             {ot.deliveryDate && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>{format(new Date(ot.deliveryDate), 'dd/MM/yyyy')}</span>
                                </div>
                            )}
                             <div className="flex justify-between items-center mt-2">
                                <div className="flex items-center gap-2">
                                    <Badge variant='outline' className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                    <SparePartStatusIcon otId={ot.id} />
                                    <OutsourcedIcon ot={ot} />
                                    {otsWithImages.has(ot.id) && (
                                        <ImageGalleryDialog ot={ot} trigger={
                                            <Button variant="ghost" size="icon" className="h-6 w-6">
                                                <Camera className="h-4 w-4 text-muted-foreground" />
                                            </Button>
                                        }/>
                                    )}
                                </div>
                                <OtActionsMenu ot={ot} />
                             </div>
                        </CardContent>
                    </Card>
                ))
             ) : (
                <div className="text-center py-10 text-muted-foreground">No se encontraron órdenes de trabajo.</div>
             )}
          </div>
        </CardContent>
         <div className="flex items-center justify-end space-x-2 p-4 border-t">
            <Button
                variant="outline"
                size="sm"
                onClick={handlePrevPage}
                disabled={currentPage === 1 || isLoading}
            >
                Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
                Página {currentPage}
            </span>
            <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={isLastPage || isLoading}
            >
                Siguiente
            </Button>
        </div>
      </Card>
      
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle className="font-headline">Crear Orden de Trabajo</DialogTitle>
                <DialogDescription>
                    Complete los detalles de la nueva orden de trabajo.
                </DialogDescription>
            </DialogHeader>
            <OtForm onSubmit={handleAddOt} />
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="sm:max-w-[625px]">
              <DialogHeader>
                  <DialogTitle className="font-headline">Importar Órdenes de Trabajo</DialogTitle>
                  <DialogDescription>
                      Seleccione un archivo de Excel (.xlsx) para cargar OTs en lote.
                  </DialogDescription>
              </DialogHeader>
              <OtImporter onImport={handleAddImportedOts} />
          </DialogContent>
      </Dialog>
      
      <Dialog open={sparePartsDialogOpen} onOpenChange={setSparePartsDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Vale de Repuestos para OT: {selectedOt?.id}</DialogTitle>
            <DialogDescription>
              Complete los campos con los repuestos necesarios. Puede usar el atajo rápido para una carga eficiente.
            </DialogDescription>
          </DialogHeader>
          {selectedOt && <SparePartsForm ot={selectedOt} onFormSubmit={() => setSparePartsDialogOpen(false)} />}
        </DialogContent>
      </Dialog>
      
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Orden de Trabajo: {editingOt?.id}</DialogTitle>
            <DialogDescription>
              Modifique los detalles de la orden de trabajo.
            </DialogDescription>
          </DialogHeader>
          <OtForm onSubmit={handleUpdateOt} initialData={editingOt}/>
        </DialogContent>
      </Dialog>

      <Dialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Asignar Servicio Externo</DialogTitle>
                <DialogDescription>
                    Cree una OT y asigne la tarea de servicio externo a uno o más operarios.
                </DialogDescription>
            </DialogHeader>
            <ServiceForm onSubmit={handleAddService} busyOperators={busyOperators} />
        </DialogContent>
      </Dialog>

      <Dialog open={internalTaskDialogOpen} onOpenChange={setInternalTaskDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Asignar Tarea Interna</DialogTitle>
                <DialogDescription>
                    Asigne una tarea productiva a un operario que se encuentre libre.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="internal-task-select">Tarea a Realizar</Label>
                    <Select value={internalTaskData.task} onValueChange={(value) => setInternalTaskData(prev => ({...prev, task: value}))}>
                        <SelectTrigger id="internal-task-select">
                            <SelectValue placeholder="Seleccione una tarea interna" />
                        </SelectTrigger>
                        <SelectContent>
                            {internalTasks.map(task => (
                                <SelectItem key={task.id} value={task.id}>{task.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                {internalTaskData.task === 'retiro_materiales_equipos' && (
                    <div className="grid gap-2">
                        <Label htmlFor="internal-task-destination">Destino</Label>
                        <Textarea 
                            id="internal-task-destination"
                            placeholder="Ej: Retirar rodamientos en proveedor SKF."
                            value={internalTaskData.destination}
                            onChange={(e) => setInternalTaskData(prev => ({...prev, destination: e.target.value}))}
                        />
                    </div>
                )}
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
                 <Button onClick={handleAssignInternalTask} disabled={isProcessing || !internalTaskData.task || !internalTaskData.userId}>
                    {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Confirmar Asignación
                </Button>
            </div>
        </DialogContent>
      </Dialog>


      <AlertDialog open={forceStatusDialogOpen} onOpenChange={setForceStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Forzar Estado de la OT: {selectedOt?.id}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-bold text-destructive">Advertencia:</span> Esta es una herramienta administrativa para casos excepcionales.
              {forceStatusData.newStatus === 'Ingresado' && " Revertir a 'Ingresado' eliminará permanentemente todas las tareas y tiempos registrados para esta OT."}
              {forceStatusData.newStatus === 'Finalizado' && " Forzar a 'Finalizado' cancelará todas las tareas pendientes o en curso."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-status">Nuevo Estado</Label>
              <Select 
                value={forceStatusData.newStatus}
                onValueChange={(value: OT['status']) => setForceStatusData(prev => ({ ...prev, newStatus: value }))}
              >
                <SelectTrigger id="new-status">
                  <SelectValue placeholder="Seleccione un estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ingresado">Ingresado</SelectItem>
                  <SelectItem value="En Proceso">En Proceso</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="justification">Justificación (Obligatorio)</Label>
              <Textarea 
                id="justification"
                value={forceStatusData.justification}
                onChange={(e) => setForceStatusData(prev => ({ ...prev, justification: e.target.value }))}
                placeholder="Ej: Cancelado por el cliente."
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
                onClick={handleConfirmForceStatus}
                disabled={!forceStatusData.justification.trim() || isProcessing}
            >
              {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar y Forzar Estado
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Historial de Cambios: {selectedOt?.id}</DialogTitle>
            <DialogDescription>
              Registro de todos los cambios de estado forzados por administradores.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            {selectedOt?.history && selectedOt.history.length > 0 ? (
                <div className="space-y-4 p-2">
                {[...selectedOt.history].reverse().map((entry, index) => (
                    <div key={index} className="flex gap-4">
                    <div className="flex flex-col items-center">
                        <User className="h-5 w-5 text-primary" />
                        <div className="w-px flex-grow bg-border my-1"></div>
                    </div>
                    <div className="flex-1 pb-4">
                        <div className="font-semibold">{getUserName(entry.adminId)} cambió el estado a <Badge>{entry.newStatus}</Badge></div>
                        <p className="text-sm text-muted-foreground">{format(new Date(entry.timestamp), "dd 'de' LLLL 'de' yyyy 'a las' HH:mm 'hs.'", { locale: es })}</p>
                        <p className="mt-2 p-2 bg-muted/50 rounded-md text-sm">"{entry.justification}"</p>
                    </div>
                    </div>
                ))}
                </div>
            ) : (
                <p className="text-center text-muted-foreground py-8">No hay historial de cambios para esta OT.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={reworkDialogOpen} onOpenChange={setReworkDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Añadir Tarea / Re-trabajo a OT: {selectedOt?.id}</DialogTitle>
                <DialogDescription>
                    Seleccione una tarea y un operario para crear un nuevo registro de trabajo en esta OT.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="rework-task-select">Tarea a Repetir</Label>
                    <Select value={reworkData.taskId} onValueChange={(value) => setReworkData(prev => ({...prev, taskId: value}))}>
                        <SelectTrigger id="rework-task-select">
                            <SelectValue placeholder="Seleccione una tarea" />
                        </SelectTrigger>
                        <SelectContent>
                            {allAvailableTasks.map(task => (
                                <SelectItem key={task.id} value={task.id}>{task.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="rework-operator-select">Asignar a Operario</Label>
                    <Select value={reworkData.userId} onValueChange={(value) => setReworkData(prev => ({...prev, userId: value}))}>
                        <SelectTrigger id="rework-operator-select">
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
                 <Button onClick={handleConfirmRework} disabled={isProcessing || !reworkData.taskId || !reworkData.userId}>
                    {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Confirmar y Asignar Tarea
                </Button>
            </div>
        </DialogContent>
      </Dialog>

      {(isProcessing) && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      )}
    </div>
    </TooltipProvider>
  );
}
