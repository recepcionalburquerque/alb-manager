// src/components/print-templates.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Logo } from '@/components/logo';
import { 
    ClipboardList, 
    Wrench, 
    Zap, 
    CheckCircle2, 
    AlertTriangle, 
    Calendar, 
    Activity,
    Cable,
    ShieldCheck,
    Check,
    Scissors
} from "lucide-react";
import { cn } from '@/lib/utils';
import type { OT, RegistroBanco, RegistroBancoMediciones } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Separator } from '@/components/ui/separator';

// --- Shared Internal UI Helpers ---

const PrintContainer = ({ children }: { children: React.ReactNode }) => (
    <div className="bg-white text-black w-[210mm] min-h-[297mm] mx-auto p-8 flex flex-col leading-tight print:shadow-none print:m-0 print:w-full">
        {children}
    </div>
);

/**
 * Helper to avoid Hydration Mismatch on dates
 */
const SafeDateDisplay = ({ timestamp }: { timestamp?: number | string }) => {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    if (!mounted) return <span className="font-mono">--/--/----</span>;

    const dateToFormat = timestamp ? new Date(timestamp) : new Date();
    return <span className="font-mono">{format(dateToFormat, 'dd/MM/yyyy')}</span>;
};

/**
 * Formatea valores booleanos para impresión:
 * true -> SÍ
 * false -> NO
 * undefined/null -> "" (vacío)
 */
const formatBoolean = (val: boolean | undefined | null): string => {
    if (val === true) return 'SÍ';
    if (val === false) return 'NO';
    return '';
};

// Helper to safely determine if an item is checked (supports boolean or object with status)
const isItemChecked = (val: any): boolean => {
    if (typeof val === 'boolean') return val;
    if (val && typeof val === 'object') {
        return val.status === 'ok' || val.status === 'change' || val.checked === true;
    }
    return false;
};

const VoucherHeader = ({ title, otId, date }: { title: string, otId: string, date?: number | string }) => (
    <header className="flex justify-between items-start mb-2 border-b-4 border-gray-900 pb-2">
        <div className="flex items-center gap-4">
            <Logo className="h-14 w-14 text-primary" />
            <div className="flex flex-col">
                <h1 className="font-headline font-black text-xl text-primary tracking-tighter">ALBURQUERQUE S.R.L.</h1>
                <p className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest leading-none">{title}</p>
            </div>
        </div>
        <div className="text-right">
            <div className="bg-primary text-white px-4 py-1 rounded-bl-xl flex flex-col items-end">
                <p className="text-[8px] font-bold uppercase opacity-80 leading-none">Orden de Trabajo</p>
                <p className="text-xl font-mono font-black leading-none">{otId}</p>
            </div>
            <p className="text-[9px] font-bold mt-1 text-muted-foreground uppercase">
                FECHA: <SafeDateDisplay timestamp={date} />
            </p>
        </div>
    </header>
);

const SectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => (
    <div className="flex items-center gap-2 mb-1 border-b-2 border-gray-900 pb-0.5">
        <div className="bg-primary text-white p-0.5 rounded">
            <Icon className="h-3 w-3" />
        </div>
        <h2 className="font-headline font-bold text-[10px] text-primary uppercase tracking-tight">{title}</h2>
    </div>
);

const DataField = ({ label, value, className }: { label: string, value?: any, className?: string }) => (
    <div className={cn("flex flex-col gap-0 border-b border-gray-800 pb-0.5", className)}>
        <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="text-[11px] font-semibold text-primary truncate leading-none">{value || '—'}</span>
    </div>
);

const WorksheetField = ({ label, value, className, span = 1, large = false }: { label: string, value?: string, className?: string, span?: number, large?: boolean }) => (
    <div 
        className={cn(
            "border-r border-b border-gray-800 p-1 flex flex-col min-h-[30px]", 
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
            large ? "text-[11px]" : "text-[10px]"
        )}>{value}</span>
    </div>
);

const EquipmentDataBlock = ({ ot }: { ot: OT }) => (
    <section className="mb-2">
        <SectionHeader title="Datos del Equipo" icon={ClipboardList} />
        <div className="flex gap-3">
            <div className="flex-1 grid grid-cols-3 gap-x-3 gap-y-2 bg-gray-50/50 p-2 rounded-lg border border-gray-800">
                <DataField label="CLIENTE" value={ot.cliente} />
                <DataField label="EQUIPO" value={ot.type} />
                <DataField label="MARCA" value={ot.marca} />
                <DataField label="MODELO" value={ot.modelo} />
                <DataField label="POTENCIA" value={ot.power} />
                <DataField label="VELOCIDAD" value={ot.rpm + ' RPM'} />
                <DataField label="TENSIÓN" value={ot.tension} />
                <DataField label="COD. CLIENTE" value={ot.codCliente} />
                <DataField label="HZ" value={ot.hz} />
            </div>
            
            <div className="w-[170px] flex flex-col justify-between bg-accent/5 p-2 rounded-lg border border-accent/40">
                <div className="grid grid-cols-2 divide-x divide-accent/30 mb-1">
                    <div className="flex flex-col gap-0.5 pr-2">
                        <span className="text-[6px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Prioridad</span>
                        <div className="flex items-center gap-1 text-accent mt-0.5">
                            <AlertTriangle className="h-3 w-3 fill-accent/20 flex-shrink-0" />
                            <span className="text-[9px] font-black uppercase tracking-tighter truncate">{ot.prioridad || 'NORMAL'}</span>
                        </div>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-2">
                        <span className="text-[6px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Posición</span>
                        <div className="h-4 border-b border-dotted border-gray-500 mt-0.5 font-mono text-[10px] flex items-center justify-center"></div>
                    </div>
                </div>
                <div className="flex flex-col gap-1 border-t border-accent/30 pt-2">
                    <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest">Fecha Entrega</span>
                    <div className="flex items-center gap-2 text-primary">
                        <Calendar className="h-4 w-4 opacity-70" />
                        <span className="text-[10px] font-bold">
                            <SafeDateDisplay timestamp={ot.deliveryDate} />
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </section>
);

