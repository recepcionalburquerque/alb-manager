// src/app/dashboard/admin/bench-terminal/page.tsx
'use client';

import { useState, useEffect, useCallback, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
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
    Loader2,
    ArrowLeft,
    AlertTriangle,
    Send,
    Trash2,
    PlusCircle,
    X,
    Info,
    Tag
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useTabSession } from '@/hooks/use-tab-session';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { saveBenchDiagnosis, publishForQuotation, uploadImageToOtTask, uploadEntryImageToOt, deleteImageAndUpdateDoc } from '@/lib/firestore';
import type { OT, RegistroBanco, RegistroBancoMediciones, CurrentTaskInfo } from '@/lib/types';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import Image from 'next/image';
import imageCompression from 'browser-image-compression';

// --- Sub-componentes para el Simulador ---

const MeasurementGrid = ({ 
    title, 
    labels, 
    values, 
    onDataChange,
    units, 
    defaultUnit,
    unitValue,
    onUnitChange
}: { 
    title: string, 
    labels: string[], 
    values: RegistroBancoMediciones,
    onDataChange: (field: string, value: string) => void,
    units?: string[], 
    defaultUnit?: string,
    unitValue?: string,
    onUnitChange?: (unit: string) => void
}) => (
    <div className="space-y-3 p-4 border rounded-xl bg-card shadow-sm">
        <div className="flex justify-between items-center">
            <h4 className="text-[10px] font-bold uppercase tracking-tight text-primary">{title}</h4>
            {units ? (
                <Select value={unitValue || defaultUnit} onValueChange={onUnitChange}>
                    <SelectTrigger className="h-6 w-16 text-[10px] font-mono border-none bg-muted/50 p-1">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {units.map(u => <SelectItem key={u} value={u} className="text-[10px] font-mono">{u}</SelectItem>)}
                    </SelectContent>
                </Select>
            ) : (
                <Badge variant="outline" className="text-[10px] font-mono h-6">{unitValue || defaultUnit}</Badge>
            )}
        </div>
        <div className="grid grid-cols-3 gap-2">
            {labels.map(label => {
                // Sanitización robusta: quita espacios, barras y guiones para generar la llave
                const fieldKey = label.toLowerCase().replace(/[-\/\s]/g, '');
                return (
                    <div key={label} className="space-y-1">
                        <Label className="text-[9px] uppercase opacity-70 font-bold block truncate">{label}</Label>
                        <Input 
                            placeholder="—" 
                            className="text-center font-mono h-8 text-sm border-2" 
                            value={(values as any)[fieldKey] || ''}
                            onChange={(e) => onDataChange(fieldKey, e.target.value)}
                        />
                    </div>
                );
            })}
        </div>
    </div>
);

