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
import { getIdealTimesV2, normalizeRpm, analyzeHistoricalTasks, saveIdealTimeV2, getTaskAuditHistory, getIdealTimes, deleteIdealTimeV2, getHistoricalStatsSummary, saveHistoricalStatsSummary } from '@/lib/firestore';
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

    // Estado para Gráficas y Analizador
    const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
    const [seeding, setSeeding] = useState(false);
    const [manualStandard, setManualStandard] = useState({
        type: 'Motor',
        power: '1 HP',
        rpm: '1500',
        taskId: 'bobinado',
        time: ''
    });
    const [auditHistory, setAuditHistory] = useState<any[]>([]);
    const [historicalData, setHistoricalData] = useState<any[]>([]);
    const [isAnalyzerOpen, setIsAnalyzerOpen] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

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

    const handleAnalyze = async () => {
        setAnalyzing(true);
        setIsAnalyzerOpen(true);
        setSelectedKeys(new Set());
        try {
            const data = await analyzeHistoricalTasks();
            setHistoricalData(data); // Actualizamos los datos para las gráficas
            setSuggestions(data.filter(s => !s.existingV2));
            await saveHistoricalStatsSummary(data); // Guardamos la "foto" para futuras visitas
            toast({ title: "Análisis Completado", description: "Se ha actualizado el resumen estadístico maestro." });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo analizar el historial", variant: "destructive" });
        } finally {
            setAnalyzing(false);
        }
    };

    const handleManualSave = async () => {
        if (!manualStandard.time) return;
        setLoading(true);
        try {
            const taskId = manualStandard.taskId;
            // Traductor de IDs viejos a nuevos para evitar truncados
            const legacyMap: Record<string, string> = {
                'armado': 'armado_ensayos',
                'cortado': 'cortado_aislado',
                'desarmado': 'desarmado_presupuesto',
                'raspado': 'raspado_armado_bornera',
                'inspeccion': 'inspeccion_ensayos_informes'
            };
            const normalizedTaskId = legacyMap[taskId] || taskId;
            const taskLabel = availableTasks.find(t => t.id === normalizedTaskId)?.label || taskId;
            
            const key = `${manualStandard.type}_${manualStandard.power}_${manualStandard.rpm}_${normalizedTaskId}`.toLowerCase().replace(/\s+/g, '_');
            
            const ideal: IdealTimeV2 = {
                id: key,
                equipmentType: manualStandard.type,
                power: manualStandard.power,
                rpm: manualStandard.rpm,
                taskId: normalizedTaskId, // Guardamos siempre el ID oficial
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
        const legacyMap: Record<string, string> = {
            'armado': 'armado_ensayos',
            'cortado': 'cortado_aislado',
            'desarmado': 'desarmado_presupuesto',
            'raspado': 'raspado_armado_bornera',
            'inspeccion': 'inspeccion_ensayos_informes'
        };

        // Normalizar Tipo (Capitalize)
        const normalizedType = s.equipmentType.charAt(0).toUpperCase() + s.equipmentType.slice(1).toLowerCase();
        
        // Normalizar Tarea
        const normalizedTaskId = legacyMap[s.taskId] || s.taskId;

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

    const handleSeedMotors = async () => {
        if (!confirm("Esto clonará todos tus tiempos de V1 a las combinaciones Motor 1500 y 3000 RPM. ¿Continuar?")) return;
        setSeeding(true);
        try {
            const v1Standards = await getIdealTimes();
            let count = 0;
            for (const s of v1Standards) {
                const taskId = s.id.split('-')[1];
                const power = s.id.split('-')[0];
                
                // Sembrar para 1500 y 3000
                const rpms = ['1500', '3000'];
                const legacyMap: Record<string, string> = {
                    'armado': 'armado_ensayos',
                    'cortado': 'cortado_aislado',
                    'desarmado': 'desarmado_presupuesto',
                    'raspado': 'raspado_armado_bornera',
                    'inspeccion': 'inspeccion_ensayos_informes'
                };
                const normalizedTaskId = legacyMap[taskId] || taskId;
                const taskLabel = availableTasks.find(t => t.id === normalizedTaskId)?.label || normalizedTaskId;

                for (const rpm of rpms) {
                    const key = `motor_${power}_${rpm}_${normalizedTaskId}`.toLowerCase().replace(/\s+/g, '_');
                    const ideal: IdealTimeV2 = {
                        id: key,
                        equipmentType: 'Motor',
                        power: power,
                        rpm: rpm,
                        taskId: normalizedTaskId,
                        taskLabel: taskLabel,
                        time: s.time ?? 0,
                        isFallback: false,
                        capturedAt: Date.now(),
                        capturedBy: 'system-seeder-v1',
                        version: 1
                    };
                    await saveIdealTimeV2(ideal);
                    count++;
                }
            }
            toast({ title: "Sembrado Completado", description: `Se crearon ${count} estándares de motores.` });
            fetchData();
        } catch (error) {
            console.error(error);
        } finally {
            setSeeding(false);
        }
    };

    const groupedSuggestions = useMemo(() => {
        const groups: Record<string, Record<string, any[]>> = {};
        
        // Función para extraer el valor numérico de la potencia para ordenar
        const getPowerValue = (p: string) => {
            const match = p.match(/(\d+(\.\d+)?)/);
            return match ? parseFloat(match[0]) : 0;
        };

        suggestions.forEach(s => {
            if (!groups[s.type]) groups[s.type] = {};
            const comboKey = `${s.power} | ${s.rpm} RPM`;
            if (!groups[s.type][comboKey]) groups[s.type][comboKey] = [];
            groups[s.type][comboKey].push(s);
        });

        // Ordenar las llaves de cada tipo por valor de potencia numérico
        const sortedGroups: Record<string, Record<string, any[]>> = {};
        Object.keys(groups).sort().forEach(type => {
            sortedGroups[type] = {};
            Object.keys(groups[type])
                .sort((a, b) => getPowerValue(a) - getPowerValue(b))
                .forEach(combo => {
                    sortedGroups[type][combo] = groups[type][combo];
                });
        });

        return sortedGroups;
    }, [suggestions]);

    const toggleSelection = (key: string) => {
        const newSet = new Set(selectedKeys);
        if (newSet.has(key)) newSet.delete(key);
        else newSet.add(key);
        setSelectedKeys(newSet);
    };

    const toggleCombo = (comboTasks: any[], checked: boolean) => {
        const newSet = new Set(selectedKeys);
        comboTasks.forEach(t => {
            if (checked) newSet.add(t.key);
            else newSet.delete(t.key);
        });
        setSelectedKeys(newSet);
    };

    const toggleType = (typeCombos: Record<string, any[]>, checked: boolean) => {
        const newSet = new Set(selectedKeys);
        Object.values(typeCombos).forEach(comboTasks => {
            comboTasks.forEach(t => {
                if (checked) newSet.add(t.key);
                else newSet.delete(t.key);
            });
        });
        setSelectedKeys(newSet);
    };

    const handleBulkAdopt = async () => {
        if (selectedKeys.size === 0) return;
        setLoading(true);
        try {
            const tasksToAdopt = suggestions.filter(s => selectedKeys.has(s.key));
            for (const s of tasksToAdopt) {
                const ideal: IdealTimeV2 = {
                    id: s.key,
                    equipmentType: s.type,
                    power: s.power,
                    rpm: s.rpm,
                    taskId: s.taskId,
                    taskLabel: s.taskLabel,
                    time: s.avgTime,
                    isFallback: false,
                    capturedAt: Date.now(),
                    capturedBy: 'system-bulk-analyzer',
                    version: 1
                };
                await saveIdealTimeV2(ideal);
            }
            toast({ title: "Éxito", description: `${selectedKeys.size} estándares adoptados correctamente.` });
            setIsAnalyzerOpen(false);
            fetchData();
        } catch (error) {
            console.error(error);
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
                    </Button>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleSeedMotors}
                        disabled={seeding}
                        className="font-bold border-2 group"
                    >
                        <Zap className={`h-4 w-4 mr-2 ${seeding ? 'animate-pulse' : 'text-amber-500'}`} />
                        {seeding ? "Sembrando..." : "Sembrar Motores V1"}
                    </Button>
                    <Button 
                        size="sm" 
                        variant="secondary"
                        onClick={handleAnalyze}
                        className="font-black bg-blue-500 text-white hover:bg-blue-600 shadow-lg"
                    >
                        <Database className="h-4 w-4 mr-2" /> Analizador de Historial
                    </Button>
                </div>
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

            {/* DIALOG DEL ANALIZADOR DE HISTORIAL */}
            <Dialog open={isAnalyzerOpen} onOpenChange={setIsAnalyzerOpen}>
                <DialogContent className="sm:max-w-4xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="p-6 bg-blue-500 text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg">
                                <History className="h-6 w-6" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-black uppercase">Analizador de Inteligencia Histórica</DialogTitle>
                                <DialogDescription className="text-blue-100 font-medium">
                                    Escaneando promedios reales de OTs finalizadas con Tipo y RPM definidos.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto p-0">
                        {analyzing ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-4">
                                <RefreshCw className="h-12 w-12 animate-spin text-blue-500" />
                                <div className="text-center space-y-1">
                                    <p className="font-black text-blue-600 animate-pulse text-lg">PROCESANDO HISTORIAL</p>
                                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Filtrando re-trabajos y normalizando promedios...</p>
                                </div>
                            </div>
                        ) : suggestions.length > 0 ? (
                            <div className="space-y-0">
                                <div className="bg-blue-50 border-b border-blue-100 p-6 flex items-start gap-4">
                                    <div className="bg-blue-500 p-2 rounded-lg text-white">
                                        <Info className="h-5 w-5" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-sm text-blue-900 leading-tight font-bold">
                                            Se han detectado <span className="px-2 py-0.5 bg-blue-600 text-white rounded-full mx-1">{suggestions.length}</span> potenciales estándares maestros.
                                        </p>
                                        <p className="text-[11px] text-blue-700/70 font-medium">
                                            Usa los selectores por categoría para adopción masiva o revisa caso por caso.
                                        </p>
                                    </div>
                                </div>

                                <Accordion type="multiple" className="w-full">
                                    {Object.entries(groupedSuggestions).map(([type, combos]) => {
                                        const typeKeys = Object.values(combos).flat().map(t => t.key);
                                        const allTypeSelected = typeKeys.every(k => selectedKeys.has(k));
                                        const someTypeSelected = typeKeys.some(k => selectedKeys.has(k)) && !allTypeSelected;

                                        return (
                                            <AccordionItem key={type} value={type} className="border-b px-6">
                                                <div className="flex items-center gap-3">
                                                    <Checkbox 
                                                        id={`type-${type}`} 
                                                        checked={allTypeSelected}
                                                        onCheckedChange={(checked) => toggleType(combos, !!checked)}
                                                        className={someTypeSelected ? "opacity-50" : ""}
                                                    />
                                                    <AccordionTrigger className="hover:no-underline py-4 flex-1">
                                                        <div className="flex items-center gap-4 text-left">
                                                            <span className="font-black text-sm uppercase tracking-wider">{type}</span>
                                                            <Badge variant="secondary" className="font-mono text-[10px]">{Object.keys(combos).length} combinaciones</Badge>
                                                        </div>
                                                    </AccordionTrigger>
                                                </div>
                                                <AccordionContent className="pb-6 pl-8 border-l-2 border-muted ml-2 space-y-4">
                                                    {Object.entries(combos).map(([combo, tasks]) => {
                                                        const allComboSelected = tasks.every(t => selectedKeys.has(t.key));
                                                        const someComboSelected = tasks.some(t => selectedKeys.has(t.key)) && !allComboSelected;

                                                        return (
                                                            <div key={combo} className="space-y-3">
                                                                <div className="flex items-center gap-3 bg-muted/30 p-2 rounded-lg pr-4">
                                                                    <Checkbox 
                                                                        id={`combo-${combo}`} 
                                                                        checked={allComboSelected}
                                                                        onCheckedChange={(checked) => toggleCombo(tasks, !!checked)}
                                                                        className={someComboSelected ? "opacity-50" : ""}
                                                                    />
                                                                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-tight">{combo}</span>
                                                                </div>
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-8">
                                                                    {tasks.map(s => (
                                                                        <div 
                                                                            key={s.key} 
                                                                            onClick={() => toggleSelection(s.key)}
                                                                            className={`p-3 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${selectedKeys.has(s.key) ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-200' : 'hover:bg-muted/50'}`}
                                                                        >
                                                                            <div className="flex items-center gap-3">
                                                                                <Checkbox checked={selectedKeys.has(s.key)} onCheckedChange={() => toggleSelection(s.key)} />
                                                                                <div className="space-y-0.5">
                                                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">{s.taskLabel}</p>
                                                                                    <p className="text-[9px] opacity-60 font-medium">{s.caseCount} casos analizados</p>
                                                                                </div>
                                                                            </div>
                                                                            <span className="font-black text-blue-600 font-mono">{s.avgTime.toFixed(1)}h</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </AccordionContent>
                                            </AccordionItem>
                                        );
                                    })}
                                </Accordion>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-24 text-muted-foreground italic">
                                <Check className="h-16 w-16 mb-4 opacity-10" />
                                <p className="text-sm font-medium">No se encontraron nuevas sugerencias coherentes en el historial.</p>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="p-6 bg-muted/20 border-t flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Button variant="ghost" onClick={() => setIsAnalyzerOpen(false)} className="font-bold text-xs uppercase tracking-widest opacity-60">
                                Cancelar
                            </Button>
                        </div>
                        <Button 
                            className="bg-blue-600 hover:bg-blue-700 h-12 px-8 font-black text-white shadow-xl shadow-blue-200 disabled:opacity-30 transition-all"
                            onClick={handleBulkAdopt}
                            disabled={selectedKeys.size === 0}
                        >
                            {selectedKeys.size > 0 ? (
                                <>ADOPTAR {selectedKeys.size} ESTÁNDARES SELECCIONADOS</>
                            ) : (
                                <>SELECCIONA PARA ADOPTAR</>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
