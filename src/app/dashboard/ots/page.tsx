// src/app/dashboard/ots/page.tsx
'use client';

import { useState, useEffect, useMemo, useTransition, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
    PlusCircle, FileEdit, Trash2, FileUp, Search, SlidersHorizontal, FileDown, Loader2, 
    CheckCircle, History, User, Calendar as CalendarIcon, Truck, PenSquare, ChevronDown, 
    Wrench, CopyPlus, Info, Clock, Handshake, Camera, X, Phone, DollarSign, Tag, Check, 
    MoreHorizontal, Ban, UserCircle, LayoutGrid, List, Printer, Zap, FileText, 
    ClipboardList, Microscope, Filter, XCircle, FileType, ArrowRight
} from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { OtImporter } from "@/components/ot-importer";
import { SparePartsVoucher, IdealTime, CurrentTaskInfo, OT, Priority, OTMilestones } from '@/lib/types';
import { SparePartsForm } from '@/components/spare-parts-form';
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import * as XLSX from 'xlsx';
import { addOt as addOtToDb, updateOt, deleteOtWithTasks, getIdealTimes, forceOtStatus, addDoc, collection as firestoreCollection, doc, setDoc, addExternalService, addReworkTask, reEvaluateOtStatus, markOtAsOutsourced, updateOtAdministrativeData, getTasksForOt, uploadEntryImageToOt, publishForQuotation, getAppSettings, saveAppSettings, getTaskIdealTime, onUserMetadataChange } from '@/lib/firestore';
import { onSnapshot, collection, query, where, orderBy, limit, getDocs, deleteField as firestoreDeleteField } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useTabSession } from '@/hooks/use-tab-session';
import { format, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { userDatabase } from '@/lib/mock-data';
import { PriorityIcon } from '@/components/priority-icon';
import { ServiceForm } from '@/components/service-form';
import { cn, normalizeText, formatHoursAndMinutes } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Calendar } from '@/components/ui/calendar';
import { ImageGalleryDialog } from '@/components/ImageGalleryDialog';
import { availableTasks as allAvailableTasks, internalTasks } from '@/lib/constants';
import { useIsMobile } from '@/hooks/use-mobile';
import Link from 'next/link';
import { LabCaptureDialog } from '@/components/LabCaptureDialog';


const OTS_PER_PAGE = 10;
const operators = userDatabase.users.filter(u => u.role === 'Operario');

// --- Helper Functions ---

