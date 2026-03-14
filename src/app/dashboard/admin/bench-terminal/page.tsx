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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
    ClipboardList, 
    Wrench, 
    Zap, 
    ShieldCheck, 
    CheckCircle2, 
    Save, 
    Camera, 
    Smartphone, 
    AlertTriangle, 
    Search,
    ChevronRight,
    ChevronLeft,
    Terminal,
    Info
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// --- Sub-componentes para Tablet ---

const InteractiveMeasurementGrid = ({ title }: { title: string }) => (
    <div className="space-y-3 p-4 border rounded-xl bg-card shadow-sm">
        <h4 className="text-sm font-bold uppercase tracking-tight text-primary">{title}</h4>
        <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
                <Label className="text-[10px] uppercase opacity-70">U / L1</Label>
                <Input placeholder="—" className="text-center font-mono h-12 text-lg" />
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] uppercase opacity-70">V / L2</Label>
                <Input placeholder="—" className="text-center font-mono h-12 text-lg" />
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] uppercase opacity-70">W / L3</Label>
                <Input placeholder="—" className="text-center font-mono h-12 text-lg" />
            </div>
        </div>
    </div>
);

const InteractiveCheckItem = ({ label }: { label: string }) => (
    <div className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/50 transition-colors">
        <span className="text-sm font-bold uppercase tracking-tight leading-tight">{label}</span>
        <Checkbox className="h-8 w-8 rounded-lg" />
    </div>
);

const SparePartEntry = ({ label }: { label: string }) => (
    <div className="flex flex-col gap-2 p-4 border rounded-xl bg-background">
        <div className="flex items-center gap-3">
            <Checkbox className="h-6 w-6 rounded-md" />
            <span className="text-sm font-bold uppercase tracking-tight text-primary">{label}</span>
        </div>
        <Input placeholder="Indicar modelo/medidas..." className="h-10 bg-muted/30 border-none italic text-xs" />
    </div>
);

