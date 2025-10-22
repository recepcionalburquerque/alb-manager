// src/components/registrar-consumo-terminal-dialog.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Terminal, OT } from '@/lib/types';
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
import { registerTerminalConsumption } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { Loader2, Check, Calendar as CalendarIcon, Search } from 'lucide-react';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};

const getMedidasDisplay = (item: Terminal) => {
    switch (item.tipo) {
        case 'Ojal':
            return `${item.seccion} - Ø${item.diametroOjal}`;
        case 'Pala':
            return `${item.subtipo} ${item.ancho}mm`;
        case 'Tubo de Empalme':
            return `P/ Cable ${item.seccion}`;
        default:
            return 'N/A';
    }
}

export const RegistrarConsumoTerminalDialog = ({ isOpen, onOpenChange, terminales }: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    terminales: Terminal[] 
}) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [ots, setOts] = useState<OT[]>([]);
    const [otSearch, setOtSearch] = useState('');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [selectedTerminalId, setSelectedTerminalId] = useState('');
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
        setSelectedTerminalId('');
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
        if (!selectedOt || !selectedTerminalId || isNaN(consumoNum) || consumoNum <= 0) {
            toast({ title: "Datos incompletos", description: "Complete todos los campos requeridos.", variant: "destructive" });
            return;
        }

        setIsSaving(true);
        try {
            const finalDate = new Date();
            const selectedDate = fecha || new Date();
            finalDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

            await registerTerminalConsumption({
                otInfo: {
                    id: selectedOt.id,
                    cliente: selectedOt.cliente || 'N/A',
                    equipo: `${selectedOt.type} ${selectedOt.power} ${selectedOt.rpm} RPM`,
                },
                terminalId: selectedTerminalId,
                consumoUnidades: consumoNum,
                fecha: finalDate.getTime(),
                notas,
            }, user);
            
            toast({
                title: "Consumo Registrado",
                description: `Se descontaron ${consumoNum} ud. de terminal.`,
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
    
    const selectedTerminal = useMemo(() => terminales.find(e => e.id === selectedTerminalId), [terminales, selectedTerminalId]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg flex flex-col max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Registrar Consumo de Terminal</DialogTitle>
                    <DialogDescription>
                        Seleccione la OT, el tipo de terminal y la cantidad de unidades consumidas.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 overflow-y-auto px-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="ot-consumo">Orden de Trabajo</Label>
                        <div className="relative">
                            <Input 
                                id="ot-consumo" 
                                value={otSearch} 
                                onChange={(e) => { 
                                    setOtSearch(e.target.value); 
                                    setSelectedOt(null);
                                    setIsSuggestionsOpen(true);
                                }}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => setIsSuggestionsOpen(true)}
                                placeholder="Buscar OT..."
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
                            <p><span className="font-semibold">Equipo:</span> {selectedOt.type} {selectedOt.power} {selectedOt.rpm} RPM</p>
                             <div className="flex items-center gap-2"><span className="font-semibold">Estado:</span> <Badge className={cn(getStatusColor(selectedOt.status))}>{selectedOt.status}</Badge></div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="terminal-select">Tipo de Terminal</Label>
                        <Select value={selectedTerminalId} onValueChange={setSelectedTerminalId}>
                            <SelectTrigger id="terminal-select">
                                <SelectValue placeholder="Seleccione un terminal..." />
                            </SelectTrigger>
                            <SelectContent>
                                {terminales.map(terminal => (
                                    <SelectItem key={terminal.id} value={terminal.id}>
                                        {getMedidasDisplay(terminal)} - Stock: {terminal.cantidad} ud.
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    
                    <div className="space-y-1.5">
                        <Label htmlFor="consumo-unidades">Consumo (unidades)</Label>
                        <Input id="consumo-unidades" type="number" placeholder="Ej: 5" value={consumoUnidades} onChange={(e) => setConsumoUnidades(e.target.value)} />
                         {selectedTerminal && <p className="text-xs text-muted-foreground pt-1">Stock disponible: {selectedTerminal.cantidad} ud.</p>}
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
                        <Textarea id="notas-consumo" placeholder="Ej: Consumo para conexiones de bornera." value={notas} onChange={(e) => setNotas(e.target.value)} />
                    </div>
                </div>
                <div className="pt-4 mt-auto">
                    <Button onClick={handleSubmit} disabled={isSaving || !selectedOt || !selectedTerminalId || !consumoUnidades} className="w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Guardar Consumo
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}