const getStatusColor = (status: string) => {
    const finalStatus = status || 'Ingresado';
    switch (finalStatus) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'En Espera': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        case 'Sin Reparar': return "bg-red-700 text-white hover:bg-red-700";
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

const getAdminStatusLabel = (ot: OT) => {
    const m = ot.milestones;
    if (m?.retiro && typeof m.retiro === 'number' && !isNaN(m.retiro)) return { label: 'Retirado', color: 'bg-indigo-600' };
    if (m?.aprobacion && typeof m.aprobacion === 'number' && !isNaN(m.aprobacion)) return { label: 'Aprobado', color: 'bg-emerald-500' };
    if (m?.rechazo && typeof m.rechazo === 'number' && !isNaN(m.rechazo)) return { label: 'Rechazado', color: 'bg-red-600' };
    if (ot.montoCotizado) return { label: 'Cotizado', color: 'bg-purple-500' };
    if (ot.status === 'En Espera') return { label: 'Pendiente Cotizar', color: 'bg-orange-500' };
    return { label: 'Ingresado', color: 'bg-gray-500' };
};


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
            <Button variant="outline" onClick={() => onImport(true)} className="hidden md:flex">
                <FileUp className="mr-2 h-4 w-4" />
                Importar
            </Button>
            <Button variant="outline" className="hidden md:flex">
                <FileDown className="mr-2 h-4 w-4" />
                Exportar
            </Button>
            <div className="flex rounded-md shadow-sm">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-r-none" onClick={onNewOt}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Nueva OT</span>
                    <span className="sm:hidden">OT</span>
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
                            <span>Servicio Externo</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={onNewInternalTask}>
                            <PenSquare className="mr-2 h-4 w-4" />
                            <span>Tarea Interna</span>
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
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, startTransition] = useTransition();
    const [searchQuery, setSearchQuery] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState<Record<OT['status'], boolean>>({
        Ingresado: true,
        'En Proceso': true,
        'En Espera': true,
        Finalizado: false,
        'Sin Reparar': false,
    });
    const [adminStatusFilter, setAdminStatusFilter] = useState<Record<string, boolean>>({
        'Ingresado': true,
        'Pendiente Cotizar': true,
        'Cotizado': true,
        'Aprobado': true,
        'Rechazado': false,
        'Retirado': false,
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [isLastPage, setIsLastPage] = useState(false);

    // Advanced filters
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [typeFilter, setTypeFilter] = useState('');
    const [powerFilter, setPowerFilter] = useState('');
    const [brandFilter, setBrandFilter] = useState('');
    const [rpmFilter, setRpmFilter] = useState('');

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
    const [postCreateDialogOpen, setPostCreateDialogOpen] = useState(false);
    const [lastCreatedOtId, setLastCreatedOtId] = useState('');

    const [internalTaskData, setInternalTaskData] = useState({ task: '', userId: '', destination: '' });
    const [reworkData, setReworkData] = useState({ taskId: '', userId: '' });
    const [busyOperators, setBusyOperators] = useState<string[]>([]);
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [editingOt, setEditingOt] = useState<OT | null>(null);
    const [forceStatusData, setForceStatusData] = useState<{ newStatus: OT['status']; justification: string }>({ newStatus: 'Ingresado', justification: '' });

    const { toast } = useToast();
    const { user } = useTabSession();
    const isMobile = useIsMobile();

    const filteredOperators = useMemo(() => {
        return operators.filter(op => {
            // Priority 1: Metadata from Firestore
            if (userMetadata[op.id]?.visibleEnTotem !== undefined) {
                return userMetadata[op.id].visibleEnTotem;
            }
            // Priority 2: Fallback to mock data field
            return op.visibleEnTotem ?? false;
        });
    }, [userMetadata]);

    useEffect(() => {
        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });
        return () => metadataUnsub();
    }, []);

    const fetchOts = useCallback(() => {
        setIsLoading(true);
        let q;

        if (searchQuery) {
            const normalized = normalizeText(searchQuery);
            const queryTerm = normalized.split(/\s+/)[0];
            q = query(collection(db, 'ots'), where('keywords', 'array-contains', queryTerm), limit(100));
        } else {
            q = query(collection(db, 'ots'), orderBy('id', 'desc'), limit(500));
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newOts = snapshot.docs.map(doc => doc.data() as OT);
            setOts(newOts);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching OTs:", error);
            setIsLoading(false);
        });
        return unsubscribe;
    }, [searchQuery]);


    useEffect(() => {
        const unsubscribe = fetchOts();
        return () => { if (unsubscribe) unsubscribe(); }
    }, [fetchOts]);

    useEffect(() => {
        getIdealTimes().then(setIdealTimes);
        const tasksUnsubscribe = onSnapshot(query(collection(db, 'tasks')), (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo);
            setAllTasks(tasks);
            setBusyOperators(tasks.filter(t => ['En Proceso', 'En Almuerzo', 'Pausada', 'Esperando Autorización'].includes(t.status)).map(t => t.userId));
        });
        const vouchersUnsubscribe = onSnapshot(collection(db, 'valesRepuestos'), (snapshot) => {
            const data = snapshot.docs.map(doc => doc.data() as SparePartsVoucher);
            setSparePartsVouchers(data);
        });
        return () => { tasksUnsubscribe(); vouchersUnsubscribe(); };
    }, []);

    const displayOts = useMemo(() => {
        let result = [...ots];

        const activeStatuses = (Object.keys(statusFilter) as Array<OT['status']>)
            .filter(status => statusFilter[status]);

        if (activeStatuses.length < 5) {
            result = result.filter(ot => {
                const currentStatus = ot.status || 'Ingresado';
                return activeStatuses.includes(currentStatus);
            });
        }

        if (priorityFilter !== 'all') {
            result = result.filter(ot => ot.prioridad === priorityFilter);
        }

        const activeAdminStatuses = Object.keys(adminStatusFilter).filter(s => adminStatusFilter[s]);
        if (activeAdminStatuses.length < 6) {
            result = result.filter(ot => {
                const adminStatusLabel = getAdminStatusLabel(ot).label;
                return activeAdminStatuses.includes(adminStatusLabel);
            });
        }

        // Advanced filters (partial, case-insensitive)
        if (typeFilter.trim()) {
            const term = typeFilter.trim().toLowerCase();
            result = result.filter(ot => ot.type?.toLowerCase().includes(term));
        }
        if (brandFilter.trim()) {
            const term = brandFilter.trim().toLowerCase();
            result = result.filter(ot => ot.marca?.toLowerCase().includes(term));
        }
        if (powerFilter.trim()) {
            const term = powerFilter.trim().toLowerCase();
            result = result.filter(ot => ot.power?.toLowerCase().includes(term));
        }
        if (rpmFilter.trim()) {
            const term = rpmFilter.trim().toLowerCase();
            result = result.filter(ot =>
                ot.rpm?.toLowerCase().includes(term) ||
                (ot as any).customRpm?.toLowerCase().includes(term)
            );
        }

        result.sort((a, b) => b.id.localeCompare(a.id));

        const startIndex = (currentPage - 1) * OTS_PER_PAGE;
        const paginated = result.slice(startIndex, startIndex + OTS_PER_PAGE);
        setIsLastPage(result.length <= startIndex + OTS_PER_PAGE);
        return paginated;
    }, [ots, statusFilter, adminStatusFilter, priorityFilter, currentPage, typeFilter, brandFilter, powerFilter, rpmFilter]);

    const handleNextPage = () => { if (!isLastPage) setCurrentPage(prev => prev + 1); };
    const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(prev => prev - 1); };

    useEffect(() => { setCurrentPage(1); }, [priorityFilter, statusFilter, adminStatusFilter, searchQuery, typeFilter, brandFilter, powerFilter, rpmFilter]);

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
                setLastCreatedOtId(newId.toUpperCase());
                setPostCreateDialogOpen(true);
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
                toast({ title: "OT Eliminar", description: `La OT ${otId} y sus tareas han sido borradas.` });
            } catch (error) {
                toast({ title: "Error al Eliminar", description: "No se pudo completar la operation.", variant: "destructive" });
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
            const otTasks = allTasks.filter(t => t.otId === ot.id);
            const tasksToOutsource = otTasks.filter(t => t.status === 'Pendiente').map(t => t.details.task) || [];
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

    const handleMoveToQuotation = async (otId: string) => {
        try {
            await publishForQuotation(otId);
            toast({
                title: "OT Enviada a Cotización",
                description: `La OT ${otId} ahora aparece en la bandeja de cotizaciones.`,
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo mover la OT a la sección de cotización.", variant: "destructive" });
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

    const PhotoStatusIcon = ({ otId }: { otId: string }) => {
        const ot = ots.find(o => o.id === otId);
        if (!ot) return null;

        const hasEntryImages = ot.entryImageUrls && ot.entryImageUrls.length > 0;
        const hasTaskImages = allTasks.some(t => t.otId === otId && t.imageUrls && t.imageUrls.length > 0);

        if (!hasEntryImages && !hasTaskImages) return null;

        return (
            <ImageGalleryDialog
                ot={ot}
                trigger={
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={(e) => e.stopPropagation()}>
                        <Camera className="h-4 w-4" />
                    </Button>
                }
            />
        );
    };

    const OutsourceStatusIcon = ({ ot }: { ot: OT }) => {
        if (!ot.isOutsourced) return null;
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <Handshake className="h-4 w-4 text-primary" />
                </TooltipTrigger>
                <TooltipContent>
                    <p>Esta OT tiene tareas tercerizadas.</p>
                </TooltipContent>
            </Tooltip>
        );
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
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex flex-col sm:flex-row gap-2 flex-1">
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
                                            <SlidersHorizontal className="mr-2 h-4 w-4" /> Taller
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

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className="w-full sm:w-auto">
                                            <SlidersHorizontal className="mr-2 h-4 w-4" /> Admin
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-4">
                                        <div className="grid gap-4">
                                            <p className="text-sm font-medium">Estados Administrativos</p>
                                            {Object.keys(adminStatusFilter).map((status) => (
                                                <div key={status} className="flex items-center space-x-2">
                                                    <Checkbox id={`admin-${status}`} checked={adminStatusFilter[status]} onCheckedChange={(checked) => setAdminStatusFilter(prev => ({ ...prev, [status]: !!checked }))} />
                                                    <Label htmlFor={`admin-${status}`} className="font-normal">{status}</Label>
                                                </div>
                                            ))}
                                        </div>
                                    </PopoverContent>
                                </Popover>

                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-9 px-2 text-muted-foreground hover:text-primary"
                                    onClick={() => {
                                        setPriorityFilter('all');
                                        setStatusFilter({
                                            Ingresado: true,
                                            'En Proceso': true,
                                            'En Espera': true,
                                            Finalizado: false,
                                            'Sin Reparar': false,
                                        });
                                        setAdminStatusFilter({
                                            'Ingresado': true,
                                            'Pendiente Cotizar': true,
                                            'Cotizado': true,
                                            'Aprobado': true,
                                            'Rechazado': false,
                                            'Retirado': false,
                                        });
                                        setSearchQuery('');
                                        setTypeFilter('');
                                        setPowerFilter('');
                                        setBrandFilter('');
                                        setRpmFilter('');
                                        setShowAdvancedFilters(false);
                                    }}
                                >
                                    <X className="mr-2 h-4 w-4" /> Limpiar
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={cn(
                                        'h-9 px-2 gap-1.5 transition-colors',
                                        showAdvancedFilters
                                            ? 'text-primary bg-primary/10 hover:bg-primary/20'
                                            : 'text-muted-foreground hover:text-primary'
                                    )}
                                    onClick={() => setShowAdvancedFilters(prev => !prev)}
                                >
                                    <Filter className="h-4 w-4" />
                                    <span className="hidden sm:inline">Avanzado</span>
                                    {(typeFilter || brandFilter || powerFilter || rpmFilter) && (
                                        <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                            {[typeFilter, brandFilter, powerFilter, rpmFilter].filter(Boolean).length}
                                        </span>
                                    )}
                                </Button>
                            </div>

                            <Button variant="outline" className="w-full sm:w-auto border-accent text-accent hover:bg-accent/10 hover:text-accent" asChild>
                                <Link href="/dashboard/admin/calendar">
                                    <CalendarIcon className="mr-2 h-4 w-4" /> Vista de Calendario
                                </Link>
                            </Button>
                        </div>

                        {/* Advanced filter panel */}
                        {showAdvancedFilters && (
                            <div className="mt-3 pt-3 border-t grid grid-cols-2 sm:grid-cols-4 gap-3 animate-in fade-in-0 slide-in-from-top-1 duration-200">
                                <div className="grid gap-1.5">
                                    <Label className="text-xs text-muted-foreground pl-1">Tipo de equipo</Label>
                                    <Input
                                        placeholder="Ej: Estator"
                                        className="h-8 text-sm"
                                        value={typeFilter}
                                        onChange={e => setTypeFilter(e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs text-muted-foreground pl-1">Marca</Label>
                                    <Input
                                        placeholder="Ej: CZERWENY"
                                        className="h-8 text-sm"
                                        value={brandFilter}
                                        onChange={e => setBrandFilter(e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs text-muted-foreground pl-1">Potencia</Label>
                                    <Input
                                        placeholder="Ej: 5.5 hp"
                                        className="h-8 text-sm"
                                        value={powerFilter}
                                        onChange={e => setPowerFilter(e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs text-muted-foreground pl-1">RPM / Velocidad</Label>
                                    <Input
                                        placeholder="Ej: 3000"
                                        className="h-8 text-sm"
                                        value={rpmFilter}
                                        onChange={e => setRpmFilter(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        {isMobile ? (
                            <div className="grid gap-4 p-4">
                                {isLoading ? (
                                    <div className="h-40 flex flex-col items-center justify-center gap-2">
                                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                        <p className="text-sm text-muted-foreground">Cargando...</p>
                                    </div>
                                ) : ots.length > 0 ? (
                                    displayOts.map((ot) => (
                                        <MobileOtCard
                                            key={ot.id}
                                            ot={ot}
                                            user={user}
                                            adminLabel={getAdminStatusLabel(ot)}
                                            onOpenDetails={() => { setSelectedOt(ot); setDetailSheetOpen(true); }}
                                            sparePartIcon={<SparePartStatusIcon otId={ot.id} />}
                                            photoIcon={<PhotoStatusIcon otId={ot.id} />}
                                            outsourceIcon={<OutsourceStatusIcon ot={ot} />}
                                            actions={
                                                <OtActionsMenu
                                                    ot={ot}
                                                    user={user}
                                                    onEdit={() => { setEditingOt(ot); setEditDialogOpen(true); }}
                                                    onSpareParts={() => { setSelectedOt(ot); setSparePartsDialogOpen(true); }}
                                                    onForceStatus={() => { setSelectedOt(ot); setForceStatusData({ newStatus: ot.status || 'Ingresado', justification: '' }); setForceStatusDialogOpen(true); }}
                                                    onHistory={() => { setSelectedOt(ot); setHistoryDialogOpen(true); }}
                                                    onRework={() => { setSelectedOt(ot); setReworkData({ taskId: '', userId: '' }); setReworkDialogOpen(true); }}
                                                    onDelete={() => handleDeleteOt(ot.id)}
                                                    onOutsource={() => handleMarkAsOutsourced(ot)}
                                                    onMoveToQuotation={() => handleMoveToQuotation(ot.id)}
                                                />
                                            }
                                        />
                                    ))
                                ) : (
                                    <div className="text-center py-10 text-muted-foreground">No hay órdenes de trabajo.</div>
                                )}
                            </div>
                        ) : (
                            <div className="hidden md:block overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[130px]">OT Nº</TableHead>
                                            <TableHead className="min-w-[150px]">Cliente</TableHead>
                                            <TableHead>Especificaciones</TableHead>
                                            <TableHead className="w-[100px]">Prioridad</TableHead>
                                            <TableHead className="w-[100px]">Monto</TableHead>
                                            <TableHead className="w-[170px]">Estado Admin</TableHead>
                                            <TableHead className="w-[200px]">Estado Taller</TableHead>
                                            <TableHead className="text-right w-[50px]"><span className="sr-only">Acciones</span></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow><TableCell colSpan={8} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando datos...</TableCell></TableRow>
                                        ) : ots.length > 0 ? (
                                            displayOts.map((ot) => {
                                                const adminStatus = getAdminStatusLabel(ot);
                                                const isAdmin = user?.role === 'Administrador' || user?.role === 'Comprador';
                                                return (
                                                    <TableRow key={ot.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedOt(ot); setDetailSheetOpen(true); }}>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2 whitespace-nowrap">
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <span className="font-mono font-semibold hover:underline decoration-primary/30 underline-offset-4">{ot.id}</span>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <MilestoneTimeline milestones={ot.milestones || {}} />
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                                {ot.isWarranty && (
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <Badge className="bg-amber-500 hover:bg-amber-600 text-white px-1.5 py-0 h-5 min-w-[20px] flex items-center justify-center rounded-full text-[10px] font-bold shrink-0">
                                                                                G
                                                                            </Badge>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p>Esta es una garantía de la OT {ot.originalOtId}</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="font-medium">{ot.cliente}</TableCell>
                                                        <TableCell>
                                                            <div className="text-sm leading-relaxed max-w-[400px] xl:max-w-none">
                                                                {ot.workType === 'external_service' ? ot.serviceDescription : `${ot.type} - ${ot.marca || 'S/M'} - ${ot.power} - ${ot.rpm}`}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell><Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge></TableCell>
                                                        <TableCell className="font-medium">
                                                            {isAdmin ? (ot.montoCotizado ? `$${ot.montoCotizado.toLocaleString('es-AR')}` : '-') : '***'}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="secondary" className={cn("text-white whitespace-nowrap", adminStatus.color)}>
                                                                {adminStatus.label}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2 whitespace-nowrap">
                                                                <Badge variant='outline' className={cn("whitespace-nowrap", getStatusColor(ot.status))}>{ot.status || 'Ingresado'}</Badge>
                                                                <SparePartStatusIcon otId={ot.id} />
                                                                <PhotoStatusIcon otId={ot.id} />
                                                                <OutsourceStatusIcon ot={ot} />
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                                            <OtActionsMenu
                                                                ot={ot}
                                                                user={user}
                                                                onEdit={() => { setEditingOt(ot); setEditDialogOpen(true); }}
                                                                onSpareParts={() => { setSelectedOt(ot); setSparePartsDialogOpen(true); }}
                                                                onForceStatus={() => { setSelectedOt(ot); setForceStatusData({ newStatus: ot.status || 'Ingresado', justification: '' }); setForceStatusDialogOpen(true); }}
                                                                onHistory={() => { setSelectedOt(ot); setHistoryDialogOpen(true); }}
                                                                onRework={() => { setSelectedOt(ot); setReworkData({ taskId: '', userId: '' }); setReworkDialogOpen(true); }}
                                                                onDelete={() => handleDeleteOt(ot.id)}
                                                                onOutsource={() => handleMarkAsOutsourced(ot)}
                                                                onMoveToQuotation={() => handleMoveToQuotation(ot.id)}
                                                            />
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            })
                                        ) : (
                                            <TableRow><TableCell colSpan={8} className="h-24 text-center">No hay órdenes de trabajo.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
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
                    onOpenChange={onOpenChange => {
                        setDetailSheetOpen(onOpenChange);
                        if (!onOpenChange) setSelectedOt(null);
                    }}
                    userRole={user?.role}
                    onUpdate={fetchOts}
                    allTasks={allTasks}
                />

                {/* Dialogs */}
                <div onClick={(e) => e.stopPropagation()}>
                    <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader><DialogTitle>Crear Orden de Trabajo</DialogTitle></DialogHeader>
                            <OtForm onSubmit={handleAddOt} />
                        </DialogContent>
                    </Dialog>

                    {/* Post-Create Confirmation */}
                    <AlertDialog open={postCreateDialogOpen} onOpenChange={setPostCreateDialogOpen}>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle className="flex items-center gap-2">
                                    <CheckCircle className="h-6 w-6 text-green-600" />
                                    OT {lastCreatedOtId} Creada con éxito
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    ¿Desea imprimir los documentos de ingreso ahora?
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
                                <Button variant="outline" className="h-12 gap-2" onClick={() => window.open(`/print/ot/${lastCreatedOtId}/inspeccion`, '_blank')}>
                                    <FileText className="h-4 w-4" /> Planilla Inspección
                                </Button>
                                <Button variant="outline" className="h-12 gap-2" onClick={() => window.open(`/print/ot/${lastCreatedOtId}/recibo`, '_blank')}>
                                    <Printer className="h-4 w-4" /> Comprobante Recibo
                                </Button>
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogAction onClick={() => setPostCreateDialogOpen(false)}>Finalizar Recepción</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader><DialogTitle>Editar OT: {editingOt?.id}</DialogTitle></DialogHeader>
                            <OtForm onSubmit={handleUpdateOt} initialData={editingOt} />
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
                                <div className="grid gap-2">
                                    <Label>Tarea a Realizar</Label>
                                    <Select value={internalTaskData.task} onValueChange={(v) => setInternalTaskData(p => ({ ...p, task: v }))}>
                                        <SelectTrigger><SelectValue placeholder="Tarea..." /></SelectTrigger>
                                        <SelectContent>{internalTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>

                                {(internalTaskData.task === 'retiro_materiales_equipos' || internalTaskData.task === 'tareas_generales') && (
                                    <div className="grid gap-2 animate-in fade-in-50">
                                        <Label htmlFor="internal-dest">Destino / Detalle</Label>
                                        <Input
                                            id="internal-dest"
                                            placeholder="Ej: Retirar en SKF / Cambio de tapas..."
                                            value={internalTaskData.destination}
                                            onChange={(e) => setInternalTaskData(p => ({ ...p, destination: e.target.value }))}
                                        />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label>Asignar a Operario</Label>
                                    <Select value={internalTaskData.userId} onValueChange={(v) => setInternalTaskData(p => ({ ...p, userId: v }))}>
                                        <SelectTrigger><SelectValue placeholder="Operario..." /></SelectTrigger>
                                        <SelectContent>
                                            {filteredOperators.map(op => (
                                                <SelectItem key={op.id} value={op.id}>
                                                    <div className="flex items-center justify-between w-full">
                                                        <span>{op.name}</span>
                                                        {busyOperators.includes(op.id) && <Badge variant="destructive" className="ml-2">Ocupado</Badge>}
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <Button
                                    disabled={!internalTaskData.task || !internalTaskData.userId || ((internalTaskData.task === 'retiro_materiales_equipos' || internalTaskData.task === 'tareas_generales') && !internalTaskData.destination)}
                                    onClick={async () => {
                                        const t = internalTasks.find(it => it.id === internalTaskData.task);
                                        const taskRef = doc(firestoreCollection(db, 'tasks'));
                                        const displayName = internalTaskData.destination ? `${t?.label}: ${internalTaskData.destination}` : t?.label;

                                        await setDoc(taskRef, {
                                            uniqueId: taskRef.id,
                                            otId: 'TAREA-INTERNA',
                                            taskName: displayName,
                                            userId: internalTaskData.userId,
                                            status: 'Pendiente',
                                            details: {
                                                cliente: 'ALB Taller',
                                                task: internalTaskData.task,
                                                destination: internalTaskData.destination
                                            }
                                        });
                                        setInternalTaskDialogOpen(false);
                                        setInternalTaskData({ task: '', userId: '', destination: '' });
                                        toast({ title: "Tarea asignada" });
                                    }}
                                >
                                    Confirmar
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>

                    <AlertDialog open={forceStatusDialogOpen} onOpenChange={setForceStatusDialogOpen}>
                        <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>Forzar Estado: {selectedOt?.id}</AlertDialogTitle></AlertDialogHeader>
                            <div className="space-y-4 py-4">
                                <Select value={forceStatusData.newStatus} onValueChange={(v: any) => setForceStatusData(p => ({ ...p, newStatus: v }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent><SelectItem value="Ingresado">Ingresado</SelectItem><SelectItem value="En Proceso">En Proceso</SelectItem><SelectItem value="En Espera">En Espera</SelectItem><SelectItem value="Finalizado">Finalizado</SelectItem><SelectItem value="Sin Reparar">Sin Reparar</SelectItem></SelectContent>
                                </Select>
                                <Textarea value={forceStatusData.justification} onChange={e => setForceStatusData(p => ({ ...p, justification: e.target.value }))} placeholder="Justificación..." />
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleConfirmForceStatus}>Confirmar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    <Dialog open={reworkDialogOpen} onOpenChange={setReworkDialogOpen}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader><DialogTitle>Añadir Re-trabajo: {selectedOt?.id}</DialogTitle></DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label>Tarea a Repetir</Label>
                                    <Select value={reworkData.taskId} onValueChange={(v) => setReworkData(p => ({ ...p, taskId: v }))}>
                                        <SelectTrigger><SelectValue placeholder="Seleccione tarea..." /></SelectTrigger>
                                        <SelectContent>
                                            {allAvailableTasks.filter(t => {
                                                return allTasks.some(at => at.otId === selectedOt?.id && at.details.task === t.id);
                                            }).map(t => (
                                                <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label>Asignar a Operario</Label>
                                    <Select value={reworkData.userId} onValueChange={(v) => setReworkData(p => ({ ...p, userId: v }))}>
                                        <SelectTrigger><SelectValue placeholder="Seleccione operario..." /></SelectTrigger>
                                        <SelectContent>
                                            {filteredOperators.map(op => (
                                                <SelectItem key={op.id} value={op.id}>
                                                    {op.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button onClick={async () => {
                                    if (!selectedOt || !reworkData.taskId || !reworkData.userId) return;
                                    try {
                                        await addReworkTask(selectedOt, reworkData.taskId, reworkData.userId);
                                        toast({ title: "Re-trabajo añadido", description: "Se ha creado una nueva instancia de la tarea." });
                                        setReworkDialogOpen(false);
                                    } catch (e) {
                                        toast({ title: "Error", description: "No se pudo añadir el re-trabajo.", variant: "destructive" });
                                    }
                                }}>Confirmar Re-trabajo</Button>
                            </div>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader><DialogTitle>Historial Administrativo: {selectedOt?.id}</DialogTitle></DialogHeader>
                            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                                {selectedOt?.history && selectedOt.history.length > 0 ? (
                                    selectedOt.history.sort((a, b) => b.timestamp - a.timestamp).map((entry, idx) => (
                                        <div key={idx} className="p-3 border rounded-lg space-y-1 bg-muted/30">
                                            <div className="flex justify-between items-center text-xs font-bold">
                                                <span>{entry.newStatus}</span>
                                                <span>{format(new Date(entry.timestamp), 'dd/MM/yy HH:mm')}</span>
                                            </div>
                                            <p className="text-sm italic">"{entry.justification}"</p>
                                            <p className="text-[10px] text-muted-foreground uppercase text-right">Por: {userDatabase.users.find(u => u.id === entry.adminId)?.name || 'Admin'}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-center text-muted-foreground text-sm py-8">No hay registros de cambios manuales para esta OT.</p>
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                        <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader><DialogTitle>Importar OTs desde Excel</DialogTitle></DialogHeader>
                            <OtImporter onImport={async (importedOts) => {
                                let successCount = 0;
                                for (const ot of importedOts) {
                                    try {
                                        await addOtToDb(ot as any, idealTimes);
                                        successCount++;
                                    } catch (e) { console.error(e); }
                                }
                                setImportDialogOpen(false);
                                toast({ title: "Importación Completada", description: `${successCount} OTs procesadas con éxito.` });
                            }} />
                        </DialogContent>
                    </Dialog>
                </div>

            </div>
        </TooltipProvider>
    );
}

function MobileOtCard({ ot, adminLabel, onOpenDetails, sparePartIcon, photoIcon, outsourceIcon, actions }: any) {
    return (
        <Card onClick={onOpenDetails} className="cursor-pointer active:scale-[0.98] transition-transform">
            <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-lg">{ot.id}</span>
                            {ot.isWarranty && (
                                <Badge className="bg-amber-500 text-white h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px] font-bold">G</Badge>
                            )}
                            <Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge>
                        </div>
                        <p className="font-semibold text-sm">{ot.cliente}</p>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>{actions}</div>
                </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
                <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="secondary" className={cn("text-white", adminLabel.color)}>{adminLabel.label}</Badge>
                    <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status || 'Ingresado'}</Badge>
                </div>
                <div className="flex items-center gap-4 border-t pt-3">
                    <div className="flex items-center gap-2">
                        {sparePartIcon}
                        {photoIcon}
                        {outsourceIcon}
                    </div>
                    <div className="flex-1 text-right text-xs text-muted-foreground truncate">
                        {ot.type} / {ot.power} / {ot.rpm}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function MilestoneTimeline({ milestones }: { milestones: OTMilestones }) {
    const list = [
        { key: 'ingreso', label: 'Ingreso' },
        { key: 'cotizacion', label: 'Cotización' },
        { key: 'aprobacion', label: 'Aprobación' },
        { key: 'rechazo', label: 'Rechazo' },
        { key: 'reparacion', label: 'Reparado' },
        { key: 'retiro', label: 'Retiro' },
    ];
    return (
        <div className="p-2 space-y-2 min-w-[150px]">
            <p className="font-bold border-b pb-1 text-xs">Historial de Fechas</p>
            {list.map(m => {
                const date = milestones[m.key as keyof OTMilestones];
                if (m.key === 'aprobacion' && milestones.rechazo && (typeof date !== 'number')) return null;
                if (m.key === 'rechazo' && (typeof date !== 'number')) return null;

                return (
                    <div key={m.key} className="flex justify-between items-center gap-4 text-xs">
                        <span className={cn((date && typeof date === 'number' && !isNaN(date)) ? "font-medium" : "text-muted-foreground")}>{m.label}:</span>
                        <span className="font-mono">{(date && typeof date === 'number' && !isNaN(date) && isValid(new Date(date))) ? format(new Date(date), 'dd/MM/yy') : '--/--/--'}</span>
                    </div>
                );
            })}
        </div>
    );
}

function OtDetailSheet({ ot, open, onOpenChange, userRole, onUpdate, allTasks }: {
    ot: OT | null,
    open: boolean,
    onOpenChange: (open: boolean) => void,
    userRole?: string,
    onUpdate: () => void,
    allTasks: CurrentTaskInfo[]
}) {
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [tasks, setTasks] = useState<CurrentTaskInfo[]>([]);
    const [formData, setFormData] = useState({
        monto: '',
        nroCot: '',
        nroRemito: '',
        nroOC: '',
        contactoNombre: '',
        contactoTel: '',
        falla: '',
        obs: '',
        fechaApro: undefined as Date | undefined,
        fechaRetiro: undefined as Date | undefined,
        fechaRechazo: undefined as Date | undefined,
    });
    const { toast } = useToast();

    useEffect(() => {
        if (ot && open) {
            setFormData({
                monto: ot.montoCotizado?.toString() || '',
                nroCot: ot.nroCotizacion || '',
                nroRemito: ot.nroRemito || '',
                nroOC: ot.nroOC || '',
                contactoNombre: ot.contactoNombre || '',
                contactoTel: ot.contactoTel || '',
                falla: ot.fallaAparente || '',
                obs: ot.observaciones || '',
                fechaApro: (ot.milestones?.aprobacion && typeof ot.milestones.aprobacion === 'number' && !isNaN(ot.milestones.aprobacion) && isValid(new Date(ot.milestones.aprobacion))) ? new Date(ot.milestones.aprobacion) : undefined,
                fechaRetiro: (ot.milestones?.retiro && typeof ot.milestones.retiro === 'number' && !isNaN(ot.milestones.retiro) && isValid(new Date(ot.milestones.retiro))) ? new Date(ot.milestones.retiro) : undefined,
                fechaRechazo: (ot.milestones?.rechazo && typeof ot.milestones.rechazo === 'number' && !isNaN(ot.milestones.rechazo) && isValid(new Date(ot.milestones.rechazo))) ? new Date(ot.milestones.rechazo) : undefined,
            });
            getTasksForOt(ot.id).then(setTasks);
        }
    }, [ot, open]);

    const handleSave = async () => {
        if (!ot) return;
        setIsSaving(true);
        try {
            const updates: any = {
                montoCotizado: (formData.monto && !isNaN(parseFloat(formData.monto))) ? parseFloat(formData.monto) : firestoreDeleteField(),
                nroCotizacion: formData.nroCot || firestoreDeleteField(),
                nroRemito: formData.nroRemito || firestoreDeleteField(),
                nroOC: formData.nroOC || firestoreDeleteField(),
                contactoNombre: formData.contactoNombre || firestoreDeleteField(),
                contactoTel: formData.contactoTel || firestoreDeleteField(),
                falla: formData.falla || firestoreDeleteField(),
                obs: formData.obs || firestoreDeleteField(),

                // Mutually exclusive: approval vs rejection
                'milestones.aprobacion': (formData.fechaApro && isValid(formData.fechaApro)) ? formData.fechaApro.getTime() : firestoreDeleteField(),
                'milestones.rechazo': (formData.fechaRechazo && isValid(formData.fechaRechazo)) ? formData.fechaRechazo.getTime() : firestoreDeleteField(),
                'milestones.retiro': (formData.fechaRetiro && isValid(formData.fechaRetiro)) ? formData.fechaRetiro.getTime() : firestoreDeleteField(),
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

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!ot || !e.target.files?.[0]) return;
        setIsUploading(true);
        try {
            await uploadEntryImageToOt(ot.id, e.target.files[0], () => { });
            toast({ title: "Foto guardada", description: "La imagen de recepción ha sido añadida correctamente." });
            onUpdate();
        } catch (error) {
            toast({ title: "Error", description: "No se pudo subir la imagen.", variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };

    const handlePrint = (docType: string) => {
        if (!ot) return;
        window.open(`/print/ot/${ot.id}/${docType}`, '_blank');
    };

    const getTaskStatusColor = (status: string) => {
        switch (status) {
            case 'Finalizada': return "bg-green-100 text-green-800 border-green-200";
            case 'Pendiente': return "bg-slate-100 text-slate-600 border-slate-200";
            default: return "bg-blue-100 text-blue-800 border-blue-200";
        }
    };

    const groupedTasks = useMemo(() => {
        const groups: Record<string, { id: string, label: string, isRework: boolean, instances: CurrentTaskInfo[] }> = {};
        tasks.forEach(t => {
            const taskId = t.details.task;
            const isRework = t.isRework || false;
            const groupKey = isRework ? `${taskId}_rework` : taskId;
            
            if (!groups[groupKey]) {
                groups[groupKey] = { 
                    id: taskId, 
                    label: isRework ? `Re-trabajo (${t.taskName || 'Tarea'})` : (t.taskName || 'Tarea'), 
                    isRework,
                    instances: [] 
                };
            }
            groups[groupKey].instances.push(t);
        });

        // Ordenamos para que las originales aparezcan antes que los re-trabajos
        return Object.values(groups)
            .sort((a, b) => {
                if (a.isRework === b.isRework) return a.label.localeCompare(b.label);
                return a.isRework ? 1 : -1;
            })
            .map(g => {
                const latest = g.instances.sort((a, b) => b.uniqueId.localeCompare(a.uniqueId))[0];
                return {
                    id: g.id,
                    label: g.label,
                    count: g.instances.length,
                    status: latest.status,
                    assignedTo: latest.userId ? (latest.userId === 'tercerizado' ? 'Tercerizado' : userDatabase.users.find(u => u.id === latest.userId)?.name) : 'Sin asignar',
                    instances: g.instances,
                    isRework: g.isRework
                };
            });
    }, [tasks]);

    const [labIdealTimes, setLabIdealTimes] = useState<Record<string, { time: number | null, isV2: boolean, isFallback: boolean }>>({});
    const [isLabDialogOpen, setIsLabDialogOpen] = useState(false);
    const [selectedLabTask, setSelectedLabTask] = useState<{ taskId: string, real: number, ideal: number | null, isV2: boolean } | null>(null);

    const refreshIdeals = useCallback(async () => {
        if (!ot || tasks.length === 0) return;
        const results: Record<string, any> = {};
        const taskIds = Array.from(new Set(tasks.map(t => t.details.task)));
        for (const taskId of taskIds) {
            results[taskId] = await getTaskIdealTime(ot, taskId);
        }
        setLabIdealTimes(results);
    }, [ot, tasks]);

    useEffect(() => {
        if (open) {
            refreshIdeals();
        }
    }, [open, refreshIdeals]);

    if (!ot) return null;
    const isAdmin = userRole === 'Administrador' || userRole === 'Comprador';

    const hasWinding = tasks.some(t => t.details.task === 'bobinado');
    const hasMachining = tasks.some(t => t.details.task === 'mecanizado_torneria');
    const isApproved = !!ot.milestones?.aprobacion;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <div className="flex justify-between items-center pr-6">
                        <SheetTitle className="font-mono text-xl">{ot.id}</SheetTitle>
                        <div className="flex items-center gap-1">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-primary">
                                        <Printer className="h-6 w-6" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handlePrint('inspeccion')}>
                                        <FileText className="mr-2 h-4 w-4" /> Planilla de Inspección
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handlePrint('recibo')}>
                                        <Printer className="mr-2 h-4 w-4" /> Comprobante de Recibo
                                    </DropdownMenuItem>
                                    {hasWinding && isApproved && (
                                        <DropdownMenuItem onClick={() => handlePrint('bobinado')}>
                                            <Zap className="mr-2 h-4 w-4 text-yellow-600" /> Vale de Bobinado
                                        </DropdownMenuItem>
                                    )}
                                    {hasMachining && isApproved && (
                                        <DropdownMenuItem onClick={() => handlePrint('mecanizado')}>
                                            <Wrench className="mr-2 h-4 w-4 text-blue-600" /> Vale de Mecanizado
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Label htmlFor="entry-photo" className="cursor-pointer">
                                <div className="p-2 rounded-full hover:bg-muted transition-colors text-primary">
                                    {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                                </div>
                                <input id="entry-photo" type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={isUploading} />
                            </Label>
                        </div>
                    </div>
                    <SheetDescription>Ficha de Detalle Administrativo - {ot.cliente}</SheetDescription>
                </SheetHeader>

                <div className="space-y-6 py-6">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm bg-muted/50 p-3 rounded-lg border">
                        <div><Label className="text-xs opacity-70">Equipo</Label><p className="font-medium truncate">{ot.type}</p></div>
                        <div><Label className="text-xs opacity-70">Potencia</Label><p className="font-medium">{ot.power}</p></div>
                        <div><Label className="text-xs opacity-70">RPM</Label><p className="font-medium">{ot.rpm}</p></div>
                        <div><Label className="text-xs opacity-70">Marca</Label><p className="font-medium truncate">{ot.marca}</p></div>
                        <div><Label className="text-xs opacity-70">Cod. Cliente</Label><p className="font-medium truncate">{ot.codCliente || '-'}</p></div>
                        <div>
                            <Label className="text-xs opacity-70">Garantía</Label>
                            <p className={cn("font-medium", ot.isWarranty ? "text-amber-600 font-bold" : "")}>
                                {ot.isWarranty ? `SÍ (OT: ${ot.originalOtId})` : 'NO'}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><Tag className="h-4 w-4" /> Recepción</h4>
                        <div className="space-y-1.5">
                            <Label>Nro de Remito de Ingreso</Label>
                            <Input value={formData.nroRemito} onChange={e => setFormData(p => ({ ...p, nroRemito: e.target.value }))} placeholder="Ej: 0001-00004523" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5"><Label>Contacto</Label><Input value={formData.contactoNombre} onChange={e => setFormData(p => ({ ...p, contactoNombre: e.target.value }))} placeholder="Nombre" /></div>
                            <div className="space-y-1.5"><Label>Teléfono</Label><Input value={formData.contactoTel} onChange={e => setFormData(p => ({ ...p, contactoTel: e.target.value }))} placeholder="Tel" /></div>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><Clock className="h-4 w-4" /> Estado del Taller (Flujo Lógico)</h4>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                {groupedTasks.length > 0 ? groupedTasks.map((t, i) => {
                                    const taskId = t.id; // En groupedTasks el id es el taskId
                                    const idealData = labIdealTimes[taskId] || { time: null, isV2: false, isFallback: false };
                                    const realTimeInHours = t.instances.reduce((acc: number, curr: any) => acc + (curr.accumulatedTime || 0), 0) / 3600;
                                    
                                    // Condición de captura: Si no es V2, o si no hay tiempo, o si hay una discrepancia mayor al 15%
                                    const needsCapture = !idealData.isV2 || !idealData.time || 
                                                        (idealData.time > 0 && Math.abs(realTimeInHours - idealData.time) / idealData.time > 0.15);

                                    return (
                                        <div key={i} className="group flex flex-col p-3 border rounded bg-card shadow-sm hover:border-primary/30 transition-all">
                                            <div className="flex items-center justify-between text-xs mb-2">
                                                <div className="flex-1">
                                                    <p className="font-semibold flex items-center gap-2">
                                                        {t.label} 
                                                        {t.count > 1 && <span className="text-primary font-bold">({t.count})</span>}
                                                        {idealData.isV2 && !idealData.isFallback && <Badge className="h-4 px-1 text-[8px] bg-primary/10 text-primary border-none">V2</Badge>}
                                                    </p>
                                                    <p className="text-muted-foreground text-[10px]">{t.assignedTo}</p>
                                                </div>
                                                <Badge variant="outline" className={cn("text-[10px] h-5 border", getTaskStatusColor(t.status))}>
                                                    {t.status === 'Finalizada' ? 'Listo' : t.status === 'Pendiente' ? 'Pendiente' : 'En Curso'}
                                                </Badge>
                                            </div>
                                            
                                            <div className="flex items-center justify-between border-t pt-2 mt-1">
                                                <div className="flex items-center gap-4 text-[10px] font-mono">
                                                    <div className="flex flex-col">
                                                        <span className="opacity-50 uppercase text-[8px]">T. Real</span>
                                                        <span className="font-bold">{formatHoursAndMinutes(realTimeInHours)}</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="opacity-50 uppercase text-[8px]">T. Esperado</span>
                                                        <span className={cn(
                                                            "font-bold",
                                                            !idealData.isV2 && "italic text-muted-foreground"
                                                        )}>
                                                            {idealData.time ? formatHoursAndMinutes(idealData.time) : 'N/A'}
                                                        </span>
                                                    </div>
                                                </div>
                                                
                                                {isAdmin && needsCapture && t.status === 'Finalizada' && !t.isRework && (
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button 
                                                                    variant="ghost" 
                                                                    size="icon" 
                                                                    className="h-8 w-8 text-primary bg-primary/5 hover:bg-primary/20 rounded-full"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setSelectedLabTask({
                                                                            taskId: taskId,
                                                                            real: realTimeInHours,
                                                                            ideal: idealData.time,
                                                                            isV2: idealData.isV2
                                                                        });
                                                                        setIsLabDialogOpen(true);
                                                                    }}
                                                                >
                                                                    <Microscope className="h-4 w-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>Establecer Estándar Lab</TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                )}
                                            </div>
                                        </div>
                                    );
                                }) : <p className="text-xs text-muted-foreground text-center py-4 italic">No hay tareas definidas.</p>}
                        </div>
                    </div>

                    <Separator />

                    {selectedLabTask && ot && (
                        <LabCaptureDialog 
                            open={isLabDialogOpen}
                            onOpenChange={setIsLabDialogOpen}
                            ot={ot}
                            taskId={selectedLabTask.taskId}
                            realTimeHours={selectedLabTask.real}
                            currentIdealHours={selectedLabTask.ideal}
                            isV2={selectedLabTask.isV2}
                            onSuccess={refreshIdeals}
                        />
                    )}

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><DollarSign className="h-4 w-4" /> Información Comercial</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label>Monto Cotizado ($)</Label>
                                <Input type="number" value={formData.monto} onChange={e => setFormData(p => ({ ...p, monto: e.target.value }))} disabled={!isAdmin} />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Nro de Cotización</Label>
                                <Input value={formData.nroCot} onChange={e => setFormData(p => ({ ...p, nroCot: e.target.value }))} disabled={!isAdmin} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Nro de Orden de Compra (OC)</Label>
                            <Input value={formData.nroOC} onChange={e => setFormData(p => ({ ...p, nroOC: e.target.value }))} disabled={!isAdmin} placeholder="Documento de aprobación" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label>Fecha de Aprobación</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className={cn("w-full justify-start text-left px-2 text-xs", !formData.fechaApro && "text-muted-foreground")} disabled={!isAdmin}>
                                            <CalendarIcon className="mr-1 h-3 w-3" />
                                            {(formData.fechaApro && isValid(formData.fechaApro)) ? format(formData.fechaApro, 'dd/MM/yy') : 'Pendiente'}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={formData.fechaApro}
                                            onSelect={d => setFormData(p => ({ ...p, fechaApro: d, fechaRechazo: d ? undefined : p.fechaRechazo }))}
                                            locale={es}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Fecha de Rechazo</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className={cn("w-full justify-start text-left px-2 text-xs text-red-600 border-red-200 hover:bg-red-50", !formData.fechaRechazo && "text-muted-foreground opacity-50")} disabled={!isAdmin}>
                                            <Ban className="mr-1 h-3 w-3" />
                                            {(formData.fechaRechazo && isValid(formData.fechaRechazo)) ? format(formData.fechaRechazo, 'dd/MM/yy') : 'Registrar'}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={formData.fechaRechazo}
                                            onSelect={d => setFormData(p => ({ ...p, fechaRechazo: d, fechaApro: d ? undefined : p.fechaApro }))}
                                            locale={es}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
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
                                        {(formData.fechaRetiro && isValid(formData.fechaRetiro)) ? format(formData.fechaRetiro, 'dd/MM/yyyy') : 'No retirado'}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.fechaRetiro} onSelect={d => setFormData(p => ({ ...p, fechaRetiro: d }))} locale={es} /></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold flex items-center gap-2"><Tag className="h-4 w-4" /> Observaciones Técnicas</h4>
                        <div className="space-y-1.5"><Label>Falla Aparente</Label><Textarea value={formData.falla} onChange={e => setFormData(p => ({ ...p, falla: e.target.value }))} /></div>
                        <div className="space-y-1.5"><Label>Observaciones Internas</Label><Textarea value={formData.obs} onChange={e => setFormData(p => ({ ...p, obs: e.target.value }))} /></div>
                    </div>
                </div>

                <SheetFooter className="pt-4 border-t sticky bottom-0 bg-background">
                    <Button className="w-full" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Cambios
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}

function OtActionsMenu({ ot, user, onEdit, onSpareParts, onForceStatus, onHistory, onRework, onDelete, onOutsource, onMoveToQuotation }: any) {
    return (
        <AlertDialog>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                        <Link href={`/dashboard/admin/bench-terminal?otId=${ot.id}`}>
                            <ClipboardList className="mr-2 h-4 w-4" /> Planilla de Diagnóstico
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onMoveToQuotation}>
                        <DollarSign className="mr-2 h-4 w-4" /> Mover a Cotización
                    </DropdownMenuItem>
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
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>No</AlertDialogCancel>
                                        <AlertDialogAction onClick={onDelete} className="bg-destructive">Sí, eliminar</AlertDialogAction>
                                    </AlertDialogFooter>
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
