// src/app/dashboard/admin/forms-mockup/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
    FileText, 
    Printer, 
    FileDown, 
    CheckCircle2, 
    Wrench, 
    Zap, 
    ClipboardList, 
    ShieldCheck, 
    AlertTriangle, 
    Calendar, 
    Activity, 
    Check,
    Scissors,
    UserCircle
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';

// --- Sub-componentes Modernos con Bordes Reforzados ---

const DataField = ({ label, value, className }: { label: string, value?: string | number, className?: string }) => (
    <div className={cn("flex flex-col gap-0 border-b border-gray-800 pb-0.5", className)}>
        <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="text-[10px] font-semibold text-primary truncate leading-none">{value || '—'}</span>
    </div>
);

const WorksheetField = ({ label, value, className, span = 1, large = false }: { label: string, value?: string, className?: string, span?: number, large?: boolean }) => (
    <div 
        className={cn(
            "border-r border-b border-gray-800 p-1 flex flex-col min-h-[24px]", 
            span === 2 && "col-span-2",
            span === 3 && "col-span-3",
            span === 4 && "col-span-4",
            className
        )}
    >
        <span className={cn(
            "font-black text-muted-foreground uppercase tracking-tighter leading-none mb-0.5",
            large ? "text-[7px]" : "text-[6px]"
        )}>{label}</span>
        <span className={cn(
            "font-bold text-primary truncate leading-tight",
            large ? "text-[10px]" : "text-[9px]"
        )}>{value}</span>
    </div>
);

const ModernSectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => (
    <div className="flex items-center gap-2 mb-1 border-b-2 border-gray-900 pb-0.5">
        <div className="bg-primary text-white p-0.5 rounded">
            <Icon className="h-2.5 w-2.5" />
        </div>
        <h2 className="font-headline font-bold text-[9px] text-primary uppercase tracking-tight">{title}</h2>
    </div>
);

const ModernMeasurementTable = ({ title, labels = ['U/V', 'U/W', 'V/W'] }: { title: string, labels?: string[] }) => (
    <div className="flex flex-col bg-gray-50/50 rounded-lg border border-gray-800 overflow-hidden">
        <div className="bg-primary/10 text-center font-bold text-[8px] py-0.5 border-b border-gray-800 text-primary uppercase">{title}</div>
        <div className="grid grid-cols-3 text-center text-[8px]">
            {labels.map(l => <div key={l} className="border-r border-gray-800 font-bold py-0.5 text-muted-foreground">{l}</div>)}
            <div className="border-t border-r border-gray-800 h-5 bg-white"></div>
            <div className="border-t border-r border-gray-800 h-5 bg-white"></div>
            <div className="border-t border-gray-800 h-5 bg-white"></div>
        </div>
    </div>
);

const ModernMiniTable = ({ title, labels }: { title: string, labels: string[] }) => (
    <div className="flex flex-col bg-gray-50/50 rounded-lg border border-gray-800 overflow-hidden">
        <div className="bg-primary/10 text-center font-bold text-[8px] py-0.5 border-b border-gray-800 text-primary uppercase">{title}</div>
        <div className="grid grid-cols-3 text-center text-[8px]">
            {labels.map(l => <div key={l} className="border-r last:border-r-0 border-gray-800 font-bold py-0.5 text-muted-foreground">{l}</div>)}
            <div className="border-t border-r border-gray-800 h-5 bg-white"></div>
            <div className="border-t border-r border-gray-800 h-5 bg-white"></div>
            <div className="border-t border-gray-800 h-5 bg-white"></div>
        </div>
    </div>
);

const ModernCheckItem = ({ label, isChecked, showExtra = false, extraLabel = "BOBINAR" }: { label: string, isChecked?: boolean, showExtra?: boolean, extraLabel?: string }) => (
    <div className="flex items-center justify-between px-2 py-0.5 border-b border-gray-400 last:border-b-0">
        <span className="text-[8px] font-medium text-gray-700 uppercase leading-tight max-w-[70%]">{label}</span>
        <div className="flex items-center gap-2">
            {showExtra ? (
                <div className="flex items-center gap-1"><span className="text-[7px] text-muted-foreground">{extraLabel}</span><div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center">{isChecked && <Check className="h-2.5 w-2.5" />}</div></div>
            ) : (
                <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center">{isChecked && <Check className="h-2.5 w-2.5" />}</div>
            )}
        </div>
    </div>
);

const ModernMultiCheckItem = ({ label, options = ['LM', 'LOM'] }: { label: string, options?: string[] }) => (
    <div className="flex items-center justify-between px-2 py-0.5 border-b border-gray-400 last:border-b-0">
        <span className="text-[8px] font-medium text-gray-700 uppercase leading-tight max-w-[60%]">{label}</span>
        <div className="flex items-center gap-2">
            {options.map(opt => (
                <div key={opt} className="flex items-center gap-1">
                    <span className="text-[7px] text-muted-foreground">{opt}</span>
                    <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                </div>
            ))}
        </div>
    </div>
);

const ModernDoubleCheckItem = ({ label, opt1 = "OK", opt2 = "CAMBIO", isChecked1, isChecked2 }: { label: string, opt1?: string, opt2?: string, isChecked1?: boolean, isChecked2?: boolean }) => (
    <div className="grid grid-cols-[1fr_65px_85px] items-center px-2 py-1 border-b border-gray-400 last:border-b-0">
        <span className="text-[8px] font-bold text-gray-700 uppercase leading-tight pr-2">{label}</span>
        <div className="flex items-center justify-end gap-1.5">
            <span className="text-[7px] text-muted-foreground font-bold">{opt1}</span>
            <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{isChecked1 && <Check className="h-2.5 w-2.5" />}</div>
        </div>
        <div className="flex items-center justify-end gap-1.5">
            <span className="text-[7px] text-muted-foreground font-bold">{opt2}</span>
            <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{isChecked2 && <Check className="h-2.5 w-2.5" />}</div>
        </div>
    </div>
);

