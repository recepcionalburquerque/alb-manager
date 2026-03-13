// src/app/dashboard/admin/forms-mockup/page.tsx
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FileText, Printer, FileDown, CheckCircle2, Wrench, Zap, ClipboardList, ShieldCheck, Gauge, AlertTriangle, Calendar } from "lucide-react";
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';

// --- Sub-componentes Modernos ---

const DataField = ({ label, value, className }: { label: string, value?: string | number, className?: string }) => (
    <div className={cn("flex flex-col gap-0 border-b border-gray-100 pb-0.5", className)}>
        <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="text-[10px] font-semibold text-primary truncate leading-none">{value || '—'}</span>
    </div>
);

const WorksheetField = ({ label, value, className, span = 1 }: { label: string, value?: string, className?: string, span?: number }) => (
    <div 
        className={cn(
            "border-r border-b border-gray-200 p-1 flex flex-col min-h-[28px]", 
            span === 2 && "col-span-2",
            span === 3 && "col-span-3",
            span === 4 && "col-span-4",
            className
        )}
    >
        <span className="text-[6px] font-black text-muted-foreground uppercase tracking-tighter leading-none mb-0.5">{label}</span>
        <span className="text-[9px] font-bold text-primary truncate leading-tight">{value}</span>
    </div>
);

const ModernSectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => (
    <div className="flex items-center gap-2 mb-1 border-b-2 border-primary/10 pb-0.5">
        <div className="bg-primary text-white p-0.5 rounded">
            <Icon className="h-2.5 w-2.5" />
        </div>
        <h2 className="font-headline font-bold text-[9px] text-primary uppercase tracking-tight">{title}</h2>
    </div>
);

const ModernMeasurementTable = ({ title }: { title: string }) => (
    <div className="flex flex-col flex-1 bg-gray-50/50 rounded-lg border border-gray-200 overflow-hidden">
        <div className="bg-primary/5 text-center font-bold text-[9px] py-1 border-b border-gray-200 text-primary uppercase">{title}</div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            <div className="border-r border-gray-200 font-bold py-1 text-muted-foreground">L1/L2</div>
            <div className="border-r border-gray-200 font-bold py-1 text-muted-foreground">L1/L3</div>
            <div className="py-1 text-muted-foreground">L3/L2</div>
            <div className="border-t border-r border-gray-200 h-6 bg-white"></div>
            <div className="border-t border-r border-gray-200 h-6 bg-white"></div>
            <div className="border-t border-gray-200 h-6 bg-white"></div>
        </div>
    </div>
);

const ModernMiniTable = ({ title, labels }: { title: string, labels: string[] }) => (
    <div className="flex flex-col flex-1 bg-gray-50/50 rounded-lg border border-gray-200 overflow-hidden">
        <div className="bg-primary/5 text-center font-bold text-[9px] py-1 border-b border-gray-200 text-primary uppercase">{title}</div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            {labels.map(l => <div key={l} className="border-r last:border-r-0 border-gray-200 font-bold py-1 text-muted-foreground">{l}</div>)}
            <div className="border-t border-r border-gray-200 h-6 bg-white"></div>
            <div className="border-t border-r border-gray-200 h-6 bg-white"></div>
            <div className="border-t border-gray-200 h-6 bg-white"></div>
        </div>
    </div>
);

const ModernCheckItem = ({ label, showExtra = false }: { label: string, showExtra?: boolean }) => (
    <div className="flex items-center justify-between px-2 py-1 border-b border-gray-50 last:border-b-0">
        <span className="text-[8px] font-medium text-gray-700 uppercase leading-tight max-w-[70%]">{label}</span>
        <div className="flex items-center gap-2">
            {showExtra ? (
                <>
                    <div className="flex items-center gap-1"><span className="text-[7px] text-muted-foreground">LM</span><div className="w-3 h-3 rounded border border-gray-300 bg-white"></div></div>
                    <div className="flex items-center gap-1"><span className="text-[7px] text-muted-foreground">LOM</span><div className="w-3 h-3 rounded border border-gray-300 bg-white"></div></div>
                </>
            ) : (
                <div className="w-3 h-3 rounded border border-gray-300 bg-white"></div>
            )}
        </div>
    </div>
);

const ModernSparePartRow = ({ label }: { label: string }) => (
    <div className="flex items-center gap-2 px-2 py-1 border-b border-gray-50 last:border-b-0">
        <div className="w-3 h-3 rounded border border-gray-300 bg-white flex-shrink-0"></div>
        <span className="text-[7px] font-medium text-gray-700 uppercase leading-tight min-w-[85px]">{label}:</span>
        <div className="flex-1 border-b border-dotted border-gray-300 h-3"></div>
    </div>
);

// --- Diseño Final Modernizado ---