const MachiningCard = ({ 
    label, 
    fieldId,
    data,
    onDataChange,
    hasExtremes = true 
}: { 
    label: string, 
    fieldId: string,
    data: any,
    onDataChange: (id: string, updates: any) => void,
    hasExtremes?: boolean 
}) => {
    const itemData = data[fieldId] || {};
    return (
        <div className="p-4 border-2 rounded-2xl bg-background space-y-3 shadow-sm hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between gap-4">
                <span className="text-xs font-black uppercase leading-tight flex-1">{label}</span>
                {!hasExtremes && (
                    <Checkbox 
                        className="h-6 w-6 rounded-md" 
                        checked={itemData.checked || false}
                        onCheckedChange={(v) => onDataChange(fieldId, { ...itemData, checked: !!v })}
                    />
                )}
            </div>
            
            {hasExtremes ? (
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-[8px] font-bold text-muted-foreground">LM</span>
                            <Checkbox 
                                className="h-6 w-6 rounded-md" 
                                checked={itemData.lm || false}
                                onCheckedChange={(v) => onDataChange(fieldId, { ...itemData, lm: !!v })}
                            />
                        </div>
                        <div className="relative flex-1">
                            <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                            <Input 
                                placeholder="Notas LM..." 
                                className="pl-8 h-9 text-xs bg-muted/30 border-none italic" 
                                value={itemData.notas_lm || ''}
                                onChange={(e) => onDataChange(fieldId, { ...itemData, notas_lm: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-[8px] font-bold text-muted-foreground">LOM</span>
                            <Checkbox 
                                className="h-6 w-6 rounded-md" 
                                checked={itemData.lom || false}
                                onCheckedChange={(v) => onDataChange(fieldId, { ...itemData, lom: !!v })}
                            />
                        </div>
                        <div className="relative flex-1">
                            <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                            <Input 
                                placeholder="Notas LOM..." 
                                className="pl-8 h-9 text-xs bg-muted/30 border-none italic" 
                                value={itemData.notas_lom || ''}
                                onChange={(e) => onDataChange(fieldId, { ...itemData, notas_lom: e.target.value })}
                            />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="relative">
                    <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                    <Input 
                        placeholder="Medidas / Tolerancia / Notas..." 
                        className="pl-8 h-9 text-xs bg-muted/30 border-none italic" 
                        value={itemData.notas || ''}
                        onChange={(e) => onDataChange(fieldId, { ...itemData, notas: e.target.value })}
                    />
                </div>
            )}
        </div>
    );
};

const DualActionCheckItem = ({ 
    label, 
    fieldId, 
    data, 
    onDataChange 
}: { 
    label: string, 
    fieldId: string, 
    data: any, 
    onDataChange: (id: string, updates: any) => void 
}) => {
    const itemData = data[fieldId] || { status: null, detail: '' };
    const status = itemData.status;

    return (
        <div className="p-4 border-2 rounded-2xl bg-background space-y-3 shadow-sm">
            <span className="text-xs font-black uppercase leading-tight block">{label}</span>
            <div className="flex items-center justify-between gap-2">
                <div 
                    className={cn(
                        "flex items-center gap-3 p-2 rounded-xl flex-1 justify-center transition-colors cursor-pointer border-2",
                        status === 'ok' ? "bg-primary/10 border-primary" : "bg-muted/20 border-transparent"
                    )}
                    onClick={() => onDataChange(fieldId, { ...itemData, status: status === 'ok' ? null : 'ok' })}
                >
                    <span className="text-[9px] font-black">OK</span>
                    <Checkbox 
                        className="h-6 w-6 rounded-md pointer-events-none" 
                        checked={status === 'ok'} 
                    />
                </div>
                <div 
                    className={cn(
                        "flex items-center gap-3 p-2 rounded-xl flex-1 justify-center transition-colors cursor-pointer border-2",
                        status === 'change' ? "bg-destructive/10 border-destructive" : "bg-muted/20 border-transparent"
                    )}
                    onClick={() => onDataChange(fieldId, { ...itemData, status: status === 'change' ? null : 'change' })}
                >
                    <span className="text-[9px] font-black text-destructive">CAMBIAR</span>
                    <Checkbox 
                        className="h-6 w-6 rounded-md border-destructive data-[state=checked]:bg-destructive pointer-events-none" 
                        checked={status === 'change'} 
                    />
                </div>
            </div>
            {status === 'change' && (
                <div className="relative animate-in fade-in-50">
                    <Edit className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                    <Input 
                        placeholder="Indique qué requiere cambio..." 
                        className="pl-8 h-9 text-xs bg-muted/30 border-none italic" 
                        value={itemData.detail || ''}
                        onChange={(e) => onDataChange(fieldId, { ...itemData, detail: e.target.value })}
                    />
                </div>
            )}
        </div>
    );
};

const SparePartRow = ({ 
    label, 
    fieldId, 
    data, 
    onDataChange, 
    showCode = true 
}: { 
    label: string, 
    fieldId: string, 
    data: any, 
    onDataChange: (id: string, updates: any) => void,
    showCode?: boolean 
}) => {
    const itemData = data[fieldId] || { requested: false, detail: '' };
    return (
        <div className="flex flex-col gap-2 p-4 border rounded-xl bg-card">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Checkbox 
                        className="h-6 w-6 rounded-md" 
                        checked={itemData.requested || false} 
                        onCheckedChange={(v) => onDataChange(fieldId, { ...itemData, requested: !!v })}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-tight text-primary leading-none">{label}</span>
                </div>
            </div>
            {showCode && (
                <Input 
                    placeholder="Detalle..." 
                    className="h-8 bg-muted/20 border-dashed text-[10px]" 
                    value={itemData.detail || ''}
                    onChange={(e) => onDataChange(fieldId, { ...itemData, detail: e.target.value })}
                />
            )}
        </div>
    );
};

const CheckItem = ({ 
    label, 
    fieldId, 
    data, 
    onDataChange, 
    extraLabel 
}: { 
    label: string, 
    fieldId: string, 
    data: any, 
    onDataChange: (id: string, val: boolean) => void, 
    extraLabel?: string 
}) => (
    <div className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/50 transition-colors bg-background">
        <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-tight leading-tight">{label}</span>
            {extraLabel && <span className="text-[10px] text-muted-foreground font-medium">{extraLabel}</span>}
        </div>
        <Checkbox 
            className="h-8 w-8 rounded-lg" 
            checked={data[fieldId] || false}
            onCheckedChange={(v) => onDataChange(fieldId, !!v)}
        />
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

// --- Componente de Contenido (Lógica Principal) ---

const initialDiagnosisState: RegistroBanco = {
    metadata: {
        operarioId: '',
        operarioName: '',
        lastUpdate: Date.now(),
        mode: 'motor'
    },
    recepcion: { fallaAparente: '', trabajoSolicitado: '' },
    inspeccion: { checklist: {}, observaciones: '', mediciones: { aislacion_fases: { unidad: 'GΩ' }, aislacion_masa: { unidad: 'GΩ' }, consumo: { unidad: 'A' }, resistencia: { unidad: 'Ω' } } },
    bobinado: { requiere: false, clase: null, aluminio: false, partes: [], aislante_cuña: '', falla: '', reparar_ranura: false, proteccion: { klixon: '0', ptc: '0', pt100: '0', enabled: false } },
    mecanizado: { requiere: false, items: {}, otros: '' },
    repuestos: {},
    calidad: { checklist: {}, pintura: { enabled: false, tipo: 'sintetica' }, notas: '', mediciones: { aislacion_fases: { unidad: 'GΩ' }, aislacion_masa: { unidad: 'GΩ' }, consumo: { unidad: 'A' }, resistencia: { unidad: 'Ω' } } }
};

function BenchTerminalContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useTabSession();
    const { toast } = useToast();
    
    const otId = searchParams.get('otId');
    const taskId = searchParams.get('taskId');
    
    const [activeTab, setActiveTab] = useState("recepcion");
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [activeTaskData, setActiveTaskData] = useState<CurrentTaskInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isConfirmQuotationOpen, setIsConfirmQuotationOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [previewIndex, setPreviewIndex] = useState<number | null>(null);

    // Diagnosis State Maestro
    const [diagnosis, setDiagnosis] = useState<RegistroBanco>(initialDiagnosisState);

    useEffect(() => {
        if (!otId) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const otRef = doc(db, 'ots', otId.toUpperCase());
        const unsubscribeOt = onSnapshot(otRef, (docSnap) => {
            if (docSnap.exists()) {
                const otData = docSnap.data() as OT;
                setSelectedOt(otData);
                if (otData.registroBanco) {
                    // Mergear con estado inicial para evitar errores de campos faltantes en registros viejos
                    const dbData = otData.registroBanco;
                    setDiagnosis({
                        ...initialDiagnosisState,
                        ...dbData,
                        metadata: { ...initialDiagnosisState.metadata, ...dbData.metadata },
                        recepcion: { ...initialDiagnosisState.recepcion, ...dbData.recepcion },
                        inspeccion: { 
                            ...initialDiagnosisState.inspeccion, 
                            ...dbData.inspeccion,
                            checklist: { ...initialDiagnosisState.inspeccion.checklist, ...dbData.inspeccion?.checklist },
                            mediciones: { ...initialDiagnosisState.inspeccion.mediciones, ...dbData.inspeccion?.mediciones }
                        },
                        bobinado: { 
                            ...initialDiagnosisState.bobinado, 
                            ...dbData.bobinado,
                            proteccion: { ...initialDiagnosisState.bobinado.proteccion, ...dbData.bobinado?.proteccion }
                        },
                        mecanizado: { 
                            ...initialDiagnosisState.mecanizado, 
                            ...dbData.mecanizado,
                            items: { ...initialDiagnosisState.mecanizado.items, ...dbData.mecanizado?.items }
                        },
                        calidad: { 
                            ...initialDiagnosisState.calidad, 
                            ...dbData.calidad,
                            checklist: { ...initialDiagnosisState.calidad.checklist, ...dbData.calidad?.checklist },
                            mediciones: { ...initialDiagnosisState.calidad.mediciones, ...dbData.calidad?.mediciones }
                        }
                    });
                } else {
                    setDiagnosis({
                        ...initialDiagnosisState,
                        metadata: {
                            operarioId: user?.id || 'unknown',
                            operarioName: user?.name || 'unknown',
                            lastUpdate: Date.now(),
                            mode: (otData.type.toLowerCase().includes('generador') ? 'generador' : otData.type.toLowerCase().includes('soldar') ? 'soldadora' : otData.type.toLowerCase().includes('bomba') ? 'bomba' : 'motor') as any
                        }
                    });
                }
            } else {
                toast({ title: "OT no encontrada", variant: "destructive" });
                router.back();
            }
            if (!taskId) setIsLoading(false);
        });

        // Listen to Task if taskId exists
        let unsubscribeTask = () => {};
        if (taskId) {
            const taskRef = doc(db, 'tasks', taskId);
            unsubscribeTask = onSnapshot(taskRef, (docSnap) => {
                if (docSnap.exists()) {
                    setActiveTaskData(docSnap.data() as CurrentTaskInfo);
                }
                setIsLoading(false);
            });
        }

        return () => {
            unsubscribeOt();
            unsubscribeTask();
        };
    }, [otId, taskId, user, router, toast]);

    const handleSave = async () => {
        if (!selectedOt || !user) {
            toast({ title: "Error", description: "No hay una OT cargada.", variant: "destructive" });
            return;
        }
        setIsSaving(true);
        try {
            const updatedDiagnosis = {
                ...diagnosis,
                metadata: {
                    ...diagnosis.metadata,
                    operarioId: user.id,
                    operarioName: user.name,
                    lastUpdate: Date.now(),
                    mode: diagnosis.metadata.mode
                }
            };
            await saveBenchDiagnosis(selectedOt.id, updatedDiagnosis);
            toast({ title: "Avance Guardado", description: `Registro de OT ${selectedOt.id} actualizado en la nube.` });
        } catch (error) {
            toast({ title: "Error al guardar", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    const handlePublishToQuotation = async () => {
        if (!selectedOt || !user) return;
        setIsPublishing(true);
        try {
            const updatedDiagnosis = {
                ...diagnosis,
                metadata: {
                    ...diagnosis.metadata,
                    operarioId: user.id,
                    operarioName: user.name,
                    lastUpdate: Date.now(),
                }
            };
            await saveBenchDiagnosis(selectedOt.id, updatedDiagnosis);
            await publishForQuotation(selectedOt.id);
            
            toast({ 
                title: "Enviado a Cotización", 
                description: "La oficina ha sido notificada para fijar el precio de esta OT." 
            });
            setIsConfirmQuotationOpen(false);
        } catch (error) {
            toast({ title: "Error", description: "No se pudo enviar a cotización.", variant: "destructive" });
        } finally {
            setIsPublishing(false);
        }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!selectedOt || !user || !e.target.files?.[0]) return;
        
        setIsUploading(true);
        try {
            const file = e.target.files[0];
            const options = { maxSizeMB: 1.5, maxWidthOrHeight: 1920, useWebWorker: true };
            const compressedFile = await imageCompression(file, options);

            if (taskId) {
                // Upload to Task (Before/After context)
                await uploadImageToOtTask(selectedOt.id, user.id, taskId, compressedFile, () => {});
                toast({ title: "Foto de Tarea Guardada" });
            } else {
                // Upload to OT (Reception context)
                await uploadEntryImageToOt(selectedOt.id, compressedFile, () => {});
                toast({ title: "Foto de Ingreso Guardada" });
            }
        } catch (error) {
            toast({ title: "Error al subir", variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemovePhoto = async (url: string) => {
        if (!selectedOt) return;
        try {
            if (taskId) {
                await deleteImageAndUpdateDoc(url, 'tasks', taskId);
            } else {
                await deleteImageAndUpdateDoc(url, 'ots', selectedOt.id);
            }
            toast({ title: "Imagen eliminada" });
        } catch (error) {
            toast({ title: "Error al eliminar", variant: "destructive" });
        }
    };

    const updateDiagnosis = (section: keyof RegistroBanco, field: string, value: any) => {
        setDiagnosis(prev => ({
            ...prev,
            [section]: {
                ...(prev[section] as any),
                [field]: value
            }
        }));
    };

    const updateChecklist = (section: 'inspeccion' | 'calidad', fieldId: string, value: any) => {
        setDiagnosis(prev => ({
            ...prev,
            [section]: {
                ...(prev[section] as any),
                checklist: {
                    ...(prev[section] as any).checklist,
                    [fieldId]: value
                }
            }
        }));
    };

    const updateMedicion = (section: 'inspeccion' | 'calidad', table: string, field: string, value: string) => {
        setDiagnosis(prev => {
            const currentSection = prev[section] as any;
            return {
                ...prev,
                [section]: {
                    ...currentSection,
                    mediciones: {
                        ...currentSection.mediciones,
                        [table]: {
                            ...currentSection.mediciones[table],
                            [field]: value
                        }
                    }
                }
            };
        });
    };

    const navigatePreview = (dir: number) => {
        if (previewIndex === null) return;
        const total = activePhotos.length;
        const next = (previewIndex + dir + total) % total;
        setPreviewIndex(next);
    };

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-muted/30">
                <div className="text-center space-y-4">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                    <p className="font-bold uppercase tracking-widest text-muted-foreground">Cargando consola técnica...</p>
                </div>
            </div>
        );
    }

    if (!selectedOt) {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center bg-muted/30 p-10">
                <Card className="max-w-md w-full text-center">
                    <CardHeader>
                        <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                        <CardTitle>Acceso denegado</CardTitle>
                        <CardDescription>Esta consola debe abrirse desde una tarea específica o la gestión de OTs.</CardDescription>
                    </CardHeader>
                    <CardFooter>
                        <Button variant="outline" className="w-full" onClick={() => router.back()}>Volver</Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    const equipmentType = diagnosis.metadata?.mode || 'motor';
    const tabs = ["recepcion", "inspeccion", "bobinado", "mecanizados", "repuestos", "calidad"];
    
    // Dynamic content for Photo section based on context
    const photoContext = taskId ? 'task' : 'reception';
    const activePhotos = photoContext === 'task' ? (activeTaskData?.imageUrls || []) : (selectedOt.entryImageUrls || []);
    const photoTitle = photoContext === 'task' ? `Fotos de: ${activeTaskData?.taskName || 'Tarea'}` : 'Fotos de Ingreso (Recepción)';

    return (
        <div className="p-4 md:p-8 space-y-6 bg-muted/30 min-h-screen pb-24">
            {/* Header de la Consola Técnica */}
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="bg-primary p-3 rounded-2xl text-white shadow-lg">
                        <Terminal className="h-8 w-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-headline font-black tracking-tight uppercase">Terminal de Banco</h1>
                        <p className="text-muted-foreground text-sm font-medium flex items-center gap-2">
                            <Settings2 className="h-4 w-4" /> Diagnóstico y Ensayos
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-black font-mono text-primary leading-none mb-1">{selectedOt.id}</p>
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">{selectedOt.cliente}</p>
                    </div>
                    <Button variant="outline" size="icon" className="rounded-xl h-12 w-12" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                </div>
            </div>

            <Card className="max-w-6xl mx-auto border-none shadow-2xl rounded-[2rem] overflow-hidden bg-background animate-in fade-in zoom-in-95 duration-300">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="w-full justify-start h-16 bg-muted/50 p-2 gap-2 rounded-none overflow-x-auto no-scrollbar">
                        <TabsTrigger value="recepcion" className="rounded-xl h-full px-6 data-[state=active]:shadow-md">
                            <ClipboardList className="mr-2 h-4 w-4" /> {photoContext === 'task' ? 'Fotos' : 'Recepción'}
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
                        
                        {/* 1. RECEPCION / FOTOS */}
                        <TabsContent value="recepcion" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="grid md:grid-cols-2 gap-10">
                                <div className="space-y-6">
                                    <div className="p-6 border-2 border-primary/5 rounded-3xl bg-muted/10 space-y-6">
                                        <h3 className="font-black text-lg uppercase tracking-tight border-b pb-2 flex items-center gap-2">
                                            <ClipboardList className="h-5 w-5 text-primary" /> Datos del Ingreso
                                        </h3>
                                        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                                            <div className="col-span-2 space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Cliente</Label>
                                                <p className="text-2xl font-black text-primary leading-tight">
                                                    {selectedOt.cliente}
                                                    {selectedOt.codCliente && (
                                                        <span className="text-muted-foreground text-sm font-bold ml-2">({selectedOt.codCliente})</span>
                                                    )}
                                                </p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Equipo / Tipo</Label>
                                                <p className="text-base font-bold capitalize">{selectedOt.type}</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Marca / Modelo</Label>
                                                <p className="text-base font-bold">{selectedOt.marca} / {selectedOt.modelo || 'N/A'}</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Potencia / RPM</Label>
                                                <p className="text-base font-bold">{selectedOt.power} / {selectedOt.rpm} RPM</p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="uppercase text-[10px] font-black opacity-60">Tensión / Frecuencia</Label>
                                                <p className="text-base font-bold">{selectedOt.tension} / {selectedOt.hz}</p>
                                            </div>
                                            
                                            {selectedOt.observaciones && (
                                                <div className="col-span-2 space-y-1.5 border-t border-primary/10 pt-4 mt-2">
                                                    <Label className="uppercase text-[10px] font-black opacity-60 flex items-center gap-1">
                                                        <Info className="h-3 w-3" /> Observaciones Administrativas
                                                    </Label>
                                                    <p className="text-xs italic text-muted-foreground leading-relaxed bg-background/50 p-2 rounded-lg border border-dashed">
                                                        {selectedOt.observaciones}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Falla Aparente</Label>
                                        <Textarea 
                                            className="bg-muted/10 border-2 rounded-2xl h-24" 
                                            placeholder="Describa lo observado en la recepción..." 
                                            value={diagnosis.recepcion?.fallaAparente || ''}
                                            onChange={(e) => updateDiagnosis('recepcion', 'fallaAparente', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="p-6 border-2 border-primary/10 rounded-[2.5rem] bg-background space-y-6">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xl font-black uppercase tracking-tighter flex items-center gap-2">
                                                <Camera className="h-5 w-5 text-primary" /> {photoTitle}
                                            </h4>
                                            <Label htmlFor="camera-upload" className="cursor-pointer">
                                                <div className="h-12 w-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform active:scale-95">
                                                    {isUploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <PlusCircle className="h-6 w-6" />}
                                                </div>
                                                <input id="camera-upload" type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={isUploading} />
                                            </Label>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                                            {activePhotos.map((url, idx) => (
                                                <div key={url} className="group relative aspect-square rounded-2xl overflow-hidden border-2 border-muted shadow-sm cursor-pointer" onClick={() => setPreviewIndex(idx)}>
                                                    <Image src={url} alt={`Foto ${idx + 1}`} fill className="object-cover transition-transform group-hover:scale-105" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button variant="destructive" size="icon" className="rounded-xl h-10 w-10">
                                                                    <Trash2 className="h-5 w-5" />
                                                                </Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>¿Eliminar esta imagen?</AlertDialogTitle>
                                                                    <AlertDialogDescription>Esta acción es permanente y la imagen desaparecerá del registro.</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleRemovePhoto(url)} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </div>
                                                </div>
                                            ))}
                                            {activePhotos.length === 0 && (
                                                <div className="col-span-2 py-12 border-4 border-dashed rounded-[2rem] flex flex-col items-center justify-center text-center opacity-30 grayscale">
                                                    <Camera className="h-12 w-12 mb-2" />
                                                    <p className="text-xs font-bold uppercase tracking-widest px-4">No hay imágenes registradas aún</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="font-black uppercase text-[10px] text-primary px-1">Trabajo Solicitado</Label>
                                        <Textarea 
                                            className="bg-primary/5 border-primary/20 border-2 rounded-2xl h-24" 
                                            placeholder="Indique la instrucción del cliente..." 
                                            value={diagnosis.recepcion?.trabajoSolicitado || ''}
                                            onChange={(e) => updateDiagnosis('recepcion', 'trabajoSolicitado', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 2. INSPECCION */}
                        <TabsContent value="inspeccion" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            {equipmentType === 'generador' ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Wrench className="h-5 w-5 text-primary" /> Diagnóstico</h3>
                                        <div className="space-y-3">
                                            <CheckItem label="Desarmado Completo" fieldId="desarmado_completo" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="Control Tablero" fieldId="control_tablero" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="Balanceo" fieldId="balanceo" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                        </div>
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> Electrónica</h3>
                                        <div className="space-y-3">
                                            <DualActionCheckItem label="Control de Diodos" fieldId="control_diodos" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="Control de AVR" fieldId="control_avr" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                                <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Observaciones del Desarme</Label>
                                                <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" value={diagnosis.inspeccion.observaciones} onChange={(e) => updateDiagnosis('inspeccion', 'observaciones', e.target.value)} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Ensayos de Entrada</h3>
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} values={diagnosis.inspeccion.mediciones.aislacion_fases} onDataChange={(f, v) => updateMedicion('inspeccion', 'aislacion_fases', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_fases.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_fases', 'unidad', u)} />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} values={diagnosis.inspeccion.mediciones.aislacion_masa} onDataChange={(f, v) => updateMedicion('inspeccion', 'aislacion_masa', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_masa.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_masa', 'unidad', u)} />
                                            <MeasurementGrid title="Genera (Tensión Inicial)" labels={['L1', 'L2', 'L3']} values={diagnosis.inspeccion.mediciones.genera || {}} onDataChange={(f, v) => updateMedicion('inspeccion', 'genera', f, v)} defaultUnit="V" />
                                        </div>
                                    </div>
                                </div>
                            ) : equipmentType === 'soldadora' ? (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2"><Wrench className="h-4 w-4" /> Mecánica</h3>
                                        <div className="space-y-2">
                                            <CheckItem label="DESARMADO COMPLETO" fieldId="desarmado_completo" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="CONTROL DE BOBINADO" fieldId="control_bobinado" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="LAVADO Y SECADO AL HORNO" fieldId="lavado_secado" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="CONTROL DE TRANSFORMADOR" fieldId="control_transformador" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="DESCONEXIÓN, DESM. Y MONTAJE" fieldId="desconexion_montaje" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2"><Zap className="h-4 w-4" /> Potencia</h3>
                                        <div className="space-y-2">
                                            <DualActionCheckItem label="CONTROL PUENTE RECTIFICADOR" fieldId="puente_rect" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL PUENTE (DIODOS)" fieldId="puente_diodos" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL FORZADOR DE AIRE" fieldId="forzador" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL CABLE ALIMENTACION" fieldId="cable_alim" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL CABLE PINZA Y MAZA" fieldId="cable_pinza" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2"><Settings2 className="h-4 w-4" /> Accesorios</h3>
                                        <div className="space-y-2">
                                            <DualActionCheckItem label="CONTROL LLAVES INTERRUPTORAS" fieldId="llaves_interr" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL LLAVES CONMUTADORAS" fieldId="llaves_conmut" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL LLAVES VARIAS" fieldId="llaves_varias" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL RUEDAS" fieldId="ruedas" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                            <DualActionCheckItem label="CONTROL CHASIS Y CHAPAS" fieldId="chasis" data={diagnosis.inspeccion.checklist} onDataChange={(f,v) => updateChecklist('inspeccion', f, v)} />
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2"><Activity className="h-4 w-4" /> Ensayos</h3>
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} values={diagnosis.inspeccion.mediciones.aislacion_fases} onDataChange={(f,v) => updateMedicion('inspeccion', 'aislacion_fases', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_fases.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_fases', 'unidad', u)} />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} values={diagnosis.inspeccion.mediciones.aislacion_masa} onDataChange={(f,v) => updateMedicion('inspeccion', 'aislacion_masa', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_masa.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_masa', 'unidad', u)} />
                                            <MeasurementGrid title="Consumo Inicial" labels={['L1', 'L2', 'L3']} values={diagnosis.inspeccion.mediciones.consumo} onDataChange={(f,v) => updateMedicion('inspeccion', 'consumo', f, v)} defaultUnit="A" />
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                                <Label className="font-black uppercase text-[9px] text-muted-foreground px-1">Otros Hallazgos</Label>
                                                <Textarea className="bg-background border-2 rounded-xl h-24 text-xs" value={diagnosis.inspeccion.observaciones} onChange={(e) => updateDiagnosis('inspeccion', 'observaciones', e.target.value)} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid lg:grid-cols-12 gap-8">
                                    <div className="lg:col-span-4 space-y-6">
                                        <div className="space-y-3">
                                            <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Wrench className="h-5 w-5 text-primary" /> Checklist</h3>
                                            <CheckItem label="Desarmado Completo" fieldId="desarmado_completo" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="Control de Bobinado" fieldId="control_bobinado" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                            <CheckItem label="Balanceo de Rotor" fieldId="balanceo_rotor" data={diagnosis.inspeccion.checklist} onDataChange={(f, v) => updateChecklist('inspeccion', f, v)} />
                                        </div>
                                        <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2">
                                            <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Observaciones del Desarme</Label>
                                            <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" value={diagnosis.inspeccion.observaciones} onChange={(e) => updateDiagnosis('inspeccion', 'observaciones', e.target.value)} />
                                        </div>
                                    </div>
                                    <div className="lg:col-span-8">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Ensayos de Entrada</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} values={diagnosis.inspeccion.mediciones.aislacion_fases} onDataChange={(f, v) => updateMedicion('inspeccion', 'aislacion_fases', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_fases.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_fases', 'unidad', u)} />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} values={diagnosis.inspeccion.mediciones.aislacion_masa} onDataChange={(f, v) => updateMedicion('inspeccion', 'aislacion_masa', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.inspeccion.mediciones.aislacion_masa.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'aislacion_masa', 'unidad', u)} />
                                            <MeasurementGrid title="Consumo Inicial" labels={['L1', 'L2', 'L3']} values={diagnosis.inspeccion.mediciones.consumo} onDataChange={(f,v) => updateMedicion('inspeccion', 'consumo', f, v)} defaultUnit="A" />
                                            <MeasurementGrid title="Resistencia Óhmica" labels={['U-X', 'V-Y', 'W-Z']} values={diagnosis.inspeccion.mediciones.resistencia} onDataChange={(f, v) => updateMedicion('inspeccion', 'resistencia', f, v)} units={['Ω', 'mΩ', 'kΩ']} unitValue={diagnosis.inspeccion.mediciones.resistencia.unidad} onUnitChange={(u) => updateMedicion('inspeccion', 'resistencia', 'unidad', u)} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        {/* 3. BOBINADO */}
                        <TabsContent value="bobinado" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-8">
                                <div className="flex items-center justify-between p-6 border-2 border-primary/10 rounded-[2rem] bg-primary/5">
                                    <div className="flex items-center gap-4">
                                        <div className={cn("p-3 rounded-2xl shadow-lg transition-colors", diagnosis.bobinado.requiere ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
                                            <Zap className="h-8 w-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-tighter">¿Requiere Bobinado a Nuevo?</h3>
                                            <p className="text-sm text-muted-foreground font-medium">Active esta opción para detallar las especificaciones técnicas</p>
                                        </div>
                                    </div>
                                    <Switch checked={diagnosis.bobinado.requiere} onCheckedChange={(v) => updateDiagnosis('bobinado', 'requiere', v)} className="scale-150 data-[state=checked]:bg-primary" />
                                </div>

                                <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-4 transition-all duration-500", !diagnosis.bobinado.requiere && "opacity-30 pointer-events-none grayscale select-none")}>
                                    <WindingGridItem label="Clase Térmica">
                                        <div className="flex items-center justify-around w-full">
                                            {['F', 'H'].map(c => (
                                                <div key={c} className="flex items-center gap-3">
                                                    <span className="text-lg font-black text-primary">{c}</span>
                                                    <Checkbox 
                                                        className="h-8 w-8 rounded-lg border-2" 
                                                        checked={diagnosis.bobinado.clase === c} 
                                                        onCheckedChange={() => updateDiagnosis('bobinado', 'clase', diagnosis.bobinado.clase === c ? null : c)}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </WindingGridItem>

                                    {equipmentType === 'generador' ? (
                                        <WindingGridItem label="Partes a Bobinar">
                                            <div className="flex flex-col gap-1 w-full">
                                                {['Campo', 'Excitatriz', 'Rotor'].map(p => (
                                                    <div key={p} className="flex items-center justify-between px-1">
                                                        <span className="text-[9px] font-bold uppercase">{p}</span>
                                                        <Checkbox 
                                                            className="h-5 w-5 rounded border-2" 
                                                            checked={diagnosis.bobinado.partes.includes(p.toLowerCase())}
                                                            onCheckedChange={(v) => {
                                                                const current = diagnosis.bobinado.partes;
                                                                updateDiagnosis('bobinado', 'partes', v ? [...current, p.toLowerCase()] : current.filter(x => x !== p.toLowerCase()));
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </WindingGridItem>
                                    ) : equipmentType === 'soldadora' ? (
                                        <WindingGridItem label="Partes a Bobinar">
                                            <div className="flex flex-col gap-1 w-full">
                                                {['Primario', 'Secundario'].map(p => (
                                                    <div key={p} className="flex items-center justify-between px-1">
                                                        <span className="text-[10px] font-bold uppercase">{p}</span>
                                                        <Checkbox 
                                                            className="h-6 w-6 rounded border-2" 
                                                            checked={diagnosis.bobinado.partes.includes(p.toLowerCase())}
                                                            onCheckedChange={(v) => {
                                                                const current = diagnosis.bobinado.partes;
                                                                updateDiagnosis('bobinado', 'partes', v ? [...current, p.toLowerCase()] : current.filter(x => x !== p.toLowerCase()));
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </WindingGridItem>
                                    ) : (
                                        <WindingGridItem label="Conductor">
                                            <div className="flex items-center justify-between w-full px-2">
                                                <span className="text-xs font-black uppercase text-primary">¿Es de Aluminio?</span>
                                                <Checkbox 
                                                    className="h-10 w-10 rounded-xl border-2" 
                                                    checked={diagnosis.bobinado.aluminio}
                                                    onCheckedChange={(v) => updateDiagnosis('bobinado', 'aluminio', !!v)}
                                                />
                                            </div>
                                        </WindingGridItem>
                                    )}

                                    <WindingGridItem label="Aislante y Cuña">
                                        <Input className="h-12 font-bold border-2 rounded-xl border-none bg-muted/20 text-sm" placeholder="Tipo / Material..." value={diagnosis.bobinado.aislante_cuña} onChange={(e) => updateDiagnosis('bobinado', 'aislante_cuña', e.target.value)} />
                                    </WindingGridItem>

                                    <WindingGridItem label="Descripción de la Falla" span={2}>
                                        <Textarea className="min-h-[60px] bg-muted/20 border-none rounded-xl font-medium text-sm" placeholder="Detalle el estado del bobinado quemado..." value={diagnosis.bobinado.falla} onChange={(e) => updateDiagnosis('bobinado', 'falla', e.target.value)} />
                                    </WindingGridItem>

                                    <WindingGridItem label="Mecánica de Estator">
                                        <div className="flex items-center justify-between w-full px-2">
                                            <span className="text-xs font-black uppercase text-primary">¿Reparar Ranura?</span>
                                            <Checkbox className="h-10 w-10 rounded-xl border-2" checked={diagnosis.bobinado.reparar_ranura} onCheckedChange={(v) => updateDiagnosis('bobinado', 'reparar_ranura', !!v)} />
                                        </div>
                                    </WindingGridItem>

                                    <div className="md:col-span-3 p-6 border-2 border-primary/10 rounded-[2rem] bg-muted/5 space-y-6">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <ShieldCheck className={cn("h-6 w-6 transition-colors", diagnosis.bobinado.proteccion.enabled ? "text-primary" : "text-muted-foreground")} />
                                                <h4 className="font-black text-sm uppercase tracking-widest text-primary">Protección Térmica</h4>
                                            </div>
                                            <Switch checked={diagnosis.bobinado.proteccion.enabled} onCheckedChange={(v) => updateDiagnosis('bobinado', 'proteccion', { ...diagnosis.bobinado.proteccion, enabled: v })} className="data-[state=checked]:bg-primary" />
                                        </div>
                                        
                                        <div className={cn("grid grid-cols-3 gap-6 transition-all", !diagnosis.bobinado.proteccion.enabled && "opacity-20 grayscale pointer-events-none")}>
                                            {['klixon', 'ptc', 'pt100'].map(p => (
                                                <div key={p} className="space-y-2 text-center">
                                                    <Label className="text-[10px] font-black uppercase opacity-60">{p} (Cant.)</Label>
                                                    <Input type="number" placeholder="0" className="h-14 text-2xl font-mono text-center border-2 rounded-2xl bg-background" value={(diagnosis.bobinado.proteccion as any)[p]} onChange={(e) => updateDiagnosis('bobinado', 'proteccion', { ...diagnosis.bobinado.proteccion, [p]: e.target.value })} />
                                                </div>
                                            ))}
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
                                        <div className={cn("p-3 rounded-2xl shadow-lg transition-colors", diagnosis.mecanizado.requiere ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
                                            <Settings2 className="h-8 w-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-tighter">¿Requiere Mecanizado / Tornería?</h3>
                                            <p className="text-sm text-muted-foreground font-medium">Active esta opción para detallar los trabajos de precisión requeridos</p>
                                        </div>
                                    </div>
                                    <Switch checked={diagnosis.mecanizado.requiere} onCheckedChange={(v) => updateDiagnosis('mecanizado', 'requiere', v)} className="scale-150 data-[state=checked]:bg-primary" />
                                </div>

                                <div className={cn("space-y-6 transition-all duration-500", !diagnosis.mecanizado.requiere && "opacity-30 pointer-events-none grayscale select-none")}>
                                    <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Settings2 className="h-6 w-6 text-primary" /> Control de Tornería</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        <MachiningCard label="Encamizar Tapa / Rodamiento" fieldId="encamizar_tapa" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} />
                                        <MachiningCard label="Rellenar Eje / Rodamiento" fieldId="rellenar_eje" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} />
                                        <MachiningCard label="Reparar Eje / Retén" fieldId="reparar_eje_reten" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} />
                                        <MachiningCard label="Reparar Eje Ajuste Polea" fieldId="ajuste_polea" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <MachiningCard label="Reparar Eje Ajuste Ventilador" fieldId="ajuste_ventilador" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <MachiningCard label="Soldar Pata" fieldId="soldar_pata" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <MachiningCard label="Encamizar Pta Eje Inox Ajuste Sello" fieldId="encamizar_eje_inox" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <MachiningCard label="Encamizar Alojamiento Sello Tapa" fieldId="encamizar_aloj_sello" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <MachiningCard label="RELLENAR Y REC PTA EJE INOX AJUSTE SELLO" fieldId="rellenar_eje_inox" data={diagnosis.mecanizado.items} onDataChange={(f, v) => updateDiagnosis('mecanizado', 'items', { ...diagnosis.mecanizado.items, [f]: v })} hasExtremes={false} />
                                        <div className="p-4 border-2 border-dashed rounded-2xl flex items-center gap-4 bg-muted/10 md:col-span-2 lg:col-span-3">
                                            <div className="flex flex-col gap-1 min-w-[120px]">
                                                <span className="text-[10px] font-black uppercase text-muted-foreground">Otras Tareas</span>
                                                <p className="text-[8px] text-muted-foreground italic">Especiales de torno</p>
                                            </div>
                                            <Textarea placeholder="Describa tareas especiales..." className="bg-transparent border-none text-xs flex-1 min-h-[48px] resize-none" value={diagnosis.mecanizado.otros} onChange={(e) => updateDiagnosis('mecanizado', 'otros', e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 5. REPUESTOS */}
                        <TabsContent value="repuestos" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            <div className="space-y-6">
                                <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-primary" /> Necesidad de Repuestos</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <SparePartRow label="CAMBIO BORNERA" fieldId="bornera" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="CAMBIO CAJA CONEX." fieldId="caja_conex" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="CANCAMO" fieldId="cancamo" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="CAPUCHON" fieldId="capuchon" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="RODAMIENTO LM" fieldId="rod_lm" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="RODAMIENTO LOM" fieldId="rod_lom" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="RETEN/ VRING LM" fieldId="reten_lm" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="RETEN/ VRING LOM" fieldId="reten_lom" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    {equipmentType === 'bomba' && (
                                        <>
                                            <SparePartRow label="SELLO" fieldId="sello" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                            <SparePartRow label="IMPULSOR" fieldId="impulsor" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                            <SparePartRow label="DIFUSOR" fieldId="difusor" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                            <SparePartRow label="SUPLEMENTO SELLO" fieldId="suplemento" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                        </>
                                    )}
                                    <SparePartRow label="VENTILADOR" fieldId="ventilador" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <SparePartRow label="ALEMITES" fieldId="alemites" data={diagnosis.repuestos} onDataChange={(f, v) => updateDiagnosis('repuestos', f, v)} />
                                    <div className="flex flex-col gap-2 p-4 border-2 border-dashed rounded-xl bg-muted/10 lg:col-span-2 h-full">
                                        <span className="text-[10px] font-black uppercase text-muted-foreground">Otros Materiales</span>
                                        <Textarea placeholder="Indique pernos, juntas, etc..." className="flex-1 bg-transparent border-none text-xs min-h-[38px] resize-none" value={diagnosis.repuestos.otros?.detail || ''} onChange={(e) => updateDiagnosis('repuestos', 'otros', { requested: true, detail: e.target.value })} />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* 6. CALIDAD */}
                        <TabsContent value="calidad" className="mt-0 focus-visible:outline-none animate-in fade-in-50">
                            {equipmentType === 'soldadora' ? (
                                <div className="space-y-6">
                                    <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-primary" /> Certificación de Salida</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="md:col-span-2 space-y-6 flex flex-col">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                                <div className="space-y-3">
                                                    <CheckItem label="LIMPIEZA GENERAL" fieldId="limpieza" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                    <CheckItem label="ARMADO" fieldId="armado" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                    <CheckItem label="PINTURA" fieldId="pintura" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                </div>
                                                <div className="space-y-3">
                                                    <CheckItem label="CONTROL Y PRUEBA" fieldId="control" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                    <CheckItem label="PRUEBA VACÍO" fieldId="vacio" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                    <CheckItem label="PRUEBA CARGA" fieldId="carga" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                                </div>
                                            </div>
                                            <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2 h-28 shadow-inner mt-4">
                                                <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Notas / Observaciones Adicionales</Label>
                                                <Textarea className="bg-background border-2 rounded-xl text-sm h-full" value={diagnosis.calidad.notas} onChange={(e) => updateDiagnosis('calidad', 'notas', e.target.value)} />
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} values={diagnosis.calidad.mediciones.aislacion_fases} onDataChange={(f,v) => updateMedicion('calidad', 'aislacion_fases', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.calidad.mediciones.aislacion_fases.unidad} onUnitChange={(u) => updateMedicion('calidad', 'aislacion_fases', 'unidad', u)} />
                                            <MeasurementGrid title="Aislación a masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} values={diagnosis.calidad.mediciones.aislacion_masa} onDataChange={(f,v) => updateMedicion('calidad', 'aislacion_masa', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.calidad.mediciones.aislacion_masa.unidad} onUnitChange={(u) => updateMedicion('calidad', 'aislacion_masa', 'unidad', u)} />
                                            <MeasurementGrid title="Consumo Final" labels={['L1', 'L2', 'L3']} values={diagnosis.calidad.mediciones.consumo} onDataChange={(f,v) => updateMedicion('calidad', 'consumo', f, v)} defaultUnit="A" />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid lg:grid-cols-12 gap-8">
                                    <div className="lg:col-span-4 space-y-6">
                                        <div className="space-y-3">
                                            <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-primary" /> Procesos Finales</h3>
                                            <CheckItem label="Limpieza y Armado" fieldId="limpieza_armado" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                            <CheckItem label="LAVADO Y SECADO AL HORNO" fieldId="lavado_secado" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                            <CheckItem label="SELLADO TAPAS/SALIDA CABLES" fieldId="sellado_tapas" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                            <CheckItem label="ARENADO" fieldId="arenado" data={diagnosis.calidad.checklist} onDataChange={(f,v) => updateChecklist('calidad', f, v)} />
                                            <div className="p-4 border rounded-xl space-y-3 bg-muted/50 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold uppercase tracking-tight">Pintura</span>
                                                    <Checkbox className="h-8 w-8 rounded-lg" checked={diagnosis.calidad.pintura.enabled} onCheckedChange={(v) => updateDiagnosis('calidad', 'pintura', { ...diagnosis.calidad.pintura, enabled: !!v })} />
                                                </div>
                                                {diagnosis.calidad.pintura.enabled && (
                                                    <div className="animate-in slide-in-from-top-2 duration-200">
                                                        <Label className="text-[10px] font-black uppercase text-muted-foreground mb-1.5 block px-1">Tipo de Pintura</Label>
                                                        <Select value={diagnosis.calidad.pintura.tipo} onValueChange={(v) => updateDiagnosis('calidad', 'pintura', { ...diagnosis.calidad.pintura, tipo: v })}>
                                                            <SelectTrigger className="h-10 bg-background border-2 font-bold"><SelectValue /></SelectTrigger>
                                                            <SelectContent><SelectItem value="sintetica">Sintética</SelectItem><SelectItem value="epoxi">Epoxi</SelectItem></SelectContent>
                                                        </Select>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="lg:col-span-8 space-y-6">
                                        <h3 className="text-lg font-black uppercase tracking-tight mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Ensayos de Salida</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <MeasurementGrid title="Aislación entre fases" labels={['U/V', 'U/W', 'V/W']} values={diagnosis.calidad.mediciones.aislacion_fases} onDataChange={(f,v) => updateMedicion('calidad', 'aislacion_fases', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.calidad.mediciones.aislacion_fases.unidad} onUnitChange={(u) => updateMedicion('calidad', 'aislacion_fases', 'unidad', u)} />
                                            <MeasurementGrid title="Aislación a Masa" labels={['U/Masa', 'V/Masa', 'W/Masa']} values={diagnosis.calidad.mediciones.aislacion_masa} onDataChange={(f,v) => updateMedicion('calidad', 'aislacion_masa', f, v)} units={['GΩ', 'MΩ']} unitValue={diagnosis.calidad.mediciones.aislacion_masa.unidad} onUnitChange={(u) => updateMedicion('calidad', 'aislacion_masa', 'unidad', u)} />
                                            {equipmentType === 'generador' ? (
                                                <MeasurementGrid title="Genera (Tensión Final)" labels={['L1', 'L2', 'L3']} values={diagnosis.calidad.mediciones.genera || {}} onDataChange={(f,v) => updateMedicion('calidad', 'genera', f, v)} defaultUnit="V" />
                                            ) : (
                                                <>
                                                    <MeasurementGrid title="Consumo Final" labels={['L1', 'L2', 'L3']} values={diagnosis.calidad.mediciones.consumo} onDataChange={(f,v) => updateMedicion('calidad', 'consumo', f, v)} defaultUnit="A" />
                                                    <MeasurementGrid title="Resistencia Óhmica" labels={['U-X', 'V-Y', 'W-Z']} values={diagnosis.calidad.mediciones.resistencia} onDataChange={(f,v) => updateMedicion('calidad', 'resistencia', f, v)} units={['Ω', 'mΩ', 'kΩ']} unitValue={diagnosis.calidad.mediciones.resistencia.unidad} onUnitChange={(u) => updateMedicion('calidad', 'resistencia', 'unidad', u)} />
                                                </>
                                            )}
                                        </div>
                                        <div className="p-4 border-2 border-primary/5 rounded-2xl bg-muted/5 space-y-2 shadow-inner">
                                            <Label className="font-black uppercase text-[10px] text-muted-foreground px-1">Nota / Observación Adicional</Label>
                                            <Textarea className="bg-background border-2 rounded-xl h-24 text-sm" value={diagnosis.calidad.notas} onChange={(e) => updateDiagnosis('calidad', 'notas', e.target.value)} />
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
                            <Button 
                                variant="outline" 
                                className="rounded-2xl h-14 px-8 border-2 font-black text-primary hover:bg-primary/5"
                                onClick={handleSave}
                                disabled={isSaving}
                            >
                                {isSaving ? <Loader2 className="h-6 w-6 animate-spin mr-2" /> : <Save className="mr-2 h-6 w-6" />}
                                GUARDAR AVANCE
                            </Button>

                            {activeTab === 'calidad' && !selectedOt.montoCotizado && (
                                <Button 
                                    className="rounded-2xl h-14 px-8 bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-lg"
                                    onClick={() => setIsConfirmQuotationOpen(true)}
                                    disabled={isPublishing}
                                >
                                    {isPublishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin mr-2" /> : <Send className="mr-2 h-4 w-4" />}
                                    ENVIAR A COTIZACIÓN
                                </Button>
                            )}
                            
                            {activeTab !== 'calidad' && (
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

            {/* Diálogo de Confirmación para Cotización */}
            <AlertDialog open={isConfirmQuotationOpen} onOpenChange={setIsConfirmQuotationOpen}>
                <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black uppercase tracking-tight">¿Confirmar diagnóstico?</AlertDialogTitle>
                        <AlertDialogDescription className="text-base font-medium">
                            Esta acción enviará la OT {selectedOt.id} a la bandeja de precios de la oficina. 
                            Asegúrese de haber cargado todas las mediciones y fotos necesarias.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-3">
                        <AlertDialogCancel className="rounded-xl h-12 font-bold">CANCELAR</AlertDialogCancel>
                        <AlertDialogAction 
                            className="rounded-xl h-12 bg-emerald-600 hover:bg-emerald-700 font-bold"
                            onClick={handlePublishToQuotation}
                        >
                            SÍ, ENVIAR A COTIZAR
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Visor de Imágenes Pantalla Completa */}
            <Dialog open={previewIndex !== null} onOpenChange={(open) => !open && setPreviewIndex(null)}>
                <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 border-none bg-black/90 shadow-none flex items-center justify-center">
                    <div className="relative w-full h-full flex items-center justify-center">
                        {previewIndex !== null && (
                            <>
                                <Image 
                                    src={activePhotos[previewIndex]} 
                                    alt="Preview" 
                                    width={1920} 
                                    height={1080} 
                                    className="max-w-full max-h-[90vh] object-contain" 
                                />
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="absolute top-4 right-4 text-white hover:bg-white/20 h-12 w-12"
                                    onClick={() => setPreviewIndex(null)}
                                >
                                    <X className="h-8 w-8" />
                                </Button>
                                
                                {activePhotos.length > 1 && (
                                    <>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-16 w-16"
                                            onClick={() => navigatePreview(-1)}
                                        >
                                            <ChevronLeft className="h-12 w-12" />
                                        </Button>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-16 w-16"
                                            onClick={() => navigatePreview(1)}
                                        >
                                            <ChevronRight className="h-12 w-12" />
                                        </Button>
                                    </>
                                )}
                                
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm font-mono">
                                    {previewIndex + 1} / {activePhotos.length}
                                </div>
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Status Bar */}
            <div className="max-w-6xl mx-auto flex items-center justify-center gap-4 py-6 opacity-60">
                <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                <p className="text-xs font-black uppercase tracking-[0.2em]">
                    Consola Técnica Activa • OT {selectedOt.id} 
                    {taskId ? ` • Tarea Contextual: ${taskId}` : ' • Modo Consulta'}
                </p>
            </div>
        </div>
    );
}

export default function BenchTerminalPage() {
    return (
        <Suspense fallback={
            <div className="flex h-screen w-full items-center justify-center bg-muted/30">
                <div className="text-center space-y-4">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                    <p className="font-bold uppercase tracking-widest text-muted-foreground">Cargando datos técnicos...</p>
                </div>
            </div>
        }>
            <BenchTerminalContent />
        </Suspense>
    );
}