const ModernDoubleCheckWithDetail = ({ label, opt1 = "OK", opt2 = "CAMBIO", isChecked1, isChecked2, detail = "", className }: { label: string, opt1?: string, opt2?: string, isChecked1?: boolean, isChecked2?: boolean, detail?: string, className?: string }) => (
    <div className={cn("flex flex-col px-2 py-1 border-b border-gray-400 last:border-b-0", className)}>
        <div className="grid grid-cols-[1fr_65px_85px] items-center">
            <span className="text-[8px] font-bold text-gray-700 uppercase leading-tight pr-2">{label}</span>
            <div className="flex items-center justify-end gap-1.5">
                <span className="text-[7px] text-muted-foreground font-bold">{opt1}</span>
                <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{isChecked1 && <Check className="h-2.5 w-2.5" />}</div>
            </div>
            <div className="flex items-center justify-end gap-1.5">
                <span className="text-[7px] text-muted-foreground font-bold">{opt2}</span>
                <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{isChecked2 && <Check className="h-2.5 w-2.5" />}</div>
            </div>
        </div>
        <div className="flex-1 flex flex-col justify-end">
            <div className="flex items-center gap-2 mt-1">
                <span className="text-[6px] text-muted-foreground font-bold uppercase">DETALLE:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-2.5 relative">
                    <span className="absolute bottom-0 left-1 text-[9px] font-bold text-primary leading-none uppercase">{detail}</span>
                </div>
            </div>
        </div>
    </div>
);