const DiagnosisBlock = ({ ot }: { ot: OT }) => (
    <section className="mb-2 space-y-1.5">
        <div className="flex gap-3">
            <div className="flex-1 p-1.5 bg-gray-50 border border-gray-800 rounded flex items-center gap-2">
                <span className="text-[7px] font-bold text-muted-foreground uppercase whitespace-nowrap">Falla Aparente:</span>
                <span className="text-[10px] font-bold uppercase truncate">{ot.registroBanco?.recepcion.fallaAparente || ot.fallaAparente || 'N/A'}</span>
            </div>
            <div className="flex-1 p-1.5 bg-primary/5 border border-primary/20 rounded flex items-center gap-2">
                <span className="text-[7px] font-bold text-primary uppercase whitespace-nowrap">Trabajo Solicitado:</span>
                <span className="text-[10px] font-bold uppercase truncate">{ot.registroBanco?.recepcion.trabajoSolicitado || ot.trabajoSolicitado || 'REPARACIÓN INTEGRAL'}</span>
            </div>
        </div>
        <div className="p-1.5 border border-dashed border-gray-800 rounded flex items-start gap-2 min-h-[32px]">
            <span className="text-[7px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-0.5">Observaciones:</span>
            <span className="text-[10px] text-muted-foreground italic leading-tight">{ot.observaciones || 'Sin observaciones adicionales registradas.'}</span>
        </div>
    </section>
);

const MeasurementTable = ({ title, data, labels = ['U/V', 'U/W', 'V/W'] }: { title: string, data?: RegistroBancoMediciones, labels?: string[] }) => (
    <div className="flex flex-col bg-gray-50/50 rounded-lg border border-gray-800 overflow-hidden">
        <div className="bg-primary/10 text-center font-bold text-[9px] py-1 border-b border-gray-800 text-primary uppercase">
            {title} {data?.unidad ? `(${data.unidad})` : ''}
        </div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            {labels.map(l => <div key={l} className="border-r border-gray-800 font-bold py-1 text-muted-foreground">{l}</div>)}
            <div className="border-t border-r border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.uv || ''}</div>
            <div className="border-t border-r border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.uw || ''}</div>
            <div className="border-t border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.vw || ''}</div>
        </div>
    </div>
);

const MiniTable = ({ title, data, labels }: { title: string, data?: RegistroBancoMediciones, labels: string[] }) => (
    <div className="flex flex-col bg-gray-50/50 rounded-lg border border-gray-800 overflow-hidden">
        <div className="bg-primary/10 text-center font-bold text-[9px] py-1 border-b border-gray-800 text-primary uppercase">
            {title} {data?.unidad ? `(${data.unidad})` : ''}
        </div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            {labels.map(l => <div key={l} className="border-r last:border-r-0 border-gray-800 font-bold py-1 text-muted-foreground">{l}</div>)}
            <div className="border-t border-r border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.umasa || data?.l1 || data?.ux || ''}</div>
            <div className="border-t border-r border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.vmasa || data?.l2 || data?.vy || ''}</div>
            <div className="border-t border-gray-800 h-7 bg-white flex items-center justify-center font-mono text-[11px]">{data?.wmasa || data?.l3 || data?.wz || ''}</div>
        </div>
    </div>
);

const CheckItem = ({ label, isChecked, showExtra = false, extraLabel = "BOBINAR" }: { label: string, isChecked?: boolean, showExtra?: boolean, extraLabel?: string }) => (
    <div className="flex items-center justify-between px-2 py-1 border-b border-gray-400 last:border-b-0">
        <span className="text-[9px] font-medium text-gray-700 uppercase leading-tight max-w-[75%]">{label}</span>
        <div className="flex items-center gap-3">
            {showExtra ? (
                <div className="flex items-center gap-1.5"><span className="text-[8px] text-muted-foreground">{extraLabel}</span><div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{isChecked && <Check className="h-3 w-3" />}</div></div>
            ) : (
                <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{isChecked && <Check className="h-3 w-3" />}</div>
            )}
        </div>
    </div>
);

