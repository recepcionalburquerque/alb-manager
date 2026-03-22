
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
    Trash2,
    Info,
    ArrowRight,
    Loader2,
    Trophy,
    Check
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import type { Alambre } from '@/lib/types';

// --- Constantes de Ingeniería ---
const TOLERANCE_MARGIN = 0.02; // 2%
const DISPERSION_LIMIT = 0.10; // Max 0.10mm entre el más chico y el más grande
const NEGLIGIBLE_ERROR_DIFF = 0.0001; // 0.01% - Diferencia de error para priorizar simplicidad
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

    // --- State: Propuesta de Reemplazo ---
    const [proposedWires, setProposedWires] = useState<WireItem[]>([
        { id: crypto.randomUUID(), diameter: '', count: '1' }
    ]);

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
    const parseDecimal = (val: string) => parseFloat(val.replace(',', '.')) || 0;

    const originalMetrics = useMemo(() => {
        let totalArea = 0;
        let hasValidData = false;
        let totalCount = 0;

        originalWires.forEach(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count);
            if (d > 0 && q > 0) {
                totalArea += calculateArea(d) * q;
                totalCount += q;
                hasValidData = true;
            }
        });

        return hasValidData ? { totalArea, totalCount, wires: originalWires.filter(w => parseDecimal(w.diameter) > 0) } : null;
    }, [originalWires]);

    // --- Motor de Sugerencias Técnicas Avanzado ---
    const technicalSuggestions = useMemo(() => {
        if (!originalMetrics || isStockLoading || availableAlambres.length === 0) return [];

        const targetArea = originalMetrics.totalArea;
        const maxWires = originalMetrics.totalCount * 2; // Regla: No más del doble de hilos
        const stockDiameters = Array.from(new Set(availableAlambres.map(a => a.diametro))).sort((a, b) => a - b);
        
        // Identificar promedio original para centrar la búsqueda
        const avgOriginalD = Math.sqrt((4 * targetArea) / (PI * originalMetrics.totalCount));
        
        const results = new Map<string, Suggestion>();

        // Función para registrar sugerencia y evitar duplicados
        const addResult = (wires: { diameter: number, count: number }[]) => {
            // Ordenar hilos por diámetro para generar una llave única
            const sorted = [...wires].sort((a, b) => a.diameter - b.diameter);
            const key = sorted.map(w => `${w.diameter}:${w.count}`).join('|');
            
            // FILTRO DE IDENTIDAD: No sugerir la combinación original
            const isOriginal = originalMetrics.wires.every(ow => {
                const od = parseDecimal(ow.diameter);
                const oc = parseInt(ow.count);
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
                results.set(key, {
                    id: key,
                    wires: sorted,
                    totalArea,
                    error: error * 100,
                    wireCount: totalCount,
                    distinctCount: sorted.length
                });
            }
        };

        // ALGORITMO EXHAUSTIVO POR VENTANA (0.10mm)
        for (let i = 0; i < stockDiameters.length; i++) {
            const d1 = stockDiameters[i];
            
            // Solo considerar alambres razonablemente cercanos al original (+/- 0.20mm del promedio)
            if (Math.abs(d1 - avgOriginalD) > 0.25) continue;

            const windowMax = d1 + DISPERSION_LIMIT;
            const validNeighbors = stockDiameters.filter(d => d >= d1 && d <= windowMax);

            // 1 MEDIDA
            for (let n1 = 1; n1 <= maxWires; n1++) {
                addResult([{ diameter: d1, count: n1 }]);

                // 2 MEDIDAS
                if (validNeighbors.length > 1) {
                    for (let j = 1; j < validNeighbors.length; j++) {
                        const d2 = validNeighbors[j];
                        for (let n2 = 1; (n1 + n2) <= maxWires; n2++) {
                            addResult([{ diameter: d1, count: n1 }, { diameter: d2, count: n2 }]);

                            // 3 MEDIDAS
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

        // RANKING DE 3 NIVELES (Error -> Simplicidad -> Variedad)
        return Array.from(results.values())
            .sort((a, b) => {
                const errA = Math.abs(a.error);
                const errB = Math.abs(b.error);
                
                // Si la diferencia de error es insignificante, priorizar la que tenga menos hilos (Simplicidad)
                if (Math.abs(errA - errB) < NEGLIGIBLE_ERROR_DIFF * 100) {
                    if (a.wireCount !== b.wireCount) return a.wireCount - b.wireCount;
                    return a.distinctCount - b.distinctCount;
                }
                
                return errA - errB;
            })
            .slice(0, 10);

    }, [originalMetrics, availableAlambres, isStockLoading]);

    const proposalMetrics = useMemo(() => {
        if (!originalMetrics) return null;

        let totalProposedArea = 0;
        proposedWires.forEach(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count);
            if (d > 0 && q > 0) {
                totalProposedArea += calculateArea(d) * q;
            }
        });

        if (totalProposedArea === 0) return null;

        const error = (totalProposedArea / originalMetrics.totalArea) - 1;
        const isWithinTolerance = Math.abs(error) <= TOLERANCE_MARGIN;

        const weightValue = parseDecimal(totalWeight);
        const spools = proposedWires.map(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count);
            if (d <= 0 || q <= 0) return null;
            
            const areaContribution = calculateArea(d) * q;
            const ratio = areaContribution / totalProposedArea;
            const itemTotalWeight = weightValue > 0 ? weightValue * ratio : 0;
            const weightPerSpool = itemTotalWeight / q;

            return { id: wire.id, diameter: d, count: q, totalWeight: itemTotalWeight, weightPerSpool };
        }).filter(Boolean);

        return { totalArea: totalProposedArea, error: error * 100, isWithinTolerance, spools: spools as any[] };
    }, [originalMetrics, proposedWires, totalWeight]);

    // --- Handlers ---
    const handleApplySuggestion = (s: Suggestion) => {
        setProposedWires(s.wires.map(w => ({
            id: crypto.randomUUID(),
            diameter: w.diameter.toFixed(2),
            count: w.count.toString()
        })));
    };

    const handleAddRow = (type: 'original' | 'proposed') => {
        const newItem = { id: crypto.randomUUID(), diameter: '', count: '1' };
        if (type === 'original') setOriginalWires([...originalWires, newItem]);
        else setProposedWires([...proposedWires, newItem]);
    };

    const handleRemoveRow = (type: 'original' | 'proposed', id: string) => {
        const list = type === 'original' ? originalWires : proposedWires;
        if (list.length > 1) {
            const newList = list.filter(w => w.id !== id);
            type === 'original' ? setOriginalWires(newList) : setProposedWires(newList);
        }
    };

    const updateRow = (type: 'original' | 'proposed', id: string, updates: Partial<WireItem>) => {
        const list = type === 'original' ? originalWires : proposedWires;
        const newList = list.map(w => w.id === id ? { ...w, ...updates } : w);
        type === 'original' ? setOriginalWires(newList) : setProposedWires(newList);
    };

    const resetCalculator = () => {
        setOriginalWires([{ id: crypto.randomUUID(), diameter: '', count: '1' }]);
        setProposedWires([{ id: crypto.randomUUID(), diameter: '', count: '1' }]);
        setTotalWeight('');
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-black flex items-center gap-3">
                        <Calculator className="h-8 w-8 text-primary" />
                        Calculadora de Secciones
                    </h1>
                    <p className="text-muted-foreground font-medium">Asistente técnico de bobinado y fraccionamiento.</p>
                </div>
                <Button variant="outline" onClick={resetCalculator} className="rounded-xl h-12 bg-white">
                    <RotateCcw className="mr-2 h-4 w-4" /> Reiniciar
                </Button>
            </div>

            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* COLUMNA IZQUIERDA: ENTRADA DE DATOS Y HOJA DE RUTA */}
                <div className="lg:col-span-7 space-y-6">
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-primary text-primary-foreground">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Layers className="h-5 w-5" /> Datos del Bobinado Original
                                </CardTitle>
                                <Button size="sm" variant="secondary" onClick={() => handleAddRow('original')} className="h-8">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Hilo
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            {originalWires.map((row, index) => (
                                <div key={row.id} className="flex items-end gap-3 animate-in slide-in-from-left-2 duration-200">
                                    <div className="flex-1 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Ø mm</Label>}
                                        <Input 
                                            placeholder="Ø mm" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2 bg-background" 
                                            value={row.diameter}
                                            onChange={(e) => updateRow('original', row.id, { diameter: e.target.value })}
                                        />
                                    </div>
                                    <div className="w-24 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Cant.</Label>}
                                        <Input 
                                            type="number" 
                                            min="1"
                                            className="h-12 text-lg font-mono font-bold text-center border-2 bg-background" 
                                            value={row.count}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                updateRow('original', row.id, { count: val > 0 ? e.target.value : '1' });
                                            }}
                                        />
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-12 w-12 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveRow('original', row.id)} disabled={originalWires.length === 1}>
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                            ))}
                            <Separator className="my-4" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                                <div className="space-y-2">
                                    <Label className="text-xs font-black uppercase opacity-70">Peso Total del Cobre (kg)</Label>
                                    <Input placeholder="Ingrese peso total" className="h-14 text-2xl font-mono font-black text-center border-2 border-primary/20 bg-primary/5" value={totalWeight} onChange={(e) => setTotalWeight(e.target.value)} />
                                </div>
                                {originalMetrics && (
                                    <div className="p-4 rounded-xl bg-muted/50 border border-dashed flex flex-col justify-center items-center h-full">
                                        <span className="text-[10px] font-black text-muted-foreground uppercase">Sección Total</span>
                                        <span className="text-2xl font-mono font-black text-primary">{originalMetrics.totalArea.toFixed(4)} mm²</span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-accent text-accent-foreground">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Zap className="h-5 w-5" /> Nueva Combinación Propuesta
                                </CardTitle>
                                <Button size="sm" variant="secondary" onClick={() => handleAddRow('proposed')} className="h-8">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Hilo
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            {proposedWires.map((row, index) => (
                                <div key={row.id} className="flex items-end gap-3 animate-in slide-in-from-left-2 duration-200">
                                    <div className="flex-1 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Ø mm</Label>}
                                        <Input 
                                            placeholder="Ø mm" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2 bg-background" 
                                            value={row.diameter}
                                            onChange={(e) => updateRow('proposed', row.id, { diameter: e.target.value })}
                                        />
                                    </div>
                                    <div className="w-24 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Cant.</Label>}
                                        <Input 
                                            type="number" 
                                            min="1"
                                            className="h-12 text-lg font-mono font-bold text-center border-2 bg-background" 
                                            value={row.count}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                updateRow('proposed', row.id, { count: val > 0 ? e.target.value : '1' });
                                            }}
                                        />
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-12 w-12 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveRow('proposed', row.id)} disabled={proposedWires.length === 1}>
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {/* HOJA DE FRACCIONAMIENTO (REUBICADA AQUÍ) */}
                    {proposalMetrics?.spools && proposalMetrics.spools.length > 0 && (
                        <Card className="border-none shadow-lg rounded-2xl overflow-hidden animate-in slide-in-from-bottom-4">
                            <CardHeader className="border-b bg-muted/20 py-4">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Scale className="h-5 w-5 text-primary" /> Hoja de Fraccionamiento
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30">
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10">Ø mm</TableHead>
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10 text-center">Hilos</TableHead>
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10 text-right bg-primary/5 text-primary">P/ Carrete</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {proposalMetrics.spools.map((spool: any, idx: number) => (
                                            <TableRow key={idx}>
                                                <TableCell className="font-mono font-bold px-4 py-3">Ø {spool.diameter.toFixed(2)}</TableCell>
                                                <TableCell className="text-center font-bold px-4 py-3">{spool.count}</TableCell>
                                                <TableCell className="text-right font-mono font-black text-primary bg-primary/5 px-4 py-3">
                                                    {spool.weightPerSpool.toFixed(3)} kg
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                            <CardFooter className="bg-muted/10 p-4 border-t">
                                <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 border-none py-2">
                                    <Info className="h-4 w-4" />
                                    <AlertDescription className="text-[9px] font-bold uppercase leading-tight">
                                        Fraccione el cobre en carretes individuales con el peso exacto indicado para un bobinado paralelo equilibrado.
                                    </AlertDescription>
                                </Alert>
                            </CardFooter>
                        </Card>
                    )}
                </div>

                {/* COLUMNA DERECHA: RESULTADOS Y SUGERENCIAS */}
                <div className="lg:col-span-5 space-y-6">
                    
                    {/* RESULTADO ACTUAL */}
                    <Card className={cn(
                        "border-none shadow-xl rounded-2xl transition-colors duration-500",
                        proposalMetrics ? (
                            proposalMetrics.isWithinTolerance ? "bg-emerald-600 text-white" : "bg-destructive text-white"
                        ) : "bg-muted text-muted-foreground"
                    )}>
                        <CardContent className="p-8 text-center space-y-4">
                            {!proposalMetrics ? (
                                <div className="py-10 space-y-2 opacity-50 text-center flex flex-col items-center">
                                    <Info className="h-12 w-12 mb-2" />
                                    <p className="font-bold uppercase tracking-widest text-sm">Esperando Datos...</p>
                                </div>
                            ) : (
                                <div className="animate-in zoom-in-95 duration-300">
                                    {proposalMetrics.isWithinTolerance ? (
                                        <CheckCircle2 className="mx-auto h-16 w-16 mb-4 text-emerald-200" />
                                    ) : (
                                        <AlertTriangle className="mx-auto h-16 w-16 mb-4 text-destructive-foreground animate-pulse" />
                                    )}
                                    <h3 className="text-4xl font-black font-mono">
                                        {proposalMetrics.error > 0 ? '+' : ''}{proposalMetrics.error.toFixed(2)}%
                                    </h3>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] opacity-80">Error de Sección</p>
                                    <div className="mt-6 pt-6 border-t border-white/20">
                                        <p className="text-lg font-bold">
                                            {proposalMetrics.isWithinTolerance ? "Combinación Técnica Segura" : "Fuera de Margen (Max 2%)"}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* SUGERENCIAS TÉCNICAS */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-primary/5 border-b flex flex-row items-center justify-between py-4">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Trophy className="h-5 w-5 text-primary" /> Top 10 Equivalencias
                            </CardTitle>
                            <Badge variant="outline" className="font-mono text-[10px]">TOL: 2%</Badge>
                        </CardHeader>
                        <CardContent className="p-0">
                            {!originalMetrics ? (
                                <div className="py-12 text-center opacity-30 px-6">
                                    <p className="text-xs font-bold uppercase tracking-widest leading-relaxed">Cargue el bobinado original para ver sugerencias basadas en stock</p>
                                </div>
                            ) : isStockLoading ? (
                                <div className="py-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                            ) : technicalSuggestions.length > 0 ? (
                                <div className="divide-y overflow-hidden">
                                    {technicalSuggestions.map((s) => (
                                        <button 
                                            key={s.id} 
                                            className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors group text-left"
                                            onClick={() => handleApplySuggestion(s)}
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    {s.wires.map((w, idx) => (
                                                        <Badge key={idx} variant="secondary" className="font-mono text-[11px] bg-white border-primary/20">
                                                            {w.count}x {w.diameter.toFixed(2)}
                                                        </Badge>
                                                    ))}
                                                </div>
                                                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
                                                    Total: {s.wireCount} hilos • {s.distinctCount} {s.distinctCount === 1 ? 'medida' : 'medidas'}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <div className={cn("text-sm font-black font-mono", s.error >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                                                    {s.error > 0 ? '+' : ''}{s.error.toFixed(2)}%
                                                </div>
                                                <span className="text-[9px] font-black text-muted-foreground uppercase group-hover:text-primary flex items-center justify-end gap-1">
                                                    Aplicar <ArrowRight className="h-3 w-3" />
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center space-y-3">
                                    <AlertTriangle className="mx-auto h-8 w-8 text-destructive opacity-50" />
                                    <p className="text-xs font-bold text-muted-foreground leading-relaxed">No se encontraron combinaciones seguras con el stock actual (+/- 2% de error)</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="max-w-6xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                <div className="h-3 w-3 rounded-full bg-blue-500 animate-pulse" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">Simulador de Ingeniería • ALB Manager</p>
            </div>
        </div>
    );
}
