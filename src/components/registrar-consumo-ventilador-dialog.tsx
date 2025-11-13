// src/components/registrar-consumo-ventilador-dialog.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Ventilador, OT, VentiladorConsumptionData } from '@/lib/types';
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
import { Loader2, Check, Calendar as CalendarIcon } from 'lucide-react';
// La función registerVentiladorConsumption se creará en la Fase 2
// import { registerVentiladorConsumption } from '@/lib/firestore';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};

// Dummy function placeholder for Phase 1
const registerVentiladorConsumption = async (data: any, user: any) => {
  console.log("Fase 2: Registrando consumo de ventilador...", { data, user });
  // Simula una operación de red
  await new Promise(resolve => setTimeout(resolve, 1000));
  // En Fase 2, esta será la verdadera llamada a Firestore.
  // Por ahora, lanzamos un error para indicar que no está implementado.
  throw new Error("La lógica de guardado (registerVentiladorConsumption) aún no ha sido implementada.");
};

export const RegistrarConsumoVentiladorDialog = ({ isOpen, onOpenChange, ventiladores }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    ventiladores: Ventilador[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [ots, setOts] = useState<OT[]>([]);
    const [otSearch, setOtSearch] = useState('');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [selectedVentiladorId, setSelectedVentiladorId] = useState('');
    const [consumoUnidades, setConsumoUnidades] = useState('');
    const [fecha, setFecha] = useState<Date | undefined>(new Date());
    const [notas, setNotas] = useState('');
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const fetchOts = async () => {
                const q = query(collection(db, 'ots'), where('status', '==', 'En Proceso'));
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
    
    const handleOtSelect = (ot: OT) => {
        setSelectedOt(ot);
        setOtSearch(ot.id);
        setIsSuggestionsOpen(false);
    };

    const resetForm = () => {
        setOtSearch('');
        setSelectedOt(null);
        setSelectedVentiladorId('');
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
        if (!selectedOt || !selectedVentiladorId || isNaN(consumoNum) || consumoNum <= 0) {
            toast({ title: "Datos incompletos", description: "Complete todos los campos requeridos.", variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha || new Date();
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

            await registerVentiladorConsumption({
                otInfo: {
                    id: selectedOt.id,
                    cliente: selectedOt.cliente || 'N/A',
                    equipo: `${selectedOt.type} ${selectedOt.power} ${selectedOt.rpm} RPM`,
                },
                ventiladorId: selectedVentiladorId,
                consumoUnidades: consumoNum,
                fecha: finalDate.getTime(),
                notas,
            }, user);
            
            toast({
                title: "Consumo Registrado",
                description: `Se descontaron ${consumoNum} ud. de ventilador.`,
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
    
    const selectedVentilador = useMemo(() => ventiladores.find(v => v.id === selectedVentiladorId), [ventiladores, selectedVentiladorId]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg flex flex-col max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Registrar Consumo de Ventilador</DialogTitle>
                    <DialogDescription>
                        Seleccione la OT, el tipo de ventilador y la cantidad para registrar el consumo.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 overflow-y-auto px-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="ot-consumo-ventilador">Orden de Trabajo</Label>
                        <div className="relative">
                            <Input 
                                id="ot-consumo-ventilador" 
                                value={otSearch} 
                                onChange={(e) => { 
                                    setOtSearch(e.target.value); 
                                    setSelectedOt(null);
                                    setIsSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => setIsSuggestionsOpen(true)}
                                placeholder="Buscar OT en proceso..."
                                autoComplete="off"
                            />
                             {isSuggestionsOpen && otFiltered.length > 0 && (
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
                            <p><span className="font-semibold">Equipo:</span> {selectedOt.type} ${'$'}{selectedOt.power} ${'$'}{selectedOt.rpm} RPM</p>
                             <div className="flex items-center gap-2"><span className="font-semibold">Estado:</span> <Badge className={cn(getStatusColor(selectedOt.status))}>{selectedOt.status}</Badge></div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="ventilador-select">Tipo de Ventilador</Label>
                        <Select value={selectedVentiladorId} onValueChange={setSelectedVentiladorId}>
                            <SelectTrigger id="ventilador-select">
                                <SelectValue placeholder="Seleccione un ventilador..." />
                            </SelectTrigger>
                            <SelectContent>
                                {ventiladores.map(ventilador => (
                                    <SelectItem key={ventilador.id} value={ventilador.id}>
                                        {ventilador.diametroEje}x{ventilador.diametroExterior} ({ventilador.marca}) - Stock: {ventilador.cantidad} ud.
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    
                    <div className="space-y-1.5">
                        <Label htmlFor="consumo-unidades">Consumo (unidades)</Label>
                        <Input id="consumo-unidades" type="number" placeholder="Ej: 1" value={consumoUnidades} onChange={(e) => setConsumoUnidades(e.target.value)} />
                         {selectedVentilador && <p className="text-xs text-muted-foreground pt-1">Stock disponible: {selectedVentilador.cantidad} ud.</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="fecha-consumo">Fecha</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fecha && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {fecha ? format(fecha, "dd 'de' LLLL, yyyy", { locale: es }) : <span>Seleccione fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar locale={es} mode="single" selected={fecha} onSelect={setFecha} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="notas-consumo">Notas (Opcional)</Label>
                        <Textarea id="notas-consumo" placeholder="Ej: Cambio por rotura de aspas." value={notas} onChange={(e) => setNotas(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedOt || !selectedVentiladorId || !consumoUnidades} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Consumo
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