const MultiCheckItem = ({ label, data, options = ['LM', 'LOM'] }: { label: string, data?: any, options?: string[] }) => (
    <div className="flex items-center justify-between px-2 py-1 border-b border-gray-400 last:border-b-0">
        <span className="text-[9px] font-medium text-gray-700 uppercase leading-tight max-w-[60%]">{label}</span>
        <div className="flex items-center gap-3">
            {options.map(opt => (
                <div key={opt} className="flex items-center gap-1.5">
                    <span className="text-[8px] text-muted-foreground">{opt}</span>
                    <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">
                        {data?.[opt.toLowerCase()] && <Check className="h-3 w-3" />}
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const MachiningRowCompact = ({ label, lmChecked, lomChecked, lmNote, lomNote }: { 
    label: string, 
    lmChecked?: boolean, 
    lomChecked?: boolean, 
    lmNote?: string, 
    lomNote?: string 
}) => (
    <div className="flex flex-col px-2 py-1 border-b border-gray-400 last:border-b-0">
        <span className="text-[8px] font-bold text-gray-700 uppercase mb-1">{label}</span>
        <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 flex-1">
                <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                    {lmChecked && <Check className="h-3 w-3 text-primary" />}
                </div>
                <span className="text-[7px] font-black text-muted-foreground">LM</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                    <span className="absolute bottom-0 left-1 text-[10px] font-black text-primary leading-none uppercase">{lmNote}</span>
                </div>
            </div>
            <div className="flex items-center gap-1.5 flex-1">
                <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                    {lomChecked && <Check className="h-3 w-3 text-primary" />}
                </div>
                <span className="text-[7px] font-black text-muted-foreground">LOM</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                    <span className="absolute bottom-0 left-1 text-[10px] font-black text-primary leading-none uppercase">{lomNote}</span>
                </div>
            </div>
        </div>
    </div>
);

const DoubleCheckItem = ({ label, opt1 = "OK", opt2 = "CAMBIO", is1, is2 }: { label: string, opt1?: string, opt2?: string, is1?: boolean, is2?: boolean }) => (
    <div className="grid grid-cols-[1fr_65px_85px] items-center px-2 py-1 border-b border-gray-400 last:border-b-0">
        <span className="text-[9px] font-bold text-gray-700 uppercase leading-tight pr-2">{label}</span>
        <div className="flex items-center justify-end gap-1.5">
            <span className="text-[8px] text-muted-foreground font-bold">{opt1}</span>
            <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{is1 && <Check className="h-3 w-3" />}</div>
        </div>
        <div className="flex items-center justify-end gap-1.5">
            <span className="text-[8px] text-muted-foreground font-bold">{opt2}</span>
            <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{is2 && <Check className="h-3 w-3" />}</div>
        </div>
    </div>
);

const DoubleCheckWithDetail = ({ label, opt1 = "OK", opt2 = "CAMBIO", is1, is2, detail = "", className }: { label: string, opt1?: string, opt2?: string, is1?: boolean, is2?: boolean, detail?: string, className?: string }) => (
    <div className={cn("flex flex-col px-2 py-1 border-b border-gray-400 last:border-b-0", className)}>
        <div className="grid grid-cols-[1fr_65px_85px] items-center">
            <span className="text-[9px] font-bold text-gray-700 uppercase leading-tight pr-2">{label}</span>
            <div className="flex items-center justify-end gap-1.5">
                <span className="text-[8px] text-muted-foreground font-bold">{opt1}</span>
                <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{is1 && <Check className="h-3 w-3" />}</div>
            </div>
            <div className="flex items-center justify-end gap-1.5">
                <span className="text-[8px] text-muted-foreground font-bold">{opt2}</span>
                <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">{is2 && <Check className="h-3 w-3" />}</div>
            </div>
        </div>
        <div className="flex-1 flex flex-col justify-end">
            <div className="flex items-center gap-2 mt-1">
                <span className="text-[7px] text-muted-foreground font-bold uppercase">DETALLE:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                    <span className="absolute bottom-0 left-1 text-[10px] font-black text-primary leading-none uppercase">{detail}</span>
                </div>
            </div>
        </div>
    </div>
);

const DualActionRow = ({ label, act1 = "LM", act2 = "LOM", is1, is2, note1, note2, className }: { 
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
        <span className="text-[9px] font-bold text-gray-700 uppercase mb-1">{label}</span>
        <div className="flex-1 flex flex-col justify-end">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 flex-1">
                    <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                        {is1 && <Check className="h-3 w-3 text-primary" />}
                    </div>
                    <span className="text-[8px] font-black text-muted-foreground">{act1}</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                        <span className="absolute bottom-0 left-1 text-[10px] font-black text-primary leading-none uppercase">{note1}</span>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 flex-1">
                    <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center flex-shrink-0">
                        {is2 && <Check className="h-3 w-3 text-primary" />}
                    </div>
                    <span className="text-[8px] font-black text-muted-foreground">{act2}</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-3 relative">
                        <span className="absolute bottom-0 left-1 text-[10px] font-black text-primary leading-none uppercase">{note2}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const BearingItem = ({ label, data }: { label: string, data?: any }) => (
    <div className="flex flex-col px-2 py-1.5 border-b border-gray-400 last:border-b-0">
        <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-gray-700 uppercase">{label}</span>
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5"><span className="text-[8px] text-muted-foreground">LM</span><div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{data?.lm && <Check className="h-3 w-3" />}</div></div>
                <div className="flex items-center gap-1.5"><span className="text-[8px] text-muted-foreground">LOM</span><div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{data?.lom && <Check className="h-3 w-3" />}</div></div>
            </div>
        </div>
        <div className="flex items-center gap-2 mt-1">
            <span className="text-[7px] text-muted-foreground uppercase">CÓDIGO:</span>
            <div className="flex-1 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1">{data?.notas_lm || data?.detail || ''}</div>
        </div>
    </div>
);

const SparePartRow = ({ label, data }: { label: string, data?: any }) => (
    <div className="flex items-center gap-2 px-2 py-1 border-b border-gray-400 last:border-b-0">
        <div className="w-4 h-4 rounded border border-gray-800 bg-white flex-shrink-0 flex items-center justify-center">{data?.requested && <Check className="h-3 w-3" />}</div>
        <span className="text-[8px] font-medium text-gray-700 uppercase leading-tight min-w-[90px]">{label}:</span>
        <div className="flex-1 border-b border-dotted border-gray-400 h-4 font-mono text-[10px] px-1">{data?.detail || ''}</div>
    </div>
);

// --- Entry Receipt Specific Components ---

const EntryStub = ({ title, ot, showSignature = false, costBudget, costAssembly }: { 
    title: string, 
    ot: OT, 
    showSignature?: boolean, 
    costBudget?: number, 
    costAssembly?: number 
}) => {
    const budgetVal = costBudget ? `$ ${costBudget.toLocaleString('es-AR')}` : "$ .........";
    const assemblyVal = costAssembly ? `$ ${costAssembly.toLocaleString('es-AR')}` : "$ .........";

    return (
        <div className="flex flex-col h-full bg-white relative">
            <VoucherHeader title={title} otId={ot.id} date={ot.milestones?.ingreso} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />
            
            <div className="mt-2 space-y-4">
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

// --- Real Document Components ---

export const EntryReceipt = ({ ot, costBudget, costAssembly }: { ot: OT, costBudget?: number, costAssembly?: number }) => {
    return (
        <div className="flex flex-col w-[210mm] min-h-[297mm] mx-auto p-8 text-black leading-tight bg-white gap-8 print:shadow-none print:m-0 print:w-full">
            <div className="flex-1 relative pb-8">
                <EntryStub title="COMPROBANTE DE INGRESO (ORIGINAL - CLIENTE)" ot={ot} costBudget={costBudget} costAssembly={costAssembly} />
                <div className="absolute -bottom-4 left-0 right-0 flex items-center justify-center gap-4">
                    <Separator className="flex-1 bg-gray-300 h-px border-dashed" />
                    <div className="flex items-center gap-2 text-gray-400">
                        <Scissors className="h-4 w-4" />
                        <span className="text-[8px] font-black uppercase tracking-widest">CORTAR AQUÍ</span>
                    </div>
                    <Separator className="flex-1 bg-gray-300 h-px border-dashed" />
                </div>
            </div>
            <div className="flex-1 pt-4">
                <EntryStub title="COMPROBANTE DE INGRESO (DUPLICADO - ADMIN)" ot={ot} showSignature costBudget={costBudget} costAssembly={costAssembly} />
            </div>
        </div>
    );
};

export const InspectionSheet = ({ ot, isPump }: { ot: OT, isPump: boolean }) => {
    const reg = ot.registroBanco;
    return (
        <PrintContainer>
            <VoucherHeader title="Planilla de Inspección General" otId={ot.id} date={ot.milestones?.ingreso} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />

            <section className="mb-2">
                <SectionHeader title="Presupuesto e Inspección" icon={Wrench} />
                <div className="flex gap-4 items-start">
                    <div className="flex-1 space-y-2">
                        <div className="p-2 border border-gray-800 rounded bg-white h-10 flex justify-between items-center px-4">
                            <span className="text-[9px] font-bold uppercase">DESARMADO</span>
                            {isItemChecked(reg?.inspeccion.checklist.desarmado_completo) && <Check className="h-4 w-4" />}
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white flex justify-between items-center h-10 px-4">
                            <span className="text-[9px] font-bold block uppercase">CONTROL DE BOBINADO</span>
                            {isItemChecked(reg?.inspeccion.checklist.control_bobinado) && <Check className="h-4 w-4" />}
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white h-10 flex justify-between items-center px-4">
                            <span className="text-[9px] font-bold uppercase">BALANCEO</span>
                            {isItemChecked(reg?.inspeccion.checklist.balanceo_rotor) && <Check className="h-4 w-4" />}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 w-[380px] items-start">
                        <MeasurementTable title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} data={reg?.inspeccion.mediciones.aislacion_fases} />
                        <MiniTable title="Aislación a masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} data={reg?.inspeccion.mediciones.aislacion_masa} />
                        <MiniTable title="Consumo" labels={['L1', 'L2', 'L3']} data={reg?.inspeccion.mediciones.consumo} />
                        <MiniTable title="Resistencia" labels={['U-X', 'V-Y', 'W-Z']} data={reg?.inspeccion.mediciones.resistencia} />
                    </div>
                </div>
            </section>

            <div className="space-y-2 mb-2">
                <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-2">
                    <SectionHeader title="Bobinado" icon={Zap} />
                    <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded mt-1 bg-white">
                        <WorksheetField label="Bobinado" value={formatBoolean(reg?.bobinado.requiere)} large />
                        <WorksheetField label="Clase" value={reg?.bobinado.clase || ''} large />
                        <WorksheetField label="Aluminio" value={formatBoolean(reg?.bobinado.aluminio)} large />
                        <WorksheetField label="Aislante y Cuña" value={reg?.bobinado.aislante_cuña} large />
                        <WorksheetField label="Falla" value={reg?.bobinado.falla} span={3} large />
                        <WorksheetField label="Reparar ranura" value={formatBoolean(reg?.bobinado.reparar_ranura)} large />
                        <WorksheetField label="Protec. Term." value={formatBoolean(reg?.bobinado.proteccion.enabled)} large />
                        <WorksheetField label="Klixon" value={reg?.bobinado.proteccion.klixon} large />
                        <WorksheetField label="PTC" value={reg?.bobinado.proteccion.ptc} large />
                        <WorksheetField label="PT100" value={reg?.bobinado.proteccion.pt100} large />
                    </div>
                </div>

                <div className="rounded-lg border border-gray-800 overflow-hidden">
                    <div className="bg-gray-100 px-2 py-1 flex items-center gap-2 border-b border-gray-800">
                        <Wrench className="h-3 w-3" />
                        <h3 className="text-[9px] font-bold uppercase">Mecanizados</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-800">
                        <div className="flex flex-col">
                            <MachiningRowCompact 
                                label="ENCAMIZAR TAPA / RODAMIENTO" 
                                lmChecked={reg?.mecanizado.items.encamizar_tapa?.lm}
                                lomChecked={reg?.mecanizado.items.encamizar_tapa?.lom}
                                lmNote={reg?.mecanizado.items.encamizar_tapa?.notas_lm}
                                lomNote={reg?.mecanizado.items.encamizar_tapa?.notas_lom}
                            />
                            <MachiningRowCompact 
                                label="RELLENAR EJE / RODAMIENTO" 
                                lmChecked={reg?.mecanizado.items.rellenar_eje?.lm}
                                lomChecked={reg?.mecanizado.items.rellenar_eje?.lom}
                                lmNote={reg?.mecanizado.items.rellenar_eje?.notas_lm}
                                lomNote={reg?.mecanizado.items.rellenar_eje?.notas_lom}
                            />
                            <MachiningRowCompact 
                                label="REPARAR EJE / RETÉN" 
                                lmChecked={reg?.mecanizado.items.reparar_eje_reten?.lm}
                                lomChecked={reg?.mecanizado.items.reparar_eje_reten?.lom}
                                lmNote={reg?.mecanizado.items.reparar_eje_reten?.notas_lm}
                                lomNote={reg?.mecanizado.items.reparar_eje_reten?.notas_lom}
                            />
                        </div>
                        <div className="flex flex-col">
                            <CheckItem label="REPARAR EJE AJUSTE POLEA" isChecked={reg?.mecanizado.items.ajuste_polea?.checked} />
                            <CheckItem label="REPARAR EJE AJUSTE VENTILADOR" isChecked={reg?.mecanizado.items.ajuste_ventilador?.checked} />
                            <CheckItem label="SOLDAR PATA" isChecked={reg?.mecanizado.items.soldar_pata?.checked} />
                            <CheckItem label="ENCAMISAR PTA EJE INOX AJUSTE SELLO" isChecked={reg?.mecanizado.items.encamizar_eje_inox?.checked} />
                            <div className="flex items-center justify-between px-2 py-1 flex-1">
                                <span className="text-[8px] font-bold text-gray-700 uppercase">OTROS:</span>
                                <div className="flex-1 ml-2 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1">{reg?.mecanizado.otros}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-gray-800 overflow-hidden">
                    <div className="bg-gray-100 px-2 py-1 flex items-center gap-2 border-b border-gray-800">
                        <ShieldCheck className="h-3 w-3" />
                        <h3 className="text-[9px] font-bold uppercase">Repuestos</h3>
                    </div>
                    <div className="grid grid-cols-2 bg-white divide-x divide-gray-800">
                        <div className="flex flex-col">
                            <SparePartRow label="CAMBIO BORNERA" data={reg?.repuestos.bornera} />
                            <SparePartRow label="CAMBIO CAJA CONEX" data={reg?.repuestos.caja_conex} />
                            <SparePartRow label="RODAMIENTO LM" data={reg?.repuestos.rod_lm} />
                            <SparePartRow label="RODAMIENTO LOM" data={reg?.repuestos.rod_lom} />
                            <SparePartRow label="VENTILADOR" data={reg?.repuestos.ventilador} />
                            <SparePartRow label="RETEN/ VRING LM" data={reg?.repuestos.reten_lm} />
                            <SparePartRow label="RETEN/ VRING LOM" data={reg?.repuestos.reten_lom} />
                        </div>
                        <div className="flex flex-col">
                            <SparePartRow label="CANCAMO" data={reg?.repuestos.cancamo} />
                            <SparePartRow label="CAPUCHON" data={reg?.repuestos.capuchon} />
                            <SparePartRow label="ALEMITES" data={reg?.repuestos.alemites} />
                            {isPump ? (
                                <>
                                    <SparePartRow label="SELLO" data={reg?.repuestos.sello} />
                                    <SparePartRow label="IMPULSOR" data={reg?.repuestos.impulsor} />
                                    <SparePartRow label="DIFUSOR" data={reg?.repuestos.difusor} />
                                    <SparePartRow label="SUPLEMENTO SELLO" data={reg?.repuestos.suplemento} />
                                </>
                            ) : (
                                <>
                                    <div className="flex-1 bg-gray-50/30"></div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <section className="flex-grow flex flex-col border-t-2 border-gray-800 pt-2">
                <SectionHeader title="Armado, Ensayo y Control de Calidad" icon={CheckCircle2} />
                <div className="flex gap-4 items-start">
                    <div className="flex-1 space-y-1.5">
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex justify-between items-center h-8 px-4">
                            <span className="text-[9px] font-bold uppercase">LIMPIEZA Y ARMADO</span>
                            {isItemChecked(reg?.calidad.checklist.limpieza_armado) && <Check className="h-4 w-4" />}
                        </div>
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex justify-between items-center h-8 px-4">
                            <span className="text-[9px] font-bold uppercase">LAVADO Y SECADO AL HORNO</span>
                            {isItemChecked(reg?.calidad.checklist.lavado_secado) && <Check className="h-4 w-4" />}
                        </div>
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex justify-between items-center h-8 px-4">
                            <span className="text-[9px] font-bold uppercase">SELLADO TAPAS/SALIDA CABLES</span>
                            {isItemChecked(reg?.calidad.checklist.sellado_tapas) && <Check className="h-4 w-4" />}
                        </div>
                        <div className="flex items-center gap-6 px-3 h-8 border border-gray-800 rounded bg-gray-50/50">
                            <div className="flex items-center gap-2"><span className="text-[9px] font-bold uppercase">ARENADO:</span><div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.arenado) && <Check className="h-3 w-3" />}</div></div>
                            <div className="flex items-center gap-2"><span className="text-[9px] font-bold uppercase">PINTURA:</span><div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center">{reg?.calidad.pintura.enabled && <Check className="h-3 w-3" />}</div></div>
                        </div>
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex items-center gap-2 h-8"><span className="text-[9px] font-bold uppercase">TIPO PINTURA:</span><div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]">{reg?.calidad.pintura.enabled ? reg?.calidad.pintura.tipo : ''}</div></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 w-[380px] items-start">
                        <MeasurementTable title="Aislación Salida" labels={['U/V', 'U/W', 'V/W']} data={reg?.calidad.mediciones.aislacion_fases} />
                        <MiniTable title="Aislación a masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} data={reg?.calidad.mediciones.aislacion_masa} />
                        <MiniTable title="Consumo Salida" labels={['L1', 'L2', 'L3']} data={reg?.calidad.mediciones.consumo} />
                        <MiniTable title="Resistencia Salida" labels={['U-X', 'V-Y', 'W-Z']} data={reg?.calidad.mediciones.resistencia} />
                    </div>
                </div>
            </section>
        </PrintContainer>
    );
};

export const GeneratorSheet = ({ ot }: { ot: OT }) => {
    const reg = ot.registroBanco;
    return (
        <PrintContainer>
            <VoucherHeader title="Planilla de Presupuesto Interno: GENERADOR" otId={ot.id} date={ot.milestones?.ingreso} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />
            
            <div className="mb-2 p-2 border border-gray-800 rounded bg-gray-50 flex items-center gap-3">
                <span className="text-[8px] font-bold text-muted-foreground uppercase">NOTA PRESUPUESTO:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]">{reg?.inspeccion.observaciones}</div>
            </div>

            <section className="mb-2">
                <SectionHeader title="Presupuesto / Inspección de Entrada" icon={Wrench} />
                
                {/* Tablas de medición en fila superior */}
                <div className="grid grid-cols-3 gap-3 mb-2">
                    <MeasurementTable title="Aislación entre fases (Entrada)" labels={['U/V', 'U/W', 'V/W']} data={reg?.inspeccion.mediciones.aislacion_fases} />
                    <MiniTable title="Aislación a masa (Entrada)" labels={['L1', 'L2', 'L3']} data={reg?.inspeccion.mediciones.aislacion_masa} />
                    <MiniTable title="Genera (Tensión Inicial)" labels={['L1', 'L2', 'L3']} data={reg?.inspeccion.mediciones.genera} />
                </div>

                {/* Tabla de casilleros a ancho completo */}
                <div className="border border-gray-800 rounded-lg overflow-hidden bg-white">
                    <div className="grid grid-cols-2 divide-x divide-gray-800">
                        <div className="flex flex-col h-full">
                            <CheckItem label="Desarmado Completo" isChecked={isItemChecked(reg?.inspeccion.checklist.desarmado_completo)} />
                            <DoubleCheckItem 
                                label="Bobinado Campo" 
                                opt1="OK" opt2="BOBINAR" 
                                is1={reg?.bobinado.partes.includes('campo') === false && reg?.bobinado.requiere === true} // Simplified logic for demo
                                is2={reg?.bobinado.partes.includes('campo')} 
                            />
                            <DoubleCheckItem 
                                label="Bobinado Excitatriz" 
                                opt1="OK" opt2="BOBINAR" 
                                is1={reg?.bobinado.partes.includes('excitatriz') === false && reg?.bobinado.requiere === true}
                                is2={reg?.bobinado.partes.includes('excitatriz')} 
                            />
                            <DoubleCheckItem 
                                label="Bobinado Rotor" 
                                opt1="OK" opt2="BOBINAR" 
                                is1={reg?.bobinado.partes.includes('rotor') === false && reg?.bobinado.requiere === true}
                                is2={reg?.bobinado.partes.includes('rotor')} 
                            />
                            <DoubleCheckWithDetail 
                                label="Tablero" 
                                opt1="OK" opt2="CAMBIO" 
                                className="flex-[3]"
                                is1={(reg?.inspeccion.checklist.control_tablero as any)?.status === 'ok'}
                                is2={(reg?.inspeccion.checklist.control_tablero as any)?.status === 'change'}
                                detail={(reg?.inspeccion.checklist.control_tablero as any)?.detail}
                            />
                            <DoubleCheckWithDetail 
                                label="Control Diodos" 
                                opt1="OK" opt2="CAMBIO" 
                                className="flex-[3]"
                                is1={(reg?.inspeccion.checklist.control_diodos as any)?.status === 'ok'}
                                is2={(reg?.inspeccion.checklist.control_diodos as any)?.status === 'change'}
                                detail={(reg?.inspeccion.checklist.control_diodos as any)?.detail}
                            />
                            <DualActionRow 
                                label="Rodamientos" 
                                act1="LM" act2="LOM" 
                                className="flex-[2]"
                                is1={reg?.repuestos.rod_lm?.requested} 
                                is2={reg?.repuestos.rod_lom?.requested}
                                note1={reg?.repuestos.rod_lm?.detail}
                                note2={reg?.repuestos.rod_lom?.detail}
                            />
                        </div>
                        <div className="flex flex-col h-full">
                            <CheckItem label="Control Ajustes Mec" isChecked={isItemChecked(reg?.inspeccion.checklist.control_ajustes_mec)} />
                            <DualActionRow 
                                label="Encamizar Tapa/Rod" 
                                is1={reg?.mecanizado.items.encamizar_tapa?.lm} 
                                is2={reg?.mecanizado.items.encamizar_tapa?.lom}
                                note1={reg?.mecanizado.items.encamizar_tapa?.notas_lm}
                                note2={reg?.mecanizado.items.encamizar_tapa?.notas_lom}
                            />
                            <DualActionRow 
                                label="Rellenar Eje/Rod" 
                                is1={reg?.mecanizado.items.rellenar_eje?.lm} 
                                is2={reg?.mecanizado.items.rellenar_eje?.lom}
                                note1={reg?.mecanizado.items.rellenar_eje?.notas_lm}
                                note2={reg?.mecanizado.items.rellenar_eje?.notas_lom}
                            />
                            <DoubleCheckItem 
                                label="Balanceo" 
                                opt1="OK" opt2="REQUIERE" 
                                is1={isItemChecked(reg?.inspeccion.checklist.balanceo)} // Assuming logic
                                is2={isItemChecked(reg?.inspeccion.checklist.requiere_balanceo)} 
                            />
                            <DoubleCheckWithDetail 
                                label="AVR" 
                                opt1="OK" opt2="CAMBIO" 
                                is1={(reg?.inspeccion.checklist.control_avr as any)?.status === 'ok'}
                                is2={(reg?.inspeccion.checklist.control_avr as any)?.status === 'change'}
                                detail={(reg?.inspeccion.checklist.control_avr as any)?.detail}
                            />
                            <DoubleCheckWithDetail 
                                label="Bornera" 
                                opt1="OK" opt2="CAMBIO" 
                                is1={reg?.repuestos.bornera?.requested === false} // Assuming logic
                                is2={reg?.repuestos.bornera?.requested}
                                detail={reg?.repuestos.bornera?.detail}
                            />
                            <CheckItem label="Limpieza General" isChecked={isItemChecked(reg?.calidad.checklist.limpieza_armado)} />
                            <DoubleCheckItem 
                                label="Armado y Prueba" 
                                opt1="EN VACÍO" opt2="CON CARGA" 
                                is1={isItemChecked(reg?.calidad.checklist.limpieza_armado)} // Assuming logic for demo
                                is2={isItemChecked(reg?.calidad.checklist.prueba_con_carga)}
                            />
                            <CheckItem label="Pintura" isChecked={reg?.calidad.pintura.enabled} />
                        </div>
                    </div>
                    <div className="p-1.5 border-t border-gray-800 flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] font-bold uppercase">OTROS:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]">{reg?.mecanizado.otros}</div>
                        </div>
                        <div className="border-b border-dotted border-gray-400 h-4 ml-12"></div>
                        <div className="border-b border-dotted border-gray-400 h-4 ml-12"></div>
                    </div>
                </div>
            </section>

            <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-2 mb-2">
                <SectionHeader title="Datos Técnicos de Bobinado" icon={Zap} />
                <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Tipo Bobinado" value={reg?.bobinado.clase || ''} large />
                    <WorksheetField label="Falla Detectada" value={reg?.bobinado.falla} span={2} large />
                    <WorksheetField label="Prot. Térmica (PTC/Klixon)" value={formatBoolean(reg?.bobinado.proteccion.enabled)} large />
                    <WorksheetField label="Sacar Datos y Aislar" large />
                    <WorksheetField label="Reparar Ranuras" value={formatBoolean(reg?.bobinado.reparar_ranura)} large />
                    <WorksheetField label="Cambio Salida Cables" large />
                    <WorksheetField label="Cantidad Prot. Térmica" value={reg?.bobinado.proteccion.enabled ? `${reg.bobinado.proteccion.klixon}/${reg.bobinado.proteccion.ptc}/${reg.bobinado.proteccion.pt100}` : '0'} large />
                </div>
                <div className="mt-1.5 p-1.5 bg-white border border-gray-800 rounded flex items-center gap-2">
                    <span className="text-[8px] font-bold text-muted-foreground uppercase">NOTA BOBINADO:</span>
                    <div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]">{reg?.bobinado.aislante_cuña}</div>
                </div>
            </div>

            <section className="flex-grow flex flex-col pt-2 border-t border-gray-800">
                <SectionHeader title="Armado, Ensayo y Salida" icon={Activity} />
                <div className="flex gap-4 items-start flex-grow">
                    <div className="flex-1 space-y-1.5">
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex justify-between items-center h-8"><span className="text-[9px] font-bold uppercase">CONTROL Y PRUEBA FINAL</span></div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">PRUEBA VACÍO</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.vacio) && <Check className="h-3 w-3" />}</div>
                            </div>
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">PRUEBA CARGA</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.carga) && <Check className="h-3 w-3" />}</div>
                            </div>
                        </div>
                        <div className="p-1.5 border border-gray-800 rounded bg-white flex items-center gap-2 h-8">
                            <span className="text-[8px] font-bold uppercase">CONTROL FINAL:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]"></div>
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white flex-grow min-h-[60px]">
                            <span className="text-[8px] font-bold uppercase opacity-70">NOTA ENSAYO:</span>
                            <p className="text-[10px] px-2 font-mono">{reg?.calidad.notas}</p>
                        </div>
                    </div>
                    <div className="w-[320px] space-y-2">
                        <MeasurementTable title="Aislación Salida" labels={['U/V', 'U/W', 'V/W']} data={reg?.calidad.mediciones.aislacion_fases} />
                        <MiniTable title="Aislación a masa" labels={['L1', 'L2', 'L3']} data={reg?.calidad.mediciones.aislacion_masa} />
                        <MiniTable title="Genera (Tensión Final)" labels={['L1', 'L2', 'L3']} data={reg?.calidad.mediciones.genera} />
                    </div>
                </div>
                <div className="mt-4 flex justify-between items-center text-muted-foreground border-t pt-2">
                    <div className="text-[8px] font-black italic">ALB MANAGER • PROTOCOLO GENERADORES</div>
                    <div className="w-40 border-b border-gray-800"></div>
                </div>
            </section>
        </PrintContainer>
    );
};

export const WeldingSheet = ({ ot }: { ot: OT }) => {
    const reg = ot.registroBanco;
    return (
        <PrintContainer>
            <VoucherHeader title="Planilla de Presupuesto Interno: MÁQUINA DE SOLDAR" otId={ot.id} date={ot.milestones?.ingreso} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />
            
            <div className="mb-2 p-2 border border-gray-800 rounded bg-gray-50 flex items-center gap-3">
                <span className="text-[8px] font-bold text-muted-foreground uppercase">NOTA PRESUPUESTO:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-4"></div>
            </div>

            <section className="mb-2">
                <SectionHeader title="Presupuesto / Inspección de Entrada" icon={Wrench} />
                <div className="flex gap-4 items-start">
                    <div className="flex-1 space-y-0.5 border border-gray-800 rounded-lg overflow-hidden bg-white">
                        <div className="grid grid-cols-2 divide-x divide-gray-800">
                            <div className="flex flex-col">
                                <CheckItem label="Desarmado Completo" isChecked={isItemChecked(reg?.inspeccion.checklist.desarmado_completo)} />
                                <CheckItem label="Control de Bobinado" isChecked={isItemChecked(reg?.inspeccion.checklist.control_bobinado)} />
                                <CheckItem label="Lavado y Secado al Horno" isChecked={isItemChecked(reg?.inspeccion.checklist.lavado_secado)} />
                                <CheckItem label="Control de Transformador" isChecked={isItemChecked(reg?.inspeccion.checklist.control_transformador)} />
                                <CheckItem label="Desconexión, Desm. y Montaje" isChecked={isItemChecked(reg?.inspeccion.checklist.desconexion_montaje)} />
                                <CheckItem label="Bobinado" showExtra isChecked={reg?.bobinado.requiere} />
                                <CheckItem label="Control Puente Rectificador" isChecked={isItemChecked(reg?.inspeccion.checklist.puente_rect)} />
                                <CheckItem label="Cambio Puente Rectificador" />
                                <div className="flex flex-col px-2 py-1 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-medium text-gray-700 uppercase">Reparación Puente (Diodos)</span>
                                        <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center"></div>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[7px] text-muted-foreground uppercase">DETALLE:</span>
                                        <div className="flex-1 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1"></div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <CheckItem label="Control Forzador de Aire" isChecked={isItemChecked(reg?.inspeccion.checklist.forzador)} />
                                <div className="flex flex-col px-2 py-1 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-medium text-gray-700 uppercase">Reparación Forzador de Aire</span>
                                        <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center"></div>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[7px] text-muted-foreground uppercase">TRABAJO:</span>
                                        <div className="flex-1 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1"></div>
                                    </div>
                                </div>
                                <div className="flex flex-col px-2 py-1 border-b border-gray-400">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-medium text-gray-700 uppercase">Control Cable Alim.</span>
                                        <div className="w-4 h-4 rounded border border-gray-800 bg-white flex items-center justify-center"></div>
                                    </div>
                                    <div className="flex gap-3 mt-1">
                                        <div className="flex items-center gap-1.5"><span className="text-[7px] text-muted-foreground">MTS:</span><div className="w-10 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1"></div></div>
                                        <div className="flex items-center gap-1.5"><span className="text-[7px] text-muted-foreground">FICHA:</span><div className="w-16 border-b border-dotted border-gray-400 h-3 font-mono text-[10px] px-1"></div></div>
                                    </div>
                                </div>
                                <CheckItem label="Reparar Cable Alim." />
                                <CheckItem label="Control Cable Pinza y Maza" isChecked={isItemChecked(reg?.inspeccion.checklist.cable_pinza)} />
                                <CheckItem label="Control Llaves Interruptoras" isChecked={isItemChecked(reg?.inspeccion.checklist.llaves_interr)} />
                                <CheckItem label="Control Llaves Conmutadoras" isChecked={isItemChecked(reg?.inspeccion.checklist.llaves_conmut)} />
                                <CheckItem label="Control Ruedas" isChecked={isItemChecked(reg?.inspeccion.checklist.ruedas)} />
                                <CheckItem label="Limpieza General" isChecked={isItemChecked(reg?.calidad.checklist.limpieza)} />
                                <CheckItem label="Armado y Prueba" isChecked={isItemChecked(reg?.calidad.checklist.armado)} />
                                <CheckItem label="Pintura" isChecked={isItemChecked(reg?.calidad.checklist.pintura)} />
                            </div>
                        </div>
                        <div className="p-1.5 border-t border-gray-800 flex items-center gap-2 bg-gray-50/50">
                            <span className="text-[8px] font-bold uppercase text-primary">OTROS / MODIFICACIONES:</span>
                            <div className="flex-1 border-b border-dotted border-gray-400 h-4 px-2 font-mono text-[10px]">{reg?.inspeccion.observaciones}</div>
                        </div>
                    </div>
                    <div className="w-[320px] space-y-2">
                        <MeasurementTable title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} data={reg?.inspeccion.mediciones.aislacion_fases} />
                        <MiniTable title="Aislación a masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} data={reg?.inspeccion.mediciones.aislacion_masa} />
                        <MiniTable title="Consumo" labels={['L1', 'L2', 'L3']} data={reg?.inspeccion.mediciones.consumo} />
                    </div>
                </div>
            </section>

            <div className="rounded-lg border border-yellow-400 bg-yellow-50/20 p-2 mb-2">
                <SectionHeader title="Datos Técnicos de Bobinado (Si requiere)" icon={Zap} />
                <div className="grid grid-cols-4 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Primario / Secundario" value={reg?.bobinado.partes.join(', ') || ''} large />
                    <WorksheetField label="Falla Detectada" value={reg?.bobinado.falla} span={2} large />
                    <WorksheetField label="Prot. Térmica" value={formatBoolean(reg?.bobinado.proteccion.enabled)} large />
                    <WorksheetField label="Sección Alambre" value={reg?.bobinado.aislante_cuña} large />
                    <WorksheetField label="N° Vueltas" large />
                    <WorksheetField label="Tipo Aislante" large />
                    <WorksheetField label="Peso Cobre (KG)" large />
                </div>
            </div>

            <section className="flex-grow flex flex-col pt-2 border-t border-gray-800">
                <SectionHeader title="Armado, Ensayo y Salida" icon={Activity} />
                <div className="flex gap-4 items-start flex-grow">
                    <div className="flex-1 space-y-1.5">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">CONTROL Y PRUEBA</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.control) && <Check className="h-3 w-3" />}</div>
                            </div>
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">PRUEBA VACÍO</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.vacio) && <Check className="h-3 w-3" />}</div>
                            </div>
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">PRUEBA CARGA</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.carga) && <Check className="h-3 w-3" />}</div>
                            </div>
                            <div className="p-1.5 border border-gray-800 rounded bg-white h-8 flex items-center justify-between px-3">
                                <span className="text-[8px] font-bold uppercase">CONTROL FINAL</span>
                                <div className="w-4 h-4 border border-gray-800 flex items-center justify-center">{isItemChecked(reg?.calidad.checklist.control) && <Check className="h-3 w-3" />}</div>
                            </div>
                        </div>
                        <div className="p-2 border border-gray-800 rounded bg-white flex-grow min-h-[80px]">
                            <span className="text-[8px] font-bold text-muted-foreground uppercase">NOTA ENSAYO:</span>
                            <p className="text-[10px] px-2 font-mono">{reg?.calidad.notas}</p>
                        </div>
                    </div>
                    <div className="w-[320px] space-y-2">
                        <MeasurementTable title="Aislación Salida" labels={['U/V', 'U/W', 'V/W']} data={reg?.calidad.mediciones.aislacion_fases} />
                        <MiniTable title="Aislación a masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} data={reg?.calidad.mediciones.aislacion_masa} />
                        <MiniTable title="Consumo Salida" labels={['L1', 'L2', 'L3']} data={reg?.calidad.mediciones.consumo} />
                    </div>
                </div>
                <div className="mt-4 text-[8px] font-black italic text-muted-foreground">
                    ALB MANAGER • SERVICIO TÉCNICO SOLDADURA
                </div>
            </section>
        </PrintContainer>
    );
};

