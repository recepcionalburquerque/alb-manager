// src/components/registrar-consumo-complemento-dialog.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Complemento, OT, ComplementoConsumptionData } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon, Search, AlertTriangle } from 'lucide-react';
import { registerComplementoConsumption } from '@/lib/firestore';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};

export const RegistrarConsumoComplementoDialog = ({ isOpen, onOpenChange, complementos }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    complementos: Complemento[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [ots, setOts] = useState<OT[]>([]);
    const [otSearch, setOtSearch] = useState('');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [isOtSuggestionsOpen, setIsOtSuggestionsOpen] = useState(false);

    const [itemSearch, setItemSearch] = useState('');
    const [selectedComplemento, setSelectedComplemento] = useState<Complemento | null>(null);
    const [itemSuggestions, setItemSuggestions] = useState<Complemento[]>([]);
    const [isItemSuggestionsOpen, setIsItemSuggestionsOpen] = useState(false);

    const [consumoUnidades, setConsumoUnidades] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    const [notas, setNotas] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const fetchOts = async () => {
                const q = query(collection(db, 'ots'), where('status', 'in', ['En Proceso', 'Finalizado']));
                const snapshot = await getDocs(q);
                setOts(snapshot.docs.map(doc => doc.data() as OT));
            };
            fetchOts();
        }
    }, [isOpen]);

    const otFiltered = useMemo(() => {
        if (!otSearch) return [];
        return ots.filter(ot => ot.id.toLowerCase().includes(otSearch.toLowerCase()));
    }, [otSearch, ots]);

    useEffect(() => {
        if (!itemSearch) {
            setItemSuggestions([]);
            return;
        }
        const query = itemSearch.toLowerCase().trim();
        const results = complementos
            .filter(r => r.nombre.toLowerCase().includes(query) || (r.categoria && r.categoria.toLowerCase().includes(query)))
            .slice(0, 10);
        setItemSuggestions(results);
    }, [itemSearch, complementos]);

    const handleOtSelect = (ot: OT) => {
        setSelectedOt(ot);
        setOtSearch(ot.id);
        setIsOtSuggestionsOpen(false);
    };

    const handleItemSelect = (complemento: Complemento) => {
        setSelectedComplemento(complemento);
        setItemSearch(complemento.nombre);
        setIsItemSuggestionsOpen(false);
    };

    const resetForm = () => {
        setOtSearch('');
        setSelectedOt(null);
        setItemSearch('');
        setSelectedComplemento(null);
        setConsumoUnidades('');
        setFecha(new Date());
        setNotas('');
    };

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        const consumoNum = parseInt(consumoUnidades, 10);
        if (!selectedOt || !selectedComplemento || isNaN(consumoNum) || consumoNum <= 0) {
            toast({ title: "Datos incompletos", description: "Complete todos los campos requeridos.", variant: "destructive" });
            return;
        }

        if (consumoNum > selectedComplemento.cantidad) {
            toast({ title: "Stock insuficiente", description: `Solo hay ${selectedComplemento.cantidad} unidades disponibles.`, variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha || new Date();
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            finalDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());

            await registerComplementoConsumption({
                otInfo: {
                    id: selectedOt.id,
                    cliente: selectedOt.cliente || 'N/A',
                    equipo: `${selectedOt.type} ${selectedOt.power} ${selectedOt.rpm} RPM`,
                },
                complementoId: selectedComplemento.id,
                consumoUnidades: consumoNum,
                fecha: finalDate.getTime(),
                notas,
            }, user);
            
            toast({
                title: "Consumo Registrado",
                description: `Se descontaron ${consumoNum} ud. de ${selectedComplemento.nombre}.`,
            });
            resetForm();
            onOpenChange(false);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            toast({ title: "Error al registrar", description: errorMessage, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg flex flex-col max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Registrar Consumo de Complemento</DialogTitle>
                    <DialogDescription>
                        Seleccione la OT, el artículo y la cantidad para registrar el consumo.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 overflow-y-auto px-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="ot-consumo-complemento">Orden de Trabajo</Label>
                        <div className="relative">
                            <Input 
                                id="ot-consumo-complemento" 
                                value={otSearch} 
                                onChange={(e) => { 
                                    setOtSearch(e.target.value); 
                                    setSelectedOt(null);
                                    setIsOtSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsOtSuggestionsOpen(false), 150)}
                                onFocus={() => setIsOtSuggestionsOpen(true)}
                                placeholder="Buscar OT en proceso..."
                                autoComplete="off"
                            />
                             {isOtSuggestionsOpen && otFiltered.length > 0 && (
                                <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg max-h-40 overflow-y-auto">
                                    {otFiltered.map(ot => (
                                        <div key={ot.id} className="p-2 hover:bg-muted cursor-pointer" onMouseDown={() => handleOtSelect(ot)}>
                                            {ot.id} - {ot.cliente}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {selectedOt && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50 space-y-1">
                            <p><span className="font-semibold">Cliente:</span> {selectedOt.cliente}</p>
                            <p><span className="font-semibold">Equipo:</span> {selectedOt.type} {selectedOt.power} {selectedOt.rpm} RPM</p>
                             <div className="flex items-center gap-2"><span className="font-semibold">Estado:</span> <Badge className={cn(getStatusColor(selectedOt.status))}>{selectedOt.status}</Badge></div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="complemento-consumo-search">Buscar Artículo</Label>
                         <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                id="complemento-consumo-search"
                                placeholder="Buscar por nombre o categoría..."
                                value={itemSearch}
                                onChange={(e) => {
                                    setItemSearch(e.target.value);
                                    setSelectedComplemento(null);
                                    setIsItemSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsItemSuggestionsOpen(false), 150)}
                                onFocus={() => setIsItemSuggestionsOpen(true)}
                                autoComplete="off"
                                className="pl-10"
                            />
                        </div>
                        {isItemSuggestionsOpen && itemSuggestions.length > 0 && (
                             <div className="absolute z-10 mt-1 w-full bg-card border rounded-md shadow-lg max-h-48 overflow-y-auto">
                                {itemSuggestions.map(r => (
                                     <div key={r.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onMouseDown={() => handleItemSelect(r)}>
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

                    {selectedComplemento && (
                        <div className="p-3 rounded-md border bg-muted/50 text-sm animate-in fade-in-50">
                            <p><span className="font-semibold">Seleccionado:</span> {selectedComplemento.nombre}</p>
                            <p><span className="font-semibold">Stock Actual:</span> {selectedComplemento.cantidad} unidades</p>
                        </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="consumo-unidades">Consumo (unidades)</Label>
                            <Input id="consumo-unidades" type="number" placeholder="Ej: 1" value={consumoUnidades} onChange={(e) => setConsumoUnidades(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fecha-consumo">Fecha</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fecha && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {fecha ? format(fecha, "dd/MM/yyyy") : <span>Seleccione fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar locale={es} mode="single" selected={fecha} onSelect={setFecha} initialFocus />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="notas-consumo">Notas (Opcional)</Label>
                        <Textarea id="notas-consumo" placeholder="Ej: Uso en montaje de tapas." value={notas} onChange={(e) => setNotas(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedOt || !selectedComplemento || !consumoUnidades} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Consumo
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
