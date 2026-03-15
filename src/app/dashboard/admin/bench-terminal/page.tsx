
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
import { Separator } from '@/components/ui/separator';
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
    Edit
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// --- Sub-componentes para el Simulador ---

const MeasurementGrid = ({ title, labels, unit }: { title: string, labels: string[], unit: string }) => (
    <div className="space-y-3 p-4 border rounded-xl bg-card shadow-sm">
        <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold uppercase tracking-tight text-primary">{title}</h4>
            <Badge variant="outline" className="text-[10px] font-mono">{unit}</Badge>
        </div>
        <div className={`grid gap-4 ${labels.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {labels.map(label => (
                <div key={label} className="space-y-1.5">
                    <Label className="text-[10px] uppercase opacity-70 font-bold">{label}</Label>
                    <Input placeholder="—" className="text-center font-mono h-10 text-base border-2" />
                </div>
            ))}
        </div>
    </div>
);

const MachiningCard = ({ label, hasExtremes = true }: { label: string, hasExtremes?: boolean }) => (
    <div className="p-4 border-2 rounded-2xl bg-background space-y-3 shadow-sm hover:border-primary/30 transition-colors">
        <div className="flex items-start justify-between gap-4">
            <span className="text-xs font-black uppercase leading-tight flex-1">{label}</span>
            {hasExtremes && (
                <div className="flex gap-3">
                    <div className="flex flex-col items-center gap-1">
                        <span className="text-[8px] font-bold text-muted-foreground">LM</span>
                        <Checkbox className="h-6 w-6 rounded-md" />
                    </div>
                    <div className="flex flex-col items-center gap-1">
                        <span className="text-[8px] font-bold text-muted-foreground">LOM</span>
                        <Checkbox className="h-6 w-6 rounded-md" />
                    </div>
                </div>
            )}
            {!hasExtremes && <Checkbox className="h-6 w-6 rounded-md" />}
        </div>
        <div className="relative">
            <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
            <Input placeholder="Medidas / Tolerancia / Notas..." className="pl-8 h-9 text-xs bg-muted/30 border-none italic" />
        </div>
    </div>
);

const SparePartRow = ({ label, showCode = true }: { label: string, showCode?: boolean }) => (
    <div className="flex flex-col gap-2 p-4 border rounded-xl bg-card">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <Checkbox className="h-6 w-6 rounded-md" />
                <span className="text-sm font-bold uppercase tracking-tight text-primary">{label}</span>
            </div>
        </div>
        {showCode && <Input placeholder="Indicar Modelo / Medida / Código..." className="h-9 bg-muted/20 border-dashed text-xs" />}
    </div>
);

const CheckItem = ({ label, extraLabel }: { label: string, extraLabel?: string }) => (
    <div className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/50 transition-colors">
        <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-tight leading-tight">{label}</span>
            {extraLabel && <span className="text-[10px] text-muted-foreground font-medium">{extraLabel}</span>}
        </div>
        <Checkbox className="h-8 w-8 rounded-lg" />
    </div>
);

export default function BenchTerminalSimulator() {
    const [activeTab, setActiveTab] = useState("recepcion");
    const [equipmentType, setEquipmentType] = useState("motor");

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
                                <SelectItem value="motor">Motor / Bomba</SelectItem>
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
                        <TabsTrigger value="mediciones" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <Activity className="mr-2 h-4 w-4" /> Mediciones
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

                        {/* 2. INSPECCION (DINAMICA) */}
                        <TabsContent value="inspeccion" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="grid lg:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <Wrench className="h-6 w-6 text-primary" /> Checklist de Inspección
                                    </h3>
                                    
                                    {equipmentType === 'motor' && (
                                        <>
                                            <CheckItem label="Desarmado Completo" />
                                            <CheckItem label="Control de Bobinado" />
                                            <CheckItem label="Balanceo de Rotor" />
                                            <CheckItem label="Control de Mecanizados" />
                                        </>
                                    )}

                                    {equipmentType === 'generador' && (
                                        <>
                                            <CheckItem label="Desarmado Completo" />
                                            <CheckItem label="Control Bobinado Campo" extraLabel="Incluye Excitatriz" />
                                            <CheckItem label="Control Bobinado Rotor" />
                                            <CheckItem label="Control Placa AVR / Diodos" />
                                            <CheckItem label="Control de Tablero" />
                                        </>
                                    )}

                                    {equipmentType === 'soldadora' && (
                                        <>
                                            <CheckItem label="Desarmado Completo" />
                                            <CheckItem label="Control de Transformador" />
                                            <CheckItem label="Control Puente Rectificador" />
                                            <CheckItem label="Control Forzador de Aire" />
                                            <CheckItem label="Control de Cables y Fichas" />
                                        </>
                                    )}
                                </div>
                                <div className="p-6 bg-muted/20 border-2 border-dashed rounded-3xl space-y-4">
                                    <h4 className="font-black uppercase text-sm">Observaciones del Desarme</h4>
                                    <Textarea className="bg-background h-[250px] border-2 rounded-2xl" placeholder="Indique hallazgos no contemplados en el checklist..." />
                                </div>
                            </div>
                        </TabsContent>

                        {/* 3. MEDICIONES */}
                        <TabsContent value="mediciones" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="grid lg:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <Activity className="h-6 w-6 text-primary" /> Mediciones de Entrada
                                    </h3>
                                    <MeasurementGrid title="Aislación a Masa" labels={['U', 'V', 'W']} unit="GΩ" />
                                    <MeasurementGrid title="Aislación entre fases" labels={['U-V', 'V-W', 'W-U']} unit="GΩ" />
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 opacity-0 hidden lg:block">—</h3>
                                    <MeasurementGrid title="Resistencia Óhmica" labels={['U-V', 'V-W', 'W-U']} unit="Ω" />
                                    <div className="grid grid-cols-2 gap-4">
                                        <MeasurementGrid title="Tensión Vacío" labels={['U', 'V', 'W']} unit="V" />
                                        <MeasurementGrid title="Consumo Vacío" labels={['U', 'V', 'W']} unit="A" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 4. MECANIZADOS */}
                        <TabsContent value="mecanizados" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-6">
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
                                    <div className="p-4 border-2 border-dashed rounded-2xl flex flex-col gap-2 bg-muted/10">
                                        <span className="text-[10px] font-black uppercase text-muted-foreground">Otras Tareas</span>
                                        <Textarea placeholder="Describa tareas especiales de torno..." className="bg-transparent border-none text-xs flex-1" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 5. REPUESTOS */}
                        <TabsContent value="repuestos" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-6">
                                <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                    <ShieldCheck className="h-6 w-6 text-primary" /> Necesidad de Repuestos
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <SparePartRow label="Rodamiento LM" />
                                    <SparePartRow label="Rodamiento LOM" />
                                    <SparePartRow label="Retén LM" />
                                    <SparePartRow label="Ventilador" />
                                    <SparePartRow label="Bornera" />
                                    <SparePartRow label="Condensador" />
                                    
                                    {equipmentType === 'motor' && (
                                        <>
                                            <SparePartRow label="Sello Mecánico" />
                                            <SparePartRow label="Impulsor" />
                                        </>
                                    )}

                                    {equipmentType === 'generador' && (
                                        <>
                                            <SparePartRow label="Placa AVR" />
                                            <SparePartRow label="Diodos (Kit)" />
                                        </>
                                    )}

                                    {equipmentType === 'soldadora' && (
                                        <>
                                            <SparePartRow label="Puente Rectificador" />
                                            <SparePartRow label="Llave Conmutadora" />
                                            <SparePartRow label="Cable / Ficha" />
                                        </>
                                    )}

                                    <div className="flex flex-col gap-2 p-4 border-2 border-dashed rounded-xl bg-muted/10">
                                        <span className="text-[10px] font-black uppercase text-muted-foreground">Otros Materiales</span>
                                        <Textarea placeholder="Indique pernos, juntas, etc..." className="flex-1 bg-transparent border-none text-xs" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 6. CALIDAD */}
                        <TabsContent value="calidad" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="grid lg:grid-cols-2 gap-10">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <CheckCircle2 className="h-6 w-6 text-primary" /> Procesos de Salida
                                    </h3>
                                    <CheckItem label="Limpieza Final y Armado" />
                                    <CheckItem label="Lavado y Secado al Horno" />
                                    <CheckItem label="Sellado de Tapas / Salida" />
                                    <CheckItem label="Control de Pintura" />
                                    <div className="p-6 border-2 border-green-100 rounded-3xl bg-green-50 space-y-4">
                                        <h4 className="text-xs font-black uppercase text-green-700">Validación de Seguridad</h4>
                                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-green-200">
                                            <span className="text-sm font-bold text-green-800">ENSAIO DE HIPOT / ALTA TENSIÓN</span>
                                            <Badge className="bg-green-600 px-4 py-1 text-xs">APROBADO</Badge>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
                                        <Activity className="h-6 w-6 text-primary" /> Mediciones Finales
                                    </h3>
                                    <MeasurementGrid title="Aislación de Salida" labels={['U', 'V', 'W']} unit="GΩ" />
                                    <MeasurementGrid title="Consumo Final" labels={['L1', 'L2', 'L3']} unit="A" />
                                </div>
                            </div>
                        </TabsContent>

                    </CardContent>

                    <CardFooter className="bg-muted/20 p-6 flex justify-between items-center border-t">
                        <Button variant="outline" onClick={() => {
                            const tabs = ["recepcion", "inspeccion", "mediciones", "mecanizados", "repuestos", "calidad"];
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
                                    const tabs = ["recepcion", "inspeccion", "mediciones", "mecanizados", "repuestos", "calidad"];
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
