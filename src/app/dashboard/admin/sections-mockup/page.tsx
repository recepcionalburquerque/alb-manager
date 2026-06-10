
// src/app/dashboard/admin/sections-mockup/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Zap,
    Calculator,
    Scale,
    Layers,
    AlertTriangle,
    CheckCircle2,
    RotateCcw,
    PlusCircle,
    ClipboardCopy,
    Trash2,
    Info,
    ArrowRight,
    Loader2,
    Trophy,
    Check,
    ChevronDown,
    PackageCheck,
    AlertCircle,
    X
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import type { Alambre } from '@/lib/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// --- Constantes de Ingeniería ---
const TOLERANCE_MARGIN = 0.02; // 2%
const DISPERSION_LIMIT = 0.10; // Max 0.10mm entre el más chico y el más grande
const NEGLIGIBLE_ERROR_DIFF = 0.0001; // Diferencia de error para priorizar simplicidad
const PI = Math.PI;

interface WireItem {
    id: string;
    diameter: string;
    count: string;
}

interface Suggestion {
    id: string;
    wires: { diameter: number, count: number }[];
    totalArea: number;
    error: number;
    wireCount: number;
    distinctCount: number;
    stockStatus: 'available' | 'incomplete' | 'unavailable';
    missingKg: number;
}