export const WindingVoucher = ({ ot }: { ot: OT }) => {
    return (
        <PrintContainer>
            <VoucherHeader title="Vale de Autorización: BOBINADO" otId={ot.id} date={ot.milestones?.aprobacion} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />

            <div className="mb-2 p-2 bg-gray-50 border border-gray-800 rounded flex items-start gap-3 min-h-[40px]">
                <span className="text-[8px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-1">Política de Trabajo:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-6"></div>
            </div>

            <section className="mb-2">
                <SectionHeader title="Datos de Bobinado" icon={Zap} />
                <div className="grid grid-cols-3 border-t border-l border-gray-800 overflow-hidden rounded bg-white">
                    <WorksheetField label="Paso de Bobina" large />
                    <WorksheetField label="Ranura (Llena/Media)" large />
                    <WorksheetField label="Espesor Aislante" large />
                    <WorksheetField label="N° Vueltas" large />
                    <WorksheetField label="Clase Aislación (F/H)" value={ot.registroBanco?.bobinado.clase || ''} large />
                    <WorksheetField label="Aluminio" value={formatBoolean(ot.registroBanco?.bobinado.aluminio)} large />
                    <WorksheetField label="Ø Alambre" large />
                    <WorksheetField label="Tipo Aislante" value={ot.registroBanco?.bobinado.aislante_cuña} large />
                    <WorksheetField label="N° Ranura" large />
                    <WorksheetField label="Sección Alambre" large />
                    <WorksheetField label="Peso (Cobre)" large />
                    <WorksheetField label="Ø Ranura" large />
                    <WorksheetField label="Conexión" large />
                    <WorksheetField label="Prot. Térmica (Cant/Tipo)" value={ot.registroBanco?.bobinado.proteccion.enabled ? `${ot.registroBanco.bobinado.proteccion.klixon}/${ot.registroBanco.bobinado.proteccion.ptc}/${ot.registroBanco.bobinado.proteccion.pt100}` : ''} large />
                    <div className="border-r border-b border-gray-800 p-1 bg-gray-50"></div>
                </div>
            </section>

            <div className="grid grid-cols-3 border-t border-l border-gray-800 overflow-hidden rounded mb-2 bg-white">
                <WorksheetField label="Largo Bobina" large />
                <WorksheetField label="Largo Ranura" large />
                <WorksheetField label="Salida de Cables" large />
            </div>

            <div className="p-2 border border-gray-800 rounded flex items-start gap-3 min-h-[120px] mb-6">
                <span className="text-[8px] font-bold text-muted-foreground uppercase whitespace-nowrap mt-1">Notas:</span>
                <div className="flex-1 border-b border-dotted border-gray-400 h-24"></div>
            </div>
        </PrintContainer>
    );
};

