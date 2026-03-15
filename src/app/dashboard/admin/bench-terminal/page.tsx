
// src/app/dashboard/admin/bench-terminal/page.tsx
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
    ClipboardList, 
    Wrench, 
    Zap, 
    ShieldCheck, 
    CheckCircle2, 
    Save, 
    Camera, 
    Smartphone, 
    ChevronRight,
    ChevronLeft,
    Terminal,
    Settings2,
    Activity,
    Edit,
    AlertTriangle,
    X
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// --- Sub-componentes para el Simulador ---

const MeasurementGrid = ({ title, labels, units, defaultUnit }: { title: string, labels: string[], units?: string[], defaultUnit?: string }) => (
    <div className="space-y-3 p-4 border rounded-xl bg-card shadow-sm">
        <div className="flex justify-between items-center">
            <h4 className="text-[10px] font-bold uppercase tracking-tight text-primary">{title}</h4>
            {units ? (
                <Select defaultValue={defaultUnit}>
                    <SelectTrigger className="h-6 w-16 text-[10px] font-mono border-none bg-muted/50 p-1">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {units.map(u => <SelectItem key={u} value={u} className="text-[10px] font-mono">{u}</SelectItem>)}
                    </SelectContent>
                </Select>
            ) : (
                <Badge variant="outline" className="text-[10px] font-mono h-6">{defaultUnit}</Badge>
            )}
        </div>
        <div className="grid grid-cols-3 gap-2">
            {labels.map(label => (
                <div key={label} className="space-y-1">
                    <Label className="text-[9px] uppercase opacity-70 font-bold block truncate">{label}</Label>
                    <Input placeholder="—" className="text-center font-mono h-8 text-sm border-2" />
                </div>
            ))}
        </div>
    </div>
);

const MachiningCard = ({ label, hasExtremes = true }: { label: string, hasExtremes?: boolean }) => (
    <div className="p-4 border-2 rounded-2xl bg-background space-y-3 shadow-sm hover:border-primary/30 transition-colors">
        <div className="flex items-start justify-between gap-4">
            <span className="text-xs font-black uppercase leading-tight flex-1">{label}</span>
            {!hasExtremes && <Checkbox className="h-6 w-6 rounded-md" />}
        </div>
        
        {hasExtremes ? (
            <div className="space-y-3">
                <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center gap-1">
                        <span className="text-[8px] font-bold text-muted-foreground">LM</span>
                        <Checkbox className="h-6 w-6 rounded-md" />
                    </div>
                    <div className="relative flex-1">
                        <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                        <Input placeholder="Notas LM..." className="pl-8 h-9 text-xs bg-muted/30 border-none italic" />
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center gap-1">
                        <span className="text-[8px] font-bold text-muted-foreground">LOM</span>
                        <Checkbox className="h-6 w-6 rounded-md" />
                    </div>
                    <div className="relative flex-1">
                        <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                        <Input placeholder="Notas LOM..." className="pl-8 h-9 text-xs bg-muted/30 border-none italic" />
                    </div>
                </div>
            </div>
        ) : (
            <div className="relative">
                <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                <Input placeholder="Medidas / Tolerancia / Notas..." className="pl-8 h-9 text-xs bg-muted/30 border-none italic" />
            </div>
        )}
    </div>
);

const DualActionCheckItem = ({ label }: { label: string }) => {
    const [status, setStatus] = useState<'ok' | 'change' | null>(null);
    return (
        <div className="p-4 border-2 rounded-2xl bg-background space-y-3 shadow-sm">
            <span className="text-xs font-black uppercase leading-tight block">{label}</span>
            <div className="flex items-center justify-between gap-2">
                <div 
                    className={cn(
                        "flex items-center gap-3 p-2 rounded-xl flex-1 justify-center transition-colors cursor-pointer border-2",
                        status === 'ok' ? "bg-primary/10 border-primary" : "bg-muted/20 border-transparent"
                    )}
                    onClick={() => setStatus(status === 'ok' ? null : 'ok')}
                >
                    <span className="text-[9px] font-black">OK</span>
                    <Checkbox 
                        className="h-6 w-6 rounded-md" 
                        checked={status === 'ok'} 
                        onCheckedChange={() => setStatus(status === 'ok' ? null : 'ok')}
                    />
                </div>
                <div 
                    className={cn(
                        "flex items-center gap-3 p-2 rounded-xl flex-1 justify-center transition-colors cursor-pointer border-2",
                        status === 'change' ? "bg-destructive/10 border-destructive" : "bg-muted/20 border-transparent"
                    )}
                    onClick={() => setStatus(status === 'change' ? null : 'change')}
                >
                    <span className="text-[9px] font-black text-destructive">CAMBIAR</span>
                    <Checkbox 
                        className="h-6 w-6 rounded-md border-destructive data-[state=checked]:bg-destructive" 
                        checked={status === 'change'} 
                        onCheckedChange={() => setStatus(status === 'change' ? null : 'change')}
                    />
                </div>
            </div>
            {status === 'change' && (
                <div className="relative animate-in fade-in slide-in-from-top-1">
                    <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                    <Input placeholder="Indique qué requiere cambio..." className="pl-8 h-9 text-xs bg-muted/30 border-none italic" />
                </div>
            )}
        </div>
    );
};

