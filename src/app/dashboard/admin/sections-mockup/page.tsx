// src/app/dashboard/admin/sections-mockup/page.tsx
'use client';

import { useState, useMemo } from 'react';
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
    Disc,
    ArrowRight
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// --- Constantes de Ingeniería ---
const TOLERANCE_MARGIN = 0.02; // 2%
const PI = Math.PI;

interface WireItem {
    id: string;
    diameter: string; // String to allow decimal input handling
    count: string;
}

export default function SectionsMockupPage() {
    // --- State: Datos Originales ---
    const [originalWires, setOriginalWires] = useState<WireItem[]>([
        { id: crypto.randomUUID(), diameter: '', count: '1' }
    ]);
    const [totalWeight, setTotalWeight] = useState<string>('');

    // --- State: Propuesta de Reemplazo ---
    const [proposedWires, setProposedWires] = useState<WireItem[]>([
        { id: crypto.randomUUID(), diameter: '', count: '1' }
    ]);

    // --- Lógica de Cálculo ---
    const calculateArea = (d: number) => (PI * Math.pow(d, 2)) / 4;

    const parseDecimal = (val: string) => parseFloat(val.replace(',', '.')) || 0;

    const originalMetrics = useMemo(() => {
        let totalArea = 0;
        let hasValidData = false;

        originalWires.forEach(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count);
            if (d > 0 && q > 0) {
                totalArea += calculateArea(d) * q;
                hasValidData = true;
            }
        });

        return hasValidData ? { totalArea } : null;
    }, [originalWires]);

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

        // Reparto de Pesos
        const weightValue = parseDecimal(totalWeight);
        const spools = proposedWires.map(wire => {
            const d = parseDecimal(wire.diameter);
            const q = parseInt(wire.count);
            if (d <= 0 || q <= 0) return null;
            
            const areaContribution = calculateArea(d) * q;
            const ratio = areaContribution / totalProposedArea;
            const itemTotalWeight = weightValue > 0 ? weightValue * ratio : 0;
            const weightPerSpool = itemTotalWeight / q;

            return {
                id: wire.id,
                diameter: d,
                count: q,
                totalWeight: itemTotalWeight,
                weightPerSpool: weightPerSpool
            };
        }).filter(Boolean);

        return {
            totalArea: totalProposedArea,
            error: error * 100,
            isWithinTolerance,
            spools: spools as any[]
        };
    }, [originalMetrics, proposedWires, totalWeight]);

    // --- Handlers ---
    const handleAddRow = (type: 'original' | 'proposed') => {
        const newItem = { id: crypto.randomUUID(), diameter: '', count: '1' };
        if (type === 'original') setOriginalWires([...originalWires, newItem]);
        else setProposedWires([...proposedWires, newItem]);
    };

    const handleRemoveRow = (type: 'original' | 'proposed', id: string) => {
        if (type === 'original') {
            if (originalWires.length > 1) setOriginalWires(originalWires.filter(w => w.id !== id));
        } else {
            if (proposedWires.length > 1) setProposedWires(proposedWires.filter(w => w.id !== id));
        }
    };

    const updateRow = (type: 'original' | 'proposed', id: string, updates: Partial<WireItem>) => {
        if (type === 'original') {
            setOriginalWires(originalWires.map(w => w.id === id ? { ...w, ...updates } : w));
        } else {
            setProposedWires(proposedWires.map(w => w.id === id ? { ...w, ...updates } : w));
        }
    };

    const resetCalculator = () => {
        setOriginalWires([{ id: crypto.randomUUID(), diameter: '', count: '1' }]);
        setProposedWires([{ id: crypto.randomUUID(), diameter: '', count: '1' }]);
        setTotalWeight('');
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-black flex items-center gap-3">
                        <Calculator className="h-8 w-8 text-primary" />
                        Calculadora de Secciones
                    </h1>
                    <p className="text-muted-foreground">Asistente técnico para equivalencias de alambre y fraccionamiento.</p>
                </div>
                <Button variant="outline" onClick={resetCalculator} className="rounded-xl h-12 w-full sm:w-auto">
                    <RotateCcw className="mr-2 h-4 w-4" /> Reiniciar
                </Button>
            </div>

            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* COLUMNA IZQUIERDA: ENTRADA DE DATOS */}
                <div className="lg:col-span-7 space-y-6">
                    
                    {/* 1. BOBINADO ORIGINAL */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-primary text-primary-foreground">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Layers className="h-5 w-5" /> Bobinado Original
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
                                            type="text" 
                                            placeholder="1.20" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.diameter}
                                            onChange={(e) => updateRow('original', row.id, { diameter: e.target.value })}
                                        />
                                    </div>
                                    <div className="w-24 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Cant.</Label>}
                                        <Input 
                                            type="number" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.count}
                                            onChange={(e) => updateRow('original', row.id, { count: e.target.value })}
                                        />
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-12 w-12 text-destructive hover:bg-destructive/10" 
                                        onClick={() => handleRemoveRow('original', row.id)}
                                        disabled={originalWires.length === 1}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                            ))}
                            
                            <Separator className="my-4" />
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                                <div className="space-y-2">
                                    <Label className="text-xs font-black uppercase opacity-70">Peso Total del Cobre (kg)</Label>
                                    <Input 
                                        type="text" 
                                        placeholder="Ej: 18.5"
                                        className="h-14 text-2xl font-mono font-black text-center border-2 border-primary/20 bg-primary/5" 
                                        value={totalWeight}
                                        onChange={(e) => setTotalWeight(e.target.value)}
                                    />
                                </div>
                                {originalMetrics && (
                                    <div className="p-4 rounded-xl bg-muted/50 border border-dashed flex flex-col justify-center items-center h-full">
                                        <span className="text-[10px] font-black text-muted-foreground uppercase">Sección Total Original</span>
                                        <span className="text-2xl font-mono font-black text-primary">{originalMetrics.totalArea.toFixed(4)} mm²</span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* 2. PROPUESTA DE REEMPLAZO */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-accent text-accent-foreground">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Zap className="h-5 w-5" /> Nueva Combinación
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
                                            type="text" 
                                            placeholder="0.85" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.diameter}
                                            onChange={(e) => updateRow('proposed', row.id, { diameter: e.target.value })}
                                        />
                                    </div>
                                    <div className="w-24 space-y-1.5">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Cant.</Label>}
                                        <Input 
                                            type="number" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.count}
                                            onChange={(e) => updateRow('proposed', row.id, { count: e.target.value })}
                                        />
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-12 w-12 text-destructive hover:bg-destructive/10" 
                                        onClick={() => handleRemoveRow('proposed', row.id)}
                                        disabled={proposedWires.length === 1}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* COLUMNA DERECHA: RESULTADOS Y REPARTO */}
                <div className="lg:col-span-5 space-y-6">
                    
                    {/* ESTADO DE LA EQUIVALENCIA */}
                    <Card className={cn(
                        "border-none shadow-xl rounded-2xl transition-colors duration-500",
                        proposalMetrics ? (
                            proposalMetrics.isWithinTolerance ? "bg-emerald-600 text-white" : "bg-destructive text-white"
                        ) : "bg-muted text-muted-foreground"
                    )}>
                        <CardContent className="p-8 text-center space-y-4">
                            {!proposalMetrics ? (
                                <div className="py-10 space-y-2 opacity-50">
                                    <Info className="mx-auto h-12 w-12" />
                                    <p className="font-bold uppercase tracking-widest text-sm text-center">Esperando Datos...</p>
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
                                    <p className="text-xs font-black uppercase tracking-[0.2em] opacity-80">Diferencia de Sección</p>
                                    <div className="mt-6 pt-6 border-t border-white/20">
                                        <p className="text-lg font-bold">
                                            {proposalMetrics.isWithinTolerance 
                                                ? "Combinación Técnica Segura" 
                                                : "Fuera de Margen (Max 2%)"
                                            }
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* HOJA DE REPARTO DE CARRETES (COMPACTA) */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="border-b bg-muted/20">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Scale className="h-5 w-5 text-primary" /> Hoja de Fraccionamiento
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {proposalMetrics?.spools && proposalMetrics.spools.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30">
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10">Ø mm</TableHead>
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10 text-center">Hilos</TableHead>
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10 text-right">Peso Total</TableHead>
                                            <TableHead className="text-[10px] font-black uppercase px-4 h-10 text-right bg-primary/5 text-primary">P/ Carrete</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {proposalMetrics.spools.map((spool: any, idx: number) => (
                                            <TableRow key={idx} className="hover:bg-muted/10 transition-colors">
                                                <TableCell className="font-mono font-bold px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-2 h-2 rounded-full bg-primary/20" />
                                                        {spool.diameter.toFixed(2)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center font-bold px-4 py-3">{spool.count}</TableCell>
                                                <TableCell className="text-right font-mono text-xs px-4 py-3">{spool.totalWeight.toFixed(2)} kg</TableCell>
                                                <TableCell className="text-right font-mono font-black text-primary bg-primary/5 px-4 py-3">
                                                    {spool.weightPerSpool.toFixed(3)} kg
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="py-12 flex flex-col items-center justify-center text-center opacity-30 grayscale">
                                    <Disc className="h-12 w-12 mb-2" />
                                    <p className="text-xs font-bold uppercase tracking-widest px-4">Cargue los datos para ver el reparto</p>
                                </div>
                            )}
                        </CardContent>
                        {proposalMetrics && (
                            <CardFooter className="bg-muted/10 p-4 border-t">
                                <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 border-none py-2">
                                    <Info className="h-4 w-4" />
                                    <AlertDescription className="text-[9px] font-bold uppercase leading-tight">
                                        Reparto proporcional basado en la sección transversal de cada conductor.
                                    </AlertDescription>
                                </Alert>
                            </CardFooter>
                        )}
                    </Card>
                </div>
            </div>

            {/* Status Bar */}
            <div className="max-w-5xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                <div className="h-3 w-3 rounded-full bg-blue-500 animate-pulse" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">
                    Simulador Técnico • v1.1 • ALB Manager
                </p>
            </div>
        </div>
    );
}