export default function SectionsMockupPage() {
    // --- State: Datos del Almacén ---
    const [availableAlambres, setAvailableAlambres] = useState<Alambre[]>([]);
    const [isStockLoading, setIsStockLoading] = useState(true);

    // --- State: Datos Originales ---
    const [originalWires, setOriginalWires] = useState<WireItem[]>([
        { id: crypto.randomUUID(), diameter: '', count: '1' }
    ]);
    const [totalWeight, setTotalWeight] = useState<string>('');

    // --- State: Propuesta Activa (Manual o Seleccionada) ---
    const [proposedWires, setProposedWires] = useState<WireItem[]>([
        { id: crypto.randomUUID(), diameter: '', count: '1' }
    ]);
    const [isProposedManual, setIsProposedManual] = useState(true);

    // --- Carga de Stock ---
    useEffect(() => {
        const unsub = onSnapshot(collection(db, 'almacen_alambres'), (snap) => {
            setAvailableAlambres(snap.docs.map(d => d.data() as Alambre));
            setIsStockLoading(false);
        });
        return () => unsub();
    }, []);

    // --- Lógica de Cálculo ---
    const calculateArea = (d: number) => (PI * Math.pow(d, 2)) / 4;
    const parseDecimal = (val: string) => {
        if (!val) return 0;
        return parseFloat(val.replace(',', '.')) || 0;
    };

    const originalMetrics = useMemo(() => {
        let totalArea = 0;
        let hasValidData = false;
        let totalCount = 0;

        originalWires.forEach(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count) || 0;
            if (d > 0 && q > 0) {
                totalArea += calculateArea(d) * q;
                totalCount += q;
                hasValidData = true;
            }
        });

        return hasValidData ? {
            totalArea,
            totalCount,
            weight: parseDecimal(totalWeight),
            wires: originalWires.filter(w => parseDecimal(w.diameter) > 0 && (parseInt(w.count) || 0) >= 0)
        } : null;
    }, [originalWires, totalWeight]);

    // --- Verificación de Alambre Original Disponible ---
    const originalAvailable = useMemo(() => {
        if (!originalMetrics || originalMetrics.wires.length === 0 || availableAlambres.length === 0) return null;

        let allAvailable = true;
        originalMetrics.wires.forEach(w => {
            const d = parseDecimal(w.diameter);
            const q = parseInt(w.count) || 0;
            const wireArea = calculateArea(d) * q;
            const weightRequired = (wireArea / originalMetrics.totalArea) * originalMetrics.weight;

            const stockItem = availableAlambres.find(a => a.diametro === d && a.calidad === 'APR');
            const isAvailable = !!stockItem && stockItem.cantidad >= weightRequired;

            if (!isAvailable) allAvailable = false;
        });

        return allAvailable ? true : false;
    }, [originalMetrics, availableAlambres]);

    // --- Motor de Sugerencias Avanzado con Stock ---
    const suggestions = useMemo(() => {
        if (!originalMetrics || isStockLoading || availableAlambres.length === 0) return { recommended: [], simple: [], precision: [] };

        const targetArea = originalMetrics.totalArea;
        const maxWires = originalMetrics.totalCount * 2;
        const stockDiameters = Array.from(new Set(availableAlambres.filter(a => a.calidad === 'APR').map(a => a.diametro))).sort((a, b) => a - b);

        const avgOriginalD = Math.sqrt((4 * targetArea) / (PI * originalMetrics.totalCount));
        const results = new Map<string, Suggestion>();

        const addResult = (wires: { diameter: number, count: number }[]) => {
            const sorted = [...wires].sort((a, b) => a.diameter - b.diameter);
            const key = sorted.map(w => `${w.diameter}:${w.count}`).join('|');

            // Filtro Identidad
            const isOriginal = originalMetrics.wires.every(ow => {
                const od = parseDecimal(ow.diameter);
                const oc = parseInt(ow.count) || 0;
                return sorted.some(sw => sw.diameter === od && sw.count === oc);
            }) && originalMetrics.wires.length === sorted.length;

            if (isOriginal) return;

            let totalArea = 0;
            let totalCount = 0;
            sorted.forEach(w => {
                totalArea += calculateArea(w.diameter) * w.count;
                totalCount += w.count;
            });

            const error = (totalArea / targetArea) - 1;
            if (Math.abs(error) <= TOLERANCE_MARGIN) {
                // Cálculo de Stock
                let stockStatus: Suggestion['stockStatus'] = 'available';
                let maxMissing = 0;

                sorted.forEach(w => {
                    const weightRequired = (calculateArea(w.diameter) * w.count / totalArea) * originalMetrics.weight;
                    const stockItem = availableAlambres.find(a => a.diametro === w.diameter && a.calidad === 'APR');

                    if (!stockItem || stockItem.cantidad <= 0) {
                        stockStatus = 'unavailable';
                    } else if (stockItem.cantidad < weightRequired && stockStatus !== 'unavailable') {
                        stockStatus = 'incomplete';
                        maxMissing = Math.max(maxMissing, weightRequired - stockItem.cantidad);
                    }
                });

                results.set(key, {
                    id: key,
                    wires: sorted,
                    totalArea,
                    error: error * 100,
                    wireCount: totalCount,
                    distinctCount: sorted.length,
                    stockStatus,
                    missingKg: maxMissing
                });
            }
        };

        // Algoritmo de Ventana para 1, 2 y 3 medidas
        for (let i = 0; i < stockDiameters.length; i++) {
            const d1 = stockDiameters[i];
            if (Math.abs(d1 - avgOriginalD) > 0.30) continue;

            const windowMax = d1 + DISPERSION_LIMIT;
            const validNeighbors = stockDiameters.filter(d => d >= d1 && d <= windowMax);

            for (let n1 = 1; n1 <= maxWires; n1++) {
                addResult([{ diameter: d1, count: n1 }]);
                if (validNeighbors.length > 1) {
                    for (let j = 1; j < validNeighbors.length; j++) {
                        const d2 = validNeighbors[j];
                        for (let n2 = 1; (n1 + n2) <= maxWires; n2++) {
                            addResult([{ diameter: d1, count: n1 }, { diameter: d2, count: n2 }]);
                            if (validNeighbors.length > 2) {
                                for (let k = j + 1; k < validNeighbors.length; k++) {
                                    const d3 = validNeighbors[k];
                                    for (let n3 = 1; (n1 + n2 + n3) <= maxWires; n3++) {
                                        addResult([{ diameter: d1, count: n1 }, { diameter: d2, count: n2 }, { diameter: d3, count: n3 }]);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        const sorted = Array.from(results.values()).sort((a, b) => {
            const errA = Math.abs(a.error);
            const errB = Math.abs(b.error);
            if (Math.abs(errA - errB) < NEGLIGIBLE_ERROR_DIFF * 100) {
                return a.wireCount - b.wireCount;
            }
            return errA - errB;
        });

        return {
            recommended: sorted.slice(0, 10),
            simple: sorted.filter(s => s.distinctCount <= 2).slice(0, 10),
            precision: sorted.sort((a, b) => Math.abs(a.error) - Math.abs(b.error)).slice(0, 10)
        };

    }, [originalMetrics, availableAlambres, isStockLoading]);

    const proposalMetrics = useMemo(() => {
        if (!originalMetrics) return null;

        let totalProposedArea = 0;
        proposedWires.forEach(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count) || 0;
            if (d > 0 && q > 0) {
                totalProposedArea += calculateArea(d) * q;
            }
        });

        if (totalProposedArea === 0) return null;

        const error = (totalProposedArea / originalMetrics.totalArea) - 1;
        const isWithinTolerance = Math.abs(error) <= TOLERANCE_MARGIN;

        const weightValue = originalMetrics.weight;
        const spools = proposedWires.map(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count) || 0;
            if (d <= 0 || q <= 0) return null;

            const areaContribution = calculateArea(d) * q;
            const ratio = areaContribution / totalProposedArea;
            const itemTotalWeight = weightValue > 0 ? weightValue * ratio : 0;
            const weightPerSpool = itemTotalWeight / q;

            // Stock Check por Item
            const stockItem = availableAlambres.find(a => a.diametro === d && a.calidad === 'APR');
            let status: 'ok' | 'short' | 'none' = 'none';
            let missing = 0;

            if (stockItem && stockItem.cantidad > 0) {
                if (stockItem.cantidad >= itemTotalWeight) {
                    status = 'ok';
                } else {
                    status = 'short';
                    missing = itemTotalWeight - stockItem.cantidad;
                }
            }

            return {
                id: wire.id,
                diameter: d,
                count: q,
                totalWeight: itemTotalWeight,
                weightPerSpool,
                stockStatus: status,
                missingKg: missing,
                section: areaContribution
            };
        }).filter(Boolean);

        return {
            totalArea: totalProposedArea,
            error: error * 100,
            isWithinTolerance,
            spools: spools as any[]
        };
    }, [originalMetrics, proposedWires, availableAlambres]);

    // --- Handlers ---
    const handleApplySuggestion = (s: Suggestion) => {
        setProposedWires(s.wires.map(w => ({
            id: crypto.randomUUID(),
            diameter: w.diameter.toFixed(2),
            count: w.count.toString()
        })));
        setIsProposedManual(false);
    };

    const handleApplyOriginal = () => {
        if (!originalMetrics) return;
        setProposedWires(originalWires.map(w => ({ ...w, id: crypto.randomUUID() })));
        setIsProposedManual(false);
    };

    const handleAddRow = (type: 'original' | 'proposed') => {
        const newItem = { id: crypto.randomUUID(), diameter: '', count: '1' };
        if (type === 'original') setOriginalWires([...originalWires, newItem]);
        else {
            setProposedWires([...proposedWires, newItem]);
            setIsProposedManual(true);
        }
    };

    const handleRemoveRow = (type: 'original' | 'proposed', id: string) => {
        const list = type === 'original' ? originalWires : proposedWires;
        if (list.length > 1) {
            const newList = list.filter(w => w.id !== id);
            if (type === 'original') setOriginalWires(newList);
            else {
                setProposedWires(newList);
                setIsProposedManual(true);
            }
        }
    };

    const updateRow = (type: 'original' | 'proposed', id: string, updates: Partial<WireItem>) => {
        const list = type === 'original' ? originalWires : proposedWires;
        const newList = list.map(w => w.id === id ? { ...w, ...updates } : w);
        if (type === 'original') setOriginalWires(newList);
        else {
            setProposedWires(newList);
            setIsProposedManual(true);
        }
    };

    return (
        <TooltipProvider>
            <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                            <Calculator className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-headline font-black uppercase tracking-tight">Calculadora de Secciones</h1>
                            <p className="text-muted-foreground font-medium">Motor de Inteligencia de Bobinado</p>
                        </div>
                    </div>
                    <Button variant="outline" onClick={() => window.location.reload()} className="rounded-xl h-12 bg-white">
                        <RotateCcw className="mr-2 h-4 w-4" /> Reiniciar
                    </Button>
                </div>

                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

                    {/* 1. ENTRADA: BOBINADO ORIGINAL */}
                    <div className="lg:col-span-5 space-y-6">
                        <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                            <CardHeader className="bg-primary text-primary-foreground pb-8">
                                <div className="flex justify-between items-center">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Layers className="h-5 w-5" /> Bobinado Original
                                    </CardTitle>
                                    <Button size="sm" variant="secondary" onClick={() => handleAddRow('original')} className="h-8 rounded-lg">
                                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6 -mt-6 bg-background rounded-t-[2rem] space-y-4">
                                {originalWires.map((row, index) => {
                                    const d = parseDecimal(row.diameter);
                                    const q = parseInt(row.count) || 0;
                                    const indArea = d > 0 ? calculateArea(d) : 0;
                                    const subtotalArea = indArea * q;

                                    return (
                                        <div key={row.id} className="grid grid-cols-12 gap-2 items-end w-full sm:flex sm:items-end sm:gap-3 animate-in slide-in-from-left-2 duration-200">
                                            <div className="col-span-4 sm:flex-1 space-y-1.5">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Ø mm</Label>}
                                                <Input
                                                    placeholder="Ø mm"
                                                    className="h-12 text-base sm:text-lg font-mono font-bold text-center border-2 bg-muted/10 rounded-xl"
                                                    value={row.diameter}
                                                    onChange={(e) => updateRow('original', row.id, { diameter: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-3 sm:w-20 space-y-1.5">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Cant.</Label>}
                                                <Input
                                                    type="number"
                                                    className="h-12 text-base sm:text-lg font-mono font-bold text-center border-2 bg-muted/10 rounded-xl"
                                                    value={row.count}
                                                    onChange={(e) => updateRow('original', row.id, { count: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-3 sm:w-24 space-y-1.5 text-right">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Sección</Label>}
                                                <div className="h-12 flex flex-col justify-center px-1 sm:px-2 bg-muted/5 rounded-xl border-2 border-dashed border-muted/50 overflow-hidden">
                                                    <span className="text-[8px] sm:text-[9px] font-mono font-bold text-muted-foreground leading-none">{indArea.toFixed(4)}</span>
                                                    <span className="text-[10px] sm:text-xs font-mono font-black text-primary leading-none mt-1">{subtotalArea.toFixed(4)}</span>
                                                </div>
                                            </div>
                                            <div className="col-span-2 sm:w-12 h-12 flex items-center justify-center">
                                                <Button type="button" variant="ghost" size="icon" className="h-12 w-full text-destructive hover:bg-destructive/10 rounded-xl" onClick={() => handleRemoveRow('original', row.id)} disabled={originalWires.length === 1}>
                                                    <Trash2 className="h-5 w-5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                                <Separator className="my-4" />
                                <div className="grid gap-4">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-black uppercase opacity-70 px-1">Peso Total del Cobre (kg)</Label>
                                        <Input placeholder="Ingrese peso total" className="h-14 text-2xl font-mono font-black text-center border-2 border-primary/20 bg-primary/5 rounded-2xl" value={totalWeight} onChange={(e) => setTotalWeight(e.target.value)} />
                                    </div>
                                    {originalMetrics && (
                                        <div className="p-4 rounded-2xl bg-muted/30 border-2 border-dashed flex justify-between items-center">
                                            <span className="text-xs font-black text-muted-foreground uppercase">Sección Total</span>
                                            <span className="text-xl font-mono font-black text-primary">{originalMetrics.totalArea.toFixed(4)} mm²</span>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* 2. HOJA DE FRACCIONAMIENTO (DEBAJO DE ORIGINAL PARA MÓVIL) */}
                        {proposalMetrics?.spools && proposalMetrics.spools.length > 0 && (
                            <Card className="border-none shadow-xl rounded-3xl overflow-hidden animate-in zoom-in-95 duration-300">
                                <CardHeader className="bg-emerald-600 text-white py-4">
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <Scale className="h-5 w-5" /> Hoja de Fraccionamiento
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-muted/30">
                                                    <TableHead className="text-[9px] font-black uppercase h-10 px-4">Ø mm</TableHead>
                                                    <TableHead className="text-[9px] font-black uppercase h-10 text-center">Hilos</TableHead>
                                                    <TableHead className="text-[9px] font-black uppercase h-10 text-right">P/ Carrete</TableHead>
                                                    <TableHead className="text-[9px] font-black uppercase h-10 text-right bg-emerald-50 text-emerald-700">Total Medida</TableHead>
                                                    <TableHead className="text-[9px] font-black uppercase h-10 text-center">Stock</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {proposalMetrics.spools.map((spool: any, idx: number) => (
                                                    <TableRow key={idx} className="border-b last:border-0 hover:bg-muted/20">
                                                        <TableCell className="font-mono font-bold px-4 py-3">Ø {spool.diameter.toFixed(2)}</TableCell>
                                                        <TableCell className="text-center font-bold">{spool.count}</TableCell>
                                                        <TableCell className="text-right font-mono text-xs">{spool.weightPerSpool.toFixed(3)} kg</TableCell>
                                                        <TableCell className="text-right font-mono font-black text-emerald-600 bg-emerald-50/20 px-4">
                                                            {spool.totalWeight.toFixed(3)} kg
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="flex justify-center">
                                                                        {spool.stockStatus === 'ok' ? (
                                                                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                                                        ) : spool.stockStatus === 'short' ? (
                                                                            <div className="flex items-center gap-1 text-yellow-600 font-bold text-[10px]">
                                                                                <AlertCircle className="h-4 w-4" />
                                                                                <span>-{spool.missingKg.toFixed(1)}kg</span>
                                                                            </div>
                                                                        ) : (
                                                                            <X className="h-5 w-5 text-red-600" />
                                                                        )}
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p className="text-xs uppercase font-bold">
                                                                        {spool.stockStatus === 'ok' ? 'Stock Suficiente' : spool.stockStatus === 'short' ? `Faltan ${spool.missingKg.toFixed(2)}kg` : 'Sin stock en sistema'}
                                                                    </p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                            <TableFooter>
                                                <TableRow className="bg-muted/50 font-black">
                                                    <TableCell colSpan={3} className="text-right text-[10px] uppercase">Totales Verificados:</TableCell>
                                                    <TableCell className="text-right font-mono text-emerald-700">{originalMetrics?.weight.toFixed(3)} kg</TableCell>
                                                    <TableCell className="text-center">
                                                        {proposalMetrics.spools.every(s => s.stockStatus === 'ok') ? <Check className="h-4 w-4 mx-auto text-emerald-600" /> : <AlertTriangle className="h-4 w-4 mx-auto text-yellow-600" />}
                                                    </TableCell>
                                                </TableRow>
                                            </TableFooter>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* COLUMNA DERECHA: SUGERENCIAS Y AJUSTE MANUAL */}
                    <div className="lg:col-span-7 space-y-6">

                        {/* 3. SUGERENCIAS INTELIGENTES */}
                        <div className="space-y-4">
                            {/* BANNER IDEAL */}
                            {originalAvailable === true && (
                                <Alert className="bg-emerald-600 text-white border-none shadow-lg rounded-2xl animate-in slide-in-from-top-4">
                                    <PackageCheck className="h-6 w-6" />
                                    <div className="flex-1 ml-4 flex items-center justify-between">
                                        <div>
                                            <AlertTitle className="font-black uppercase tracking-tight">¡STOCK DISPONIBLE!</AlertTitle>
                                            <AlertDescription className="font-medium opacity-90 text-sm">Se puede replicar bobinado original con material de almacén.</AlertDescription>
                                        </div>
                                        <Button variant="secondary" onClick={handleApplyOriginal} className="font-bold shadow-md h-10 px-6">Usar Original</Button>
                                    </div>
                                </Alert>
                            )}

                            <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                                <CardHeader className="bg-primary/5 border-b pb-0">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Trophy className="h-5 w-5 text-primary" /> Top Equivalencias
                                        </CardTitle>
                                        <Badge variant="outline" className="font-mono text-[10px] border-primary/20">TOLERANCIA: 2%</Badge>
                                    </div>
                                    <Tabs defaultValue="recommended" className="w-full">
                                        <TabsList className="grid w-full grid-cols-3 bg-transparent h-12 p-0 gap-1">
                                            <TabsTrigger value="recommended" className="rounded-t-xl rounded-b-none border-b-0 data-[state=active]:bg-background data-[state=active]:shadow-none text-[10px] font-black uppercase tracking-tighter">Recomendadas</TabsTrigger>
                                            <TabsTrigger value="simple" className="rounded-t-xl rounded-b-none border-b-0 data-[state=active]:bg-background data-[state=active]:shadow-none text-[10px] font-black uppercase tracking-tighter">1 a 2 medidas</TabsTrigger>
                                            <TabsTrigger value="precision" className="rounded-t-xl rounded-b-none border-b-0 data-[state=active]:bg-background data-[state=active]:shadow-none text-[10px] font-black uppercase tracking-tighter">3 medidas</TabsTrigger>
                                        </TabsList>

                                        <div className="bg-background pt-2">
                                            {['recommended', 'simple', 'precision'].map((tab) => (
                                                <TabsContent key={tab} value={tab} className="mt-0 focus-visible:outline-none">
                                                    <div className="divide-y max-h-[500px] overflow-y-auto no-scrollbar">
                                                        {!originalMetrics ? (
                                                            <div className="py-20 text-center opacity-30 px-6">
                                                                <Layers className="mx-auto h-12 w-12 mb-4" />
                                                                <p className="text-xs font-black uppercase tracking-widest leading-relaxed">Cargue el bobinado original para ver sugerencias</p>
                                                            </div>
                                                        ) : isStockLoading ? (
                                                            <div className="py-20 flex flex-col items-center gap-4"><Loader2 className="h-10 w-10 animate-spin text-primary" /><p className="text-xs font-bold uppercase animate-pulse">Analizando Inventario...</p></div>
                                                        ) : suggestions[tab as keyof typeof suggestions].length > 0 ? (
                                                            suggestions[tab as keyof typeof suggestions].map((s) => (
                                                                <button
                                                                    key={s.id}
                                                                    className="w-full p-5 flex items-center justify-between hover:bg-muted/50 transition-colors group text-left"
                                                                    onClick={() => handleApplySuggestion(s)}
                                                                >
                                                                    <div className="space-y-2">
                                                                        <div className="flex items-center gap-2">
                                                                            {s.wires.map((w, idx) => (
                                                                                <Badge key={idx} variant="secondary" className="font-mono text-xs bg-white border-2 border-primary/10 px-2 py-1">
                                                                                    {w.count}x {w.diameter.toFixed(2)}
                                                                                </Badge>
                                                                            ))}
                                                                        </div>
                                                                        <div className="flex items-center gap-3">
                                                                            <div className="flex items-center gap-1.5">
                                                                                {s.stockStatus === 'available' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : s.stockStatus === 'incomplete' ? <AlertCircle className="h-3.5 w-3.5 text-yellow-600" /> : <X className="h-3.5 w-3.5 text-red-600" />}
                                                                                <span className={cn(
                                                                                    "text-[9px] font-black uppercase tracking-tighter",
                                                                                    s.stockStatus === 'available' ? 'text-emerald-700' : s.stockStatus === 'incomplete' ? 'text-yellow-700' : 'text-red-700'
                                                                                )}>
                                                                                    {s.stockStatus === 'available' ? 'Disponible' : s.stockStatus === 'incomplete' ? `Faltan ${s.missingKg.toFixed(1)}kg` : 'Sin Medida'}
                                                                                </span>
                                                                            </div>
                                                                            <span className="text-[9px] text-muted-foreground uppercase font-bold">Total: {s.wireCount} hilos</span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <div className={cn("text-lg font-black font-mono leading-none", s.error >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                                                                            {s.error > 0 ? '+' : ''}{s.error.toFixed(2)}%
                                                                        </div>
                                                                        <span className="text-[9px] font-black text-muted-foreground uppercase group-hover:text-primary flex items-center justify-end gap-1 mt-1">
                                                                            Aplicar <ArrowRight className="h-3 w-3" />
                                                                        </span>
                                                                    </div>
                                                                </button>
                                                            ))
                                                        ) : (
                                                            <div className="p-12 text-center space-y-3">
                                                                <AlertTriangle className="mx-auto h-8 w-8 text-destructive opacity-50" />
                                                                <p className="text-xs font-bold text-muted-foreground leading-relaxed">No hay combinaciones seguras en esta categoría</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </TabsContent>
                                            ))}
                                        </div>
                                    </Tabs>
                                </CardHeader>
                            </Card>
                        </div>

                        {/* 4. AJUSTE MANUAL (AL FINAL) */}
                        <Card className="border-none shadow-xl rounded-3xl overflow-hidden opacity-80 hover:opacity-100 transition-opacity">
                            <CardHeader className="bg-muted/50 border-b flex flex-row items-center justify-between py-4">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Zap className="h-5 w-5 text-primary" /> Ajuste Manual / Verificación
                                </CardTitle>
                                <div className="flex items-center gap-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleApplyOriginal}
                                        disabled={!originalMetrics}
                                        className="h-8 text-[10px] font-black uppercase bg-white border-primary/20 hover:bg-primary/5 hover:text-primary transition-all"
                                    >
                                        <ClipboardCopy className="mr-2 h-3.5 w-3.5" /> Copiar Original
                                    </Button>
                                    {proposalMetrics && (
                                        <Badge className={cn("text-xs font-black", proposalMetrics.isWithinTolerance ? 'bg-emerald-600' : 'bg-destructive')}>
                                            ERROR: {proposalMetrics.error > 0 ? '+' : ''}{proposalMetrics.error.toFixed(2)}%
                                        </Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="p-6 space-y-4">
                                {proposedWires.map((row, index) => {
                                    const d = parseDecimal(row.diameter);
                                    const q = parseInt(row.count) || 0;
                                    const indArea = d > 0 ? calculateArea(d) : 0;
                                    const subtotalArea = indArea * q;

                                    return (
                                        <div key={row.id} className="grid grid-cols-12 gap-2 items-end w-full sm:flex sm:items-end sm:gap-3 animate-in slide-in-from-right-2 duration-200">
                                            <div className="col-span-4 sm:flex-1 space-y-1.5">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Ø mm</Label>}
                                                <Input
                                                    placeholder="Ø mm"
                                                    className="h-12 text-base sm:text-lg font-mono font-bold text-center border-2 bg-background rounded-xl"
                                                    value={row.diameter}
                                                    onChange={(e) => updateRow('proposed', row.id, { diameter: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-3 sm:w-20 space-y-1.5">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Cant.</Label>}
                                                <Input
                                                    type="number"
                                                    className="h-12 text-base sm:text-lg font-mono font-bold text-center border-2 bg-background rounded-xl"
                                                    value={row.count}
                                                    onChange={(e) => updateRow('proposed', row.id, { count: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-3 sm:w-24 space-y-1.5 text-right">
                                                {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60 px-1 truncate block">Sección</Label>}
                                                <div className="h-12 flex flex-col justify-center px-1 sm:px-2 bg-background rounded-xl border-2 border-dashed overflow-hidden">
                                                    <span className="text-[8px] sm:text-[9px] font-mono font-bold text-muted-foreground leading-none">{indArea.toFixed(4)}</span>
                                                    <span className="text-[10px] sm:text-xs font-mono font-black text-primary leading-none mt-1">{subtotalArea.toFixed(4)}</span>
                                                </div>
                                            </div>
                                            <div className="col-span-2 sm:w-12 h-12 flex items-center justify-center">
                                                <Button type="button" variant="ghost" size="icon" className="h-12 w-full text-destructive hover:bg-destructive/10 rounded-xl" onClick={() => handleRemoveRow('proposed', row.id)} disabled={proposedWires.length === 1}>
                                                    <Trash2 className="h-5 w-5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                                {proposalMetrics && (
                                    <div className="p-4 rounded-2xl bg-muted/30 border-2 border-dashed flex justify-between items-center my-4">
                                        <span className="text-xs font-black text-muted-foreground uppercase">Sección Total Propuesta</span>
                                        <span className="text-xl font-mono font-black text-primary">{proposalMetrics.totalArea.toFixed(4)} mm²</span>
                                    </div>
                                )}
                                <Button variant="outline" className="w-full h-12 border-dashed border-2 rounded-xl" onClick={() => handleAddRow('proposed')}>
                                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Hilo Manual
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                    <div className="h-3 w-3 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">Cálculo Proporcional • ALB Manager Engineering</p>
                </div>
            </div>
        </TooltipProvider>
    );
}