const SparePartRow = ({ label, showCode = true }: { label: string, showCode?: boolean }) => (
    <div className="flex flex-col gap-2 p-4 border rounded-xl bg-card">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <Checkbox className="h-6 w-6 rounded-md" />
                <span className="text-[10px] font-bold uppercase tracking-tight text-primary leading-none">{label}</span>
            </div>
        </div>
        {showCode && <Input placeholder="Detalle..." className="h-8 bg-muted/20 border-dashed text-[10px]" />}
    </div>
);

const CheckItem = ({ label, extraLabel }: { label: string, extraLabel?: string }) => (
    <div className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/50 transition-colors bg-background">
        <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-tight leading-tight">{label}</span>
            {extraLabel && <span className="text-[10px] text-muted-foreground font-medium">{extraLabel}</span>}
        </div>
        <Checkbox className="h-8 w-8 rounded-lg" />
    </div>
);

const WindingGridItem = ({ label, children, className, span = 1 }: { label: string, children: React.ReactNode, className?: string, span?: number }) => (
    <div className={cn(
        "flex flex-col p-4 border rounded-xl bg-card shadow-sm h-full",
        span === 2 && "md:col-span-2",
        span === 3 && "md:col-span-3",
        className
    )}>
        <span className="text-[10px] font-black uppercase tracking-tight text-muted-foreground mb-2 block">{label}</span>
        <div className="flex-1 flex items-center">
            {children}
        </div>
    </div>
);