const ModernInspectionSheet = () => {
    return (
        <div className="flex flex-col w-full h-full text-black leading-tight bg-white p-1">
            {/* 1. Header Premium Compacto */}
            <header className="flex justify-between items-start mb-2 border-b-4 border-accent pb-2">
                <div className="flex items-center gap-4">
                    <Logo className="h-14 w-14 text-primary" />
                    <div className="flex flex-col">
                        <h1 className="font-headline font-black text-xl text-primary tracking-tighter">ALBURQUERQUE S.R.L.</h1>
                        <p className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest leading-none">Planilla de Presupuesto Interno</p>
                    </div>
                </div>
                <div className="text-right">
                    <div className="bg-primary text-white px-4 py-1 rounded-bl-xl flex flex-col items-end">
                        <p className="text-[8px] font-bold uppercase opacity-80 leading-none">Orden de Trabajo</p>
                        <p className="text-xl font-mono font-black leading-none">26-4690</p>
                    </div>
                    <p className="text-[9px] font-bold mt-1 text-muted-foreground">INGRESADO: 20/05/2026</p>
                </div>
            </header>

            {/* 2. Ficha Técnica Compacta con Prioridad a la Derecha */}
            <section className="mb-2">
                <ModernSectionHeader title="Datos del Equipo" icon={ClipboardList} />
                <div className="flex gap-4">
                    {/* Datos técnicos (Izquierda) - Grilla 3x3 */}
                    <div className="flex-1 grid grid-cols-3 gap-x-4 gap-y-2 bg-gray-50/50 p-3 rounded-lg border border-gray-100">
                        {/* Fila 1 */}
                        <DataField label="CLIENTE" value="ACINDAR S.A." />
                        <DataField label="EQUIPO" value="MOTOR ELÉCTRICO" />
                        <DataField label="MARCA" value="WEG" />
                        
                        {/* Fila 2 */}
                        <DataField label="MODELO" value="W22 PREMIUM" />
                        <DataField label="POTENCIA" value="75 HP / 55 KW" />
                        <DataField label="VELOCIDAD" value="1500 RPM" />
                        
                        {/* Fila 3 */}
                        <DataField label="TENSIÓN" value="380/660 V" />
                        <DataField label="COD. CLIENTE" value="AC-99" />
                        <DataField label="HZ" value="50 Hz" />
                    </div>
                    
                    {/* Zona de Control (Derecha) */}
                    <div className="w-[180px] flex flex-col justify-between bg-accent/5 p-3 rounded-lg border border-accent/20">
                        <div className="flex flex-col gap-1">
                            <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest">Prioridad</span>
                            <div className="flex items-center gap-2 text-accent">
                                <AlertTriangle className="h-4 w-4 fill-accent/20" />
                                <span className="text-xs font-black uppercase tracking-tighter">URGENTE</span>
                            </div>
                        </div>
                        <div className="flex flex-col gap-1 border-t border-accent/10 pt-2">
                            <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest">Fecha Entrega</span>
                            <div className="flex items-center gap-2 text-primary">
                                <Calendar className="h-3 w-3 opacity-70" />
                                <span className="text-[10px] font-bold font-mono">28/05/2026</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Diagnóstico Horizontal */}
            <section className="mb-2 space-y-1">
                <div className="flex gap-4">
                    <div className="flex-1 p-1.5 bg-gray-50 border border-gray-100 rounded flex items-center gap-3">
                        <span className="text-[7px] font-bold text-muted-foreground uppercase whitespace-nowrap">Falla Aparente:</span>
                        <span className="text-[9px] font-bold">RUIDO EXCESIVO Y VIBRACIÓN EN CARGA</span>
                    </div>
                    <div className="flex-1 p-1.5 bg-primary/5 border border-primary/10 rounded flex items-center gap-3">
                        <span className="text-[7px] font-bold text-primary uppercase whitespace-nowrap">Trabajo Solicitado:</span>
                        <span className="text-[9px] font-bold">REPARACIÓN INTEGRAL</span>
                    </div>
                </div>
                <div className="p-1.5 border border-dashed border-gray-200 rounded flex items-start gap-3 min-h-[30px]">
                    <span className="text-[7px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Observaciones:</span>
                    <span className="text-[9px] text-muted-foreground italic leading-tight">Sin faltantes externos. Caja de conexión con pernos oxidados. Se requiere limpieza profunda previa al desarmado.</span>
                </div>
            </section>

            {/* 4. Presupuesto e Inspección */}
            <section className="mb-2">
                <ModernSectionHeader title="Presupuesto e Inspección" icon={Wrench} />
                <div className="flex gap-4">
                    <div className="flex-1 space-y-2">
                        {/* DESARMADO ANCHO COMPLETO */}
                        <div className="p-2 border rounded bg-white flex justify-between items-center">
                            <span className="text-[9px] font-bold uppercase">DESARMADO</span>
                        </div>
                        {/* CONTROL DE BOBINADO */}
                        <div className="p-2 border rounded bg-white">
                            <span className="text-[9px] font-bold block mb-1 uppercase">CONTROL DE BOBINADO</span>
                        </div>
                        {/* BALANCEO (NUEVA SECCIÓN) */}
                        <div className="p-2 border rounded bg-white flex justify-between items-center">
                            <span className="text-[9px] font-bold uppercase">BALANCEO</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-[350px]">
                        <ModernMeasurementTable title="Aislación entre fases" />
                        <ModernMiniTable title="Aislación a masa" labels={['U', 'V', 'W']} />
                        <ModernMiniTable title="Consumo" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Resistencia" labels={['U-V', 'V-W', 'W-U']} />
                    </div>
                </div>
            </section>

            {/* 5. Secciones Técnicas Ancho Completo */}
            <div className="space-y-2 mb-2">
                {/* Bobinado - Matriz 4x3 */}
                <div className="rounded-xl border border-yellow-200 bg-yellow-50/20 p-2">
                    <ModernSectionHeader title="Bobinado" icon={Zap} />
                    <div className="grid grid-cols-4 gap-0 border-t border-l border-gray-200 overflow-hidden rounded mt-1 bg-white">
                        {/* Fila 1 */}
                        <WorksheetField label="Bobinado" />
                        <WorksheetField label="Clase" />
                        <WorksheetField label="Aluminio" />
                        <WorksheetField label="Aislante y Cuña" />
                        
                        {/* Fila 2 */}
                        <WorksheetField label="Falla" span={3} />
                        <WorksheetField label="Reparar ranura" />
                        
                        {/* Fila 3 */}
                        <WorksheetField label="Protec. Term." />
                        <WorksheetField label="Klixon" />
                        <WorksheetField label="PTC" />
                        <WorksheetField label="PT100" />
                    </div>
                </div>

                {/* Mecanizados - Ancho Completo, 2 Columnas */}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gray-100 px-3 py-1 flex items-center gap-2 border-b">
                        <Wrench className="h-3 w-3" />
                        <h3 className="text-[9px] font-bold uppercase">Mecanizados</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-100">
                        {/* Columna Izquierda */}
                        <div className="flex flex-col">
                            <ModernCheckItem label="ENCAMIZAR TAPA/ROD." showExtra />
                            <ModernCheckItem label="RELLENAR EJE/ROD" showExtra />
                            <ModernCheckItem label="REPARAR EJE/RETEN" showExtra />
                            <ModernCheckItem label="REPARAR EJE AJUSTE POLEA" />
                            <ModernCheckItem label="REPARAR EJE AJUSTE VENTILADOR" />
                        </div>
                        {/* Columna Derecha */}
                        <div className="flex flex-col">
                            <ModernCheckItem label="SOLDAR PATA" />
                            <ModernCheckItem label="ENCAMISAR PTA EJE INOX AJUSTE SELLO" />
                            <ModernCheckItem label="RELLENAR Y REC PTA EJE INOX AJUSTE SELLO" />
                            <ModernCheckItem label="ENCAMISAR ALOJAMIENTO SELLO EN TAPA" />
                            <div className="flex items-center justify-between px-2 py-1 border-b border-gray-50 last:border-b-0 flex-1">
                                <span className="text-[8px] font-medium text-gray-700 uppercase leading-tight">OTROS:</span>
                                <div className="flex-1 ml-2 border-b border-dashed border-gray-200 h-3"></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Repuestos - Ancho Completo, 2 Columnas con Modelo */}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gray-100 px-3 py-1 flex items-center gap-2 border-b">
                        <ShieldCheck className="h-3 w-3" />
                        <h3 className="text-[9px] font-bold uppercase">Repuestos</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-100">
                        {/* Columna Izquierda */}
                        <div className="flex flex-col">
                            <ModernSparePartRow label="CAMBIO BORNERA" />
                            <ModernSparePartRow label="CAMBIO CAJA CONEX" />
                            <ModernSparePartRow label="RODAMIENTO LM" />
                            <ModernSparePartRow label="RODAMIENTO LOM" />
                            <ModernSparePartRow label="VENTILADOR" />
                            <ModernSparePartRow label="RETEN/ VRING LM" />
                            <ModernSparePartRow label="RETEN/ VRING LOM" />
                        </div>
                        {/* Columna Derecha */}
                        <div className="flex flex-col">
                            <ModernSparePartRow label="CANCAMO" />
                            <ModernSparePartRow label="CAPUCHON" />
                            <ModernSparePartRow label="ALEMITES" />
                            <ModernSparePartRow label="SELLO" />
                            <ModernSparePartRow label="IMPULSOR" />
                            <ModernSparePartRow label="DIFUSOR" />
                            <ModernSparePartRow label="SUPLEMENTO SELLO" />
                        </div>
                    </div>
                    {/* Campo OTROS - Ancho Completo */}
                    <div className="bg-white border-t border-gray-100">
                        <div className="flex items-center gap-2 px-2 py-1.5">
                            <span className="text-[7px] font-bold text-gray-700 uppercase leading-tight min-w-[85px]">OTROS:</span>
                            <div className="flex-1 border-b border-dotted border-gray-300 h-3"></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 6. Salida y Calidad */}
            <section className="mt-auto pt-2 border-t-2 border-gray-100">
                <ModernSectionHeader title="Armado, Ensayo Final y Calidad" icon={CheckCircle2} />
                <div className="flex gap-4">
                    <div className="grid grid-cols-2 gap-2 w-[350px]">
                        <ModernMeasurementTable title="Aislación Salida" />
                        <ModernMiniTable title="Resistencia Salida" labels={['U', 'V', 'W']} />
                    </div>
                    <div className="flex-1 grid grid-cols-2 gap-4">
                        <div className="border rounded-lg p-3 space-y-2">
                            <p className="text-[9px] font-bold uppercase text-primary">Terminación</p>
                            <div className="flex items-center gap-2 text-[9px]">
                                <span>Pintura:</span> <div className="w-4 h-4 rounded border"></div>
                                <span>Arenado:</span> <div className="w-4 h-4 rounded border"></div>
                            </div>
                            <div className="flex items-center gap-2 text-[9px]">
                                <span>RESP:</span> <div className="flex-1 border-b"></div>
                            </div>
                        </div>
                        <div className="border-2 border-dashed border-primary/20 rounded-lg flex flex-col items-center justify-center text-center p-2">
                            <span className="text-[8px] font-bold text-primary/40 uppercase mb-4">Firma Responsable de Calidad</span>
                            <div className="w-32 border-b border-primary/20"></div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer Institucional */}
            <footer className="mt-4 flex justify-between items-end border-t pt-2 text-muted-foreground">
                <div className="text-[8px] font-medium">
                    Av. de Circunvalación y Lavalle, San Miguel de Tucumán • (0381) 427-6831
                </div>
                <div className="text-[8px] font-black italic">
                    ALB MANAGER • SISTEMA DE GESTIÓN TÉCNICA
                </div>
            </footer>
        </div>
    );
};

