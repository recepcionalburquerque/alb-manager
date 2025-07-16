
'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, QrCode, FileEdit, Trash2, FileUp } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { OtImporter } from "@/components/ot-importer";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import QRCode from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { initialOts } from '@/lib/mock-data';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


export interface OT {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tension: string;
  status: 'Ingresado' | 'En Proceso' | 'Finalizado';
  tasks?: string[];
  customRpm?: string;
  cliente?: string;
  marca?: string;
  observaciones?: string;
  fallaAparente?: string;
}

const OT_STORAGE_KEY = 'ots_data';

export default function OTsPage() {
  const [ots, setOts] = useState<OT[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedOt, setSelectedOt] = useState<OT | null>(null);
  const [editingOt, setEditingOt] = useState<OT | null>(null);
  const { toast } = useToast();
  
  // Load OTs from localStorage on initial render
  useEffect(() => {
    try {
        const storedOts = localStorage.getItem(OT_STORAGE_KEY);
        if (storedOts) {
            setOts(JSON.parse(storedOts));
        } else {
            // If no data in storage, use initial mock data and save it
            setOts(initialOts);
            localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(initialOts));
        }
    } catch (error) {
        console.error("Failed to access localStorage:", error);
        setOts(initialOts);
    }
  }, []);

  // Save OTs to localStorage whenever the 'ots' state changes
  useEffect(() => {
    // We don't save on the initial load (when ots is empty)
    if (ots.length > 0) {
        try {
            localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(ots));
        } catch (error) {
            console.error("Failed to save to localStorage:", error);
        }
    }
  }, [ots]);


  const addOt = (newOt: Omit<OT, 'status'>) => {
    const newId = newOt.id || `OT-${(ots.length + 1).toString().padStart(5, '0')}`;
    
    // Check for duplicate ID
    if (ots.some(ot => ot.id.toLowerCase() === newId.toLowerCase())) {
        toast({
            title: "Error al crear OT",
            description: "El número de OT ya existe. Por favor, ingrese un número único.",
            variant: "destructive",
        });
        return;
    }

    setOts(prevOts => [...prevOts, { ...newOt, id: newId, status: 'Ingresado' }]);
    setCreateDialogOpen(false);
  };
  
  const updateOt = (updatedOt: OT) => {
    const originalId = editingOt?.id;

    // Check if the new ID already exists, excluding the current OT being edited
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
  }

  const handleGenerateQr = (ot: OT) => {
    setSelectedOt(ot);
    setQrDialogOpen(true);
  };
  
  const getDisplayRpm = (ot: OT) => {
    if (ot.rpm === 'Otras' && ot.customRpm) {
      return `${ot.customRpm} RPM`;
    }
    return `${ot.rpm} RPM`;
  }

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
                    Importar desde Excel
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
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>OT Nº</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Marca</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Especificaciones</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ots.length > 0 ? (
                ots.map((ot) => (
                  <TableRow key={ot.id}>
                    <TableCell className="font-mono font-semibold">{ot.id}</TableCell>
                    <TableCell>{ot.cliente}</TableCell>
                    <TableCell>{ot.marca}</TableCell>
                    <TableCell>{ot.type}</TableCell>
                    <TableCell>{ot.power} / {getDisplayRpm(ot)} / {ot.tension}</TableCell>
                    <TableCell><Badge variant={ot.status === 'Finalizado' ? 'default' : 'outline'} className={ot.status === 'Finalizado' ? 'bg-green-600 text-white' : ''}>{ot.status}</Badge></TableCell>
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
                    No hay órdenes de trabajo cargadas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
        {/* Edit OT Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={(open) => { if (!open) setEditingOt(null); setEditDialogOpen(open); }}>
            <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                <DialogTitle className="font-headline">Editar Orden de Trabajo: {editingOt?.id}</DialogTitle>
                <DialogDescription>
                    Modifique los detalles de la orden de trabajo seleccionada.
                </DialogDescription>
                </DialogHeader>
                <OtForm onSubmit={updateOt} initialData={editingOt} />
            </DialogContent>
        </Dialog>


        {/* QR Code Dialog */}
        <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Código QR para {selectedOt?.id}</DialogTitle>
                    <DialogDescription>
                        Este código puede ser escaneado por los operarios para iniciar una tarea rápidamente.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex items-center justify-center p-4">
                    {selectedOt && <QRCode value={selectedOt.id} size={256} />}
                </div>
            </DialogContent>
        </Dialog>

    </div>
  );
}