export default function BenchTerminalSimulator() {
    const [activeTab, setActiveTab] = useState("recepcion");
    const [equipmentType, setEquipmentType] = useState("motor");
    
    // Winding States
    const [requiresWinding, setRequiresWinding] = useState(false);
    const [windingClass, setWindingClass] = useState<'F' | 'H' | null>(null);
    const [isAluminium, setIsAluminium] = useState(false);
    const [hasThermalProtection, setHasThermalProtection] = useState(false);

    // Machining States
    const [requiresMachining, setRequiresMachining] = useState(false);

    // Calidad States
    const [pinturaEnabled, setPinturaEnabled] = useState(false);

    const tabs = ["recepcion", "inspeccion", "bobinado", "mecanizados", "repuestos", "calidad"];

    return (
        <div className="p-4 md:p-8 space-y-6 bg-muted/30 min-h-screen pb-24">
            {/* Header del Simulador */}
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                        <Terminal className="h-8 w-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-headline font-black tracking-tight uppercase">Simulador de Terminal</h1>
                        <p className="text-muted-foreground text-sm font-medium flex items-center gap-2">
                            <Settings2 className="h-4 w-4" /> Mapeo Digital 1:1 con Planillas
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 bg-white p-3 rounded-2xl shadow-sm border-2 border-primary/10">
                    <div className="grid gap-1">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground px-1">Modo de Terminal</Label>
                        <Select value={equipmentType} onValueChange={setEquipmentType}>
                            <SelectTrigger className="h-10 w-[220px] font-bold border-none bg-muted/20">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="motor">Motor</SelectItem>
                                <SelectItem value="bomba">Bomba</SelectItem>
                                <SelectItem value="generador">Generador / Alternador</SelectItem>
                                <SelectItem value="soldadora">Máquina de Soldar</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <Card className="max-w-6xl mx-auto border-none shadow-2xl rounded-[2rem] overflow-hidden bg-background">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="w-full justify-start h-16 bg-muted/50 p-2 gap-2 rounded-none overflow-x-auto no-scrollbar">
                        <TabsTrigger value="recepcion" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <ClipboardList className="mr-2 h-4 w-4" /> Recepción
                        </TabsTrigger>
                        <TabsTrigger value="inspeccion" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <Wrench className="mr-2 h-4 w-4" /> Inspección
                        </TabsTrigger>
                        <TabsTrigger value="bobinado" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <Zap className="mr-2 h-4 w-4" /> Bobinado
                        </TabsTrigger>
                        <TabsTrigger value="mecanizados" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <Settings2 className="mr-2 h-4 w-4" /> Mecanizados
                        </TabsTrigger>
                        <TabsTrigger value="repuestos" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <ShieldCheck className="mr-2 h-4 w-4" /> Repuestos
                        </TabsTrigger>
                        <TabsTrigger value="calidad" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <CheckCircle2 className="mr-2 h-4 w-4" /> Calidad
                        </TabsTrigger>
                    </TabsList>

                    <CardContent className="p-6 md:p-10">
                        
                        {/* 1. RECEPCION */}
                        <TabsContent value="recepcion" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="grid md:grid-cols-2 gap-10">
                                <div className="space-y-6">
                                    <div className="p-6 border-2 border-primary/5 rounded-3xl bg-muted/10 space-y-6">
                                        <h3 className="font-black text-lg uppercase tracking-tight border-b pb-2 flex items-center gap-2">
                                            <ClipboardList className="h-5 w-5 text-primary" /> Datos del Ingreso
                                        </h3>
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="col-span-2 space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Cliente</Label>
                                                <p className="text-2xl font-black text-primary">ACINDAR S.A.</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Marca / Modelo</Label>
                                                <p className="text-base font-bold">WEG / W22 PREMIUM</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Potencia / RPM</Label>
                                                <p className="text-base font-bold">75 HP / 1500 RPM</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid gap-4">
                                        <div className="grid gap-2">
                                            <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Falla Aparente</Label>
                                            <Textarea className="bg-muted/10 border-2 rounded-2xl h-24" placeholder="Describa lo observado en la recepción..." />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label className="font-black uppercase text-[10px] text-primary px-1">Trabajo Solicitado</Label>
                                            <Textarea className="bg-primary/5 border-primary/20 border-2 rounded-2xl h-24" placeholder="Indique la instrucción del cliente..." />
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-6">
                                    <div className="flex-1 p-8 border-4 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center text-center space-y-4 hover:bg-primary/5 hover:border-primary/20 transition-all cursor-pointer">
                                        <div className="bg-primary text-white p-6 rounded-full shadow-xl">
                                            <Camera className="h-12 w-12" />
                                        </div>
                                        <div>
                                            <h4 className="text-2xl font-black uppercase tracking-tighter">Capturar Ingreso</h4>
                                            <p className="text-sm text-muted-foreground max-w-[200px] mx-auto">Registre fotos del equipo tal cual llega al taller</p>
                                        </div>
                                        <Button size="lg" className="rounded-xl h-14 px-10 text-lg font-bold">ABRIR CÁMARA</Button>
                                    </div>
                                    <div className="p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl">
                                        <div className="flex items-center gap-2 text-blue-700 font-black text-[10px] uppercase mb-1">
                                            <Smartphone className="h-3 w-3" /> Tip de Operario
                                        </div>
                                        <p className="text-blue-800 text-xs leading-relaxed font-medium">
                                            Recuerde fotografiar la placa de características y la bornera antes de desarmar.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 2. INSPECCION Y MEDICIONES UNIFICADAS */}
                        <TabsContent value="inspeccion" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            {equipmentType === 'generador' ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    {/* Columna 1: Desarme y Mecánica */}
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                            <Wrench className="h-5 w-5 text-primary" /> Diagnóstico
                                        </h3>
                                        <div className="space-y-3">
                                            <CheckItem label="Desarmado Completo" />
                                            <DualActionCheckItem label="Control Tablero" />
                                            <CheckItem label="Balanceo" />
                                        </div>
                                    </div>

                                    {/* Columna 2: Electrónica y Notas */}
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                            <Zap className="h-5 w-5 text-primary" /> Electrónica
                                        </h3>
                                        <div className="space-y-3">
                                            <DualActionCheckItem label="Control de Diodos" />
                                            <DualActionCheckItem label="Control de AVR" />
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                                <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Observaciones del Desarme</Label>
                                                <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" placeholder="Hallazgos durante la inspección..." />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Columna 3: Mediciones */}
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                            <Activity className="h-5 w-5 text-primary" /> Ensayos de Entrada
                                        </h3>
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['UV', 'UW', 'VW']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U', 'V', 'W']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Genera (Tensión Inicial)" labels={['L1', 'L2', 'L3']} defaultUnit="V" />
                                        </div>
                                    </div>
                                </div>
                            ) : equipmentType === 'soldadora' ? (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                    {/* Columna 1: Acción Simple */}
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2">
                                            <Wrench className="h-4 w-4" /> Mecánica
                                        </h3>
                                        <div className="space-y-2">
                                            <CheckItem label="DESARMADO COMPLETO" />
                                            <CheckItem label="CONTROL DE BOBINADO" />
                                            <CheckItem label="LAVADO Y SECADO AL HORNO" />
                                            <CheckItem label="CONTROL DE TRANSFORMADOR" />
                                            <CheckItem label="DESCONEXIÓN, DESM. Y MONTAJE" />
                                        </div>
                                    </div>

                                    {/* Columna 2: Dual Check Electrónica */}
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2">
                                            <Zap className="h-4 w-4" /> Potencia
                                        </h3>
                                        <div className="space-y-2">
                                            <DualActionCheckItem label="CONTROL PUENTE RECTIFICADOR" />
                                            <DualActionCheckItem label="CONTROL PUENTE (DIODOS)" />
                                            <DualActionCheckItem label="CONTROL FORZADOR DE AIRE" />
                                            <DualActionCheckItem label="CONTROL CABLE ALIMENTACION" />
                                            <DualActionCheckItem label="CONTROL CABLE PINZA Y MAZA" />
                                        </div>
                                    </div>

                                    {/* Columna 3: Dual Check Accesorios */}
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2">
                                            <Settings2 className="h-4 w-4" /> Accesorios
                                        </h3>
                                        <div className="space-y-2">
                                            <DualActionCheckItem label="CONTROL LLAVES INTERRUPTORAS" />
                                            <DualActionCheckItem label="CONTROL LLAVES CONMUTADORAS" />
                                            <DualActionCheckItem label="CONTROL LLAVES VARIAS" />
                                            <DualActionCheckItem label="CONTROL RUEDAS" />
                                            <DualActionCheckItem label="CONTROL CHASIS Y CHAPAS" />
                                        </div>
                                    </div>

                                    {/* Columna 4: Mediciones y Otros */}
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2">
                                            <Activity className="h-4 w-4" /> Ensayos
                                        </h3>
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['UV', 'UW', 'VW']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U', 'V', 'W']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Consumo Inicial" labels={['L1', 'L2', 'L3']} defaultUnit="A" />
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                                <Label className="font-black uppercase text-[9px] text-muted-foreground px-1">Otros Hallazgos</Label>
                                                <Textarea className="bg-background border-2 rounded-xl h-24 text-xs" placeholder="Tareas especiales o notas no contempladas..." />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid lg:grid-cols-12 gap-8">
                                    {/* Columna Izquierda: Checklist y Observaciones */}
                                    <div className="lg:col-span-4 space-y-6">
                                        <div className="space-y-3">
                                            <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                                <Wrench className="h-5 w-5 text-primary" /> Checklist
                                            </h3>
                                            
                                            {(equipmentType === 'motor' || equipmentType === 'bomba') && (
                                                <>
                                                    <CheckItem label="Desarmado Completo" />
                                                    <CheckItem label="Control de Bobinado" />
                                                    <CheckItem label="Balanceo de Rotor" />
                                                </>
                                            )}
                                        </div>
                                        <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                            <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Observaciones del Desarme</Label>
                                            <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" placeholder="Hallazgos durante la inspección..." />
                                        </div>
                                    </div>

                                    {/* Columna Derecha: Mediciones */}
                                    <div className="lg:col-span-8">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                            <Activity className="h-5 w-5 text-primary" /> Ensayos de Entrada
                                        </h3>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['UV', 'UW', 'VW']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U', 'V', 'W']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Consumo Inicial" labels={['L1', 'L2', 'L3']} defaultUnit="A" />
                                            <MeasurementGrid title="Resistencia Óhmica" labels={['U-V', 'V-W', 'W-U']} units={['Ω', 'mΩ', 'kΩ']} defaultUnit="Ω" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        {/* 3. BOBINADO (DISEÑO MATRIZ COMPACTA) */}
                        <TabsContent value="bobinado" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-8">
                                <div className="flex items-center justify-between p-6 border-2 border-primary/10 rounded-[2rem] bg-primary/5">
                                    <div className="flex items-center gap-4">
                                        <div className={cn("p-3 rounded-2xl shadow-lg transition-colors", requiresWinding ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
                                            <Zap className="h-8 w-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-tighter">¿Requiere Bobinado a Nuevo?</h3>
                                            <p className="text-sm text-muted-foreground font-medium">Active esta option para detallar las especificaciones técnicas</p>
                                        </div>
                                    </div>
                                    <Switch checked={requiresWinding} onCheckedChange={setRequiresWinding} className="scale-150 data-[state=checked]:bg-primary" />
                                </div>

                                <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-4 transition-all duration-500", !requiresWinding && "opacity-30 pointer-events-none grayscale select-none")}>
                                    
                                    {/* FILA 1 */}
                                    <WindingGridItem label="Clase Térmica">
                                        <div className="flex items-center justify-around w-full">
                                            <div className="flex items-center gap-3">
                                                <span className="text-lg font-black text-primary">F</span>
                                                <Checkbox 
                                                    className="h-8 w-8 rounded-lg border-2" 
                                                    checked={windingClass === 'F'} 
                                                    onCheckedChange={() => setWindingClass(windingClass === 'F' ? null : 'F')}
                                                />
                                            </div>
                                            <div className="h-10 w-px bg-muted mx-2" />
                                            <div className="flex items-center gap-3">
                                                <span className="text-lg font-black text-primary">H</span>
                                                <Checkbox 
                                                    className="h-8 w-8 rounded-lg border-2" 
                                                    checked={windingClass === 'H'} 
                                                    onCheckedChange={() => setWindingClass(windingClass === 'H' ? null : 'H')}
                                                />
                                            </div>
                                        </div>
                                    </WindingGridItem>

                                    {equipmentType === 'generador' ? (
                                        <WindingGridItem label="Partes a Bobinar">
                                            <div className="flex flex-col gap-1 w-full">
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[9px] font-bold uppercase">Campo</span>
                                                    <Checkbox className="h-5 w-5 rounded border-2" />
                                                </div>
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[9px] font-bold uppercase">Excitatriz</span>
                                                    <Checkbox className="h-5 w-5 rounded border-2" />
                                                </div>
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[9px] font-bold uppercase">Rotor</span>
                                                    <Checkbox className="h-5 w-5 rounded border-2" />
                                                </div>
                                            </div>
                                        </WindingGridItem>
                                    ) : equipmentType === 'soldadora' ? (
                                        <WindingGridItem label="Partes a Bobinar">
                                            <div className="flex flex-col gap-1 w-full">
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[10px] font-bold uppercase">Primario</span>
                                                    <Checkbox className="h-6 w-6 rounded border-2" />
                                                </div>
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[10px] font-bold uppercase">Secundario</span>
                                                    <Checkbox className="h-6 w-6 rounded border-2" />
                                                </div>
                                            </div>
                                        </WindingGridItem>
                                    ) : (
                                        <WindingGridItem label="Conductor">
                                            <div className="flex items-center justify-between w-full px-2">
                                                <span className="text-xs font-black uppercase text-primary">¿Es de Aluminio?</span>
                                                <Checkbox 
                                                    className="h-10 w-10 rounded-xl border-2" 
                                                    checked={isAluminium}
                                                    onCheckedChange={(v) => setIsAluminium(!!v)}
                                                />
                                            </div>
                                        </WindingGridItem>
                                    )}

                                    <WindingGridItem label="Aislante y Cuña">
                                        <Input className="h-12 font-bold border-2 rounded-xl border-none bg-muted/20 text-sm" placeholder="Tipo / Material..." />
                                    </WindingGridItem>

                                    {/* FILA 2 */}
                                    <WindingGridItem label="Descripción de la Falla" span={2}>
                                        <Textarea className="min-h-[60px] bg-muted/20 border-none rounded-xl font-medium text-sm" placeholder="Detalle el estado del bobinado quemado..." />
                                    </WindingGridItem>

                                    <WindingGridItem label="Mecánica de Estator">
                                        <div className="flex items-center justify-between w-full px-2">
                                            <span className="text-xs font-black uppercase text-primary">¿Reparar Ranura?</span>
                                            <Checkbox className="h-10 w-10 rounded-xl border-2" />
                                        </div>
                                    </WindingGridItem>

                                    {/* FILA 3: PROTECCION TERMICA */}
                                    <div className="md:col-span-3 p-6 border-2 border-primary/10 rounded-[2rem] bg-muted/5 space-y-6">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <ShieldCheck className={cn("h-6 w-6 transition-colors", hasThermalProtection ? "text-primary" : "text-muted-foreground")} />
                                                <h4 className="font-black text-sm uppercase tracking-widest text-primary">Protección Térmica</h4>
                                            </div>
                                            <Switch checked={hasThermalProtection} onCheckedChange={setHasThermalProtection} className="data-[state=checked]:bg-primary" />
                                        </div>
                                        
                                        <div className={cn("grid grid-cols-3 gap-6 transition-all", !hasThermalProtection && "opacity-20 grayscale pointer-events-none")}>
                                            <div className="space-y-2 text-center">
                                                <Label className="text-[10px] font-black uppercase opacity-60">Klixon (Cant.)</Label>
                                                <Input type="number" placeholder="0" className="h-14 text-2xl font-mono text-center border-2 rounded-2xl bg-background" />
                                            </div>
                                            <div className="space-y-2 text-center">
                                                <Label className="text-[10px] font-black uppercase opacity-60">PTC (Cant.)</Label>
                                                <Input type="number" placeholder="0" className="h-14 text-2xl font-mono text-center border-2 rounded-2xl bg-background" />
                                            </div>
                                            <div className="space-y-2 text-center">
                                                <Label className="text-[10px] font-black uppercase opacity-60">PT100 (Cant.)</Label>
                                                <Input type="number" placeholder="0" className="h-14 text-2xl font-mono text-center border-2 rounded-2xl bg-background" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 4. MECANIZADOS */}
                        <TabsContent value="mecanizados" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-8">
                                <div className="flex items-center justify-between p-6 border-2 border-primary/10 rounded-[2rem] bg-primary/5">
                                    <div className="flex items-center gap-4">
                                        <div className={cn("p-3 rounded-2xl shadow-lg transition-colors", requiresMachining ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
                                            <Settings2 className="h-8 w-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-tighter">¿Requiere Mecanizado / Tornería?</h3>
                                            <p className="text-sm text-muted-foreground font-medium">Active esta opción para detallar los trabajos de precisión requeridos</p>
                                        </div>
                                    </div>
                                    <Switch checked={requiresMachining} onCheckedChange={setRequiresMachining} className="scale-150 data-[state=checked]:bg-primary" />
                                </div>

                                <div className={cn("space-y-6 transition-all duration-500", !requiresMachining && "opacity-30 pointer-events-none grayscale select-none")}>
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <Settings2 className="h-6 w-6 text-primary" /> Control de Tornería
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        <MachiningCard label="Encamizar Tapa / Rodamiento" />
                                        <MachiningCard label="Rellenar Eje / Rodamiento" />
                                        <MachiningCard label="Reparar Eje / Retén" />
                                        <MachiningCard label="Reparar Eje Ajuste Polea" hasExtremes={false} />
                                        <MachiningCard label="Reparar Eje Ajuste Ventilador" hasExtremes={false} />
                                        <MachiningCard label="Soldar Pata" hasExtremes={false} />
                                        <MachiningCard label="Encamizar Pta Eje Inox Ajuste Sello" hasExtremes={false} />
                                        <MachiningCard label="Encamizar Alojamiento Sello Tapa" hasExtremes={false} />
                                        <MachiningCard label="Rellenar y Rec Pta Eje Inox Ajuste Sello" hasExtremes={false} />
                                        
                                        <div className="p-4 border-2 border-dashed rounded-2xl flex items-center gap-4 bg-muted/10 md:col-span-2 lg:col-span-3">
                                            <div className="flex flex-col gap-1 min-w-[120px]">
                                                <span className="text-[10px] font-black uppercase text-muted-foreground">Otras Tareas</span>
                                                <p className="text-[8px] text-muted-foreground italic">Especiales de torno</p>
                                            </div>
                                            <Textarea placeholder="Describa tareas especiales de tornería no contempladas anteriormente..." className="bg-transparent border-none text-xs flex-1 min-h-[48px] resize-none" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 5. REPUESTOS (DISEÑO MATRIZ 4x4) */}
                        <TabsContent value="repuestos" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-6">
                                <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                    <ShieldCheck className="h-6 w-6 text-primary" /> Necesidad de Repuestos
                                </h3>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {/* FILA 1: CONEXION Y CHASIS */}
                                    <SparePartRow label="CAMBIO BORNERA" />
                                    <SparePartRow label="CAMBIO CAJA CONEX." />
                                    <SparePartRow label="CANCAMO" />
                                    <SparePartRow label="CAPUCHON" />

                                    {/* FILA 2: RODAMIENTOS Y SELLOS DE EJE */}
                                    <SparePartRow label="RODAMIENTO LM" />
                                    <SparePartRow label="RODAMIENTO LOM" />
                                    <SparePartRow label="RETEN/ VRING LM" />
                                    <SparePartRow label="RETEN/ VRING LOM" />

                                    {/* FILA 3: ETAPA HIDRÁULICA (SOLO BOMBAS) */}
                                    {(equipmentType === 'bomba' || equipmentType === 'motor') && (
                                        <>
                                            <div className={cn("contents", equipmentType === 'motor' && "hidden")}>
                                                <SparePartRow label="SELLO" />
                                                <SparePartRow label="IMPULSOR" />
                                                <SparePartRow label="DIFUSOR" />
                                                <SparePartRow label="SUPLEMENTO SELLO" />
                                            </div>
                                        </>
                                    )}

                                    {/* FILA 4: ACCESORIOS Y OTROS */}
                                    <SparePartRow label="VENTILADOR" />
                                    <SparePartRow label="ALEMITES" />
                                    <div className="flex flex-col gap-2 p-4 border-2 border-dashed rounded-xl bg-muted/10 lg:col-span-2 h-full">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase text-muted-foreground">Otros Materiales</span>
                                        </div>
                                        <Textarea placeholder="Indique pernos, juntas, etc..." className="flex-1 bg-transparent border-none text-xs min-h-[38px] resize-none" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 6. CALIDAD (REDISEÑO UNIFICADO POR EQUIPO) */}
                        <TabsContent value="calidad" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            {equipmentType === 'soldadora' ? (
                                <div className="space-y-6">
                                    <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <CheckCircle2 className="h-5 w-5 text-primary" /> Certificación de Salida
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {/* Columna Izquierda + Centro: Procesos y Notas */}
                                        <div className="md:col-span-2 space-y-6">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                                {/* Columna 1: Procesos Finales */}
                                                <div className="space-y-3">
                                                    <CheckItem label="LIMPIEZA GENERAL" />
                                                    <CheckItem label="ARMADO" />
                                                    <CheckItem label="PINTURA" />
                                                </div>
                                                {/* Columna 2: Pruebas Dinámicas */}
                                                <div className="space-y-3">
                                                    <CheckItem label="CONTROL Y PRUEBA" />
                                                    <CheckItem label="PRUEBA VACÍO" />
                                                    <CheckItem label="PRUEBA CARGA" />
                                                </div>
                                            </div>
                                            {/* Notas reubicadas en el espacio sobrante */}
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2 shadow-inner h-full">
                                                <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Notas / Observaciones Adicionales</Label>
                                                <Textarea className="bg-background border-2 rounded-xl h-full min-h-[120px] text-sm" placeholder="Detalle cualquier hallazgo relevante durante las pruebas de carga o el armado final..." />
                                            </div>
                                        </div>
                                        {/* Columna Derecha: Mediciones de Salida */}
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['UV', 'UW', 'VW']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Aislación a masa" labels={['U', 'V', 'W']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Consumo Final" labels={['L1', 'L2', 'L3']} defaultUnit="A" />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid lg:grid-cols-12 gap-8">
                                    {/* Columna Izquierda: Checklist Final */}
                                    <div className="lg:col-span-4 space-y-6">
                                        <div className="space-y-3">
                                            <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                                <CheckCircle2 className="h-5 w-5 text-primary" /> Procesos Finales
                                            </h3>
                                            
                                            <CheckItem label="Limpieza y Armado" />
                                            <CheckItem label="LAVADO Y SECADO AL HORNO" />
                                            <CheckItem label="SELLADO TAPAS/SALIDA CABLES" />
                                            <CheckItem label="ARENADO" />
                                            
                                            <div className="p-4 border rounded-xl space-y-3 bg-muted/50 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold uppercase tracking-tight">Pintura</span>
                                                    <Checkbox 
                                                        className="h-8 w-8 rounded-lg" 
                                                        checked={pinturaEnabled} 
                                                        onCheckedChange={(v) => setPinturaEnabled(!!v)} 
                                                    />
                                                </div>
                                                {pinturaEnabled && (
                                                    <div className="animate-in slide-in-from-top-2 duration-200">
                                                        <Label className="text-[10px] font-black uppercase text-muted-foreground mb-1.5 block px-1">Tipo de Pintura</Label>
                                                        <Select defaultValue="sintetica">
                                                            <SelectTrigger className="h-10 bg-background border-2 font-bold">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="sintetica">Sintética</SelectItem>
                                                                <SelectItem value="epoxi">Epoxi</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Columna Derecha: Mediciones de Salida */}
                                    <div className="lg:col-span-8 space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                            <Activity className="h-5 w-5 text-primary" /> Ensayos de Salida
                                        </h3>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['UV', 'UW', 'VW']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U', 'V', 'W']} units={['GΩ', 'MΩ']} defaultUnit="GΩ" />
                                            {equipmentType === 'generador' ? (
                                                <MeasurementGrid title="Genera (Tensión Final)" labels={['L1', 'L2', 'L3']} defaultUnit="V" />
                                            ) : (
                                                <MeasurementGrid title="Consumo Final" labels={['L1', 'L2', 'L3']} defaultUnit="A" />
                                            )}
                                            {equipmentType !== 'generador' && (
                                                <MeasurementGrid title="Resistencia Óhmica" labels={['U-V', 'V-W', 'W-U']} units={['Ω', 'mΩ', 'kΩ']} defaultUnit="Ω" />
                                            )}
                                        </div>
                                        
                                        <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2 shadow-inner">
                                            <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Nota / Observación Adicional</Label>
                                            <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" placeholder="Detalle cualquier observación final de los ensayos o armado..." />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                    </CardContent>

                    <CardFooter className="bg-muted/20 p-6 flex justify-between items-center border-t">
                        <Button variant="outline" onClick={() => {
                            const currentIndex = tabs.indexOf(activeTab);
                            if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1]);
                        }} disabled={activeTab === "recepcion"} className="rounded-2xl h-14 px-8 text-base font-bold">
                            <ChevronLeft className="mr-2 h-6 w-6" /> ANTERIOR
                        </Button>
                        
                        <div className="flex items-center gap-4">
                            <Button variant="outline" className="rounded-2xl h-14 px-8 border-2 font-black text-primary hover:bg-primary/5">
                                GUARDAR AVANCE
                            </Button>
                            
                            {activeTab === 'calidad' ? (
                                <Button className="rounded-2xl h-14 px-10 font-black bg-green-600 hover:bg-green-700 text-lg shadow-xl shadow-green-200">
                                    <Save className="mr-2 h-6 w-6" /> FINALIZAR INSPECCIÓN
                                </Button>
                            ) : (
                                <Button onClick={() => {
                                    const currentIndex = tabs.indexOf(activeTab);
                                    if (currentIndex < tabs.length - 1) setActiveTab(tabs[currentIndex + 1]);
                                }} className="rounded-2xl h-14 px-10 font-black text-lg shadow-lg">
                                    SIGUIENTE <ChevronRight className="ml-2 h-6 w-6" />
                                </Button>
                            )}
                        </div>
                    </CardFooter>
                </Tabs>
            </Card>

            {/* Status Bar */}
            <div className="max-w-6xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">Conexión Activa • Base de Datos Centralizada • Terminal 01-B</p>
            </div>
        </div>
    );
}
