// src/components/registrar-consumo-vario-dialog.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { ArticuloVario, ArticuloVarioConsumptionData } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { registerVarioConsumption, onUserMetadataChange } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { userDatabase } from '@/lib/mock-data';
import { Loader2, Check, Calendar as CalendarIcon, Search, AlertTriangle, User } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useMemo } from 'react';

export const RegistrarConsumoVarioDialog = ({ isOpen, onOpenChange, articulos }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    articulos: ArticuloVario[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});

    const [search, setSearch] = useState('');
    const [selectedArticulo, setSelectedArticulo] = useState<ArticuloVario | null>(null);
    const [suggestions, setSuggestions] = useState<ArticuloVario[]>([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

    const [cantidad, setCantidad] = useState('');
    const [notas, setNotas] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    const [selectedOperarioId, setSelectedOperarioId] = useState<string>('');

    useEffect(() => {
        const unsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });
        return () => unsub();
    }, []);

    const operarios = useMemo(() => {
        return userDatabase.users.filter(u => {
            const isVisible = userMetadata[u.id]?.visibleEnTotem ?? u.visibleEnTotem ?? false;
            return u.role === 'Operario' && isVisible;
        });
    }, [userMetadata]);

    useEffect(() => {
        if (!search) {
            setSuggestions([]);
            return;
        }
        const query = search.toLowerCase().trim();
        const results = articulos
            .filter(r => r.nombre.toLowerCase().includes(query) || (r.categoria && r.categoria.toLowerCase().includes(query)))
            .slice(0, 10);
        setSuggestions(results);
    }, [search, articulos]);

    const handleSelect = (articulo: ArticuloVario) => {
        setSelectedArticulo(articulo);
        setSearch(articulo.nombre);
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setSearch('');
        setSelectedArticulo(null);
        setCantidad('');
        setNotas('');
        setFecha(new Date());
        setSelectedOperarioId('');
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (!selectedArticulo || !cantidad || !fecha || !selectedOperarioId) {
            toast({ title: "Datos incompletos", description: "Seleccione un ítem, el operario e ingrese la cantidad.", variant: "destructive" });
            return;
        }
        
        const cantNum = parseInt(cantidad, 10);
        if (cantNum > selectedArticulo.cantidad) {
            toast({ title: "Stock insuficiente", description: `Solo hay ${selectedArticulo.cantidad} unidades disponibles.`, variant: "destructive" });
            return;
        }

        const operario = operarios.find(o => o.id === selectedOperarioId);
        if (!operario) return;

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha;
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());

            const data: ArticuloVarioConsumptionData = {
                articuloVarioId: selectedArticulo.id,
                consumoUnidades: cantNum,
                fecha: finalDate.getTime(),
                notas: notas || undefined,
                operarioInfo: {
                    id: operario.id,
                    name: operario.name
                }
            };
            await registerVarioConsumption(data, user);
            toast({ title: "Consumo Registrado", description: "El stock ha sido actualizado correctamente."});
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
                    <DialogTitle>Registrar Consumo (Varios)</DialogTitle>
                    <DialogDescription>Registre el retiro de materiales para uso general.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="articulo-consumo-search">Buscar Artículo</Label>
                         <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                id="articulo-consumo-search"
                                placeholder="Buscar por nombre o categoría..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setSelectedArticulo(null);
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
                                {suggestions.map(r => (
                                     <div key={r.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onMouseDown={() => handleSelect(r)}>
                                         <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-medium">{r.nombre}</p>
                                                <p className="text-xs text-muted-foreground">{r.categoria || 'Sin categoría'}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {r.cantidad <= r.stockMinimo && <AlertTriangle className="h-4 w-4 text-destructive" />}
                                                <span className="text-xs text-muted-foreground">Stock: {r.cantidad}</span>
                                            </div>
                                        </div>
                                     </div>
                                ))}
                             </div>
                        )}
                    </div>
                     {selectedArticulo && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50">
                            <p><span className="font-semibold">Seleccionado:</span> {selectedArticulo.nombre}</p>
                            <p><span className="font-semibold">Stock Actual:</span> {selectedArticulo.cantidad} unidades</p>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cantidad-consumo">Cantidad a Retirar</Label>
                            <Input id="cantidad-consumo" type="number" value={cantidad} onChange={e => setCantidad(e.target.value)} placeholder="Ej: 2" />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fecha-consumo">Fecha de Consumo</Label>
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
                        <Label>Operario que consume</Label>
                        <Select value={selectedOperarioId} onValueChange={setSelectedOperarioId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccione un operario..." />
                            </SelectTrigger>
                            <SelectContent>
                                {operarios.map(o => (
                                    <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="notas-consumo">Notas o Destino (Opcional)</Label>
                        <Input id="notas-consumo" value={notas} onChange={e => setNotas(e.target.value)} placeholder="Ej: EPP para taller, Mantenimiento..." />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedArticulo || !cantidad} className="w-full" variant="destructive">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Registrar Salida
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
