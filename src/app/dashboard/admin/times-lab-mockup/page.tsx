// src/app/dashboard/admin/times-lab-mockup/page.tsx
'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { 
    Clock, 
    Users, 
    Wrench, 
    Microscope, 
    Database, 
    TrendingDown, 
    TrendingUp, 
    Search, 
    Settings2, 
    Info, 
    BarChart3, 
    CheckCircle2, 
    User,
    ArrowRight,
    Save,
    Trophy,
    PlusCircle,
    Smartphone,
    Zap,
    AlertTriangle,
    Check,
    PauseCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { PriorityIcon } from '@/components/priority-icon';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";

// --- Mock Data para Simulación ---

const mockOt = {
    id: '26-4690',
    cliente: 'ACINDAR S.A.',
    type: 'Bomba Multietapa',
    power: '75 HP',
    rpm: '3000',
    status: 'En Proceso',
    prioridad: 'Alto' as const,
    tasks: [
        { 
            label: 'Desarmado y presupuesto', 
            real: 4.5, 
            ideal: 4.5, 
            fallback: false,
            participants: [
                { name: 'Paez Alberto', time: '3h 30min' },
                { name: 'Nuñez Victor', time: '1h 0min' }
            ]
        },
        { 
            label: 'Bobinado', 
            real: 38.2, 
            ideal: 36, 
            fallback: true,
            plus: 4,
            plusReason: 'Marca crítica (ranuras estrechas)',
            participants: [
                { name: 'Figueroa Emmanuel', time: '30h 0min' },
                { name: 'Paez Gabriel', time: '8h 12min' }
            ]
        },
        { 
            label: 'Mecanizado y tornería', 
            real: 18.5, 
            ideal: null, 
            fallback: false,
            participants: [
                { name: 'Oscari Luis', time: '18h 30min' }
            ]
        },
        { 
            label: 'Armado / ensayos', 
            real: 10.2, 
            ideal: 10, 
            fallback: false,
            participants: [
                { name: 'Figueroa Emmanuel', time: '10h 12min' }
            ]
        },
    ]
};

const mockLabData = {
    currentIdeal: 12,
    averageReal: 13.4,
    caseCount: 15,
    starOperator: 'Figueroa Emmanuel',
    history: [
        { date: '20/05', op: 'Paez Alberto', time: 12.5 },
        { date: '15/05', op: 'Nuñez Victor', time: 14.2 },
        { date: '10/05', op: 'Oscari Luis', time: 13.1 },
    ],
    chartData: [
        { month: 'Ene', ideal: 12, real: 14.5 },
        { month: 'Feb', ideal: 12, real: 13.8 },
        { month: 'Mar', ideal: 12, real: 13.2 },
        { month: 'Abr', ideal: 12, real: 13.5 },
        { month: 'May', ideal: 12, real: 12.8 },
    ]
};

// Helper para el mockup
const getMockPerformance = (ideal: number | null, real: number, plus: number = 0) => {
    if (ideal === null || ideal === 0) return { label: 'N/A', color: 'bg-gray-400' };
    const totalIdeal = ideal + plus;
    const ratio = real / totalIdeal;
    if (ratio < 0.9) return { label: 'Eficiente', color: 'bg-green-500 hover:bg-green-500 text-white' };
    if (ratio <= 1.1) return { label: 'Normal', color: 'bg-yellow-500 hover:bg-yellow-500 text-white' };
    return { label: 'Lento', color: 'bg-red-500 hover:bg-red-500 text-white' };
};

const chartConfig = {
    ideal: {
        label: "Tiempo Ideal",
        color: "hsl(var(--primary))",
    },
    real: {
        label: "Promedio Real",
        color: "#10b981",
    },
} satisfies ChartConfig;

