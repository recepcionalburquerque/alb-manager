// src/app/dashboard/admin/costs-mockup/page.tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
    Search, 
    Loader2, 
    DollarSign, 
    TrendingUp, 
    TrendingDown, 
    Wrench, 
    Users, 
    PlusCircle, 
    Trash2, 
    HandCoins,
    Banknote,
    Clock,
    UserCircle,
    AlertTriangle,
    Tag,
    Settings
} from 'lucide-react';
import { getOtCostDetails } from '@/lib/firestore';
import type { OtCostDetails, HistorialMovimientoAlmacen } from '@/lib/types';
import { formatHoursAndMinutes, formatCurrencyARS, formatCurrencyUSD, cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { availableTasks, internalTasks, suggestedTimes } from '@/lib/constants';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { userDatabase } from '@/lib/mock-data';

interface ExtraCost {
    id: string;
    description: string;
    amount: number;
    currency: 'ARS' | 'USD';
}

export default function CostsMockupPage() {
    const [otId, setOtId] = useState('');
    const [exchangeRate, setExchangeRate] = useState(1250);
    const [isLoading, setIsLoading] = useState(false);
    const [costDetails, setCostDetails] = useState<OtCostDetails | null>(null);
    const [extraCosts, setExtraCosts] = useState<ExtraCost[]>([]);
    
    // Form for new extra cost
    const [newExtraDesc, setNewExtraDesc] = useState('');
    const [newExtraAmount, setNewExtraAmount] = useState('');
    const [newExtraCurrency, setNewExtraCurrency] = useState<'ARS' | 'USD'>('ARS');

    const handleSearch = async () => {
        if (!otId.trim()) return;
        setIsLoading(true);
        setCostDetails(null);
        try {
            const data = await getOtCostDetails(otId.trim().toUpperCase());
            setCostDetails(data);
        } catch (error) {
            console.error("Error fetching cost details:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddExtra = () => {
        if (!newExtraDesc || !newExtraAmount) return;
        const extra: ExtraCost = {
            id: crypto.randomUUID(),
            description: newExtraDesc,
            amount: parseFloat(newExtraAmount),
            currency: newExtraCurrency
        };
        setExtraCosts([...extraCosts, extra]);
        setNewExtraDesc('');
        setNewExtraAmount('');
    };

    const handleRemoveExtra = (id: string) => {
        setExtraCosts(extraCosts.filter(e => e.id !== id));
    };

    // --- Lógica de Agrupación y Ordenamiento de Materiales ---
    const groupedMaterials = useMemo(() => {
        if (!costDetails) return [];
        
        const sorted = [...costDetails.materiales].sort((a, b) => {
            const catCompare = a.categoria.localeCompare(b.categoria);
            if (catCompare !== 0) return catCompare;
            return b.fecha - a.fecha;
        });

        let currentColorIndex = 0;
        return sorted.map((m, idx) => {
            const isFirstOfCategory = idx === 0 || m.categoria !== sorted[idx - 1].categoria;
            if (isFirstOfCategory && idx !== 0) {
                currentColorIndex = (currentColorIndex + 1) % 2;
            }
            return {
                ...m,
                isFirstOfCategory,
                colorIndex: currentColorIndex
            };
        });
    }, [costDetails]);

    // --- Lógica de Agrupación y Ordenamiento de Mano de Obra ---
    const laborStats = useMemo(() => {
        if (!costDetails) return [];

        const taskGroups: Record<string, {
            taskName: string;
            totalDuration: number;
            totalCost: number;
            idealTime: number | null;
            workers: Record<string, {
                userName: string;
                duration: number;
                cost: number;
                rate: number;
            }>;
        }> = {};

        costDetails.manoDeObra.forEach(session => {
            if (!taskGroups[session.taskName]) {
                const taskDef = [...availableTasks, ...internalTasks].find(t => t.label === session.taskName);
                const taskId = taskDef?.id;
                const power = costDetails.ot.power;
                const idealTime = taskId ? (suggestedTimes[power as keyof typeof suggestedTimes]?.[taskId] || null) : null;

                taskGroups[session.taskName] = {
                    taskName: session.taskName,
                    totalDuration: 0,
                    totalCost: 0,
                    idealTime: idealTime,
                    workers: {}
                };
            }

            const group = taskGroups[session.taskName];
            group.totalDuration += session.duration;
            group.totalCost += session.subtotal;

            if (!group.workers[session.userName]) {
                group.workers[session.userName] = {
                    userName: session.userName,
                    duration: 0,
                    cost: 0,
                    rate: session.ratePerHour
                };
            }
            group.workers[session.userName].duration += session.duration;
            group.workers[session.userName].cost += session.subtotal;
        });

        const taskMasterOrder = availableTasks.map(t => t.label);

        return Object.values(taskGroups).sort((a, b) => {
            const indexA = taskMasterOrder.indexOf(a.taskName);
            const indexB = taskMasterOrder.indexOf(b.taskName);
            
            if (indexA === -1 && indexB === -1) return a.taskName.localeCompare(b.taskName);
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            
            return indexA - indexB;
        });
    }, [costDetails]);

    const totals = useMemo(() => {
        if (!costDetails) return null;

        const materialsARS = costDetails.totales.materiales * exchangeRate;
        const laborARS = costDetails.totales.manoDeObra;
        
        const extrasARS = extraCosts.reduce((sum, e) => {
            return sum + (e.currency === 'USD' ? e.amount * exchangeRate : e.amount);
        }, 0);

        const totalCostsARS = materialsARS + laborARS + extrasARS;
        const incomeARS = costDetails.ot.montoCotizado || 0;
        const profitARS = incomeARS - totalCostsARS;
        const marginPercent = incomeARS > 0 ? (profitARS / incomeARS) * 100 : 0;

        return {
            materialsARS,
            laborARS,
            extrasARS,
            totalCostsARS,
            incomeARS,
            profitARS,
            marginPercent
        };
    }, [costDetails, exchangeRate, extraCosts]);

    return (
        <TooltipProvider>
            <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                            <HandCoins className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-headline font-black uppercase tracking-tight">Simulador de Costos</h1>
                            <p className="text-muted-foreground font-medium">Lógica Bimonetaria • Análisis de Rentabilidad Real</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-white p-2 pl-4 rounded-2xl border shadow-sm">
                        <Label htmlFor="exchange-rate" className="text-xs font-black uppercase whitespace-nowrap opacity-60">Cotización USD (ARS)</Label>
                        <div className="relative">
                            <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                            <Input 
                                id="exchange-rate"
                                type="number" 
                                className="w-32 pl-8 font-mono font-bold text-lg h-10 border-none bg-emerald-50 focus-visible:ring-emerald-500" 
                                value={exchangeRate}
                                onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                            />
                        </div>
                    </div>
                </div>

                {/* BUSCADOR */}
                <Card className="max-w-6xl mx-auto border-none shadow-md">
                    <CardContent className="p-6">
                        <div className="flex flex-col sm:flex-row items-end gap-4">
                            <div className="grid gap-2 w-full sm:flex-1">
                                <Label htmlFor="ot-search" className="text-xs font-black uppercase opacity-60 px-1">Número de Orden de Trabajo</Label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    <Input
                                        id="ot-search"
                                        placeholder="Ej: 25-0123"
                                        className="pl-10 h-12 text-lg font-mono font-bold"
                                        value={otId}
                                        onChange={(e) => setOtId(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                                    />
                                </div>
                            </div>
                            <Button size="lg" className="h-12 px-10 font-bold" onClick={handleSearch} disabled={isLoading}>
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Search className="h-5 w-5 mr-2" />}
                                CALCULAR RENTABILIDAD
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {costDetails && totals && (
                    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in-50 duration-500">
                        
                        {/* RÓTULO DE IDENTIDAD */}
                        <Card className="border-none shadow-sm bg-background/50 overflow-hidden">
                            <div className="flex flex-col md:flex-row items-center gap-6 p-4">
                                <div className="flex items-center gap-4 border-r pr-6">
                                    <div className="bg-muted p-2 rounded-lg">
                                        <Tag className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-muted-foreground leading-none mb-1">Cliente</p>
                                        <p className="text-xl font-black text-primary leading-none">{costDetails.ot.cliente}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-4 flex-1">
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground leading-none">Equipo</p>
                                        <Badge variant="outline" className="font-bold border-primary/20 text-primary">{costDetails.ot.type}</Badge>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground leading-none">Marca</p>
                                        <p className="text-sm font-bold">{costDetails.ot.marca || 'N/A'}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground leading-none">Potencia</p>
                                        <p className="text-sm font-bold">{costDetails.ot.power}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground leading-none">RPM</p>
                                        <p className="text-sm font-bold">{costDetails.ot.rpm} RPM</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground leading-none">Tensión</p>
                                        <p className="text-sm font-bold">{costDetails.ot.tension}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 bg-primary/5 px-4 py-2 rounded-xl border border-primary/10">
                                    <Settings className="h-4 w-4 text-primary" />
                                    <span className="text-xs font-black font-mono text-primary">{costDetails.ot.id}</span>
                                </div>
                            </div>
                        </Card>

                        {/* DASHBOARD DE RESULTADOS */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <Card className="bg-primary text-primary-foreground border-none shadow-xl overflow-hidden relative">
                                <CardHeader className="pb-2">
                                    <CardDescription className="text-primary-foreground/70 uppercase text-[10px] font-black tracking-widest">Ingresos Totales (ARS)</CardDescription>
                                    <CardTitle className="text-3xl font-black font-mono">{formatCurrencyARS(totals.incomeARS)}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-xs opacity-80 italic">Monto cotizado al cliente</p>
                                </CardContent>
                                <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
                                    <Banknote className="h-24 w-24" />
                                </div>
                            </Card>

                            <Card className="border-none shadow-xl overflow-hidden relative">
                                <CardHeader className="pb-2">
                                    <CardDescription className="uppercase text-[10px] font-black tracking-widest opacity-60">Costos Operativos (ARS)</CardDescription>
                                    <CardTitle className="text-3xl font-black font-mono text-destructive">{formatCurrencyARS(totals.totalCostsARS)}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-1">
                                    <div className="flex justify-between text-[10px] font-bold uppercase opacity-70">
                                        <span>Materiales (USD → ARS)</span>
                                        <span>{formatCurrencyARS(totals.materialsARS)}</span>
                                    </div>
                                    <div className="flex justify-between text-[10px] font-bold uppercase opacity-70">
                                        <span>Mano de Obra (ARS)</span>
                                        <span>{formatCurrencyARS(totals.laborARS)}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className={cn(
                                "border-none shadow-xl overflow-hidden relative transition-colors",
                                totals.profitARS >= 0 ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
                            )}>
                                <CardHeader className="pb-2">
                                    <CardDescription className="text-white/70 uppercase text-[10px] font-black tracking-widest">Utilidad Bruta (ARS)</CardDescription>
                                    <CardTitle className="text-3xl font-black font-mono">{formatCurrencyARS(totals.profitARS)}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-2">
                                        {totals.profitARS >= 0 ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                                        <span className="text-lg font-black">{totals.marginPercent.toFixed(1)}% Margen</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            
                            {/* TABLA DE MATERIALES (USD) - AGRUPADOS */}
                            <Card className="border-none shadow-md">
                                <CardHeader className="bg-muted/30 border-b">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Wrench className="h-5 w-5 text-primary" /> Desglose de Materiales
                                    </CardTitle>
                                    <CardDescription>Consumos agrupados por categoría (Precios en USD)</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="text-[10px] font-black uppercase">Categoría / Material</TableHead>
                                                <TableHead className="text-right text-[10px] font-black uppercase">Cant.</TableHead>
                                                <TableHead className="text-right text-[10px] font-black uppercase">Costo USD</TableHead>
                                                <TableHead className="text-right text-[10px] font-black uppercase">Subtotal ARS</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {groupedMaterials.length > 0 ? groupedMaterials.map((m, idx) => {
                                                const qty = Math.abs(m.cantidad);
                                                const subtotalUSD = qty * (m.costoUnitario || 0);
                                                const subtotalARS = subtotalUSD * exchangeRate;
                                                
                                                const badgeStyle = m.colorIndex === 0 
                                                    ? "bg-primary/10 text-primary border-primary/20" 
                                                    : "bg-accent/10 text-accent border-accent/20";

                                                return (
                                                    <React.Fragment key={m.id}>
                                                        {m.isFirstOfCategory && idx !== 0 && (
                                                            <TableRow className="h-4 bg-muted/10 border-t-2 border-primary/5">
                                                                <TableCell colSpan={4} className="p-0"></TableCell>
                                                            </TableRow>
                                                        )}
                                                        <TableRow className="hover:bg-muted/20">
                                                            <TableCell className="py-3">
                                                                <Badge variant="outline" className={cn("text-[8px] font-black uppercase mb-1 h-4", badgeStyle)}>
                                                                    {m.categoria}
                                                                </Badge>
                                                                <p className="font-bold text-sm leading-tight">{m.itemLabel}</p>
                                                                <p className="text-[10px] text-muted-foreground uppercase">{format(new Date(m.fecha), 'dd/MM/yy')}</p>
                                                            </TableCell>
                                                            <TableCell className="text-right font-medium">
                                                                {qty % 1 !== 0 ? qty.toFixed(3) : qty}
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs">{formatCurrencyUSD(m.costoUnitario)}</TableCell>
                                                            <TableCell className="text-right font-mono font-bold text-emerald-700">{formatCurrencyARS(subtotalARS)}</TableCell>
                                                        </TableRow>
                                                    </React.Fragment>
                                                );
                                            }) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground italic">No hay materiales registrados para esta OT.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                        {groupedMaterials.length > 0 && (
                                            <TableFooter>
                                                <TableRow className="bg-muted/50">
                                                    <TableCell colSpan={3} className="text-right font-black text-[10px] uppercase">Total Materiales:</TableCell>
                                                    <TableCell className="text-right font-mono font-black text-emerald-700">{formatCurrencyARS(totals.materialsARS)}</TableCell>
                                                </TableRow>
                                            </TableFooter>
                                        )}
                                    </Table>
                                </CardContent>
                            </Card>

                            {/* DESGLOSE DE MANO DE OBRA */}
                            <Card className="border-none shadow-md">
                                <CardHeader className="bg-muted/30 border-b">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Users className="h-5 w-5 text-primary" /> Auditoría de Mano de Obra
                                    </CardTitle>
                                    <CardDescription>Tiempos ordenados por flujo de taller (ARS)</CardDescription>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <Accordion type="multiple" className="w-full space-y-2">
                                        {laborStats.length > 0 ? laborStats.map((group, idx) => {
                                            const realHours = group.totalDuration / 3600;
                                            const isOvertime = group.idealTime !== null && realHours > group.idealTime;
                                            const diffHours = group.idealTime ? realHours - group.idealTime : 0;
                                            const workersList = Object.values(group.workers);
                                            
                                            return (
                                                <AccordionItem key={idx} value={`item-${idx}`} className="border rounded-xl px-4 bg-background shadow-sm overflow-hidden">
                                                    <AccordionTrigger className="hover:no-underline py-4">
                                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full pr-4 gap-4 text-left">
                                                            <div className="space-y-1">
                                                                <p className="font-black uppercase text-xs tracking-tight">{group.taskName}</p>
                                                                <div className="flex items-center gap-3">
                                                                    <div className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
                                                                        <Clock className="h-3 w-3" /> {formatHoursAndMinutes(realHours)}
                                                                    </div>
                                                                    {group.idealTime !== null && (
                                                                        <Badge variant={isOvertime ? "destructive" : "secondary"} className="text-[9px] font-black h-5">
                                                                            {isOvertime ? `EXCEDIDO ${formatHoursAndMinutes(diffHours)}` : "DENTRO DE TIEMPO"}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-sm font-black font-mono text-primary">{formatCurrencyARS(group.totalCost)}</p>
                                                                <p className="text-[9px] font-bold text-muted-foreground uppercase">{workersList.length} operario(s)</p>
                                                            </div>
                                                        </div>
                                                    </AccordionTrigger>
                                                    <AccordionContent className="pb-4">
                                                        <Separator className="mb-4" />
                                                        <div className="space-y-3">
                                                            {workersList.map((worker, wIdx) => (
                                                                <div key={wIdx} className="flex items-center justify-between bg-muted/30 p-2 rounded-lg border border-dashed">
                                                                    <div className="flex items-center gap-3">
                                                                        <UserCircle className="h-8 w-8 text-muted-foreground" />
                                                                        <div>
                                                                            <p className="text-xs font-bold uppercase">{worker.userName}</p>
                                                                            <p className="text-[10px] text-muted-foreground">{formatHoursAndMinutes(worker.duration / 3600)} @ {formatCurrencyARS(worker.rate)}/h</p>
                                                                        </div>
                                                                    </div>
                                                                    <span className="font-mono text-xs font-bold text-primary">{formatCurrencyARS(worker.cost)}</span>
                                                                </div>
                                                            ))}
                                                            {group.idealTime !== null && isOvertime && (
                                                                <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3">
                                                                    <AlertTriangle className="h-5 w-5 text-red-600" />
                                                                    <p className="text-[10px] font-medium text-red-800 leading-tight">
                                                                        Impacto de desvío: Esta tarea generó un costo extra de <strong>{formatCurrencyARS((group.totalCost / realHours) * diffHours)}</strong> respecto al tiempo ideal de {formatHoursAndMinutes(group.idealTime)}.
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            );
                                        }) : (
                                            <div className="text-center py-12 text-muted-foreground italic text-sm">No se encontraron registros de mano de obra.</div>
                                        )}
                                    </Accordion>
                                </CardContent>
                                <CardFooter className="bg-muted/50 border-t flex justify-between items-center py-3 px-6">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Inversión Total HH:</span>
                                    <span className="text-sm font-black font-mono text-primary">{formatCurrencyARS(totals.laborARS)}</span>
                                </CardFooter>
                            </Card>

                            {/* GASTOS VARIOS / EXTRAS */}
                            <Card className="border-none shadow-md lg:col-span-2">
                                <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg">Otros Gastos y Ajustes</CardTitle>
                                        <CardDescription>Añada fletes, tornería externa o imprevistos.</CardDescription>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="flex gap-2">
                                            <Input 
                                                placeholder="Descripción..." 
                                                className="w-48 bg-white" 
                                                value={newExtraDesc}
                                                onChange={e => setNewExtraDesc(e.target.value)}
                                            />
                                            <div className="relative">
                                                <Input 
                                                    type="number" 
                                                    placeholder="Monto" 
                                                    className="w-32 bg-white pl-8" 
                                                    value={newExtraAmount}
                                                    onChange={e => setNewExtraAmount(e.target.value)}
                                                />
                                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                                            </div>
                                            <Select value={newExtraCurrency} onValueChange={(v: any) => setNewExtraCurrency(v)}>
                                                <SelectTrigger className="w-24 bg-white"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="ARS">ARS</SelectItem>
                                                    <SelectItem value="USD">USD</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <Button onClick={handleAddExtra} disabled={!newExtraDesc || !newExtraAmount}>
                                                <PlusCircle className="h-4 w-4 mr-2" /> Añadir
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableBody>
                                            {extraCosts.length > 0 ? extraCosts.map((e) => {
                                                const amountARS = e.currency === 'USD' ? e.amount * exchangeRate : e.amount;
                                                return (
                                                    <TableRow key={e.id}>
                                                        <TableCell className="font-medium">{e.description}</TableCell>
                                                        <TableCell className="text-right font-mono text-xs">
                                                            {e.currency === 'USD' ? formatCurrencyUSD(e.amount) : formatCurrencyARS(e.amount)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {e.currency === 'USD' && (
                                                                <Badge variant="outline" className="text-[10px] font-mono border-emerald-200 text-emerald-700 bg-emerald-50">
                                                                    Conv: {formatCurrencyARS(amountARS)}
                                                                </Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveExtra(e.id)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            }) : (
                                                <TableRow>
                                                    <TableCell className="h-12 text-center text-xs text-muted-foreground opacity-50 italic">
                                                        No se han cargado gastos adicionales.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                        {extraCosts.length > 0 && (
                                            <TableFooter>
                                                <TableRow className="bg-muted/50">
                                                    <TableCell colSpan={2} className="text-right font-black text-[10px] uppercase">Total Extras (ARS):</TableCell>
                                                    <TableCell className="text-right font-mono font-black">{formatCurrencyARS(totals.extrasARS)}</TableCell>
                                                    <TableCell />
                                                </TableRow>
                                            </TableFooter>
                                        )}
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {!costDetails && !isLoading && otId.length > 0 && (
                    <div className="max-w-2xl mx-auto py-20 text-center opacity-30 animate-in fade-in duration-1000">
                        <HandCoins className="h-24 w-24 mx-auto mb-4" />
                        <p className="text-xl font-black uppercase tracking-widest">Ingrese una OT para analizar su rentabilidad</p>
                    </div>
                )}
            </div>
        </TooltipProvider>
    );
}