export default function BenchTerminalPage() {
    const [activeTab, setActiveTab] = useState("recepcion");

    return (
        <div className="p-4 md:p-8 space-y-6 bg-muted/30 min-h-screen">
            {/* Header de la Terminal con Información Técnica Actualizada */}
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                        <Terminal className="h-8 w-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-headline font-black tracking-tight">Terminal de Banco</h1>
                        <p className="text-muted-foreground font-medium flex items-center gap-2">
                            <Smartphone className="h-4 w-4" /> Versión Digital Interactiva
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border">
                    <div className="text-right px-2">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none">OT Actual</p>
                        <p className="text-xl font-mono font-black text-primary leading-none">26-4690</p>
                    </div>
                    <Separator orientation="vertical" className="h-10" />
                    <div className="px-2">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none">Cód. Cliente</p>
                        <p className="text-base font-bold text-primary leading-tight">AC-99</p>
                    </div>
                    <Separator orientation="vertical" className="h-10" />
                    <Badge variant="destructive" className="h-10 px-4 text-sm font-black uppercase tracking-tighter">
                        Urgente
                    </Badge>
                </div>
            </div>

            <Card className="max-w-6xl mx-auto border-none shadow-xl rounded-3xl overflow-hidden bg-background">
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
                        <TabsTrigger value="repuestos" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <ShieldCheck className="mr-2 h-4 w-4" /> Repuestos
                        </TabsTrigger>
                        <TabsTrigger value="calidad" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <CheckCircle2 className="mr-2 h-4 w-4" /> Calidad
                        </TabsTrigger>
                    </TabsList>

                    <CardContent className="p-6 md:p-10">
                        
                        {/* 1. RECEPCION - ACTUALIZADO CON NUEVOS CAMPOS */}
                        <TabsContent value="recepcion" className="space-y-8 mt-0 focus-visible:outline-none">
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <div className="p-6 border rounded-2xl bg-muted/20 space-y-4">
                                        <h3 className="font-bold text-lg border-b pb-2">Información del Cliente y Equipo</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1.5 col-span-2">
                                                <Label className="uppercase text-[10px] font-bold opacity-70">Cliente</Label>
                                                <p className="text-xl font-black">ACINDAR S.A.</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-bold opacity-70">Equipo</Label>
                                                <p className="text-base font-bold">MOTOR ELÉCTRICO</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-bold opacity-70">Marca / Modelo</Label>
                                                <p className="text-base font-bold">WEG / W22 PREMIUM</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-bold opacity-70">Potencia / RPM</Label>
                                                <p className="text-base font-bold">75 HP / 1500 RPM</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-bold opacity-70">Tensión / Freq</Label>
                                                <p className="text-base font-bold">380/660V / 50 Hz</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="grid gap-2">
                                            <Label className="font-bold uppercase text-xs">Falla Aparente</Label>
                                            <Textarea className="bg-muted/10 border-2 rounded-xl" rows={3} placeholder="Describa lo observado..." />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label className="font-bold uppercase text-xs">Trabajo Solicitado</Label>
                                            <Textarea className="bg-primary/5 border-primary/20 border-2 rounded-xl" rows={3} placeholder="Ej: Reparación integral" />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="p-6 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center text-center space-y-4 hover:bg-muted/30 transition-colors cursor-pointer min-h-[300px]">
                                        <div className="bg-primary/10 p-6 rounded-full text-primary">
                                            <Camera className="h-12 w-12" />
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-black uppercase tracking-tight">Captura de Recepción</h4>
                                            <p className="text-sm text-muted-foreground">Pulse para abrir la cámara y registrar el ingreso</p>
                                        </div>
                                        <Button size="lg" className="rounded-xl">Tomar Foto</Button>
                                    </div>
                                    <Alert variant="default" className="bg-blue-50 border-blue-200">
                                        <Info className="h-4 w-4 text-blue-600" />
                                        <AlertTitle className="text-blue-800 font-bold uppercase text-[10px]">Condiciones Especiales</AlertTitle>
                                        <AlertDescription className="text-blue-700 text-xs">
                                            Este cliente requiere siempre el cambio de rodamientos por marca SKF originales.
                                        </AlertDescription>
                                    </Alert>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 2. INSPECCION */}
                        <TabsContent value="inspeccion" className="space-y-8 mt-0 focus-visible:outline-none">
                            <div className="grid lg:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4">Procesos Iniciales</h3>
                                    <InteractiveCheckItem label="Desarmado Completo" />
                                    <InteractiveCheckItem label="Control de Bobinado" />
                                    <InteractiveCheckItem label="Balanceo de Rotor" />
                                    <InteractiveCheckItem label="Control de Mecanizados" />
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4">Mediciones de Entrada</h3>
                                    <InteractiveMeasurementGrid title="Aislación entre fases" />
                                    <InteractiveMeasurementGrid title="Consumo (Vacío)" />
                                    <InteractiveMeasurementGrid title="Resistencia Óhmica" />
                                </div>
                            </div>
                        </TabsContent>

                        {/* 3. BOBINADO */}
                        <TabsContent value="bobinado" className="space-y-8 mt-0 focus-visible:outline-none">
                            <div className="grid md:grid-cols-3 gap-6">
                                <div className="space-y-4 p-6 border rounded-2xl bg-yellow-50/20">
                                    <h4 className="font-black text-primary uppercase text-sm border-b border-primary/20 pb-2">Parámetros Alambre</h4>
                                    <div className="space-y-4">
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">PASO DE BOBINA</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">N° VUELTAS</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">Ø ALAMBRE</Label><Input className="bg-white border-2" /></div>
                                    </div>
                                </div>
                                <div className="space-y-4 p-6 border rounded-2xl bg-primary/5">
                                    <h4 className="font-black text-primary uppercase text-sm border-b border-primary/20 pb-2">Aislación</h4>
                                    <div className="space-y-4">
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">CLASE (F/H)</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">TIPO AISLANTE</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">PESO COBRE (KG)</Label><Input className="bg-white border-2" type="number" /></div>
                                    </div>
                                </div>
                                <div className="space-y-4 p-6 border rounded-2xl bg-muted/30">
                                    <h4 className="font-black text-primary uppercase text-sm border-b border-primary/20 pb-2">Geometría</h4>
                                    <div className="space-y-4">
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">LARGO BOBINA</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">LARGO RANURA</Label><Input className="bg-white border-2" /></div>
                                        <div className="grid gap-1.5"><Label className="text-[10px] font-bold">CONEXIÓN</Label><Input className="bg-white border-2" /></div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 4. REPUESTOS */}
                        <TabsContent value="repuestos" className="space-y-8 mt-0 focus-visible:outline-none">
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <SparePartEntry label="Rodamiento LM" />
                                <SparePartEntry label="Rodamiento LOM" />
                                <SparePartEntry label="Retén LM" />
                                <SparePartEntry label="Ventilador" />
                                <SparePartEntry label="Bornera" />
                                <SparePartEntry label="Condensador" />
                                <SparePartEntry label="Sello Mecánico" />
                                <SparePartEntry label="Impulsor" />
                                <div className="flex flex-col gap-2 p-4 border-2 border-dashed rounded-xl col-span-full md:col-span-2 lg:col-span-1">
                                    <span className="text-sm font-black uppercase tracking-tight text-primary">Otros Materiales</span>
                                    <Textarea placeholder="Describir repuestos especiales..." className="flex-1 bg-transparent border-none min-h-[100px]" />
                                </div>
                            </div>
                        </TabsContent>

                        {/* 5. CALIDAD */}
                        <TabsContent value="calidad" className="space-y-8 mt-0 focus-visible:outline-none">
                            <div className="flex flex-col md:flex-row gap-8">
                                <div className="flex-1 space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4">Procesos Finales</h3>
                                    <InteractiveCheckItem label="Lavado y Secado" />
                                    <InteractiveCheckItem label="Sellado de Tapas" />
                                    <InteractiveCheckItem label="Control de Pintura" />
                                    <div className="p-6 border rounded-2xl space-y-4">
                                        <h4 className="text-sm font-bold uppercase text-primary">Validación Instrumental</h4>
                                        <div className="flex items-center justify-between p-3 bg-green-500/10 text-green-700 rounded-xl border border-green-200">
                                            <span className="text-sm font-bold">ENSAIO DE ALTA TENSIÓN</span>
                                            <Badge className="bg-green-600">APROBADO</Badge>
                                        </div>
                                    </div>
                                </div>
                                <div className="w-full md:w-[400px] space-y-4">
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4">Medición de Salida</h3>
                                    <InteractiveMeasurementGrid title="Aislación Salida" />
                                    <InteractiveMeasurementGrid title="Consumo Final" />
                                </div>
                            </div>
                        </TabsContent>

                    </CardContent>

                    <CardFooter className="bg-muted/20 p-6 flex justify-between items-center border-t">
                        <Button variant="ghost" onClick={() => {
                            const tabs = ["recepcion", "inspeccion", "bobinado", "repuestos", "calidad"];
                            const currentIndex = tabs.indexOf(activeTab);
                            if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1]);
                        }} disabled={activeTab === "recepcion"} className="rounded-xl h-12 px-6">
                            <ChevronLeft className="mr-2 h-5 w-5" /> Anterior
                        </Button>
                        <div className="flex items-center gap-4">
                            <Button variant="outline" className="rounded-xl h-12 px-6 border-2 font-bold">
                                Guardar Borrador
                            </Button>
                            {activeTab === 'calidad' ? (
                                <Button className="rounded-xl h-12 px-8 font-black bg-green-600 hover:bg-green-700 text-lg shadow-lg shadow-green-200">
                                    <Save className="mr-2 h-5 w-5" /> FINALIZAR INSPECCIÓN
                                </Button>
                            ) : (
                                <Button onClick={() => {
                                    const tabs = ["recepcion", "inspeccion", "bobinado", "repuestos", "calidad"];
                                    const currentIndex = tabs.indexOf(activeTab);
                                    if (currentIndex < tabs.length - 1) setActiveTab(tabs[currentIndex + 1]);
                                }} className="rounded-xl h-12 px-8 font-black text-lg">
                                    Siguiente <ChevronRight className="ml-2 h-5 w-5" />
                                </Button>
                            )}
                        </div>
                    </CardFooter>
                </Tabs>
            </Card>

            {/* Aviso de Sincronización */}
            <div className="max-w-6xl mx-auto flex items-center justify-center gap-3 py-4 opacity-50">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <p className="text-[10px] font-black uppercase tracking-widest">Sincronizado con Base de Datos Central • Terminal 01-B</p>
            </div>
        </div>
    );
}
