// src/components/registrar-ingreso-alambre-dialog.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Alambre, AlambreIngresoData } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { registerIngresoAlambre } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon } from 'lucide-react';

export const RegistrarIngresoAlambreDialog = ({ isOpen, onOpenChange, alambres }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    alambres: Alambre[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const [selectedAlambreId, setSelectedAlambreId] = useState('');
    const [cantidad, setCantidad] = useState('');
    const [costo, setCosto] = useState('');
    const [proveedor, setProveedor] = useState('');
    const [remito, setRemito] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    
    const selectedAlambre = useMemo(() => alambres.find(a => a.id === selectedAlambreId), [alambres, selectedAlambreId]);

    useEffect(() => {
        if (selectedAlambre) {
            setCosto(String(selectedAlambre.costoUnitario));
            setProveedor(selectedAlambre.proveedor);
        } else {
            setCosto('');
            setProveedor('');
        }
    }, [selectedAlambre]);

    const resetForm = () => {
        setSelectedAlambreId('');
        setCantidad('');
        setCosto('');
        setProveedor('');
        setRemito('');
        setFecha(new Date());
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedAlambreId || !cantidad || !fecha) {
            toast({ title: "Datos incompletos", description: "Seleccione un ítem e ingrese la cantidad y fecha.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours());
            finalDate.setMinutes(new Date().getMinutes());
            finalDate.setSeconds(new Date().getSeconds());

            const data: AlambreIngresoData = {
                alambreId: selectedAlambreId,
                cantidad: parseFloat(cantidad),
                fecha: finalDate.getTime(),
                costoUnitario: costo ? parseFloat(costo) : undefined,
                proveedor: proveedor || undefined,
                notas: remito || undefined,
            };
            await registerIngresoAlambre(data, user);
            toast({ title: "Ingreso Registrado", description: "El stock ha sido actualizado correctamente."});
            resetForm();
            onOpenChange(false);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error al Guardar", description: errorMessage, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Ingresar Stock de Alambre</DialogTitle>
                    <DialogDescription>Añada una nueva entrada de material al inventario.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="alambre-ingreso-select">Alambre</Label>
                        <Select value={selectedAlambreId} onValueChange={setSelectedAlambreId}>
                            <SelectTrigger id="alambre-ingreso-select"><SelectValue placeholder="Seleccione un ítem..." /></SelectTrigger>
                            <SelectContent>
                                {alambres.map(a => (
                                    <SelectItem key={a.id} value={a.id}>
                                        <span className={cn(a.calidad === 'EDFLEX' ? "font-bold" : "font-normal")}>
                                            {`Ø ${a.diametro.toFixed(2)}mm ${a.calidad || 'APR'} (${a.proveedor})`}
                                        </span>
                                        <span className="ml-2 text-muted-foreground">- Stock: {a.cantidad.toFixed(2)} Kg</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cantidad-ingreso">Cantidad a Ingresar (Kg)</Label>
                            <Input id="cantidad-ingreso" type="number" value={cantidad} onChange={e => setCantidad(e.target.value)} placeholder="Ej: 10.5" />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fecha-ingreso">Fecha de Ingreso</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fecha && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {fecha ? format(fecha, "dd/MM/yyyy") : <span>Seleccione fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar locale={es} mode="single" selected={fecha} onSelect={setFecha} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label>Datos de Compra (Opcional - Actualizará el ítem)</Label>
                        <div className="grid grid-cols-2 gap-4 p-3 border rounded-md">
                            <div className="space-y-1.5">
                                <Label htmlFor="costo-ingreso">Nuevo Costo por Kg</Label>
                                <Input id="costo-ingreso" type="number" value={costo} onChange={e => setCosto(e.target.value)} />
                            </div>
                             <div className="space-y-1.5">
                                <Label htmlFor="proveedor-ingreso">Nuevo Proveedor</Label>
                                <Input id="proveedor-ingreso" value={proveedor} onChange={e => setProveedor(e.target.value)} />
                            </div>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="remito-ingreso">Nº Remito o Factura (Opcional)</Label>
                        <Input id="remito-ingreso" value={remito} onChange={e => setRemito(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedAlambreId || !cantidad} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Confirmar Ingreso
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
