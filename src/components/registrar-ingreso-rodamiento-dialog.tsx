// src/components/registrar-ingreso-rodamiento-dialog.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Rodamiento, RodamientoIngresoData } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { registerIngresoRodamiento } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon, Search } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle } from 'lucide-react';

export const RegistrarIngresoRodamientoDialog = ({ isOpen, onOpenChange, rodamientos }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    rodamientos: Rodamiento[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const [rodamientoSearch, setRodamientoSearch] = useState('');
    const [selectedRodamiento, setSelectedRodamiento] = useState<Rodamiento | null>(null);
    const [suggestions, setSuggestions] = useState<Rodamiento[]>([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

    const [cantidad, setCantidad] = useState('');
    const [costo, setCosto] = useState('');
    const [marca, setMarca] = useState('');
    const [remito, setRemito] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());

    useEffect(() => {
        if (!rodamientoSearch) {
            setSuggestions([]);
            return;
        }
        const query = rodamientoSearch.toUpperCase().trim();
        const results = rodamientos
            .filter(r => r.numeracion.toUpperCase().includes(query) || r.marca.toUpperCase().includes(query))
            .slice(0, 10); // Limit results for performance
        setSuggestions(results);
    }, [rodamientoSearch, rodamientos]);

    const handleRodamientoSelect = (rodamiento: Rodamiento) => {
        setSelectedRodamiento(rodamiento);
        setRodamientoSearch(`${rodamiento.numeracion} - ${rodamiento.marca}`);
        setCosto(String(rodamiento.costoUnitario));
        setMarca(rodamiento.marca);
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setRodamientoSearch('');
        setSelectedRodamiento(null);
        setCantidad('');
        setCosto('');
        setMarca('');
        setRemito('');
        setFecha(new Date());
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedRodamiento || !cantidad || !fecha) {
            toast({ title: "Datos incompletos", description: "Seleccione un ítem e ingrese la cantidad y fecha.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());

            const data: RodamientoIngresoData = {
                rodamientoId: selectedRodamiento.id,
                cantidad: parseInt(cantidad, 10),
                fecha: finalDate.getTime(),
                costoUnitario: costo ? parseFloat(costo) : undefined,
                marca: marca || undefined,
                notas: remito || undefined,
            };
            await registerIngresoRodamiento(data, user);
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
                    <DialogTitle>Ingresar Stock de Rodamiento</DialogTitle>
                    <DialogDescription>Añada una nueva entrada de material al inventario.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="rodamiento-ingreso-search">Buscar Rodamiento</Label>
                         <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                id="rodamiento-ingreso-search"
                                placeholder="Buscar por numeración o marca..."
                                value={rodamientoSearch}
                                onChange={(e) => {
                                    setRodamientoSearch(e.target.value);
                                    setSelectedRodamiento(null);
                                    setIsSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => setIsSuggestionsOpen(true)}
                                autoComplete="off"
                                className="pl-10"
                            />
                        </div>
                        {isSuggestionsOpen && suggestions.length > 0 && (
                             <div className="absolute z-10 mt-1 w-[calc(100%-2rem)] bg-card border rounded-md shadow-lg max-h-48 overflow-y-auto">
                                {suggestions.map(r => {
                                    const isLowStock = r.cantidad <= r.stockMinimo;
                                    return (
                                     <div key={r.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onMouseDown={() => handleRodamientoSelect(r)}>
                                         <div className="flex justify-between items-center">
                                            <p className="font-medium">{r.numeracion} ({r.marca})</p>
                                            <div className="flex items-center gap-2">
                                                {isLowStock && 
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <AlertTriangle className="h-4 w-4 text-destructive" />
                                                            </TooltipTrigger>
                                                            <TooltipContent><p>Stock bajo</p></TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                }
                                                <span className="text-xs text-muted-foreground">Stock: {r.cantidad}</span>
                                            </div>
                                        </div>
                                     </div>
                                    )
                                })}
                             </div>
                        )}
                    </div>
                     {selectedRodamiento && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50">
                            <p><span className="font-semibold">Seleccionado:</span> {selectedRodamiento.numeracion} ({selectedRodamiento.marca})</p>
                            <p><span className="font-semibold">Stock Actual:</span> {selectedRodamiento.cantidad} unidades</p>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cantidad-ingreso">Cantidad a Ingresar</Label>
                            <Input id="cantidad-ingreso" type="number" value={cantidad} onChange={e => setCantidad(e.target.value)} placeholder="Ej: 10" />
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
                                <Label htmlFor="costo-ingreso">Nuevo Costo por Unidad (ARS)</Label>
                                <Input id="costo-ingreso" type="number" value={costo} onChange={e => setCosto(e.target.value)} />
                            </div>
                             <div className="space-y-1.5">
                                <Label htmlFor="marca-ingreso">Nueva Marca</Label>
                                <Input id="marca-ingreso" value={marca} onChange={e => setMarca(e.target.value)} />
                            </div>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="remito-ingreso">Nº Remito o Factura (Opcional)</Label>
                        <Input id="remito-ingreso" value={remito} onChange={e => setRemito(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedRodamiento || !cantidad} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Confirmar Ingreso
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