export default function TimesLabMockupPage() {
    const [activeTab, setActiveTab] = useState('capture');
    const [isCaptureDialogOpen, setIsCaptureDialogOpen] = useState(false);
    const [isPlusDialogOpen, setIsPlusDialogOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [manualTime, setManualTime] = useState('');
    const [plusHours, setPlusHours] = useState('4');
    const [plusReason, setPlusReason] = useState('Complejidad constructiva por marca importada');

    const handleOpenCapture = (task: any) => {
        setSelectedTask(task);
        setManualTime(task.real.toString());
        setIsCaptureDialogOpen(true);
    };

    return (
        <TooltipProvider>
            <div className="p-4 md:p-8 space-y-8 bg-muted/30 min-h-screen pb-24">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                            <Microscope className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-headline font-black uppercase tracking-tight">Laboratorio de Tiempos</h1>
                            <p className="text-muted-foreground font-medium italic">Simulación de Inteligencia de Datos v2.0</p>
                        </div>
                    </div>
                    <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300 h-8 px-4 font-bold animate-pulse">
                        MODO SIMULACIÓN
                    </Badge>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="max-w-6xl mx-auto space-y-6">
                    <TabsList className="grid w-full grid-cols-3 h-14 p-1 bg-muted rounded-2xl shadow-inner">
                        <TabsTrigger value="capture" className="rounded-xl data-[state=active]:shadow-md font-bold text-base uppercase tracking-tight">
                            <Database className="mr-2 h-5 w-5" /> Captura de Bolillas
                        </TabsTrigger>
                        <TabsTrigger value="complexity" className="rounded-xl data-[state=active]:shadow-md font-bold text-base uppercase tracking-tight">
                            <Zap className="mr-2 h-5 w-5" /> Plus de Dificultad
                        </TabsTrigger>
                        <TabsTrigger value="lab" className="rounded-xl data-[state=active]:shadow-md font-bold text-base uppercase tracking-tight">
                            <BarChart3 className="mr-2 h-5 w-5" /> Torre de Control
                        </TabsTrigger>
                    </TabsList>

                    {/* 1. VISTA DE CAPTURA */}
                    <TabsContent value="capture" className="animate-in fade-in-50 duration-500">
                        <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                            <CardHeader className="bg-background border-b pb-6">
                                <CardTitle>Resumen de Órdenes de Trabajo (Vista Simulada)</CardTitle>
                                <CardDescription>Punto de captura pasiva para nuevas combinaciones técnicas.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                <Accordion type="single" collapsible defaultValue="ot-1" className="w-full">
                                    <AccordionItem value="ot-1" className="border rounded-2xl px-4 bg-muted/10 mb-4 overflow-hidden shadow-sm">
                                        <AccordionTrigger className="hover:no-underline py-6">
                                            <div className="flex flex-row items-center justify-between w-full pr-6 text-left">
                                                <div className="flex-1 space-y-1">
                                                    <div className="flex items-center gap-4">
                                                        <span className="font-mono font-black text-xl text-primary">{mockOt.id}</span>
                                                        <span className="text-muted-foreground font-bold">({mockOt.cliente})</span>
                                                        <Badge variant="outline" className="border-blue-500 text-blue-600 font-bold">{mockOt.status}</Badge>
                                                        <PriorityIcon priority={mockOt.prioridad} />
                                                    </div>
                                                    <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                                        {mockOt.type} - {mockOt.power} - {mockOt.rpm} RPM
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-6 text-sm font-bold">
                                                    <div className="flex flex-col items-end">
                                                        <span className="text-muted-foreground text-[10px] uppercase">Progreso Total</span>
                                                        <span><Clock className="inline h-4 w-4 mr-1" /> 71h 24m / 50h 30m</span>
                                                    </div>
                                                    <Badge className="bg-red-500 h-8 px-4 text-white font-black">LENTO</Badge>
                                                </div>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-6">
                                            <div className="mb-4 px-2 py-3 bg-background rounded-lg border-l-4 border-primary flex items-center gap-3">
                                                <Users className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-sm font-bold">Intervinieron:</span>
                                                <span className="text-sm text-muted-foreground uppercase">PAEZ ALBERTO, NUÑEZ VICTOR, FIGUEROA EMMANUEL, PAEZ GABRIEL, OSCARI LUIS</span>
                                            </div>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="bg-background/50">
                                                        <TableHead className="font-black uppercase text-[10px]">Tarea</TableHead>
                                                        <TableHead className="font-black uppercase text-[10px]">Usuario(s)</TableHead>
                                                        <TableHead className="font-black uppercase text-[10px]">T. Real</TableHead>
                                                        <TableHead className="font-black uppercase text-[10px]">T. Esperado</TableHead>
                                                        <TableHead className="font-black uppercase text-[10px]">Rendimiento</TableHead>
                                                        <TableHead className="text-right font-black uppercase text-[10px]">Acciones</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {mockOt.tasks.map((task, i) => {
                                                        const perf = getMockPerformance(task.ideal, task.real, task.plus);
                                                        return (
                                                            <TableRow key={i} className="group transition-colors hover:bg-background">
                                                                <TableCell className="font-bold">{task.label}</TableCell>
                                                                <TableCell>
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <span className="cursor-help hover:underline decoration-primary/30 text-sm font-medium">
                                                                                {task.participants.map(p => p.name).join(', ')}
                                                                            </span>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <div className="space-y-1 p-1">
                                                                                <p className="font-bold border-b pb-1 mb-1">Aporte Total por Operario:</p>
                                                                                {task.participants.map(p => (
                                                                                    <div key={p.name} className="flex justify-between gap-4 text-xs">
                                                                                        <span>{p.name}:</span>
                                                                                        <span className="font-mono font-bold">{p.time}</span>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TableCell>
                                                                <TableCell className="font-mono text-sm">{formatHoursAndMinutes(task.real)}</TableCell>
                                                                <TableCell>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={cn(
                                                                            "font-mono text-sm",
                                                                            task.fallback && "italic text-muted-foreground",
                                                                            !task.ideal && "text-destructive font-black"
                                                                        )}>
                                                                            {task.ideal ? formatHoursAndMinutes(task.ideal + (task.plus || 0)) : 'N/A'}
                                                                        </span>
                                                                        {task.fallback && (
                                                                            <Tooltip>
                                                                                <TooltipTrigger><Info className="h-3.5 w-3.5 text-muted-foreground" /></TooltipTrigger>
                                                                                <TooltipContent>Usando referencia de: Motor {mockOt.power}</TooltipContent>
                                                                            </Tooltip>
                                                                        )}
                                                                        {task.plus && (
                                                                            <Tooltip>
                                                                                <TooltipTrigger><Badge variant="outline" className="h-5 px-1 border-emerald-500 text-emerald-600 font-black">+{task.plus}h</Badge></TooltipTrigger>
                                                                                <TooltipContent>{task.plusReason}</TooltipContent>
                                                                            </Tooltip>
                                                                        )}
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Badge className={cn("text-[10px] font-bold h-6", perf.color)}>
                                                                        {perf.label}
                                                                    </Badge>
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    <Button 
                                                                        variant="outline" 
                                                                        size="sm" 
                                                                        className={cn(
                                                                            "h-8 rounded-lg gap-2 font-bold",
                                                                            (!task.ideal || task.fallback) && "border-primary text-primary bg-primary/5 hover:bg-primary/10"
                                                                        )}
                                                                        onClick={() => handleOpenCapture(task)}
                                                                    >
                                                                        <Microscope className="h-4 w-4" /> 
                                                                        {(!task.ideal || task.fallback) ? 'Capturar' : 'Ajustar'}
                                                                    </Button>
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* 2. AJUSTE DE COMPLEJIDAD */}
                    <TabsContent value="complexity" className="animate-in fade-in-50 duration-500 space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            
                            {/* CONSOLA DEL COORDINADOR */}
                            <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                                <CardHeader className="bg-primary text-white">
                                    <CardTitle className="text-lg flex items-center gap-2"><Settings2 /> Consola del Coordinador</CardTitle>
                                    <CardDescription className="text-white/70">Herramienta para otorgar plus de tiempo por dificultad técnica.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-6 space-y-6">
                                    <div className="p-4 bg-muted/50 rounded-2xl border border-dashed border-primary/20 space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h4 className="font-black text-sm uppercase tracking-widest text-primary">Tareas Habilitadas OT {mockOt.id}</h4>
                                            <Badge variant="outline" className="bg-white">Bomba 75HP</Badge>
                                        </div>
                                        <div className="space-y-2">
                                            {mockOt.tasks.filter(t => t.label === 'Bobinado').map((t, i) => (
                                                <div key={i} className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border group hover:border-primary/50 transition-all">
                                                    <div>
                                                        <p className="font-bold text-sm uppercase">{t.label}</p>
                                                        <p className="text-[10px] text-muted-foreground uppercase font-black">Ideal: {t.ideal}hs</p>
                                                    </div>
                                                    <Button 
                                                        className="font-black gap-2 h-10 px-6 rounded-xl shadow-lg hover:scale-105 transition-transform"
                                                        onClick={() => setIsPlusDialogOpen(true)}
                                                    >
                                                        <PlusCircle className="h-4 w-4" /> ASIGNAR PLUS
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-100 rounded-2xl text-blue-800">
                                        <Info className="h-5 w-5 flex-shrink-0" />
                                        <p className="text-xs font-medium leading-relaxed">
                                            Otorgar un plus permite que el operario vea un objetivo realista sin afectar el estándar maestro del Laboratorio.
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* VISTA DEL OPERARIO (SMARTPHONE) */}
                            <Card className="border-none shadow-2xl rounded-[3rem] overflow-hidden max-w-[380px] mx-auto bg-slate-900 p-3 ring-8 ring-slate-800">
                                <div className="bg-background h-full w-full rounded-[2.5rem] overflow-hidden flex flex-col">
                                    <div className="h-6 bg-slate-900 w-32 mx-auto rounded-b-xl mb-4" /> {/* Notch */}
                                    <div className="px-6 py-2 flex-1 space-y-6">
                                        <header className="space-y-1">
                                            <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Tarea en Curso</p>
                                            <h3 className="text-2xl font-black leading-tight uppercase tracking-tighter">Bobinado</h3>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="secondary" className="font-mono text-[10px]">OT {mockOt.id}</Badge>
                                                <Badge variant="outline" className="text-[10px] border-red-200 text-red-600 font-bold uppercase">Urgente</Badge>
                                            </div>
                                        </header>

                                        <div className="bg-muted/30 rounded-3xl p-6 text-center border-2 border-dashed border-primary/10">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-2">Tiempo Transcurrido</p>
                                            <div className="text-5xl font-mono font-black text-primary tracking-tighter">38:12:05</div>
                                            <div className="mt-4 flex items-center justify-center gap-2">
                                                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">En Proceso</span>
                                            </div>
                                        </div>

                                        <Alert className="bg-emerald-50 border-emerald-200 rounded-2xl">
                                            <Clock className="h-4 w-4 text-emerald-600" />
                                            <AlertTitle className="text-xs font-black uppercase text-emerald-800 tracking-tight">Objetivo Actualizado</AlertTitle>
                                            <AlertDescription className="text-[11px] text-emerald-700 leading-tight">
                                                Sugerido: <span className="font-bold underline">36h + 4h</span> <br />
                                                <span className="italic opacity-80">(Plus por: Complejidad Marca Importada)</span>
                                            </AlertDescription>
                                        </Alert>

                                        <div className="grid grid-cols-2 gap-3">
                                            <Button variant="outline" className="h-14 rounded-2xl font-black text-[10px] uppercase border-2"><PauseCircle className="mr-2 h-4 w-4" /> Pausar</Button>
                                            <Button className="h-14 rounded-2xl font-black text-[10px] uppercase shadow-lg"><CheckCircle2 className="mr-2 h-4 w-4" /> Finalizar</Button>
                                        </div>
                                    </div>
                                    <div className="h-1.5 bg-slate-200 w-24 mx-auto rounded-full mb-4" /> {/* Home Indicator */}
                                </div>
                            </Card>
                        </div>

                        {/* RESULTADO EN TABLA DE RESUMEN */}
                        <Card className="border-none shadow-xl rounded-3xl overflow-hidden border-t-4 border-t-emerald-500">
                            <CardHeader className="bg-muted/20">
                                <CardTitle className="text-base uppercase tracking-widest flex items-center gap-2"><Check /> Impacto en Evaluación Final</CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-background">
                                            <TableHead className="font-black text-[10px] uppercase">Tarea</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase">T. Real</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase">T. Esperado (con Plus)</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase">Evaluación</TableHead>
                                            <TableHead className="font-black text-[10px] uppercase">Nota Administrativa</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell className="font-bold">Bobinado</TableCell>
                                            <TableCell className="font-mono text-sm">38h 12m</TableCell>
                                            <TableCell className="font-mono text-sm">
                                                <span className="text-muted-foreground line-through">36h</span>
                                                <span className="ml-2 font-black text-emerald-600">40h</span>
                                            </TableCell>
                                            <TableCell><Badge className="bg-green-500 font-black h-7 px-4">EFICIENTE</Badge></TableCell>
                                            <TableCell className="text-xs italic text-muted-foreground">
                                                "Se otorgaron +4hs de plus preventivo por complejidad en Marca X detectada en desarme."
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* 3. TORRE DE CONTROL */}
                    <TabsContent value="lab" className="animate-in fade-in-50 duration-500 space-y-6">
                        <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                            <CardHeader className="bg-primary text-primary-foreground">
                                <CardTitle className="flex items-center gap-2"><Settings2 /> Filtros de Inteligencia</CardTitle>
                                <CardDescription className="text-primary-foreground/70">Seleccione la combinación técnica para analizar su comportamiento.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6 bg-background">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase opacity-60">Tipo de Equipo</Label>
                                        <Select defaultValue="bomba">
                                            <SelectTrigger className="h-12 border-2 rounded-xl"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="motor">Motor Eléctrico</SelectItem>
                                                <SelectItem value="bomba">Bomba Multietapa</SelectItem>
                                                <SelectItem value="reductor">Reductor</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase opacity-60">Potencia (HP)</Label>
                                        <Select defaultValue="75">
                                            <SelectTrigger className="h-12 border-2 rounded-xl"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="50">50 HP</SelectItem>
                                                <SelectItem value="75">75 HP</SelectItem>
                                                <SelectItem value="100">100 HP</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase opacity-60">Velocidad (RPM)</Label>
                                        <Select defaultValue="3000">
                                            <SelectTrigger className="h-12 border-2 rounded-xl"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="1500">1500 RPM</SelectItem>
                                                <SelectItem value="3000">3000 RPM</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase opacity-60">Tarea Específica</Label>
                                        <Select defaultValue="bobinado">
                                            <SelectTrigger className="h-12 border-2 rounded-xl"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="bobinado">Bobinado Completo</SelectItem>
                                                <SelectItem value="armado">Armado / Ensayos</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <Card className="lg:col-span-2 border-none shadow-xl rounded-3xl">
                                <CardHeader>
                                    <CardTitle className="text-xl flex items-center justify-between">
                                        Análisis de Referencia
                                        <Badge className="bg-emerald-600 text-white px-4">DATO SÓLIDO</Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-8">
                                    <div className="grid grid-cols-3 gap-4 text-center">
                                        <div className="p-4 bg-muted/30 rounded-2xl border-2 border-dashed border-primary/20">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Ideal Actual</p>
                                            <p className="text-3xl font-black text-primary">{mockLabData.currentIdeal}h</p>
                                        </div>
                                        <div className="p-4 bg-muted/30 rounded-2xl border-2 border-dashed border-primary/20">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Promedio Real</p>
                                            <p className="text-3xl font-black text-emerald-600">{mockLabData.averageReal}h</p>
                                        </div>
                                        <div className="p-4 bg-muted/30 rounded-2xl border-2 border-dashed border-primary/20">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Volumen Casos</p>
                                            <p className="text-3xl font-black text-blue-600">{mockLabData.caseCount}</p>
                                        </div>
                                    </div>

                                    <div className="h-[300px] w-full mt-4">
                                        <ChartContainer config={chartConfig}>
                                            <BarChart data={mockLabData.chartData}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                                                <YAxis fontSize={12} tickLine={false} axisLine={false} unit="h" />
                                                <ChartTooltip content={<ChartTooltipContent />} />
                                                <Bar dataKey="ideal" fill="var(--color-ideal)" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="real" fill="var(--color-real)" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ChartContainer>
                                    </div>
                                </CardContent>
                                <CardFooter className="bg-primary/5 p-6 flex justify-between items-center">
                                    <p className="text-xs font-bold text-muted-foreground flex items-center gap-2">
                                        <TrendingDown className="h-4 w-4 text-emerald-600" />
                                        La eficiencia ha mejorado un 12% en el último trimestre.
                                    </p>
                                    <Button className="font-bold gap-2">
                                        <Save className="h-4 w-4" /> Adoptar Promedio (13.4h)
                                    </Button>
                                </CardFooter>
                            </Card>

                            <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                                <CardHeader className="bg-muted/50 pb-4">
                                    <CardTitle className="text-base flex items-center gap-2"><Trophy className="text-yellow-600" /> Operario Estrella</CardTitle>
                                </CardHeader>
                                <CardContent className="p-6 space-y-6">
                                    <div className="flex items-center gap-4 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-2xl">
                                        <Avatar className="h-12 w-12 border-2 border-white shadow-md">
                                            <AvatarImage src="" />
                                            <AvatarFallback className="bg-yellow-600 text-white font-black">FE</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-black text-sm uppercase">{mockLabData.starOperator}</p>
                                            <p className="text-xs text-yellow-800 font-bold">Récord: 11h 15m</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Últimos Casos Reales</p>
                                        {mockLabData.history.map((h, i) => (
                                            <div key={i} className="flex items-center justify-between p-3 border rounded-xl hover:bg-muted/30 transition-colors">
                                                <div className="space-y-0.5">
                                                    <p className="text-xs font-bold">{h.op}</p>
                                                    <p className="text-[10px] text-muted-foreground">{h.date}</p>
                                                </div>
                                                <span className="font-mono font-bold text-sm text-primary">{h.time}h</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button variant="outline" className="w-full border-2 font-bold rounded-xl h-12">
                                        Ver Todo el Historial <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardFooter>
                            </Card>
                        </div>
                    </TabsContent>

                    </Tabs>

                {/* DIALOG DE CAPTURA (Mockup visual reference) */}
                <Dialog open={isCaptureDialogOpen} onOpenChange={setIsCaptureDialogOpen}>
                    <DialogContent className="sm:max-w-md rounded-2xl border-none shadow-2xl p-0 overflow-hidden">
                        <div className="bg-primary/5 p-8 pb-4">
                            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 text-primary">
                                <Microscope className="h-7 w-7" />
                            </div>
                            <DialogTitle className="text-xl font-bold uppercase tracking-tight text-primary">Establecer Estándar Maestro</DialogTitle>
                            <DialogDescription className="text-xs font-medium opacity-70">
                                Definiendo tiempo ideal para la combinación específica de este equipo.
                            </DialogDescription>
                        </div>
                        
                        <div className="p-8 pt-4 space-y-6">
                            <div className="bg-muted/30 p-4 rounded-xl border border-dashed space-y-3">
                                <span className="text-[9px] font-black uppercase tracking-widest opacity-40">Combinación Técnica</span>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] block opacity-50">Equipo</span>
                                        <span className="text-xs font-bold">{mockOt.type}</span>
                                    </div>
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] block opacity-50">Potencia</span>
                                        <span className="text-xs font-bold">{mockOt.power}</span>
                                    </div>
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] block opacity-50">Velocidad</span>
                                        <span className="text-xs font-bold">{mockOt.rpm} RPM</span>
                                    </div>
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] block opacity-50">Tarea</span>
                                        <span className="text-xs font-bold text-primary">{selectedTask?.label}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center gap-1">
                                    <span className="text-[9px] font-bold uppercase opacity-50">Referencia Actual</span>
                                    <span className="text-xl font-mono text-slate-400 line-through">
                                        {selectedTask?.ideal ? `${selectedTask.ideal}h` : 'N/A'}
                                    </span>
                                </div>
                                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex flex-col items-center gap-1">
                                    <span className="text-[9px] font-bold uppercase text-emerald-600/70">Tiempo Real OT</span>
                                    <span className="text-xl font-mono font-black text-emerald-600">{selectedTask?.real}h</span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <Label className="text-[10px] font-bold uppercase opacity-60 ml-1">Fijar Nuevo Tiempo Ideal (Horas)</Label>
                                <Input 
                                    type="number" 
                                    defaultValue={selectedTask?.real}
                                    className="h-16 text-3xl font-mono text-center font-black border-2 border-primary/20 focus-visible:ring-primary"
                                />
                                <p className="text-[10px] text-muted-foreground italic text-center px-4">
                                    Se recomienda redondear el valor para compensar imprevistos.
                                </p>
                            </div>
                        </div>

                        <DialogFooter className="p-8 pt-0 flex flex-col gap-2">
                            <Button className="w-full h-12 text-sm font-bold shadow-md" onClick={() => setIsCaptureDialogOpen(false)}>
                                GUARDAR COMO ESTÁNDAR MAESTRO
                            </Button>
                            <Button variant="ghost" size="sm" className="w-full text-xs opacity-50" onClick={() => setIsCaptureDialogOpen(false)}>CANCELAR</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* DIALOG DE PLUS DE HORAS */}
                <Dialog open={isPlusDialogOpen} onOpenChange={setIsPlusDialogOpen}>
                    <DialogContent className="sm:max-w-md rounded-[2rem] border-none shadow-2xl p-8">
                        <DialogHeader>
                            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 text-primary">
                                <Zap className="h-10 w-10" />
                            </div>
                            <DialogTitle className="text-2xl font-black uppercase tracking-tight">Asignar Plus de Tiempo</DialogTitle>
                            <DialogDescription className="text-base font-medium">
                                Reconocimiento de dificultad adicional para la tarea de <strong>Bobinado</strong>.
                            </DialogDescription>
                        </DialogHeader>
                        
                        <div className="py-6 space-y-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase px-1">Horas adicionales a otorgar</Label>
                                <Input 
                                    type="number" 
                                    value={plusHours}
                                    onChange={(e) => setPlusHours(e.target.value)}
                                    className="h-14 text-3xl font-mono font-black text-center border-2 border-primary/20 rounded-2xl" 
                                    placeholder="0"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase px-1">Motivo Técnico (Obligatorio)</Label>
                                <Select defaultValue="marca">
                                    <SelectTrigger className="h-12 border-2 rounded-xl"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="marca">Marca Crítica / Constructiva</SelectItem>
                                        <SelectItem value="material">Material Degradado / Sucio</SelectItem>
                                        <SelectItem value="herramienta">Requerimiento Especial de Herramental</SelectItem>
                                        <SelectItem value="otro">Otro Motivo</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Textarea 
                                    value={plusReason}
                                    onChange={(e) => setPlusReason(e.target.value)}
                                    className="mt-2 rounded-xl border-2 resize-none text-xs" 
                                    placeholder="Describa la complejidad observada..."
                                />
                            </div>
                        </div>

                        <DialogFooter className="sm:flex-col gap-3">
                            <Button 
                                className="w-full h-14 text-lg font-black shadow-lg"
                                onClick={() => setIsPlusDialogOpen(false)}
                            >
                                CONFIRMAR ASIGNACIÓN
                            </Button>
                            <Button variant="ghost" className="w-full" onClick={() => setIsPlusDialogOpen(false)}>CANCELAR</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <div className="max-w-6xl mx-auto flex items-center justify-center gap-4 py-10 opacity-40">
                    <div className="h-3 w-3 rounded-full bg-primary animate-pulse" />
                    <p className="text-xs font-black uppercase tracking-[0.3em]">ALB Inteligencia Operacional • Fase 2</p>
                </div>
            </div>
        </TooltipProvider>
    );
}