const ModernMachiningRowCompact = ({ label, act1 = "LM", act2 = "LOM", is1, is2, note1, note2, className }: { 
    label: string, 
    act1?: string,
    act2?: string,
    is1?: boolean, 
    is2?: boolean, 
    note1?: string, 
    note2?: string,
    className?: string 
}) => (
    <div className={cn("flex flex-col px-2 py-1 border-b border-gray-400 last:border-b-0", className)}>
        <span className="text-[8px] font-bold text-gray-700 uppercase mb-1">{label}</span>
        <div className="flex-1 flex flex-col justify-end">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 flex-1">
                    <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                        {is1 && <Check className="h-2.5 w-2.5 text-primary" />}
                    </div>
                    <span className="text-[7px] font-black text-muted-foreground">{act1}</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                        <span className="absolute bottom-0 left-1 text-[9px] font-bold text-primary leading-none uppercase">{note1}</span>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 flex-1">
                    <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                        {is2 && <Check className="h-2.5 w-2.5 text-primary" />}
                    </div>
                    <span className="text-[7px] font-black text-muted-foreground">{act2}</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                        <span className="absolute bottom-0 left-1 text-[9px] font-bold text-primary leading-none uppercase">{note2}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const ModernBearingItem = ({ label }: { label: string }) => (
    <div className="flex flex-col px-2 py-1 border-b border-gray-400 last:border-b-0">
        <div className="flex items-center justify-between">
            <span className="text-[8px] font-bold text-gray-700 uppercase">{label}</span>
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-1"><span className="text-[7px] text-muted-foreground">LM</span><div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div></div>
                <div className="flex items-center gap-1"><span className="text-[7px] text-muted-foreground">LOM</span><div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div></div>
            </div>
        </div>
        <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[6px] text-muted-foreground uppercase">CÓDIGO:</span>
            <div className="flex-1 border-b border-dotted border-gray-400 h-2"></div>
        </div>
    </div>
);

const ModernSparePartRow = ({ label }: { label: string }) => (
    <div className="flex items-center gap-2 px-2 py-0.5 border-b border-gray-400 last:border-b-0">
        <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white flex-shrink-0"></div>
        <span className="text-[7px] font-medium text-gray-700 uppercase leading-tight min-w-[85px]">{label}:</span>
        <div className="flex-1 border-b border-dotted border-gray-400 h-2.5"></div>
    </div>
);

// --- Componentes de Rótulo Reutilizables ---

const VoucherHeader = ({ title }: { title: string }) => (
    <header className="flex justify-between items-start mb-1.5 border-b-4 border-gray-900 pb-1.5">
        <div className="flex items-center gap-4">
            <Logo className="h-12 w-12 text-primary" />
            <div className="flex flex-col">
                <h1 className="font-headline font-black text-lg text-primary tracking-tighter">ALBURQUERQUE S.R.L.</h1>
                <p className="text-[7px] text-muted-foreground font-bold uppercase tracking-widest leading-none">{title}</p>
            </div>
        </div>
        <div className="text-right">
            <div className="bg-primary text-white px-3 py-0.5 rounded-bl-xl flex flex-col items-end">
                <p className="text-[7px] font-bold uppercase opacity-80 leading-none">Orden de Trabajo</p>
                <p className="text-lg font-mono font-black leading-none">26-4690</p>
            </div>
            <p className="text-[8px] font-bold mt-0.5 text-muted-foreground uppercase">INGRESADO: 20/05/2026</p>
        </div>
    </header>
);

const EquipmentDataBlock = ({ type = "MOTOR ELÉCTRICO" }: { type?: string }) => (
    <section className="mb-1.5">
        <ModernSectionHeader title="Datos del Equipo" icon={ClipboardList} />
        <div className="flex gap-3">
            <div className="flex-1 grid grid-cols-3 gap-x-3 gap-y-1.5 bg-gray-50/50 p-2 rounded-lg border border-gray-800">
                <DataField label="CLIENTE" value="ACINDAR S.A." />
                <DataField label="EQUIPO" value={type} />
                <DataField label="MARCA" value="WEG" />
                <DataField label="MODELO" value="W22 PREMIUM" />
                <DataField label="POTENCIA" value="75 HP / 55 KW" />
                <DataField label="VELOCIDAD" value="1500 RPM" />
                <DataField label="TENSIÓN" value="380/660 V" />
                <DataField label="COD. CLIENTE" value="AC-99" />
                <DataField label="HZ" value="50 Hz" />
            </div>
            
            <div className="w-[160px] flex flex-col justify-between bg-accent/5 p-2 rounded-lg border border-accent/40">
                <div className="grid grid-cols-2 divide-x divide-accent/30 mb-0.5">
                    <div className="flex flex-col gap-0.5 pr-1">
                        <span className="text-[6px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Prioridad</span>
                        <div className="flex items-center gap-1 text-accent mt-0.5">
                            <AlertTriangle className="h-3 w-3 fill-accent/20" />
                            <span className="text-[9px] font-black uppercase tracking-tighter">URGENTE</span>
                        </div>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-1.5">
                        <span className="text-[6px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Posición</span>
                        <div className="h-3 border-b border-dotted border-gray-500 mt-1"></div>
                    </div>
                </div>
                <div className="flex flex-col gap-0.5 border-t border-accent/30 pt-1.5">
                    <span className="text-[6px] font-bold text-muted-foreground uppercase tracking-widest">Fecha Entrega</span>
                    <div className="flex items-center gap-1.5 text-primary">
                        <Calendar className="h-3 w-3 opacity-70" />
                        <span className="text-[9px] font-bold font-mono">28/05/2026</span>
                    </div>
                </div>
            </div>
        </div>
    </section>
);

const DiagnosisBlock = () => (
    <section className="mb-1.5 space-y-1">
        <div className="flex gap-3">
            <div className="flex-1 p-1 bg-gray-50 border border-gray-800 rounded flex items-center gap-2">
                <span className="text-[6px] font-bold text-muted-foreground uppercase whitespace-nowrap">Falla Aparente:</span>
                <span className="text-[8px] font-bold">RUIDO EXCESIVO Y VIBRACIÓN EN CARGA</span>
            </div>
            <div className="flex-1 p-1 bg-primary/5 border border-primary/20 rounded flex items-center gap-2">
                <span className="text-[6px] font-bold text-primary uppercase whitespace-nowrap">Trabajo Solicitado:</span>
                <span className="text-[8px] font-bold">REPARACIÓN INTEGRAL</span>
            </div>
        </div>
        <div className="p-1 border border-dashed border-gray-800 rounded flex items-start gap-2 min-h-[24px]">
            <span className="text-[6px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Observaciones:</span>
            <span className="text-[8px] text-muted-foreground italic leading-tight">Sin faltantes externos. Caja de conexión con pernos oxidados. Se requiere limpieza profunda previa al desarmado.</span>
        </div>
    </section>
);

// --- Diseños de Planillas ---

const ModernInspectionSheet = () => {
    return (
        <div className="flex flex-col w-full h-full text-black leading-tight bg-white p-1">
            <VoucherHeader title="Planilla de Inspección General" />
            <EquipmentDataBlock />
            <DiagnosisBlock />

            <section className="mb-1.5">
                <ModernSectionHeader title="Presupuesto e Inspección" icon={Wrench} />
                <div className="flex gap-3 items-start">
                    <div className="flex-1 space-y-1.5">
                        <div className="p-2 border border-gray-800 rounded bg-white h-8 flex items-center">
                            <span className="text-[8px] font-bold uppercase">DESARMADO</span>
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white flex items-center">
                            <span className="text-[8px] font-bold block uppercase">CONTROL DE BOBINADO</span>
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white h-8 flex items-center">
                            <span className="text-[8px] font-bold uppercase">BALANCEO</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-[350px] items-start">
                        <ModernMeasurementTable title="Aislación entre fases" />
                        <ModernMiniTable title="Aislación a masa" labels={['U', 'V', 'W']} />
                        <ModernMiniTable title="Consumo" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Resistencia" labels={['U-V', 'V-W', 'W-U']} />
                    </div>
                </div>
            </section>

            <div className="space-y-1.5 mb-1.5">
                <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-1.5">
                    <ModernSectionHeader title="Bobinado" icon={Zap} />
                    <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded mt-1 bg-white">
                        <WorksheetField label="Bobinado" large />
                        <WorksheetField label="Clase" large />
                        <WorksheetField label="Aluminio" large />
                        <WorksheetField label="Aislante y Cuña" large />
                        <WorksheetField label="Falla" span={3} large />
                        <WorksheetField label="Reparar ranura" large />
                        <WorksheetField label="Protec. Term." large />
                        <WorksheetField label="Klixon" large />
                        <WorksheetField label="PTC" large />
                        <WorksheetField label="PT100" large />
                    </div>
                </div>

                <div className="rounded-lg border border-gray-800 overflow-hidden">
                    <div className="bg-gray-100 px-2 py-0.5 flex items-center gap-2 border-b border-gray-800">
                        <Wrench className="h-2.5 w-2.5" />
                        <h3 className="text-[8px] font-bold uppercase">Mecanizados</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-800">
                        <div className="flex flex-col">
                            <ModernMachiningRowCompact label="ENCAMIZAR TAPA / RODAMIENTO" is1 note1="PEGAR" />
                            <ModernMachiningRowCompact label="RELLENAR EJE / RODAMIENTO" is2 note2="PULIR" />
                            <ModernMachiningRowCompact label="REPARAR EJE / RETÉN" />
                        </div>
                        <div className="flex flex-col">
                            <ModernCheckItem label="REPARAR EJE AJUSTE POLEA" />
                            <ModernCheckItem label="REPARAR EJE AJUSTE VENTILADOR" />
                            <ModernCheckItem label="SOLDAR PATA" />
                            <ModernCheckItem label="ENCAMISAR PTA EJE INOX AJUSTE SELLO" />
                            <ModernCheckItem label="ENCAMISAR ALOJAMIENTO SELLO EN TAPA" />
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-gray-800 overflow-hidden">
                    <div className="bg-gray-100 px-2 py-0.5 flex items-center gap-2 border-b border-gray-800">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        <h3 className="text-[8px] font-bold uppercase">Repuestos</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-800">
                        <div className="flex flex-col">
                            <ModernSparePartRow label="CAMBIO BORNERA" />
                            <ModernSparePartRow label="CAMBIO CAJA CONEX" />
                            <ModernSparePartRow label="RODAMIENTO LM" />
                            <ModernSparePartRow label="RODAMIENTO LOM" />
                            <ModernSparePartRow label="VENTILADOR" />
                            <ModernSparePartRow label="RETEN/ VRING LM" />
                            <ModernSparePartRow label="RETEN/ VRING LOM" />
                        </div>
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
                    <div className="bg-white border-t border-gray-800">
                        <div className="flex items-center gap-2 px-2 py-1">
                            <span className="text-[7px] font-bold text-gray-700 uppercase leading-tight min-w-[85px]">OTROS:</span>
                            <div className="flex-1 ml-2 border-b border-dotted border-gray-400 h-2.5"></div>
                        </div>
                    </div>
                </div>
            </div>

            <section className="flex-grow flex flex-col border-t-2 border-gray-800 pt-1.5">
                <ModernSectionHeader title="Armado, Ensayo y Control de Calidad" icon={CheckCircle2} />
                <div className="flex gap-3 items-start">
                    <div className="flex-1 space-y-1">
                        <div className="p-1 border border-gray-800 rounded bg-white flex justify-between items-center h-6">
                            <span className="text-[8px] font-bold uppercase">LIMPIEZA Y ARMADO</span>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex justify-between items-center h-6">
                            <span className="text-[8px] font-bold uppercase">LAVADO Y SECADO AL HORNO</span>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex justify-between items-center h-6">
                            <span className="text-[8px] font-bold uppercase">SELLADO TAPAS/SALIDA CABLES</span>
                        </div>
                        <div className="flex items-center gap-4 px-2 h-6 border border-gray-800 rounded bg-gray-50/50">
                            <div className="flex items-center gap-2">
                                <span className="text-[8px] font-bold uppercase">ARENADO:</span>
                                <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[8px] font-bold uppercase">PINTURA:</span>
                                <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                            </div>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex items-center gap-2 h-6">
                            <span className="text-[8px] font-bold uppercase">TIPO PINTURA:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex items-start gap-2 h-10">
                            <span className="text-[8px] font-bold uppercase mt-0.5">NOTA:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-8"></div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 w-[350px] items-start">
                        <ModernMeasurementTable title="Aislación Salida" />
                        <ModernMiniTable title="Aislación a masa" labels={['U', 'V', 'W']} />
                        <ModernMiniTable title="Consumo Salida" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Resistencia Salida" labels={['U-V', 'V-W', 'W-U']} />
                    </div>
                </div>
                <div className="mt-auto pt-2 flex justify-end">
                    <div className="border-2 border-dashed border-gray-800 rounded-lg w-[200px] py-1 text-center">
                        <span className="text-[7px] font-bold text-gray-500 uppercase block mb-3">Firma Responsable Calidad</span>
                        <div className="w-32 border-b border-gray-800 mx-auto"></div>
                    </div>
                </div>
            </section>

            <footer className="mt-1 flex justify-end items-end border-t border-gray-800 pt-1 text-muted-foreground">
                <div className="text-[7px] font-black italic">ALB MANAGER • SISTEMA DE GESTIÓN TÉCNICA</div>
            </footer>
        </div>
    );
};

const ModernEntryStub = ({ title, showSignature = false, costBudget, costAssembly }: { title: string, showSignature?: boolean, costBudget: string, costAssembly: string }) => {
    const budgetVal = costBudget ? `$ ${costBudget}` : "$ .........";
    const assemblyVal = costAssembly ? `$ ${costAssembly}` : "$ .........";

    return (
        <div className="flex flex-col h-full bg-white relative">
            <VoucherHeader title={title} />
            <EquipmentDataBlock />
            <DiagnosisBlock />
            
            <div className="mt-2 space-y-4">
                {/* Cuadro de Leyenda Legal - A ancho completo */}
                <div className="p-3 border-2 border-primary/20 rounded-xl bg-primary/5 text-[9px] leading-relaxed text-primary/80 italic font-medium">
                    <p className="mb-2">
                        Una vez entregado el presupuesto, si el cliente decide no autorizar la reparacion, dicho presupuesto tendrá un costo de <strong className="text-primary font-black underline">{budgetVal}</strong> y el trabajo sera entregado desarmado.
                    </p>
                    <p className="mb-2">
                        En caso de necesitar el armado, tendrá un costo de <strong className="text-primary font-black underline">{assemblyVal} adicionales</strong>. El cliente cuenta con un plazo de 15 DIAS para el retiro, caso contrario deberá abonar una estadía del 5% sobre lo cotizado.
                    </p>
                    <p className="font-black text-primary uppercase border-t border-primary/20 pt-2 text-center tracking-tighter">
                        PASADO LOS 30 DIAS TODO TRABAJO PERDERA DERECHO A RECLAMO
                    </p>
                </div>

                {/* Recuadro de Firma - Solo aparece en la copia de Administración */}
                {showSignature && (
                    <div className="flex justify-end pt-2">
                        <div className="border-2 border-dashed border-gray-400 rounded-2xl p-4 text-center bg-gray-50/50 w-[250px]">
                            <div className="h-16 flex items-end justify-center mb-2">
                                <div className="w-32 border-b-2 border-gray-900"></div>
                            </div>
                            <span className="text-[8px] font-black text-gray-900 uppercase block mb-1">FIRMA</span>
                            <div className="flex flex-col gap-1 text-[7px] text-gray-500 font-bold uppercase text-left opacity-70">
                                <span>ACLARACIÓN: .......................................</span>
                                <span>DNI: ......................................................</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <footer className="mt-auto flex justify-between items-center border-t border-gray-200 pt-2 text-muted-foreground opacity-50">
                <div className="text-[7px] font-black italic">ALB MANAGER • COMPROBANTE DE INGRESO</div>
                <div className="text-[7px] font-bold">Original: {showSignature ? 'Administración' : 'Cliente'}</div>
            </footer>
        </div>
    );
};

const ModernEntryReceipt = ({ costBudget, costAssembly }: { costBudget: string, costAssembly: string }) => {
    return (
        <div className="flex flex-col w-full h-full text-black leading-tight bg-white p-1 gap-8">
            {/* TALON SUPERIOR - PARA EL CLIENTE */}
            <div className="flex-1 relative pb-8">
                <ModernEntryStub title="COMPROBANTE DE INGRESO (ORIGINAL - CLIENTE)" costBudget={costBudget} costAssembly={costAssembly} />
                
                {/* Línea de corte */}
                <div className="absolute -bottom-4 left-0 right-0 flex items-center justify-center gap-4 print:flex">
                    <Separator className="flex-1 bg-gray-300 h-px border-dashed" />
                    <div className="flex items-center gap-2 text-gray-400">
                        <Scissors className="h-4 w-4" />
                        <span className="text-[8px] font-black uppercase tracking-widest">CORTAR AQUÍ</span>
                    </div>
                    <Separator className="flex-1 bg-gray-300 h-px border-dashed" />
                </div>
            </div>

            {/* TALON INFERIOR - PARA ADMINISTRACIÓN */}
            <div className="flex-1 pt-4">
                <ModernEntryStub title="COMPROBANTE DE INGRESO (DUPLICADO - ADMIN)" showSignature costBudget={costBudget} costAssembly={costAssembly} />
            </div>
        </div>
    );
};

// ... (otros componentes como GeneratorSheet, WeldingSheet, etc. permanecen igual) ...

const ModernGeneratorSheet = () => {
    return (
        <div className="flex flex-col w-full h-full text-black leading-tight bg-white p-1">
            <VoucherHeader title="Planilla de Presupuesto Interno: GENERADOR" />
            <EquipmentDataBlock />
            <DiagnosisBlock />
            
            <div className="mb-1.5 p-1 border border-gray-800 rounded bg-gray-50 flex items-center gap-2">
                <span className="text-[7px] font-bold text-muted-foreground uppercase">NOTA PRESUPUESTO:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
            </div>

            <section className="mb-1.5">
                <ModernSectionHeader title="Presupuesto / Inspección de Entrada" icon={Wrench} />
                
                {/* Tablas de medición en fila superior */}
                <div className="grid grid-cols-3 gap-2 mb-1.5">
                    <ModernMeasurementTable title="Aislación entre fases (Entrada)" />
                    <ModernMiniTable title="Aislación a masa (Entrada)" labels={['L1', 'L2', 'L3']} />
                    <ModernMiniTable title="Genera (Tensión Inicial)" labels={['L1', 'L2', 'L3']} />
                </div>

                {/* Tabla de casilleros a ancho completo */}
                <div className="border border-gray-800 rounded-lg overflow-hidden bg-white">
                    <div className="grid grid-cols-2 divide-x divide-gray-800">
                        <div className="flex flex-col h-full">
                            <ModernCheckItem label="Desarmado Completo" />
                            <ModernDoubleCheckItem label="Bobinado Campo" opt1="OK" opt2="BOBINAR" />
                            <ModernDoubleCheckItem label="Bobinado Excitatriz" opt1="OK" opt2="BOBINAR" />
                            <ModernDoubleCheckItem label="Bobinado Rotor" opt1="OK" opt2="BOBINAR" />
                            <ModernDoubleCheckWithDetail label="Tablero" opt1="OK" opt2="CAMBIO" className="flex-[3]" />
                            <ModernDoubleCheckWithDetail label="Control Diodos" opt1="OK" opt2="CAMBIO" className="flex-[3]" />
                            <ModernMachiningRowCompact label="Rodamientos" act1="LM" act2="LOM" className="flex-[2]" />
                        </div>
                        <div className="flex flex-col h-full">
                            <ModernCheckItem label="Control Ajustes Mec" />
                            <ModernMachiningRowCompact label="Encamizar Tapa/Rod" />
                            <ModernMachiningRowCompact label="Rellenar Eje/Rod" />
                            <ModernDoubleCheckItem label="Balanceo" opt1="OK" opt2="REQUIERE" />
                            <ModernDoubleCheckWithDetail label="AVR" opt1="OK" opt2="CAMBIO" />
                            <ModernDoubleCheckWithDetail label="Bornera" opt1="OK" opt2="CAMBIO" />
                            <ModernCheckItem label="Limpieza General" />
                            <ModernDoubleCheckItem label="Armado y Prueba" opt1="EN VACÍO" opt2="CON CARGA" />
                            <ModernCheckItem label="Pintura" />
                        </div>
                    </div>
                    <div className="p-1 border-t border-gray-800 flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                            <span className="text-[7px] font-bold uppercase">OTROS:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
                        </div>
                        <div className="border-b border-dotted border-gray-400 h-3 ml-10"></div>
                        <div className="border-b border-dotted border-gray-400 h-3 ml-10"></div>
                    </div>
                </div>
            </section>

            <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-1.5 mb-1.5">
                <ModernSectionHeader title="Datos Técnicos de Bobinado" icon={Zap} />
                <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Tipo Bobinado" large />
                    <WorksheetField label="Falla Detectada" span={2} large />
                    <WorksheetField label="Prot. Térmica (PTC/Klixon)" large />
                    <WorksheetField label="Sacar Datos y Aislar" large />
                    <WorksheetField label="Reparar Ranuras" large />
                    <WorksheetField label="Cambio Salida Cables" large />
                    <WorksheetField label="Cantidad Prot. Térmica" large />
                </div>
                <div className="mt-1 p-1 bg-white border border-gray-800 rounded flex items-center gap-2">
                    <span className="text-[7px] font-bold text-muted-foreground uppercase">NOTA BOBINADO:</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
                </div>
            </div>

            <section className="flex-grow flex flex-col">
                <ModernSectionHeader title="Armado, Ensayo y Salida" icon={Activity} />
                <div className="flex gap-3 items-start flex-grow">
                    <div className="flex-1 space-y-1">
                        <div className="p-1 border border-gray-800 rounded bg-white flex justify-between items-center h-6">
                            <span className="text-[8px] font-bold uppercase">CONTROL Y PRUEBA FINAL</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">PRUEBA VACÍO</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">PRUEBA CARGA</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex items-center gap-2 h-6">
                            <span className="text-[7px] font-bold uppercase">CONTROL FINAL:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex-grow min-h-[40px]">
                            <span className="text-[7px] font-bold uppercase opacity-70">NOTA ENSAYO:</span>
                        </div>
                    </div>
                    <div className="w-[300px] space-y-1.5">
                        <ModernMeasurementTable title="Aislación Salida" />
                        <ModernMiniTable title="Aislación a masa" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Genera (Tensión Final)" labels={['L1', 'L2', 'L3']} />
                    </div>
                </div>
            </section>

            <footer className="mt-1 flex justify-end items-end border-t border-gray-800 pt-1 text-muted-foreground">
                <div className="text-[7px] font-black italic">ALB MANAGER • PROTOCOLO GENERADORES</div>
            </footer>
        </div>
    );
};

const ModernWeldingSheet = () => {
    return (
        <div className="flex flex-col w-full h-full text-black leading-tight bg-white p-1">
            <VoucherHeader title="Planilla de Presupuesto Interno: MÁQUINA DE SOLDAR" />
            <EquipmentDataBlock type="MÁQUINA DE SOLDAR" />
            <DiagnosisBlock />
            
            <div className="mb-1.5 p-1 border border-gray-800 rounded bg-gray-50 flex items-center gap-2">
                <span className="text-[7px] font-bold text-muted-foreground uppercase">NOTA PRESUPUESTO:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-4"></div>
            </div>

            <section className="mb-1.5">
                <ModernSectionHeader title="Presupuesto / Inspección de Entrada" icon={Wrench} />
                <div className="flex gap-3 items-start">
                    <div className="flex-1 space-y-0.5 border border-gray-800 rounded-lg overflow-hidden bg-white">
                        <div className="grid grid-cols-2 divide-x divide-gray-800">
                            <div className="flex flex-col">
                                <ModernCheckItem label="Desarmado Completo" />
                                <ModernCheckItem label="Control de Bobinado" />
                                <ModernCheckItem label="Lavado y Secado al Horno" />
                                <ModernCheckItem label="Control de Transformador" />
                                <ModernCheckItem label="DesconexIÓN, Desm. y Montaje" />
                                <ModernCheckItem label="Bobinado" showExtra />
                                <ModernCheckItem label="Control Puente Rectificador" />
                                <ModernCheckItem label="Cambio Puente Rectificador" />
                                <div className="flex flex-col px-2 py-0.5 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[8px] font-medium text-gray-700 uppercase">Reparación Puente (Diodos)</span>
                                        <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <span className="text-[6px] text-muted-foreground uppercase">CÓDIGO:</span>
                                        <div className="flex-1 border-b border-dotted border-gray-400 h-2"></div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <ModernCheckItem label="Control Forzador de Aire" />
                                <div className="flex flex-col px-2 py-0.5 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[8px] font-medium text-gray-700 uppercase">Reparación Forzador de Aire</span>
                                        <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <span className="text-[6px] text-muted-foreground uppercase">TRABAJO:</span>
                                        <div className="flex-1 border-b border-dotted border-gray-400 h-2"></div>
                                    </div>
                                </div>
                                <div className="flex flex-col px-2 py-0.5 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[8px] font-medium text-gray-700 uppercase">Control Cable Alim.</span>
                                        <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                                    </div>
                                    <div className="flex gap-2 mt-0.5">
                                        <div className="flex items-center gap-1"><span className="text-[6px] text-muted-foreground">MTS:</span><div className="w-12 border-b border-dotted border-gray-400 h-2"></div></div>
                                        <div className="flex items-center gap-1"><span className="text-[6px] text-muted-foreground">FICHA:</span><div className="w-16 border-b border-dotted border-gray-400 h-2"></div></div>
                                    </div>
                                </div>
                                <ModernCheckItem label="Reparar Cable Alim." />
                                <ModernCheckItem label="Control Cable Pinza y Maza" />
                                <ModernCheckItem label="Control Llaves Interruptoras" />
                                <ModernCheckItem label="Control Llaves Conmutadoras" />
                                <ModernCheckItem label="Control Llaves Varias" />
                                <ModernCheckItem label="Control Ruedas" />
                                <ModernCheckItem label="Control Chasis y Chapas" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 divide-x divide-gray-800 border-t border-gray-800">
                            <ModernCheckItem label="Limpieza General" />
                            <div className="flex flex-col">
                                <div className="flex items-center justify-between px-2 py-0.5 border-b border-gray-400">
                                    <span className="text-[8px] font-medium text-gray-700 uppercase">Armado y Prueba</span>
                                    <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                                </div>
                                <div className="flex items-center justify-between px-2 py-0.5">
                                    <span className="text-[8px] font-medium text-gray-700 uppercase">Pintura</span>
                                    <div className="w-3.5 h-3.5 rounded border border-gray-800 bg-white"></div>
                                </div>
                            </div>
                        </div>
                        <div className="p-1 border-t border-gray-800 flex items-center gap-2 bg-gray-50/50">
                            <span className="text-[7px] font-bold uppercase text-primary">OTROS / MODIFICACIONES:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-3"></div>
                        </div>
                    </div>
                    <div className="w-[300px] space-y-1.5">
                        <ModernMeasurementTable title="Aislación entre fases" />
                        <ModernMiniTable title="Aislación a masa" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Consumo" labels={['L1', 'L2', 'L3']} />
                    </div>
                </div>
            </section>

            <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-1.5 mb-1.5">
                <ModernSectionHeader title="Datos Técnicos de Bobinado (Si requiere)" icon={Zap} />
                <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Primario / Secundario" large />
                    <WorksheetField label="Falla Detectada" span={2} large />
                    <WorksheetField label="Prot. Térmica" large />
                    <WorksheetField label="Sección Alambre" large />
                    <WorksheetField label="N° Vueltas" large />
                    <WorksheetField label="Tipo Aislante" large />
                    <WorksheetField label="Peso Cobre (KG)" large />
                </div>
            </div>

            <section className="flex-grow flex flex-col mt-1.5">
                <ModernSectionHeader title="Armado, Ensayo y Salida" icon={Activity} />
                <div className="flex gap-3 items-start flex-grow">
                    <div className="flex-1 space-y-1">
                        <div className="grid grid-cols-2 gap-1">
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">CONTROL Y PRUEBA</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">PRUEBA VACÍO</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">PRUEBA CARGA</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                            <div className="p-1 border border-gray-800 rounded bg-white h-6 flex items-center justify-between px-2">
                                <span className="text-[7px] font-bold uppercase">CONTROL FINAL</span>
                                <div className="w-3 h-3 border border-gray-800"></div>
                            </div>
                        </div>
                        <div className="p-1 border border-gray-800 rounded bg-white flex-grow min-h-[60px]">
                            <span className="text-[7px] font-bold text-muted-foreground uppercase">NOTA ENSAYO:</span>
                        </div>
                    </div>
                    <div className="w-[300px] space-y-1.5">
                        <ModernMeasurementTable title="Aislación Salida" />
                        <ModernMiniTable title="Aislación a masa" labels={['L1', 'L2', 'L3']} />
                        <ModernMiniTable title="Consumo Salida" labels={['L1', 'L2', 'L3']} />
                    </div>
                </div>
            </section>

            <div className="mt-2 pt-2 flex justify-end border-t border-gray-200">
                <div className="border border-dashed border-gray-400 rounded p-1 w-[180px] text-center">
                    <span className="text-[6px] font-bold text-gray-400 uppercase block mb-2">Firma Responsable Calidad</span>
                    <div className="w-24 border-b border-gray-300 mx-auto"></div>
                </div>
            </div>

            <footer className="mt-1 flex justify-end items-end border-t border-gray-800 pt-1 text-muted-foreground">
                <div className="text-[7px] font-black italic">ALB MANAGER • SERVICIO TÉCNICO SOLDADURA</div>
            </footer>
        </div>
    );
};

const ModernWindingVoucher = () => {
    return (
        <div className="flex flex-col w-full text-black leading-tight bg-white p-1 pb-6 mb-6">
            <VoucherHeader title="Vale de Autorización: BOBINADO" />
            <EquipmentDataBlock />
            <DiagnosisBlock />

            <div className="mb-1.5 p-1 bg-gray-50 border border-gray-800 rounded flex items-start gap-2 min-h-[30px]">
                <span className="text-[6px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Política de Trabajo:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-5"></div>
            </div>

            <section className="mb-1.5">
                <ModernSectionHeader title="Datos de Bobinado" icon={Zap} />
                <div className="grid grid-cols-3 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Paso de Bobina" large />
                    <WorksheetField label="Ranura (Llena/Media)" large />
                    <WorksheetField label="Espesor Aislante" large />
                    <WorksheetField label="N° Vueltas" large />
                    <WorksheetField label="Clase Aislación (F/H)" large />
                    <WorksheetField label="Aluminio" large />
                    <WorksheetField label="Ø Alambre" large />
                    <WorksheetField label="Tipo Aislante" large />
                    <WorksheetField label="N° Ranura" large />
                    <WorksheetField label="Sección Alambre" large />
                    <WorksheetField label="Peso (Cobre)" large />
                    <WorksheetField label="Ø Ranura" large />
                    <WorksheetField label="Conexión" large />
                    <WorksheetField label="Prot. Térmica (Cant/Tipo)" large />
                    <div className="border-r border-b border-gray-800 p-1 bg-gray-50"></div>
                </div>
            </section>

            <div className="grid grid-cols-3 border-t border-l border-gray-800 overflow-hidden rounded mb-1.5 bg-white">
                <WorksheetField label="Largo Bobina" large />
                <WorksheetField label="Largo Ranura" large />
                <WorksheetField label="Salida de Cables" large />
            </div>

            <div className="p-1 border border-gray-800 rounded flex items-start gap-2 min-h-[80px] mb-4">
                <span className="text-[6px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Notas:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-16"></div>
            </div>

            <footer className="mt-2 flex justify-end items-end border-t border-gray-800 pt-1 text-muted-foreground">
                <div className="text-[7px] font-black italic">ALB MANAGER • VALE DE BOBINADO</div>
            </footer>
            
            <div className="mt-4 border-t border-dashed border-gray-400 w-full relative">
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-white px-2 text-[8px] text-gray-400 uppercase tracking-widest">Corte de media hoja</span>
            </div>
        </div>
    );
};

const ModernMachiningVoucher = () => {
    return (
        <div className="flex flex-col w-full text-black leading-tight bg-white p-1 pb-6 mb-6">
            <VoucherHeader title="Vale de Autorización: MECANIZADO" />
            <EquipmentDataBlock />
            <DiagnosisBlock />

            <section className="mb-1.5 mt-2">
                <ModernSectionHeader title="Tareas de Mecanizado y Tornería" icon={Wrench} />
                <div className="grid grid-cols-2 rounded-lg border border-gray-800 overflow-hidden bg-white divide-x divide-gray-800">
                    <div className="flex flex-col">
                        <ModernMachiningRowCompact label="ENCAMIZAR TAPA / RODAMIENTO" is1 note1="PEGAR" />
                        <ModernMachiningRowCompact label="RELLENAR EJE / RODAMIENTO" />
                        <ModernMachiningRowCompact label="REPARAR EJE / RETÉN" is2 note2="PULIR" />
                        <ModernCheckItem label="REPARAR EJE AJUSTE POLEA" />
                    </div>
                    <div className="flex flex-col">
                        <ModernCheckItem label="REPARAR EJE AJUSTE VENTILADOR" />
                        <ModernCheckItem label="SOLDAR PATA" />
                        <ModernCheckItem label="ENCAMISAR PTA EJE INOX AJUSTE SELLO" />
                        <ModernCheckItem label="ENCAMISAR ALOJAMIENTO SELLO EN TAPA" />
                    </div>
                </div>
            </section>

            <div className="mt-4 p-1 border border-gray-800 rounded flex items-start gap-2 min-h-[100px] mb-4 bg-gray-50/30">
                <span className="text-[6px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Otros / Pedidos No Convencionales:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-20 px-2 font-mono text-[10px]">REPASAR ROSCAS DE CAJA DE CONEXIÓN.</div>
            </div>

            <footer className="mt-auto flex justify-end items-end border-t border-gray-800 pt-1 text-muted-foreground">
                <div className="text-[7px] font-black italic">ALB MANAGER • VALE DE MECANIZADO</div>
            </footer>
            
            <div className="mt-4 border-t border-dashed border-gray-400 w-full relative">
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-white px-2 text-[8px] text-gray-400 uppercase tracking-widest">Corte de media hoja</span>
            </div>
        </div>
    );
};

export default function FormsMockupPage() {
    const [activeForm, setActiveForm] = useState('inspeccion');
    const [costBudget, setCostBudget] = useState('40.000');
    const [costAssembly, setCostAssembly] = useState('20.000');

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
                    <p className="text-muted-foreground mt-1">Diseño y validación de formularios técnicos para impresión.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handlePrint} className="bg-white"><Printer className="mr-2 h-4 w-4" /> Imprimir Planilla</Button>
                    <Button variant="outline" disabled className="bg-white"><FileDown className="mr-2 h-4 w-4" /> Exportar a PDF</Button>
                </div>
            </div>

            <Card className="max-w-5xl mx-auto border-none shadow-none bg-transparent">
                <CardHeader className="border bg-white rounded-t-xl shadow-sm mb-4 print:hidden">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="flex flex-col gap-4 flex-1">
                            <div className="grid gap-2">
                                <Label className="text-xs font-bold uppercase opacity-60">Seleccionar Formulario</Label>
                                <Select value={activeForm} onValueChange={setActiveForm}>
                                    <SelectTrigger className="w-full sm:w-[350px] bg-white h-12 text-base font-bold">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="inspeccion">Planilla de Inspección General</SelectItem>
                                        <SelectItem value="ingreso">Comprobante de Ingreso (Talón Doble)</SelectItem>
                                        <SelectItem value="generador">Planilla de Inspección: Generador</SelectItem>
                                        <SelectItem value="soldadora">Planilla de Inspección: Máquina de Soldar</SelectItem>
                                        <SelectItem value="bobinado">Vale de Autorización de Bobinado</SelectItem>
                                        <SelectItem value="mecanizado">Vale de Autorización de Mecanizado</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {activeForm === 'ingreso' && (
                            <div className="flex gap-4 p-4 border-2 border-dashed rounded-xl bg-primary/5 animate-in slide-in-from-right-4 duration-300">
                                <div className="grid gap-1.5 w-32">
                                    <Label className="text-[10px] font-black uppercase text-primary">Costo Revisión</Label>
                                    <div className="relative">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">$</span>
                                        <Input value={costBudget} onChange={e => setCostBudget(e.target.value)} className="pl-6 h-9 font-mono text-sm bg-white" placeholder="40.000" />
                                    </div>
                                </div>
                                <div className="grid gap-1.5 w-32">
                                    <Label className="text-[10px] font-black uppercase text-primary">Costo Armado</Label>
                                    <div className="relative">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">$</span>
                                        <Input value={costAssembly} onChange={e => setCostAssembly(e.target.value)} className="pl-6 h-9 font-mono text-sm bg-white" placeholder="20.000" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="p-0 bg-gray-200 min-h-[800px] flex justify-center py-12 rounded-xl border shadow-inner print:bg-white print:py-0 print:border-none print:shadow-none">
                    <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl p-8 relative overflow-hidden flex flex-col print:shadow-none print:p-0 print:m-0 print:w-full">
                        {activeForm === 'inspeccion' ? (
                            <ModernInspectionSheet />
                        ) : activeForm === 'ingreso' ? (
                            <ModernEntryReceipt costBudget={costBudget} costAssembly={costAssembly} />
                        ) : activeForm === 'generador' ? (
                            <ModernGeneratorSheet />
                        ) : activeForm === 'soldadora' ? (
                            <ModernWeldingSheet />
                        ) : activeForm === 'bobinado' ? (
                            <ModernWindingVoucher />
                        ) : activeForm === 'mecanizado' ? (
                            <ModernMachiningVoucher />
                        ) : (
                            <div className="flex-1 w-full border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-center">
                                <div className="space-y-4">
                                    <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mx-auto">
                                        <FileText className="h-10 w-10 text-muted-foreground" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-bold text-gray-400">Diseño Pendiente</h3>
                                        <p className="text-gray-400 max-w-sm mx-auto text-sm">Seleccione un formulario disponible.</p>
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
