
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, QrCode, FileEdit, Trash2, FileUp, Search, SlidersHorizontal, FileDown } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { OtImporter } from "@/components/ot-importer";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import QRCode from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { initialOts, initialCompletedTasks } from '@/lib/mock-data';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import type { CurrentTaskInfo, CompletedTask } from '../tasks/page';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import * as XLSX from 'xlsx';

export type Priority = 'Normal' | 'Alto' | 'Urgente';

export interface OT {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tension: string;
  status: 'Ingresado' | 'En Proceso' | 'Finalizado';
  tasks?: string[];
  mecanizadoSubTasks?: string[];
  mecanizadoOtros?: string;
  customRpm?: string;
  cliente?: string;
  marca?: string;
  observaciones?: string;
  fallaAparente?: string;
  prioridad?: Priority;
}

const OT_STORAGE_KEY = 'ots_data';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const OTS_PER_PAGE = 10;

export default function OTsPage() {
  const [ots, setOts] = useState<OT[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<Record<OT['status'], boolean>>({
    Ingresado: true,
    'En Proceso': true,
    Finalizado: true,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedOt, setSelectedOt] = useState<OT | null>(null);
  const [editingOt, setEditingOt] = useState<OT | null>(null);
  const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
  const [completedTasks, setCompletedTasks] = useState<CompletedTask[]>([]);
  const { toast } = useToast();

  const loadData = () => {
      try {
          const storedOts = localStorage.getItem(OT_STORAGE_KEY);
          if (storedOts && storedOts !== '[]') {
              setOts(JSON.parse(storedOts));
          } else {
              setOts(initialOts);
              localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(initialOts));
          }
          
          const storedCompletedTasks = localStorage.getItem(COMPLETED_TASKS_KEY);
          setCompletedTasks(storedCompletedTasks ? JSON.parse(storedCompletedTasks) : initialCompletedTasks);
          
          const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
          if (storedLiveTasksMap) {
              const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
              setLiveTasks(Object.values(liveTasksMap));
          } else {
              setLiveTasks([]);
          }

      } catch (error) {
          console.error("Failed to load data from localStorage:", error);
          setOts(initialOts);
          setCompletedTasks(initialCompletedTasks);
          setLiveTasks([]);
      }
  };

  useEffect(() => {
      loadData();
      const handleStorageChange = (e: StorageEvent) => {
          if (e.key === OT_STORAGE_KEY || e.key === COMPLETED_TASKS_KEY || e.key === CURRENT_TASKS_KEY) {
              loadData();
          }
      };

      window.addEventListener('storage', handleStorageChange);
      return () => {
          window.removeEventListener('storage', handleStorageChange);
      };
  }, []);

  useEffect(() => {
    try {
        if (ots.length > 0) {
            localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(ots));
        }
    } catch (error) {
        console.error("Failed to save to localStorage:", error);
    }
  }, [ots]);


  const addOt = (newOt: Omit<OT, 'status'>) => {
    const newId = newOt.id || `OT-${(ots.length + 1).toString().padStart(5, '0')}`;
    
    if (ots.some(ot => ot.id.toLowerCase() === newId.toLowerCase())) {
        toast({
            title: "Error al crear OT",
            description: "El número de OT ya existe. Por favor, ingrese un número único.",
            variant: "destructive",
        });
        return;
    }

    setOts(prevOts => [...prevOts, { ...newOt, id: newId, status: 'Ingresado', prioridad: newOt.prioridad || 'Normal' }]);
    setCreateDialogOpen(false);
  };
  
  const updateOt = (updatedOt: OT) => {
    const originalId = editingOt?.id;

    if (ots.some(ot => ot.id.toLowerCase() === updatedOt.id.toLowerCase() && ot.id !== originalId)) {
        toast({
            title: "Error al actualizar",
            description: "El nuevo número de OT ya está en uso por otra orden de trabajo.",
            variant: "destructive",
        });
        return;
    }

    setOts(prevOts => prevOts.map(ot => (ot.id === originalId ? updatedOt : ot)));
    setEditingOt(null);
    setEditDialogOpen(false);
     toast({
        title: "OT Actualizada",
        description: `La orden de trabajo ${updatedOt.id} ha sido modificada.`,
    });
  }
  
  const handleEditClick = (ot: OT) => {
    setEditingOt(ot);
    setEditDialogOpen(true);
  }

  const addImportedOts = (importedOts: Omit<OT, 'status'>[]) => {
    const newOts = importedOts.map((ot, index) => ({
        ...ot,
        id: ot.id || `OT-${(ots.length + index + 1).toString().padStart(5, '0')}`,
        status: 'Ingresado' as const
    }));

    setOts(prevOts => [...prevOts, ...newOts]);
    setImportDialogOpen(false);
    toast({
        title: "Importación Exitosa",
        description: `${newOts.length} nuevas órdenes de trabajo han sido añadidas.`,
    });
  }

  const handleDeleteOt = (otId: string) => {
    const otToDelete = ots.find(ot => ot.id === otId);
    setOts(prevOts => prevOts.filter(ot => ot.id !== otId));
    toast({
        title: "OT Eliminada",
        description: `La orden de trabajo ${otToDelete?.id} ha sido eliminada.`,
        variant: "destructive"
    });
  };

  const handleGenerateQr = (ot: OT) => {
    setSelectedOt(ot);
    setQrDialogOpen(true);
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

  const processedOts = useMemo(() => {
    // Reverse the array to show newest first, then map to add live status
    return [...ots].reverse().map(ot => {
        const isLive = liveTasks.some(task => task.details.id === ot.id);
        const tasksForOt = completedTasks.filter(task => task.details.id === ot.id);
        
        let status: OT['status'] = 'Ingresado';

        if (isLive || tasksForOt.length > 0) {
            status = 'En Proceso';
        }

        if (ot.tasks && ot.tasks.length > 0 && tasksForOt.length === ot.tasks.length && !isLive) {
            status = 'Finalizado';
        }

        return { ...ot, status };
    });
  }, [ots, liveTasks, completedTasks]);
  
  const filteredOts = useMemo(() => {
    const query = searchQuery.toLowerCase();
    
    return processedOts.filter(ot => {
        const searchMatch = query === '' || 
            ot.id.toLowerCase().includes(query) ||
            ot.cliente?.toLowerCase().includes(query);

        const priorityMatch = priorityFilter === 'all' || ot.prioridad === priorityFilter;

        const statusMatch = statusFilter[ot.status];

        return searchMatch && priorityMatch && statusMatch;
    });
  }, [searchQuery, priorityFilter, statusFilter, processedOts]);
  
  const paginatedOts = useMemo(() => {
    const startIndex = (currentPage - 1) * OTS_PER_PAGE;
    return filteredOts.slice(startIndex, startIndex + OTS_PER_PAGE);
  }, [filteredOts, currentPage]);
  
  const totalPages = Math.ceil(filteredOts.length / OTS_PER_PAGE);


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
    const dataToExport = filteredOts.map(ot => ({
        'OT Nº': ot.id,
        'Cliente': ot.cliente || 'N/A',
        'Marca': ot.marca || 'N/A',
        'Tipo': ot.type,
        'Potencia': ot.power,
        'RPM': getDisplayRpm(ot),
        'Tension': ot.tension,
        'Prioridad': ot.prioridad || 'Normal',
        'Estado': ot.status,
        'Falla Aparente': ot.fallaAparente || '',
        'Observaciones': ot.observaciones || '',
    }));
    
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Órdenes de Trabajo");
    XLSX.writeFile(wb, "export_ots.xlsx");
    
    toast({ title: "Exportación Exitosa", description: `${dataToExport.length} OTs han sido exportadas.` });
  };


  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
            <h1 className="text-3xl font-headline font-bold">Gestión de Órdenes de Trabajo</h1>
            <p className="text-muted-foreground">Cree, importe y administre las OTs de la planta.</p>
        </div>
        <div className="flex items-center gap-2">
           <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
              <DialogTrigger asChild>
                 <Button variant="outline">
                    <FileUp className="mr-2 h-4 w-4" />
                    Importar
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                  <DialogTitle className="font-headline">Importar Órdenes de Trabajo</DialogTitle>
                  <DialogDescription>
                    Seleccione un archivo de Excel (.xlsx) para cargar OTs en lote.
                  </DialogDescription>
                </DialogHeader>
                <OtImporter onImport={addImportedOts} />
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={handleExport}>
                <FileDown className="mr-2 h-4 w-4" />
                Exportar
            </Button>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Crear Nueva OT
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-headline">Crear Orden de Trabajo</DialogTitle>
                  <DialogDescription>
                    Complete los detalles de la nueva orden de trabajo.
                  </DialogDescription>
                </DialogHeader>
                <OtForm onSubmit={addOt} />
              </DialogContent>
            </Dialog>
        </div>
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
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>OT Nº</TableHead>
                <TableHead className="hidden md:table-cell">Cliente</TableHead>
                <TableHead>Especificaciones</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedOts.length > 0 ? (
                paginatedOts.map((ot) => (
                  <TableRow key={ot.id}>
                    <TableCell>
                      <div className="font-mono font-semibold">{ot.id}</div>
                      <div className="text-xs text-muted-foreground md:hidden">{ot.cliente}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{ot.cliente}</TableCell>
                    <TableCell>{ot.type} / {ot.power} / {getDisplayRpm(ot)}</TableCell>
                    <TableCell><Badge className={getPriorityColor(ot.prioridad)}>{ot.prioridad || 'Normal'}</Badge></TableCell>
                    <TableCell><Badge variant='outline' className={getStatusColor(ot.status)}>{ot.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <AlertDialog>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button aria-haspopup="true" size="icon" variant="ghost">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                               <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleGenerateQr(ot)}>
                                <QrCode className="mr-2 h-4 w-4" />
                                Generar QR
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditClick(ot)}>
                                <FileEdit className="mr-2 h-4 w-4" />
                                Editar
                              </DropdownMenuItem>
                               <AlertDialogTrigger asChild>
                                  <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={(e) => e.preventDefault()}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Eliminar
                                  </DropdownMenuItem>
                               </AlertDialogTrigger>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>¿Está seguro de eliminar la OT {ot.id}?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta acción no se puede deshacer. Se eliminará permanentemente la orden de trabajo.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteOt(ot.id)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                                </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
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
        </CardContent>
         <div className="flex items-center justify-end space-x-2 p-4 border-t">
            <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
            >
                Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
                Página {currentPage} de {totalPages > 0 ? totalPages : 1}
            </span>
            <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages || totalPages === 0}
            >
                Siguiente
            </Button>
        </div>
      </Card>

      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Código QR para la OT: {selectedOt?.id}</DialogTitle>
                <DialogDescription>
                    Escanee este código con la cámara desde el perfil de operario para iniciar una tarea rápidamente.
                </DialogDescription>
            </DialogHeader>
            <div className="flex items-center justify-center p-4">
                {selectedOt && <QRCode value={selectedOt.id} size={256} />}
            </div>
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
          <OtForm onSubmit={updateOt} initialData={editingOt}/>
        </DialogContent>
      </Dialog>

    </div>
  );
}
