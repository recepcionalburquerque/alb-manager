// src/app/dashboard/admin/quotations/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
    DollarSign, 
    ClipboardList, 
    Loader2, 
    Search, 
    TrendingUp, 
    MessageSquare,
    Save,
    X,
    ArrowRight
} from "lucide-react";
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { saveQuotation } from '@/lib/firestore';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { OT } from '@/lib/types';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function QuotationsPage() {
    const [pendingOts, setPendingOts] = useState<OT[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const { toast } = useToast();

    // Dialog state
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [isPriceDialogOpen, setIsPriceDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [monto, setMonto] = useState('');
    const [notasInternas, setNotasInternas] = useState('');

    useEffect(() => {
        const q = query(
            collection(db, 'ots'), 
            where('readyForQuotation', '==', true)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => doc.data() as OT);
            // Sort by ID descending (newest first)
            setPendingOts(data.sort((a, b) => b.id.localeCompare(a.id)));
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching quotations:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const filteredOts = useMemo(() => {
        if (!searchQuery) return pendingOts;
        const q = searchQuery.toLowerCase();
        return pendingOts.filter(ot => 
            ot.id.toLowerCase().includes(q) || 
            ot.cliente?.toLowerCase().includes(q)
        );
    }, [pendingOts, searchQuery]);

    const handleOpenPriceDialog = (ot: OT) => {
        setSelectedOt(ot);
        setMonto(ot.montoCotizado?.toString() || '');
        setNotasInternas(ot.observacionesInternas || '');
        setIsPriceDialogOpen(true);
    };

    const handleSavePrice = async () => {
        if (!selectedOt) return;
        
        const priceNum = parseFloat(monto);
        if (isNaN(priceNum) || priceNum <= 0) {
            toast({
                title: "Precio inválido",
                description: "Por favor, ingrese un monto superior a 0.",
                variant: "destructive"
            });
            return;
        }

        setIsSaving(true);
        try {
            await saveQuotation(selectedOt.id, priceNum, notasInternas);
            toast({
                title: "Cotización Registrada",
                description: `Se ha fijado el precio para la OT ${selectedOt.id}.`,
            });
            setIsPriceDialogOpen(false);
            setSelectedOt(null);
        } catch (error) {
            toast({
                title: "Error al guardar",
                description: "No se pudo actualizar la cotización.",
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
                        <DollarSign className="h-8 w-8 text-primary" />
                        Bandeja de Cotizaciones
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Gestión de precios y presupuestos para diagnósticos completados.
                    </p>
                </div>
            </div>

            <Card className="border-none shadow-md overflow-hidden">
                <CardHeader className="bg-primary/[0.02] border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <CardTitle className="text-lg">Pendientes de Precio</CardTitle>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar OT o Cliente..." 
                                className="pl-10 w-full sm:w-[300px] bg-background"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/30">
                                <TableHead className="w-[120px]">OT Nº</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Especificaciones</TableHead>
                                <TableHead>Estado Taller</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-48 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                            <p className="text-sm text-muted-foreground">Cargando pendientes...</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : filteredOts.length > 0 ? (
                                filteredOts.map((ot) => (
                                    <TableRow key={ot.id} className="hover:bg-muted/20 transition-colors">
                                        <TableCell className="font-mono font-bold text-primary">{ot.id}</TableCell>
                                        <TableCell className="font-medium">{ot.cliente}</TableCell>
                                        <TableCell>
                                            <div className="text-xs space-y-0.5">
                                                <p>{ot.type} {ot.power}</p>
                                                <p className="text-muted-foreground">{ot.rpm} RPM / {ot.tension}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn(
                                                "capitalize",
                                                ot.status === 'En Proceso' ? 'border-blue-500 text-blue-600' : 'border-orange-500 text-orange-600'
                                            )}>
                                                {ot.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button asChild variant="outline" size="sm" className="h-9 gap-2">
                                                                <Link href={`/dashboard/admin/bench-terminal?otId=${ot.id}`}>
                                                                    <ClipboardList className="h-4 w-4" />
                                                                    <span className="hidden sm:inline">Diagnóstico</span>
                                                                </Link>
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent><p>Ver informe técnico de banco</p></TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>

                                                <Button size="sm" className="h-9 gap-2 bg-primary hover:bg-primary/90" onClick={() => handleOpenPriceDialog(ot)}>
                                                    <DollarSign className="h-4 w-4" />
                                                    Fijar Precio
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-48 text-center">
                                        <div className="flex flex-col items-center gap-3 opacity-40">
                                            <TrendingUp className="h-12 w-12" />
                                            <p className="text-base font-medium">Bandeja vacía. No hay cotizaciones pendientes.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="bg-muted/10 border-t py-3">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">
                        {filteredOts.length} COTIZACIONES PENDIENTES
                    </p>
                </CardFooter>
            </Card>

            {/* Price Selection Dialog */}
            <Dialog open={isPriceDialogOpen} onOpenChange={setIsPriceDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-primary" />
                            Fijar Precio: OT {selectedOt?.id}
                        </DialogTitle>
                        <DialogDescription>
                            Ingrese el monto final acordado y cualquier nota interna relevante.
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="grid gap-6 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="price-input" className="text-base">Monto de Cotización (AR$)</Label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                                <Input 
                                    id="price-input"
                                    type="number"
                                    placeholder="0.00"
                                    className="pl-8 text-xl font-mono font-bold"
                                    value={monto}
                                    onChange={(e) => setMonto(e.target.value)}
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="notes-input" className="flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                                Observaciones Internas
                            </Label>
                            <Textarea 
                                id="notes-input"
                                placeholder="Notas sobre el presupuesto, descuentos, o detalles comerciales..."
                                className="min-h-[120px] resize-none"
                                value={notasInternas}
                                onChange={(e) => setNotasInternas(e.target.value)}
                            />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsPriceDialogOpen(false)} disabled={isSaving}>
                            Cancelar
                        </Button>
                        <Button className="flex-1 sm:flex-none gap-2" onClick={handleSavePrice} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            Confirmar y Finalizar Bandeja
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
