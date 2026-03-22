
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
    ArrowRight, 
    RotateCcw,
    PlusCircle,
    Trash2,
    Info,
    SpoolIcon
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// --- Constantes de Ingeniería ---
const TOLERANCE_MARGIN = 0.02; // 2%
const PI = Math.PI;

const STANDARD_DIAMETERS = [
    0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 
    0.90, 0.95, 1.00, 1.05, 1.10, 1.15, 1.20, 1.25, 1.30, 1.35, 1.40, 1.45, 1.50, 
    1.60, 1.70, 1.80, 1.90, 2.00
];

interface ProposalItem {
    id: string;
    diameter: number;
    count: number;
}

export default function SectionsMockupPage() {
    // --- State: Datos Originales ---
    const [origDiameter, setOrigDiameter] = useState<string>('');
    const [origCount, setOrigCount] = useState<string>('1');
    const [totalWeight, setTotalWeight] = useState<string>('');

    // --- State: Propuesta de Reemplazo ---
    const [proposal, setProposal] = useState<ProposalItem[]>([
        { id: crypto.randomUUID(), diameter: 0, count: 1 }
    ]);

    // --- Lógica de Cálculo ---
    const calculateArea = (d: number) => (PI * Math.pow(d, 2)) / 4;

    const originalMetrics = useMemo(() => {
        const d = parseFloat(origDiameter.replace(',', '.'));
        const q = parseInt(origCount);
        if (isNaN(d) || isNaN(q)) return null;
        
        const singleArea = calculateArea(d);
        const totalArea = singleArea * q;
        return { singleArea, totalArea };
    }, [origDiameter, origCount]);

    const proposalMetrics = useMemo(() => {
        if (!originalMetrics) return null;

        let totalProposedArea = 0;
        proposal.forEach(item => {
            if (item.diameter > 0 && item.count > 0) {
                totalProposedArea += calculateArea(item.diameter) * item.count;
            }
        });

        if (totalProposedArea === 0) return null;

        const error = (totalProposedArea / originalMetrics.totalArea) - 1;
        const isWithinTolerance = Math.abs(error) <= TOLERANCE_MARGIN;

        // Reparto de Pesos
        const weightValue = parseFloat(totalWeight.replace(',', '.'));
        const spools = proposal.map(item => {
            if (item.diameter <= 0 || item.count <= 0) return null;
            
            const areaContribution = calculateArea(item.diameter) * item.count;
            const ratio = areaContribution / totalProposedArea;
            const itemTotalWeight = !isNaN(weightValue) ? weightValue * ratio : 0;
            const weightPerSpool = itemTotalWeight / item.count;

            return {
                ...item,
                totalWeight: itemTotalWeight,
                weightPerSpool: weightPerSpool
            };
        }).filter(Boolean);

        return {
            totalArea: totalProposedArea,
            error: error * 100,
            isWithinTolerance,
            spools
        };
    }, [originalMetrics, proposal, totalWeight]);

    // --- Handlers ---
    const handleAddProposalRow = () => {
        setProposal([...proposal, { id: crypto.randomUUID(), diameter: 0, count: 1 }]);
    };

    const handleRemoveProposalRow = (id: string) => {
        if (proposal.length > 1) {
            setProposal(proposal.filter(p => p.id !== id));
        }
    };

    const updateProposalRow = (id: string, updates: Partial<ProposalItem>) => {
        setProposal(proposal.map(p => p.id === id ? { ...p, ...updates } : p));
    };

    const resetCalculator = () => {
        setOrigDiameter('');
        setOrigCount('1');
        setTotalWeight('');
        setProposal([{ id: crypto.randomUUID(), diameter: 0, count: 1 }]);
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-headline font-black flex items-center gap-3">
                        <Calculator className="h-8 w-8 text-primary" />
                        Calculadora de Secciones
                    </h1>
                    <p className="text-muted-foreground">Asistente técnico para equivalencias de alambre y reparto de carretes.</p>
                </div>
                <Button variant="outline" onClick={resetCalculator} className="rounded-xl h-12">
                    <RotateCcw className="mr-2 h-4 w-4" /> Reset
                </Button>
            </div>

            <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* COLUMNA IZQUIERDA: ENTRADA DE DATOS */}
                <div className="lg:col-span-7 space-y-6">
                    
                    {/* 1. DATOS ORIGINALES */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-primary text-primary-foreground">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Layers className="h-5 w-5" /> Datos del Bobinado Original
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-xs font-black uppercase opacity-70">Ø Diámetro (mm)</Label>
                                    <Input 
                                        type="text" 
                                        placeholder="Ej: 1.20" 
                                        className="h-14 text-2xl font-mono font-bold text-center border-2" 
                                        value={origDiameter}
                                        onChange={(e) => setOrigDiameter(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-black uppercase opacity-70">Cantidad (hilos)</Label>
                                    <Input 
                                        type="number" 
                                        className="h-14 text-2xl font-mono font-bold text-center border-2" 
                                        value={origCount}
                                        onChange={(e) => setOrigCount(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-black uppercase opacity-70">Peso Total (kg)</Label>
                                    <Input 
                                        type="text" 
                                        placeholder="Ej: 18.5"
                                        className="h-14 text-2xl font-mono font-bold text-center border-2 border-primary/20 bg-primary/5" 
                                        value={totalWeight}
                                        onChange={(e) => setTotalWeight(e.target.value)}
                                    />
                                </div>
                            </div>
                            {originalMetrics && (
                                <div className="mt-6 p-4 rounded-xl bg-muted/50 border border-dashed flex justify-between items-center animate-in fade-in">
                                    <span className="text-sm font-bold text-muted-foreground uppercase">Sección Total:</span>
                                    <span className="text-xl font-mono font-black text-primary">{originalMetrics.totalArea.toFixed(4)} mm²</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* 2. PROPUESTA DE REEMPLAZO */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="bg-accent text-accent-foreground">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Zap className="h-5 w-5" /> Nueva Combinación Propuesta
                                </CardTitle>
                                <Button size="sm" variant="secondary" onClick={handleAddProposalRow} className="h-8">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Diámetro
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            {proposal.map((row, index) => (
                                <div key={row.id} className="flex items-end gap-4 animate-in slide-in-from-left-2 duration-200">
                                    <div className="flex-1 space-y-2">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Ø Nuevo (mm)</Label>}
                                        <Input 
                                            type="text" 
                                            placeholder="Ø" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.diameter || ''}
                                            onChange={(e) => updateProposalRow(row.id, { diameter: parseFloat(e.target.value.replace(',', '.')) || 0 })}
                                        />
                                    </div>
                                    <div className="w-24 space-y-2">
                                        {index === 0 && <Label className="text-[10px] font-black uppercase opacity-60">Cant.</Label>}
                                        <Input 
                                            type="number" 
                                            className="h-12 text-lg font-mono font-bold text-center border-2" 
                                            value={row.count}
                                            onChange={(e) => updateProposalRow(row.id, { count: parseInt(e.target.value) || 0 })}
                                        />
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-12 w-12 text-destructive hover:bg-destructive/10" 
                                        onClick={() => handleRemoveProposalRow(row.id)}
                                        disabled={proposal.length === 1}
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

                    {/* HOJA DE REPARTO DE CARRETES */}
                    <Card className="border-none shadow-lg rounded-2xl overflow-hidden">
                        <CardHeader className="border-b bg-muted/20">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Scale className="h-5 w-5 text-primary" /> Preparación de Carretes
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="space-y-4">
                                {proposalMetrics?.spools && proposalMetrics.spools.length > 0 ? (
                                    proposalMetrics.spools.map((spool, idx) => (
                                        <div key={idx} className="p-4 border-2 rounded-2xl bg-muted/10 space-y-3 relative overflow-hidden group">
                                            <div className="absolute top-0 right-0 h-full w-1 bg-primary/20" />
                                            <div className="flex justify-between items-start">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center font-black">
                                                        Ø {spool.diameter.toFixed(2)}
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black uppercase opacity-60 leading-none">Hilos por mano</p>
                                                        <p className="text-xl font-black text-primary leading-tight">{spool.count}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] font-black uppercase opacity-60 leading-none">Carga Total</p>
                                                    <p className="text-lg font-mono font-bold">{spool.totalWeight.toFixed(2)} Kg</p>
                                                </div>
                                            </div>
                                            <Separator />
                                            <div className="bg-white p-3 rounded-xl border-2 border-dashed border-primary/20 flex justify-between items-center">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                                                    <span className="text-xs font-black uppercase text-accent">Peso por Carrete</span>
                                                </div>
                                                <span className="text-xl font-mono font-black text-primary">{spool.weightPerSpool.toFixed(3)} Kg</span>
                                            </div>
                                            <p className="text-[9px] text-center italic text-muted-foreground">
                                                * Debe fraccionar el peso total en {spool.count} carretes iguales.
                                            </p>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-12 border-4 border-dashed rounded-[2rem] flex flex-col items-center justify-center text-center opacity-30 grayscale">
                                        <Scale className="h-12 w-12 mb-2" />
                                        <p className="text-xs font-bold uppercase tracking-widest px-4">Cargue los datos para ver el reparto de pesos</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                        {proposalMetrics && (
                            <CardFooter className="bg-muted/10 p-4">
                                <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 [&>svg]:text-blue-600 border-none">
                                    <Info className="h-4 w-4" />
                                    <AlertDescription className="text-[10px] font-bold uppercase leading-tight">
                                        Asegúrese de cargar los carretes con el peso indicado para evitar faltantes durante el bobinado paralelo.
                                    </AlertDescription>
                                </Alert>
                            </CardFooter>
                        )}
                    </Card>
                </div>
            </div>

            {/* Status Bar */}
            <div className="max-w-4xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                <div className="h-3 w-3 rounded-full bg-blue-500 animate-pulse" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">
                    Simulador Técnico • Ingeniería de Bobinado • v1.0
                </p>
            </div>
        </div>
    );
}
