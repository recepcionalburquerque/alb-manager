"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
    Microscope, Search, Filter, ArrowUpDown, ChevronRight, 
    BarChart3, Settings2, Trash2, Edit3, Loader2, RefreshCw,
    Database, History, Check, Info, TrendingUp, AlertCircle,
    Activity, Gauge, Plus, Zap, Clock
} from "lucide-react";
import { getIdealTimesV2, normalizeRpm, saveIdealTimeV2, getTaskAuditHistory, getIdealTimes, deleteIdealTimeV2, getHistoricalStatsSummary, generateV2Key } from '@/lib/firestore';
import { IdealTimeV2 } from '@/lib/types';
import { availableTasks, equipmentTypes as masterEquipmentTypes, rpmOptions, suggestedTimes } from '@/lib/constants';
import { formatHoursAndMinutes } from '@/lib/utils';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from '@/hooks/use-toast';

const chartConfig = {
    time: {
        label: "Tiempo (h)",
        color: "hsl(var(--primary))",
    },
} satisfies ChartConfig;

export default function IdealTimesLabPage() {
    const [standards, setStandards] = useState<IdealTimeV2[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterTask, setFilterTask] = useState('all');
    const [filterEquipment, setFilterEquipment] = useState('all');
    const [filterPower, setFilterPower] = useState('all');
    const [filterRpm, setFilterRpm] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const { toast } = useToast();

    const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
    const [manualStandard, setManualStandard] = useState({
        type: 'Motor',
        power: '1 HP',
        rpm: '1500',
        taskId: 'bobinado',
        time: ''
    });
    const [auditHistory, setAuditHistory] = useState<any[]>([]);
    const [historicalData, setHistoricalData] = useState<any[]>([]);


    const fetchData = async () => {
        setLoading(true);
        try {
            const [v2Data, savedStats] = await Promise.all([
                getIdealTimesV2(),
                getHistoricalStatsSummary()
            ]);
            setStandards(v2Data);
            setHistoricalData(savedStats);
        } catch (error) {
            console.error("Error fetching standards:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const equipmentTypes = useMemo(() => {
        return masterEquipmentTypes;
    }, []);

    const powerOptions = useMemo(() => {
        return Object.keys(suggestedTimes);
    }, []);

    const rpmValues = useMemo(() => {
        return rpmOptions.filter(r => r !== 'Otras' && r !== 'N/A');
    }, []);

    const filteredStandards = useMemo(() => {
        // Función para extraer valor numérico de potencia
        const getPowerValue = (p: string) => {
            const match = p.match(/(\d+(\.\d+)?)/);
            return match ? parseFloat(match[0]) : 0;
        };

        return [...standards].filter(s => {
            const matchesTask = filterTask === 'all' || s.taskId === filterTask;
            const matchesEquipment = filterEquipment === 'all' || 
                                   s.equipmentType.toLowerCase() === filterEquipment.toLowerCase();
            const matchesPower = filterPower === 'all' || s.power === filterPower;
            const matchesRpm = filterRpm === 'all' || s.rpm === filterRpm;
            return matchesTask && matchesEquipment && matchesPower && matchesRpm;
        }).sort((a, b) => {
            // 1. Tipo de equipo (orden de constants)
            const typeA = masterEquipmentTypes.findIndex(t => t.label.toLowerCase() === a.equipmentType.toLowerCase());
            const typeB = masterEquipmentTypes.findIndex(t => t.label.toLowerCase() === b.equipmentType.toLowerCase());
            if (typeA !== typeB) return typeA - typeB;

            // 2. Potencia (numérico)
            const powA = getPowerValue(a.power);
            const powB = getPowerValue(b.power);
            if (powA !== powB) return powA - powB;

            // 3. RPM (numérico)
            const rpmA = parseInt(a.rpm) || 0;
            const rpmB = parseInt(b.rpm) || 0;
            if (rpmA !== rpmB) return rpmA - rpmB;

            // 4. Tarea (orden de ejecución en constants)
            const taskA = availableTasks.findIndex(t => t.id === a.taskId);
            const taskB = availableTasks.findIndex(t => t.id === b.taskId);
            return taskA - taskB;
        });
    }, [standards, filterTask, filterEquipment, filterPower, filterRpm]);

    // Paginación
    const totalPages = Math.ceil(filteredStandards.length / itemsPerPage);
    const paginatedStandards = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredStandards.slice(start, start + itemsPerPage);
    }, [filteredStandards, currentPage]);

    // Resetear página cuando cambian los filtros
    useEffect(() => {
        setCurrentPage(1);
    }, [filterTask, filterEquipment, filterPower, filterRpm]);



    const handleManualSave = async () => {
        if (!manualStandard.time) return;
        setLoading(true);
        try {
            const key = generateV2Key(manualStandard.type, manualStandard.power, manualStandard.rpm, manualStandard.taskId);
            
            const taskObj = availableTasks.find(t => t.id === manualStandard.taskId);
            const taskLabel = taskObj?.label || manualStandard.taskId;

            const ideal: IdealTimeV2 = {
                id: key,
                equipmentType: manualStandard.type,
                power: manualStandard.power,
                rpm: manualStandard.rpm,
                taskId: manualStandard.taskId, 
                taskLabel: taskLabel,
                time: parseFloat(manualStandard.time),
                isFallback: false,
                capturedAt: Date.now(),
                capturedBy: 'admin-manual',
                version: 1
            };
            await saveIdealTimeV2(ideal);
            toast({ title: "Éxito", description: "Estándar guardado correctamente." });
            setIsManualDialogOpen(false);
            setManualStandard({ type: 'Motor', power: '1 HP', rpm: '1500', taskId: 'bobinado', time: '' });
            fetchData();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (s: IdealTimeV2) => {
        // Normalización agresiva para que los Selects reconozcan los valores
        // No necesitamos legacyMap aquí ya que generateV2Key lo maneja internamente

        // Normalizar Tipo (Capitalize)
        const normalizedType = s.equipmentType.charAt(0).toUpperCase() + s.equipmentType.slice(1).toLowerCase();
        
        // Normalizar Tarea
        const normalizedTaskId = s.taskId;

        setManualStandard({
            type: normalizedType,
            power: s.power,
            rpm: s.rpm,
            taskId: normalizedTaskId,
            time: s.time.toString()
        });
        setIsManualDialogOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Estás seguro de que deseas eliminar este estándar? Esta acción no se puede deshacer.")) return;
        setLoading(true);
        try {
            await deleteIdealTimeV2(id);
            toast({ title: "Eliminado", description: "El estándar ha sido eliminado de la matriz." });
            fetchData();
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo eliminar el estándar", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };



    // Efecto para cargar auditoría en Nivel 3
    useEffect(() => {
        const loadAudit = async () => {
            if (filterEquipment !== 'all' && filterTask !== 'all' && filterPower !== 'all' && filterRpm !== 'all') {
                const hist = await getTaskAuditHistory(filterEquipment, filterPower, filterRpm, filterTask);
                setAuditHistory(hist);
            } else {
                setAuditHistory([]);
            }
        };
        loadAudit();
    }, [filterEquipment, filterTask, filterPower, filterRpm]);

    const chartConfig = useMemo(() => {
        const isLevel3 = filterEquipment !== 'all' && filterTask !== 'all' && filterPower !== 'all' && filterRpm !== 'all';
        return {
            time: { label: isLevel3 ? "Tiempo Real (h)" : "Ingresos", color: "hsl(var(--primary))" },
            ideal: { label: "Estándar Maestro", color: "hsl(var(--secondary))" }
        } as ChartConfig;
    }, [filterEquipment, filterTask, filterPower, filterRpm]);

    const chartUI = useMemo(() => {
        const isL1 = filterEquipment !== 'all' && filterTask === 'all';
        const isL2 = filterEquipment !== 'all' && filterTask !== 'all' && filterPower === 'all';
        const isL3 = filterEquipment !== 'all' && filterTask !== 'all' && filterPower !== 'all' && filterRpm !== 'all';

        if (isL3) {
            const standard = standards.find(s => 
                s.equipmentType.toLowerCase() === filterEquipment.toLowerCase() && 
                s.taskId === filterTask && 
                s.power === filterPower && 
                s.rpm === filterRpm
            );

            return {
                title: "Auditoría de Desvío",
                subtitle: `Últimas 5 OTs: ${filterEquipment} ${filterPower} - ${filterTask}`,
                data: auditHistory.map(h => ({
                    name: h.otNumber,
                    real: h.realTime,
                    ideal: standard?.time || 0
                })),
                type: 'audit',
                icon: <Activity className="h-5 w-5 text-blue-500" />
            };
        }

        if (isL2) {
            const taskLabel = availableTasks.find(t => t.id === filterTask)?.label || '';
            const topEfficiency = historicalData
                .filter(h => h.type.toLowerCase() === filterEquipment.toLowerCase() && h.taskId === filterTask)
                .map(h => {
                    const standard = standards.find(s => s.id === h.key);
                    const diff = standard ? (standard.time - h.avgTime) : 0;
                    return { ...h, diff };
                })
                .sort((a, b) => b.diff - a.diff)
                .slice(0, 5);

            return {
                title: `Eficiencia: ${taskLabel}`,
                subtitle: `Top 5 combinaciones con mejor rendimiento en ${filterEquipment}`,
                data: topEfficiency.map(h => ({
                    name: `${h.power} ${h.rpm}`,
                    time: h.avgTime
                })),
                type: 'efficiency',
                icon: <TrendingUp className="h-5 w-5 text-green-500" />
            };
        }

        if (isL1) {
            const topFrequency = historicalData
                .filter(h => h.type.toLowerCase() === filterEquipment.toLowerCase())
                // Agrupar por potencia/rpm ignorando tarea para frecuencia de ingreso
                .reduce((acc, curr) => {
                    const key = `${curr.power} ${curr.rpm}`;
                    if (!acc[key]) acc[key] = 0;
                    acc[key] += curr.caseCount;
                    return acc;
                }, {} as Record<string, number>);

            const sortedFreq = Object.entries(topFrequency)
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 5);

            return {
                title: "Distribución de Ingresos",
                subtitle: `Equipos ${filterEquipment} con más frecuencia de entrada`,
                data: sortedFreq.map(([name, count]) => ({
                    name,
                    time: count
                })),
                type: 'frequency',
                icon: <Gauge className="h-5 w-5 text-primary" />
            };
        }

        // Default / Nivel 0
        return {
            title: "Distribución de Estándares",
            subtitle: "Top 10 combinaciones con más carga horaria",
            data: filteredStandards.slice(0, 10).map(s => ({
                name: `${s.power} ${s.rpm} ${s.taskLabel.split(' ')[0]}`,
                time: s.time
            })),
            type: 'default',
            icon: <BarChart3 className="h-5 w-5 text-primary" />
        };
    }, [filteredStandards, historicalData, auditHistory, filterEquipment, filterTask, filterPower, filterRpm, standards]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-muted-foreground font-medium animate-pulse">Cargando Laboratorio de Tiempos...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 p-4 md:p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                        <div className="bg-primary/10 p-2 rounded-xl">
                            <Microscope className="h-8 w-8 text-primary" />
                        </div>
                        Laboratorio de Tiempos <span className="text-primary opacity-50 text-xl">V2</span>
                    </h1>
                    <p className="text-muted-foreground mt-1 font-medium">
                        Matriz dinámica de estándares maestros basados en inteligencia operativa.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setIsManualDialogOpen(true)}
                        className="font-bold border-2"
                    >
                        <Plus className="h-4 w-4 mr-2 text-blue-500" /> Crear Manual
                    </Button>                </div>
            </div>

            {/* Stats & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 overflow-hidden border-none shadow-xl bg-gradient-to-br from-background to-muted/30">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-lg font-bold flex items-center gap-2">
                                    {chartUI.icon} {chartUI.title}
                                </CardTitle>
                                <CardDescription>{chartUI.subtitle}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[250px] w-full mt-4">
                            {chartUI.data.length > 0 ? (
                                <ChartContainer config={chartConfig}>
                                    <BarChart data={chartUI.data}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                                        <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                                        <YAxis fontSize={10} tickLine={false} axisLine={false} unit={chartUI.type === 'frequency' ? '' : 'h'} />
                                        <ChartTooltip content={<ChartTooltipContent />} />
                                        {chartUI.type === 'audit' ? (
                                            <>
                                                <Bar dataKey="ideal" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} name="Estándar Maestro" />
                                                <Bar dataKey="real" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Tiempo Real" />
                                            </>
                                        ) : (
                                            <Bar dataKey="time" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                        )}
                                    </BarChart>
                                </ChartContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground italic">
                                    Sin datos suficientes para esta combinación.
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card className="border-none shadow-xl bg-primary text-primary-foreground overflow-hidden relative">
                        <div className="absolute right-[-20px] top-[-20px] opacity-10">
                            <Microscope size={120} />
                        </div>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-3xl font-black">{standards.length}</CardTitle>
                            <CardDescription className="text-primary-foreground/70 font-bold uppercase text-[10px] tracking-widest">
                                Estándares Capturados
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs opacity-80 leading-relaxed">
                                Tu matriz dinámica se está poblando orgánicamente. Cada captura mejora la precisión de tus cotizaciones y KPIs.
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-xl">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                                <Filter className="h-4 w-4" /> Filtros Rápidos
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-2">
                            <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase opacity-50 ml-1">Tipo de Equipo</span>
                                <Select value={filterEquipment} onValueChange={setFilterEquipment}>
                                    <SelectTrigger className="h-10 rounded-lg">
                                        <SelectValue placeholder="Seleccionar Equipo" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos los Equipos</SelectItem>
                                        {equipmentTypes.map(type => (
                                            <SelectItem key={type.id} value={type.label}>{type.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase opacity-50 ml-1">Tarea Específica</span>
                                <Select value={filterTask} onValueChange={setFilterTask}>
                                    <SelectTrigger className="h-10 rounded-lg">
                                        <SelectValue placeholder="Seleccionar Tarea" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todas las Tareas</SelectItem>
                                        {availableTasks.map(t => (
                                            <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <span className="text-[10px] font-bold uppercase opacity-50 ml-1">Potencia</span>
                                    <Select value={filterPower} onValueChange={setFilterPower}>
                                        <SelectTrigger className="h-10 rounded-lg">
                                            <SelectValue placeholder="Potencia" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todas</SelectItem>
                                            {powerOptions.map(p => (
                                                <SelectItem key={p} value={p}>{p}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <span className="text-[10px] font-bold uppercase opacity-50 ml-1">RPM</span>
                                    <Select value={filterRpm} onValueChange={setFilterRpm}>
                                        <SelectTrigger className="h-10 rounded-lg">
                                            <SelectValue placeholder="RPM" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todas</SelectItem>
                                            {rpmValues.map(r => (
                                                <SelectItem key={r} value={r}>{r}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Matriz Table */}
            <Card className="border-none shadow-2xl overflow-hidden">
                <CardHeader className="bg-muted/30 pb-4 border-b">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-bold">Matriz de Estándares Maestros</CardTitle>
                        <Badge variant="outline" className="font-mono">{filteredStandards.length} resultados</Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-muted/10">
                                <TableRow>
                                    <TableHead className="font-bold text-xs uppercase">Combinación Técnica</TableHead>
                                    <TableHead className="font-bold text-xs uppercase text-center">Velocidad</TableHead>
                                    <TableHead className="font-bold text-xs uppercase text-center">Tarea</TableHead>
                                    <TableHead className="font-bold text-xs uppercase text-right">Tiempo Ideal</TableHead>
                                    <TableHead className="font-bold text-xs uppercase text-center">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedStandards.length > 0 ? paginatedStandards.map((s) => (
                                    <TableRow key={s.id} className="hover:bg-primary/5 transition-colors group">
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-sm uppercase">{s.equipmentType}</span>
                                                <span className="text-[11px] text-muted-foreground font-medium">{s.power}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <Badge variant="secondary" className="font-mono text-[10px]">
                                                {s.rpm} RPM
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-center font-medium text-xs">
                                            {s.taskLabel}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span className="font-black text-primary font-mono text-base">
                                                {formatHoursAndMinutes(s.time)}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                                                    onClick={() => handleEdit(s)}
                                                >
                                                    <Edit3 className="h-4 w-4" />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                    onClick={() => handleDelete(s.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                                            No se encontraron estándares con los filtros seleccionados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-muted/10 border-t p-4 flex flex-col gap-4">
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 w-full">
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="font-bold text-[10px]"
                            >
                                Anterior
                            </Button>
                            <span className="text-[11px] font-bold px-4">
                                Página {currentPage} de {totalPages}
                            </span>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="font-bold text-[10px]"
                            >
                                Siguiente
                            </Button>
                        </div>
                    )}
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest flex items-center justify-center gap-2">
                        <Microscope className="h-3 w-3" /> Fin del Laboratorio de Inteligencia
                    </p>
                </CardFooter>
            </Card>


            {/* Dialogo de Carga Manual */}
            <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Plus className="h-5 w-5 text-blue-500" /> Crear Estándar Manual
                        </DialogTitle>
                        <DialogDescription>
                            Define un estándar maestro sin depender del historial.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground">Tipo de Equipo</Label>
                                <Select value={manualStandard.type} onValueChange={(v) => setManualStandard({...manualStandard, type: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {masterEquipmentTypes.map(t => <SelectItem key={t.id} value={t.label}>{t.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground">Tarea</Label>
                                <Select value={manualStandard.taskId} onValueChange={(v) => setManualStandard({...manualStandard, taskId: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {availableTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground">Potencia</Label>
                                <Select value={manualStandard.power} onValueChange={(v) => setManualStandard({...manualStandard, power: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {Object.keys(suggestedTimes).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground">RPM</Label>
                                <Select value={manualStandard.rpm} onValueChange={(v) => setManualStandard({...manualStandard, rpm: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {rpmOptions.map(r => <SelectItem key={r} value={r}>{r} RPM</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase text-muted-foreground">Tiempo Ideal (Horas)</Label>
                            <div className="relative">
                                <Input 
                                    type="number" 
                                    placeholder="Ej: 3.5" 
                                    value={manualStandard.time} 
                                    onChange={(e) => setManualStandard({...manualStandard, time: e.target.value})}
                                    className="pl-10 h-12 text-lg font-black"
                                />
                                <Clock className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsManualDialogOpen(false)} className="font-bold">Cancelar</Button>
                        <Button 
                            className="bg-blue-600 hover:bg-blue-700 font-bold" 
                            onClick={handleManualSave}
                            disabled={!manualStandard.time || loading}
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                            Guardar Estándar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
