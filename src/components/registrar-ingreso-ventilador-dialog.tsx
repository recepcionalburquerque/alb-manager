// src/components/registrar-ingreso-ventilador-dialog.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Ventilador, VentiladorIngresoData } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { registerIngresoVentilador } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon, Search } from 'lucide-react';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle } from 'lucide-react';

export const RegistrarIngresoVentiladorDialog = ({ isOpen, onOpenChange, ventiladores }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    ventiladores: Ventilador[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const [ventiladorSearch, setVentiladorSearch] = useState('');
    const [selectedVentilador, setSelectedVentilador] = useState<Ventilador | null>(null);
    const [suggestions, setSuggestions] = useState<Ventilador[]>([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

    const [cantidad, setCantidad] = useState('');
    const [costo, setCosto] = useState('');
    const [marca, setMarca] = useState<'WEG' | 'Genérica' | undefined>();
    const [remito, setRemito] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());

    useEffect(() => {
        if (!ventiladorSearch) {
            setSuggestions([]);
            return;
        }
        const query = ventiladorSearch.toUpperCase().trim();
        const results = ventiladores
            .filter(v => 
                `${v.diametroEje}x${v.diametroExterior}`.toUpperCase().includes(query) || 
                v.marca.toUpperCase().includes(query)
            )
            .slice(0, 10);
        setSuggestions(results);
    }, [ventiladorSearch, ventiladores]);

    const handleVentiladorSelect = (ventilador: Ventilador) => {
        setSelectedVentilador(ventilador);
        setVentiladorSearch(`${ventilador.diametroEje}x${ventilador.diametroExterior} (${ventilador.marca})`);
        setCosto(String(ventilador.costoUnitario));
        setMarca(ventilador.marca);
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setVentiladorSearch('');
        setSelectedVentilador(null);
        setCantidad('');
        setCosto('');
        setMarca(undefined);
        setRemito('');
        setFecha(new Date());
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedVentilador || !cantidad || !fecha) {
            toast({ title: "Datos incompletos", description: "Seleccione un ítem, ingrese la cantidad y la fecha.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());

            const data: VentiladorIngresoData = {
                ventiladorId: selectedVentilador.id,
                cantidad: parseInt(cantidad, 10),
                fecha: finalDate.getTime(),
                costoUnitario: costo ? parseFloat(costo) : undefined,
                marca: marca,
                notas: remito || undefined,
            };
            await registerIngresoVentilador(data, user);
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
                    <DialogTitle>Ingresar Stock de Ventiladores</DialogTitle>
                    <DialogDescription>Añada una nueva entrada de material al inventario.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="ventilador-ingreso-search">Buscar Ventilador</Label>
                         <div className="relative">
                            <Input 
                                id="ventilador-ingreso-search"
                                placeholder="Buscar por medidas (ej: 25x180) o marca..."
                                value={ventiladorSearch}
                                onChange={(e) => {
                                    setVentiladorSearch(e.target.value);
                                    setSelectedVentilador(null);
                                    setIsSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => setIsSuggestionsOpen(true)}
                                autoComplete="off"
                            />
                        </div>
                        {isSuggestionsOpen && suggestions.length > 0 && (
                             <div className="absolute z-10 mt-1 w-[calc(100%-2rem)] bg-card border rounded-md shadow-lg max-h-48 overflow-y-auto">
                                {suggestions.map(v => {
                                    const isLowStock = v.cantidad <= v.stockMinimo;
                                    return (
                                     <div key={v.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onMouseDown={() => handleVentiladorSelect(v)}>
                                         <div className="flex justify-between items-center">
                                            <p className="font-medium">{v.diametroEje}x{v.diametroExterior} ({v.marca})</p>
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
                                                <span className="text-xs text-muted-foreground">Stock: {v.cantidad}</span>
                                            </div>
                                        </div>
                                     </div>
                                    )
                                })}
                             </div>
                        )}
                    </div>
                     {selectedVentilador && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50">
                            <p><span className="font-semibold">Seleccionado:</span> {selectedVentilador.diametroEje}x{selectedVentilador.diametroExterior} ({selectedVentilador.marca})</p>
                            <p><span className="font-semibold">Stock Actual:</span> {selectedVentilador.cantidad} unidades</p>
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
                        <div className="grid grid-cols-2 gap-4 p-3 border rounded-md">
                            <div className="space-y-1.5">
                                <Label htmlFor="costo-ingreso">Nuevo Costo por Unidad</Label>
                                <Input id="costo-ingreso" type="number" value={costo} onChange={e => setCosto(e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="marca-ingreso">Nueva Marca</Label>
                                <Select value={marca} onValueChange={(v) => setMarca(v as any)}>
                                    <SelectTrigger><SelectValue/></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="WEG">WEG</SelectItem>
                                        <SelectItem value="Genérica">Genérica</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="remito-ingreso">Nº Remito o Factura (Opcional)</Label>
                        <Input id="remito-ingreso" value={remito} onChange={e => setRemito(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedVentilador || !cantidad} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Confirmar Ingreso
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
