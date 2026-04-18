// src/components/registrar-ingreso-reten-dialog.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Reten, RetenIngresoData } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { registerIngresoReten } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon, Search } from 'lucide-react';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle } from 'lucide-react';

export const RegistrarIngresoRetenDialog = ({ isOpen, onOpenChange, retenes }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    retenes: Reten[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const [retenSearch, setRetenSearch] = useState('');
    const [selectedReten, setSelectedReten] = useState<Reten | null>(null);
    const [suggestions, setSuggestions] = useState<Reten[]>([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

    const [cantidad, setCantidad] = useState('');
    const [costo, setCosto] = useState('');
    const [remito, setRemito] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());

    useEffect(() => {
        if (!retenSearch) {
            setSuggestions([]);
            return;
        }
        const query = retenSearch.toUpperCase().trim();
        const results = retenes
            .filter(r => r.medidas.toUpperCase().includes(query))
            .slice(0, 10);
        setSuggestions(results);
    }, [retenSearch, retenes]);

    const handleRetenSelect = (reten: Reten) => {
        setSelectedReten(reten);
        setRetenSearch(reten.medidas);
        setCosto(String(reten.costoUnitario));
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setRetenSearch('');
        setSelectedReten(null);
        setCantidad('');
        setCosto('');
        setRemito('');
        setFecha(new Date());
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedReten || !cantidad || !fecha) {
            toast({ title: "Datos incompletos", description: "Seleccione un ítem e ingrese la cantidad y fecha.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());

            const data: RetenIngresoData = {
                retenId: selectedReten.id,
                cantidad: parseInt(cantidad, 10),
                fecha: finalDate.getTime(),
                costoUnitario: costo ? parseFloat(costo) : undefined,
                notas: remito || undefined,
            };
            await registerIngresoReten(data, user);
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
                    <DialogTitle>Ingresar Stock de Retén / V-Ring</DialogTitle>
                    <DialogDescription>Añada una nueva entrada de material al inventario.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="reten-ingreso-search">Buscar Retén / V-Ring</Label>
                         <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                id="reten-ingreso-search"
                                placeholder="Buscar por medidas (ej: 25-47-7 o V-25)"
                                value={retenSearch}
                                onChange={(e) => {
                                    setRetenSearch(e.target.value);
                                    setSelectedReten(null);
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
                                     <div key={r.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onMouseDown={() => handleRetenSelect(r)}>
                                         <div className="flex justify-between items-center">
                                            <p className="font-medium">{r.medidas}</p>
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
                     {selectedReten && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50">
                            <p><span className="font-semibold">Seleccionado:</span> {selectedReten.medidas}</p>
                            <p><span className="font-semibold">Stock Actual:</span> {selectedReten.cantidad} unidades</p>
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
                        <Label>Datos de Compra (Opcional)</Label>
                        <div className="grid grid-cols-1 gap-4 p-3 border rounded-md">
                            <div className="space-y-1.5">
                                <Label htmlFor="costo-ingreso">Nuevo Costo por Unidad (ARS)</Label>
                                <Input id="costo-ingreso" type="number" value={costo} onChange={e => setCosto(e.target.value)} />
                            </div>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="remito-ingreso">Nº Remito o Factura (Opcional)</Label>
                        <Input id="remito-ingreso" value={remito} onChange={e => setRemito(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedReten || !cantidad} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Confirmar Ingreso
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