export const MachiningVoucher = ({ ot }: { ot: OT }) => {
    const reg = ot.registroBanco;
    return (
        <PrintContainer>
            <VoucherHeader title="Vale de Autorización: MECANIZADO" otId={ot.id} date={ot.milestones?.aprobacion} />
            <EquipmentDataBlock ot={ot} />
            <DiagnosisBlock ot={ot} />

            <section className="mb-4 mt-2">
                <SectionHeader title="Tareas de Mecanizado y Tornería" icon={Wrench} />
                <div className="grid grid-cols-2 rounded-lg border border-gray-800 overflow-hidden bg-white divide-x divide-gray-800">
                    <div className="flex flex-col">
                        <MachiningRowCompact 
                            label="ENCAMIZAR TAPA / RODAMIENTO" 
                            lmChecked={reg?.mecanizado.items.encamizar_tapa?.lm}
                            lomChecked={reg?.mecanizado.items.encamizar_tapa?.lom}
                            lmNote={reg?.mecanizado.items.encamizar_tapa?.notas_lm}
                            lomNote={reg?.mecanizado.items.encamizar_tapa?.notas_lom}
                        />
                        <MachiningRowCompact 
                            label="RELLENAR EJE / RODAMIENTO" 
                            lmChecked={reg?.mecanizado.items.rellenar_eje?.lm}
                            lomChecked={reg?.mecanizado.items.rellenar_eje?.lom}
                            lmNote={reg?.mecanizado.items.rellenar_eje?.notas_lm}
                            lomNote={reg?.mecanizado.items.rellenar_eje?.notas_lom}
                        />
                        <MachiningRowCompact 
                            label="REPARAR EJE / RETÉN" 
                            lmChecked={reg?.mecanizado.items.reparar_eje_reten?.lm}
                            lomChecked={reg?.mecanizado.items.reparar_eje_reten?.lom}
                            lmNote={reg?.mecanizado.items.reparar_eje_reten?.notas_lm}
                            lomNote={reg?.mecanizado.items.reparar_eje_reten?.notas_lom}
                        />
                        <CheckItem label="REPARAR EJE AJUSTE POLEA" isChecked={reg?.mecanizado.items.ajuste_polea?.checked} />
                    </div>
                    <div className="flex flex-col">
                        <CheckItem label="REPARAR EJE AJUSTE VENTILADOR" isChecked={reg?.mecanizado.items.ajuste_ventilador?.checked} />
                        <CheckItem label="SOLDAR PATA" isChecked={reg?.mecanizado.items.soldar_pata?.checked} />
                        <CheckItem label="ENCAMISAR PTA EJE INOX AJUSTE SELLO" isChecked={reg?.mecanizado.items.encamizar_eje_inox?.checked} />
                        <CheckItem label="ENCAMISAR ALOJAMIENTO SELLO EN TAPA" isChecked={reg?.mecanizado.items.encamizar_aloj_sello?.checked} />
                        <div className="flex flex-col px-2 py-1 flex-1 bg-gray-50/30">
                            <span className="text-[7px] font-black text-muted-foreground uppercase mb-1">OTROS / ESPECIALES:</span>
                            <p className="text-[9px] font-mono leading-tight px-1">{reg?.mecanizado.otros}</p>
                        </div>
                    </div>
                </div>
            </section>
            
            
        </PrintContainer>
    );
};