export default function FormsMockupPage() {
    const [activeForm, setActiveForm] = useState('inspeccion');

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-100 min-h-screen">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <FileText className="text-primary" /> Laboratorio de Documentos
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Diseño y validación de formularios técnicos para impresión.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handlePrint} className="bg-white"><Printer className="mr-2 h-4 w-4" /> Imprimir Planilla</Button>
                    <Button variant="outline" disabled className="bg-white"><FileDown className="mr-2 h-4 w-4" /> Exportar a PDF</Button>
                </div>
            </div>

            <Card className="max-w-5xl mx-auto border-none shadow-none bg-transparent">
                <CardHeader className="border bg-white rounded-t-xl shadow-sm mb-4 print:hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <CardTitle className="text-lg">Selector de Formulario</CardTitle>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <span className="text-sm font-medium whitespace-nowrap">Documento:</span>
                            <Select value={activeForm} onValueChange={setActiveForm}>
                                <SelectTrigger className="w-full sm:w-[300px] bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="inspeccion">Planilla de Inspección General</SelectItem>
                                    <SelectItem value="bobinado">Vale de Autorización de Bobinado</SelectItem>
                                    <SelectItem value="mecanizado">Vale de Autorización de Mecanizado</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 bg-gray-200 min-h-[800px] flex justify-center py-12 rounded-xl border shadow-inner print:bg-white print:py-0 print:border-none print:shadow-none">
                    {/* Contenedor Hoja A4 */}
                    <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl p-10 relative overflow-hidden flex flex-col print:shadow-none print:p-0 print:m-0 print:w-full">
                        
                        {activeForm === 'inspeccion' ? (
                            <ModernInspectionSheet />
                        ) : (
                            /* Area de Trabajo para otros diseños */
                            <div className="flex-1 w-full border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-center">
                                <div className="space-y-4">
                                    <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mx-auto">
                                        <FileText className="h-10 w-10 text-muted-foreground" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-bold text-gray-400">Diseño Pendiente: {
                                            activeForm === 'bobinado' ? 'Vale de Bobinado' : 'Vale de Mecanizado'
                                        }</h3>
                                        <p className="text-gray-400 max-w-sm mx-auto text-sm">
                                            Seleccione el formulario de Inspección para ver la propuesta moderna.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
