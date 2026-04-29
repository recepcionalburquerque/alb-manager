// src/app/dashboard/reports/technical-reports/page.tsx
'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Loader2, Image as ImageIcon, Wrench, FilePlus2, CheckSquare, Zap, Edit, Settings, UploadCloud, Newspaper, Save, Trash2, X, ArrowDownToLine, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { mecanizadoSubTasks as allMecanizadoSubTasks } from '@/lib/constants';
import Image from 'next/image';
import { getOtForReport, guardarDatosInforme, uploadImageToOtTask, uploadImageForReportAnnex, deleteImageFromReportAnnex } from '@/lib/firestore';
import { availableTasks } from '@/lib/constants';
import type { OtForReport, TaskWithImages, DatosInformeTecnico, RepuestoInforme, EnsayoData, ImagenInforme, RegistroBanco, EquipoDataInforme } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useDropzone } from 'react-dropzone';
import { createImageThumbnail } from '@/lib/utils';
import { useTabSession } from '@/hooks/use-tab-session';
import { ImageCropperModal } from '@/components/image-cropper-modal';
import { uploadReportThumbnail, deleteReportThumbnail, updateOtPublicToken } from '@/lib/firestore';
import { TechnicalCardPreviewModal } from '@/components/technical-card-preview-modal';

const initialEnsayosState: EnsayoData = {
    aislacion: { u: '', v: '', w: '', unidad: 'GΩ' },
    aislacion60: { u: '', v: '', w: '', unidad: 'GΩ' },
    resistencia: { uv: '', vw: '', wu: '', unidad: 'Ω' },
    entreFases: { uv: '', uw: '', vw: '', unidad: 'GΩ' },
    entreFases60: { uv: '', uw: '', vw: '', unidad: 'GΩ' },
    termica: '',
    vacio: {
        tension: { u: '', v: '', w: '' },
        corriente: { u: '', v: '', w: '' },
    }
};

const UploadDialog = ({ onUpload, otId, tasksData, userId }: {
    onUpload: () => void;
    otId: string;
    tasksData: TaskWithImages[];
    userId: string;
}) => {
    const [uploadType, setUploadType] = useState<'desarmado_presupuesto' | 'armado_ensayos' | null>(null);
    const [fileToUpload, setFileToUpload] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const onDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFileToUpload(acceptedFiles[0]);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxFiles: 1, accept: { 'image/*': ['.jpeg', '.png', '.jpg'] } });

    const handleUpload = async () => {
        if (!fileToUpload || !uploadType || !userId) {
            toast({ title: "Datos incompletos", description: "Seleccione un tipo, un archivo y asegúrese de estar logueado.", variant: "destructive" });
            return;
        }

        const targetTask = tasksData.find(t => t.details.task === uploadType);
        if (!targetTask) {
            toast({ title: "Error", description: `No se encontró una tarea de '${uploadType === 'desarmado_presupuesto' ? 'Desarmado' : 'Armado'}' en esta OT para asociar la imagen.`, variant: "destructive" });
            return;
        }

        setIsLoading(true);
        try {
            await uploadImageToOtTask(
                otId,
                userId,
                targetTask.uniqueId,
                fileToUpload,
                (progress) => console.log(`Upload Progress: ${progress}%`)
            );
            toast({ title: "Imagen Subida", description: "La imagen se ha añadido al registro de la tarea." });
            onUpload(); // This will close the dialog and refresh the parent component
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Error desconocido.";
            toast({ title: "Error al Subir", description: errorMessage, variant: "destructive" });
        } finally {
            setIsLoading(false);
            setFileToUpload(null);
            setUploadType(null);
        }
    };

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Subir Imagen Adicional</DialogTitle>
                <DialogDescription>
                    Seleccione a qué etapa pertenece la imagen y súbala.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <Button variant={uploadType === 'desarmado_presupuesto' ? 'default' : 'outline'} onClick={() => setUploadType('desarmado_presupuesto')}>Antes (Desarmado)</Button>
                    <Button variant={uploadType === 'armado_ensayos' ? 'default' : 'outline'} onClick={() => setUploadType('armado_ensayos')}>Después (Armado)</Button>
                </div>
                <div {...getRootProps()} className={`p-10 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-input hover:border-primary/50'}`}>
                    <input {...getInputProps()} />
                    <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
                    {fileToUpload ? (
                        <p className="mt-2 text-sm text-primary">{fileToUpload.name}</p>
                    ) : isDragActive ? (
                        <p className="mt-2 text-primary">Suelta el archivo aquí...</p>
                    ) : (
                        <p className="mt-2 text-muted-foreground">Arrastra una imagen o haz clic para seleccionar</p>
                    )}
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => { onUpload(); setFileToUpload(null); setUploadType(null); }}>Cancelar</Button>
                <Button onClick={handleUpload} disabled={!fileToUpload || !uploadType || isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Confirmar y Subir
                </Button>
            </DialogFooter>
        </DialogContent>
    )
}

const AnexoUploader = ({ title, category, otId, imageUrls = [], onUpdate }: {
    title: string;
    category: string;
    otId: string;
    imageUrls: string[];
    onUpdate: () => void;
}) => {
    const [isUploading, setIsUploading] = useState(false);
    const { toast } = useToast();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        setIsUploading(true);
        try {
            for (const file of acceptedFiles) {
                await uploadImageForReportAnnex(otId, category, file);
            }
            toast({ title: 'Éxito', description: `${acceptedFiles.length} imagen(es) subida(s) para ${title}.` });
            onUpdate();
        } catch (error) {
            toast({ title: 'Error de Subida', description: `No se pudieron subir las imágenes para ${title}.`, variant: 'destructive' });
        } finally {
            setIsUploading(false);
        }
    }, [otId, category, title, onUpdate, toast]);

    const { getRootProps, getInputProps, open } = useDropzone({ onDrop, accept: { 'image/*': ['.jpeg', '.png', '.jpg'] }, noClick: true, noKeyboard: true });

    const handleRemove = async (url: string) => {
        setIsUploading(true); // Reuse loading state for deletion
        try {
            await deleteImageFromReportAnnex(otId, category, url);
            toast({ title: 'Imagen Eliminada', description: 'La imagen del anexo fue eliminada.' });
            onUpdate();
        } catch (error) {
            toast({ title: 'Error al Eliminar', description: 'No se pudo eliminar la imagen.', variant: 'destructive' });
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div {...getRootProps()} className="p-4 border rounded-lg space-y-3">
            <h4 className="font-semibold">{title}</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {imageUrls.map((url) => (
                    <div key={url} className="relative group aspect-video">
                        <Image src={url} alt={`Anexo ${title}`} fill className="rounded-md object-cover" />
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Trash2 className="h-3 w-3" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>¿Eliminar Imagen?</AlertDialogTitle>
                                    <AlertDialogDescription>Esta acción no se puede deshacer y la imagen se eliminará permanentemente.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleRemove(url)}>Eliminar</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                ))}
                <div className="aspect-video flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer" onClick={open}>
                    <input {...getInputProps()} />
                    {isUploading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : <UploadCloud className="h-6 w-6 text-muted-foreground" />}
                    <span className="text-xs text-muted-foreground text-center">Añadir Foto</span>
                </div>
            </div>
        </div>
    );
};


const EnsayosSection = ({
    title,
    data,
    onChange,
    icon: Icon
}: {
    title: string,
    data: EnsayoData,
    onChange: (category: any, field: string, value: string) => void,
    icon: any
}) => {
    return (
        <div className="space-y-4">
            <h3 className="text-base font-semibold flex items-center gap-2">
                <Icon className="h-5 w-5" /> {title}
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
                <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                    <h4 className="font-medium text-center">Aislación a Masa</h4>
                    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                        <Label className="flex items-center">Aislación</Label>
                        <Input type="text" placeholder="U" value={data.aislacion.u} onChange={(e) => onChange('aislacion', 'u', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="V" value={data.aislacion.v} onChange={(e) => onChange('aislacion', 'v', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="W" value={data.aislacion.w} onChange={(e) => onChange('aislacion', 'w', e.target.value)} className="text-center h-8" />

                        <Label className="flex items-center">Aislación 60s</Label>
                        <Input type="text" placeholder="U" value={data.aislacion60.u} onChange={(e) => onChange('aislacion60', 'u', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="V" value={data.aislacion60.v} onChange={(e) => onChange('aislacion60', 'v', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="W" value={data.aislacion60.w} onChange={(e) => onChange('aislacion60', 'w', e.target.value)} className="text-center h-8" />
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                        <Label>Unidad Aislación</Label>
                        <Select value={data.aislacion.unidad} onValueChange={(v) => { onChange('aislacion', 'unidad', v); onChange('aislacion60', 'unidad', v); onChange('entreFases', 'unidad', v); onChange('entreFases60', 'unidad', v); }}>
                            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="MΩ">MΩ</SelectItem>
                                <SelectItem value="GΩ">GΩ</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Separator />
                    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                        <Label className="flex items-center">Resistencia</Label>
                        <Input type="text" placeholder="U-V" value={data.resistencia.uv} onChange={(e) => onChange('resistencia', 'uv', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="V-W" value={data.resistencia.vw} onChange={(e) => onChange('resistencia', 'vw', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="W-U" value={data.resistencia.wu} onChange={(e) => onChange('resistencia', 'wu', e.target.value)} className="text-center h-8" />
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                        <Label>Unidad Resistencia</Label>
                        <Select value={data.resistencia.unidad} onValueChange={(v) => onChange('resistencia', 'unidad', v)}>
                            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="mΩ">mΩ</SelectItem>
                                <SelectItem value="Ω">Ω</SelectItem>
                                <SelectItem value="kΩ">kΩ</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                    <h4 className="font-medium text-center">Aislación entre Fases</h4>
                    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                        <Label className="flex items-center">Aislación</Label>
                        <Input type="text" placeholder="U-V" value={data.entreFases.uv} onChange={(e) => onChange('entreFases', 'uv', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="U-W" value={data.entreFases.uw} onChange={(e) => onChange('entreFases', 'uw', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="V-W" value={data.entreFases.vw} onChange={(e) => onChange('entreFases', 'vw', e.target.value)} className="text-center h-8" />

                        <Label className="flex items-center">Aislación 60s</Label>
                        <Input type="text" placeholder="U-V" value={data.entreFases60.uv} onChange={(e) => onChange('entreFases60', 'uv', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="U-W" value={data.entreFases60.uw} onChange={(e) => onChange('entreFases60', 'uw', e.target.value)} className="text-center h-8" />
                        <Input type="text" placeholder="V-W" value={data.entreFases60.vw} onChange={(e) => onChange('entreFases60', 'vw', e.target.value)} className="text-center h-8" />
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                        <Label>Unidad Aislación</Label>
                        <Select value={data.entreFases.unidad} onValueChange={(v) => { onChange('entreFases', 'unidad', v); onChange('entreFases60', 'unidad', v); }}>
                            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="MΩ">MΩ</SelectItem>
                                <SelectItem value="GΩ">GΩ</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Separator />
                    <div className="grid gap-2 text-sm pt-2">
                        <Label htmlFor="proteccion-termica">Protección Térmica</Label>
                        <Input id="proteccion-termica" placeholder="Ej: OK, 150°C" className="h-8" value={data.termica} onChange={(e) => onChange('termica', 'value', e.target.value)} />
                    </div>
                </div>
            </div>
            <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                <h4 className="font-medium text-center">Ensayos en Vacío</h4>
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                    <Label className="flex items-center">Tensión de fase (V)</Label>
                    <Input type="text" placeholder="U" value={data.vacio.tension.u} onChange={(e) => onChange('vacio', 'tension.u', e.target.value)} className="text-center h-8" />
                    <Input type="text" placeholder="V" value={data.vacio.tension.v} onChange={(e) => onChange('vacio', 'tension.v', e.target.value)} className="text-center h-8" />
                    <Input type="text" placeholder="W" value={data.vacio.tension.w} onChange={(e) => onChange('vacio', 'tension.w', e.target.value)} className="text-center h-8" />

                    <Label className="flex items-center">Corriente de fase (A)</Label>
                    <Input type="text" placeholder="U" value={data.vacio.corriente.u} onChange={(e) => onChange('vacio', 'corriente.u', e.target.value)} className="text-center h-8" />
                    <Input type="text" placeholder="V" value={data.vacio.corriente.v} onChange={(e) => onChange('vacio', 'corriente.v', e.target.value)} className="text-center h-8" />
                    <Input type="text" placeholder="W" value={data.vacio.corriente.w} onChange={(e) => onChange('vacio', 'corriente.w', e.target.value)} className="text-center h-8" />
                </div>
            </div>
        </div>
    );
};


export default function TechnicalReportsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [foundOt, setFoundOt] = useState<OtForReport | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);
    const { toast } = useToast();
    const { user } = useTabSession();

    // State for the entire report form data
    const [descripcionTrabajo, setDescripcionTrabajo] = useState('');
    const [ensayosData, setEnsayosData] = useState<EnsayoData>(initialEnsayosState);
    const [includeTasks, setIncludeTasks] = useState(true);
    const [includeParts, setIncludeParts] = useState(true);
    const [includeImages, setIncludeImages] = useState(true);
    const [includeTests, setIncludeTests] = useState(true);
    const [includeEntryTests, setIncludeEntryTests] = useState(false);
    const [isTaskEditorOpen, setIsTaskEditorOpen] = useState(false);
    const [isPartsEditorOpen, setIsPartsEditorOpen] = useState(false);
    const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
    const [reportTasks, setReportTasks] = useState<string[]>([]);
    const [reportSubTasks, setReportSubTasks] = useState<string[]>([]);
    const [tempSelectedTasks, setTempSelectedTasks] = useState<string[]>([]);
    const [tempSelectedSubTasks, setTempSelectedSubTasks] = useState<string[]>([]);
    const [reportParts, setReportParts] = useState<RepuestoInforme[]>([]);
    const [tempSelectedParts, setTempSelectedParts] = useState<RepuestoInforme[]>([]);
    const [selectedImages, setSelectedImages] = useState<ImagenInforme[]>([]);
    const [ensayosEntradaData, setEnsayosEntradaData] = useState<EnsayoData>(initialEnsayosState);
    const [isSaving, setIsSaving] = useState(false);
    const [equipoData, setEquipoData] = useState<EquipoDataInforme>({
        cliente: '',
        codInterno: '',
        equipo: '',
        modelo: '',
        potenciaRpm: '',
        tension: '',
        frecuencia: ''
    });
    const [isEquipoEditorOpen, setIsEquipoEditorOpen] = useState(false);
    const [isCardModalOpen, setIsCardModalOpen] = useState(false);

    // Estados para el Cropper
    const [isCropperOpen, setIsCropperOpen] = useState(false);
    const [currentImageToCrop, setCurrentImageToCrop] = useState<{ src: string, type: 'antes' | 'despues' | 'recepcion', originalIndex?: number } | null>(null);

    // Función para mapear datos del Terminal de Banco al Informe
    const syncEnsayosFromRegistroBanco = useCallback((rb: RegistroBanco, type: 'calidad' | 'inspeccion' = 'calidad'): EnsayoData => {
        const mediciones = type === 'calidad' ? rb.calidad?.mediciones : rb.inspeccion?.mediciones;
        if (!mediciones) return initialEnsayosState;

        return {
            aislacion: {
                u: mediciones.aislacion_masa?.umasa || '',
                v: mediciones.aislacion_masa?.vmasa || '',
                w: mediciones.aislacion_masa?.wmasa || '',
                unidad: mediciones.aislacion_masa?.unidad || 'GΩ'
            },
            aislacion60: initialEnsayosState.aislacion60,
            resistencia: {
                uv: mediciones.resistencia?.uv || '',
                vw: mediciones.resistencia?.vw || '',
                wu: mediciones.resistencia?.uw || '',
                unidad: mediciones.resistencia?.unidad || 'Ω'
            },
            entreFases: {
                uv: mediciones.aislacion_fases?.uv || '',
                uw: mediciones.aislacion_fases?.uw || '',
                vw: mediciones.aislacion_fases?.vw || '',
                unidad: mediciones.aislacion_fases?.unidad || 'GΩ'
            },
            entreFases60: initialEnsayosState.entreFases60,
            termica: type === 'calidad' ? (rb.bobinado?.proteccion?.klixon || rb.bobinado?.proteccion?.ptc || '') : '',
            vacio: {
                tension: initialEnsayosState.vacio.tension,
                corriente: {
                    u: mediciones.consumo?.l1 || '',
                    v: mediciones.consumo?.l2 || '',
                    w: mediciones.consumo?.l3 || ''
                }
            }
        };
    }, []);


    const handleSearch = useCallback(async () => {
        if (!searchQuery) return;
        setIsLoading(true);
        setFoundOt(null);
        setSearchError(null);
        // Reset all form states
        setDescripcionTrabajo('');
        setEnsayosData(initialEnsayosState);
        setEnsayosEntradaData(initialEnsayosState);
        setIncludeEntryTests(false);
        setReportTasks([]);
        setReportSubTasks([]);
        setReportParts([]);
        setSelectedImages([]);
        setEquipoData({
            cliente: '',
            codInterno: '',
            equipo: '',
            modelo: '',
            potenciaRpm: '',
            tension: '',
            frecuencia: ''
        });

        try {
            const otData = await getOtForReport(searchQuery);
            if (otData) {
                setFoundOt(otData);
                // Pre-populate form with existing data if available
                if (otData.informe) {
                    setDescripcionTrabajo(otData.informe.descripcionTrabajo || '');

                    // Sincronización automática: Si hay informe guardado, pero hay datos nuevos en RegistroBanco, actualizamos
                    const mergeEnsayos = (saved: Partial<EnsayoData> | undefined, bench: EnsayoData) => {
                        const merged: EnsayoData = JSON.parse(JSON.stringify(bench));
                        if (saved) {
                            (Object.keys(saved) as Array<keyof EnsayoData>).forEach(cat => {
                                const savedCat = saved[cat];
                                if (typeof savedCat === 'object' && savedCat !== null) {
                                    Object.keys(savedCat).forEach(field => {
                                        const val = (savedCat as any)[field];
                                        if (val) (merged[cat] as any)[field] = val;
                                    });
                                } else if (savedCat) {
                                    (merged as any)[cat] = savedCat;
                                }
                            });
                        }
                        return merged;
                    };

                    const benchEnsayos = otData.registroBanco ? syncEnsayosFromRegistroBanco(otData.registroBanco, 'calidad') : initialEnsayosState;
                    const mergedEnsayos = mergeEnsayos(otData.informe.ensayos, benchEnsayos);
                    setEnsayosData(mergedEnsayos);

                    const benchEnsayosEntrada = otData.registroBanco ? syncEnsayosFromRegistroBanco(otData.registroBanco, 'inspeccion') : initialEnsayosState;
                    const mergedEnsayosEntrada = mergeEnsayos(otData.informe.ensayosEntrada, benchEnsayosEntrada);
                    setEnsayosEntradaData(mergedEnsayosEntrada);

                    // Determinar si incluir ensayos de entrada por defecto
                    const hasEntryData = Object.values(mergedEnsayosEntrada.aislacion).some(v => v !== '' && v !== 'GΩ' && v !== 'MΩ') ||
                        Object.values(mergedEnsayosEntrada.resistencia).some(v => v !== '' && v !== 'Ω' && v !== 'mΩ' && v !== 'kΩ');
                    setIncludeEntryTests(otData.informe.ensayosEntrada ? true : hasEntryData);
                    setReportTasks(otData.informe.tareasSeleccionadas || otData.tasksData.map(t => t.details.task));
                    setReportSubTasks(otData.informe.subTareasMecanizadoSeleccionadas || otData.mecanizadoSubTasks || []);
                    setReportParts(otData.informe.repuestosSeleccionados || (otData.voucherData?.items.map(item => ({ id: item.id, label: item.solicitado_label, estado: item.entregado_value || 'OK' })) || []));
                    setSelectedImages(otData.informe.imagenesSeleccionadas || []);
                    
                    setEquipoData(otData.informe.equipoData || {
                        cliente: otData.cliente || '',
                        codInterno: otData.codCliente || '',
                        equipo: `${otData.type || ''} ${otData.marca || ''}`.trim(),
                        modelo: otData.modelo || '',
                        potenciaRpm: `${otData.power || ''} / ${otData.rpm || ''}`.trim(),
                        tension: otData.tension || '',
                        frecuencia: otData.hz || ''
                    });
                    
                    toast({ title: "Datos de informe cargados", description: "Se ha sincronizado la información guardada con los datos del Terminal de Banco." });
                } else {
                    // Default selections if no saved report
                    const initialTasks = otData.tasksData.map(t => t.details.task);
                    const initialSubTasks = otData.mecanizadoSubTasks || [];
                    const initialParts = otData.voucherData?.items.map(item => ({ id: item.id, label: item.solicitado_label, estado: item.entregado_value || 'OK' })) || [];
                    setReportTasks(initialTasks);
                    setReportSubTasks(initialSubTasks);
                    setReportParts(initialParts);

                    // Sincronización automática inicial desde el banco si no hay informe previo
                    if (otData.registroBanco) {
                        setEnsayosData(syncEnsayosFromRegistroBanco(otData.registroBanco, 'calidad'));
                        const entData = syncEnsayosFromRegistroBanco(otData.registroBanco, 'inspeccion');
                        setEnsayosEntradaData(entData);

                        const hasEntryData = Object.values(entData.aislacion).some(v => v !== '' && v !== 'GΩ' && v !== 'MΩ') ||
                            Object.values(entData.resistencia).some(v => v !== '' && v !== 'Ω' && v !== 'mΩ' && v !== 'kΩ');
                        setIncludeEntryTests(hasEntryData);
                    }
                    
                    setEquipoData({
                        cliente: otData.cliente || '',
                        codInterno: otData.codCliente || '',
                        equipo: `${otData.type || ''} ${otData.marca || ''}`.trim(),
                        modelo: otData.modelo || '',
                        potenciaRpm: `${otData.power || ''} / ${otData.rpm || ''}`.trim(),
                        tension: otData.tension || '',
                        frecuencia: otData.hz || ''
                    });
                }
            } else {
                setSearchError(`No se encontró la OT "${searchQuery}" o no está en un estado válido ('En Proceso' o 'Finalizado').`);
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            setSearchError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [searchQuery, toast]);

    const { images, completedTasks } = useMemo(() => {
        if (!foundOt) return { images: { antes: [], despues: [] }, completedTasks: [] };

        const antesTaskName = availableTasks.find(t => t.id === 'desarmado_presupuesto')?.label;
        const despuesTaskName = availableTasks.find(t => t.id === 'armado_ensayos')?.label;

        const antes = foundOt.tasksData
            .filter(t => t.taskName === antesTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);

        const despues = foundOt.tasksData
            .filter(t => t.taskName === despuesTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);

        const tasks = foundOt.tasksData.filter(t => t.status === 'Finalizada').map(t => ({ ...t, taskName: availableTasks.find(at => at.id === t.details.task)?.label || 'Tarea Desconocida' }));
        tasks.sort((a, b) => {
            const indexA = availableTasks.findIndex(at => at.id === a.details.task);
            const indexB = availableTasks.findIndex(at => at.id === b.details.task);
            return indexA - indexB;
        });

        return { images: { antes, despues }, completedTasks: tasks };
    }, [foundOt]);

    const tasksToDisplay = useMemo(() => {
        if (!completedTasks || !reportTasks) return [];
        return availableTasks
            .filter(t => reportTasks.includes(t.id))
            .map(t => ({ ...t, taskData: completedTasks.find(ct => ct.details.task === t.id) }))
            .filter(t => t.taskData);
    }, [completedTasks, reportTasks]);

    const middleIndex = Math.ceil(tasksToDisplay.length / 2);
    const firstColumnTasks = tasksToDisplay.slice(0, middleIndex);
    const secondColumnTasks = tasksToDisplay.slice(middleIndex);

    const handleTaskSelectionChange = (taskId: string, isChecked: boolean) => {
        setTempSelectedTasks(prev =>
            isChecked ? [...prev, taskId] : prev.filter(id => id !== taskId)
        );
    };

    const handleSubTaskSelectionChange = (subTaskId: string, isChecked: boolean) => {
        setTempSelectedSubTasks(prev =>
            isChecked ? [...prev, subTaskId] : prev.filter(id => id !== subTaskId)
        );
    };

    const saveTaskChanges = () => {
        setReportTasks(tempSelectedTasks);
        setReportSubTasks(tempSelectedSubTasks);
        setIsTaskEditorOpen(false);
    };

    const openTaskEditor = () => {
        setTempSelectedTasks(reportTasks);
        setTempSelectedSubTasks(reportSubTasks);
        setIsTaskEditorOpen(true);
    };

    const openPartsEditor = () => {
        setTempSelectedParts(JSON.parse(JSON.stringify(reportParts))); // Deep copy
        setIsPartsEditorOpen(true);
    };

    const savePartChanges = () => {
        setReportParts(tempSelectedParts);
        setIsPartsEditorOpen(false);
    };

    const handlePartChange = (id: string, field: 'estado' | 'label', value: string) => {
        setTempSelectedParts(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
    };

    const handlePartSelectionChange = (id: string, isChecked: boolean) => {
        const allPartsFromVoucher = foundOt?.voucherData?.items.map(item => ({ id: item.id, label: item.solicitado_label, estado: item.entregado_value || 'OK' })) || [];
        if (isChecked) {
            const partToAdd = allPartsFromVoucher.find(p => p.id === id);
            if (partToAdd) {
                setTempSelectedParts(prev => [...prev, partToAdd]);
            }
        } else {
            setTempSelectedParts(prev => prev.filter(p => p.id !== id));
        }
    };

    const isMecanizadoSelectedInReport = reportTasks.includes('mecanizado_torneria');

    const handleImageSelect = (src: string, type: 'antes' | 'despues' | 'recepcion') => {
        const existingIndex = selectedImages.findIndex(img => img.src === src);

        if (existingIndex > -1) {
            // Si la deseleccionamos, borramos su miniatura si existe
            const imgToRemove = selectedImages[existingIndex];
            if (imgToRemove.croppedSrc) {
                deleteReportThumbnail(imgToRemove.croppedSrc);
            }
            setSelectedImages(prev => prev.filter(img => img.src !== src));
        } else {
            if (selectedImages.length < 10) {
                // Al seleccionar una nueva, abrimos el cropper automáticamente
                setCurrentImageToCrop({ src, type });
                setIsCropperOpen(true);
            } else {
                toast({ title: "Límite alcanzado", description: "Solo puede seleccionar hasta 10 imágenes para el informe.", variant: "destructive" });
            }
        }
    };

    const handleOpenCropperForExisting = (img: ImagenInforme, index: number) => {
        setCurrentImageToCrop({ src: img.src, type: img.type, originalIndex: index });
        setIsCropperOpen(true);
    };

    const handleCropComplete = async (croppedBlob: Blob) => {
        if (!currentImageToCrop || !foundOt) return;

        try {
            const originalName = currentImageToCrop.src.split('/').pop() || 'image.jpg';

            // Si ya tenía una miniatura, intentamos borrarla antes de subir la nueva
            if (currentImageToCrop.originalIndex !== undefined) {
                const oldImg = selectedImages[currentImageToCrop.originalIndex];
                if (oldImg.croppedSrc) {
                    await deleteReportThumbnail(oldImg.croppedSrc);
                }
            }

            const croppedUrl = await uploadReportThumbnail(foundOt.id, croppedBlob, originalName);

            if (currentImageToCrop.originalIndex !== undefined) {
                // Actualizar una existente
                setSelectedImages(prev => prev.map((img, i) =>
                    i === currentImageToCrop.originalIndex
                        ? { ...img, croppedSrc: croppedUrl }
                        : img
                ));
                toast({ title: "Recorte actualizado", description: "La imagen ha sido re-encuadrada correctamente." });
            } else {
                // Añadir una nueva
                setSelectedImages(prev => [...prev, {
                    src: currentImageToCrop.src,
                    type: currentImageToCrop.type,
                    croppedSrc: croppedUrl
                }]);
                toast({ title: "Imagen añadida", description: "La imagen se ha encuadrado y añadido a la selección." });
            }
        } catch (error) {
            console.error("Error saving cropped image:", error);
            toast({ title: "Error", description: "No se pudo guardar el recorte de la imagen.", variant: "destructive" });
        } finally {
            setIsCropperOpen(false);
            setCurrentImageToCrop(null);
        }
    };

    const handleEnsayosChange = (
        category: 'aislacion' | 'aislacion60' | 'resistencia' | 'entreFases' | 'entreFases60' | 'termica' | 'vacio',
        field: string,
        value: string,
        isEntry: boolean = false
    ) => {
        const setter = isEntry ? setEnsayosEntradaData : setEnsayosData;
        setter(prev => {
            const newState = JSON.parse(JSON.stringify(prev)); // Deep copy

            if (category === 'vacio') {
                const [subCategory, phase] = field.split('.') as ['tension' | 'corriente', 'u' | 'v' | 'w'];
                newState.vacio[subCategory][phase] = value;
            } else if (category === 'termica') {
                newState.termica = value;
            } else {
                (newState[category] as any)[field] = value;
            }

            return newState;
        });
    };

    const handleSaveProgress = async () => {
        if (!foundOt) return;
        setIsSaving(true);

        const reportData: DatosInformeTecnico = {
            equipoData,
            descripcionTrabajo,
            ensayos: ensayosData,
            ensayosEntrada: includeEntryTests ? ensayosEntradaData : undefined,
            tareasSeleccionadas: reportTasks,
            subTareasMecanizadoSeleccionadas: reportSubTasks,
            repuestosSeleccionados: reportParts,
            imagenesSeleccionadas: selectedImages,
            imagenesEnsayos: foundOt.informe?.imagenesEnsayos || {},
        };

        try {
            await guardarDatosInforme(foundOt.id, reportData, true); // Sincronizamos con el banco
            toast({ title: "Progreso Guardado", description: "La información se ha guardado y sincronizado con el Terminal de Banco." });
        } catch (error) {
            console.error("Error saving report data:", error);
            toast({ title: "Error", description: "No se pudo guardar el progreso del informe.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleGeneratePdf = async () => {
        if (!foundOt) return;
        setIsSaving(true);

        try {
            const reportData: DatosInformeTecnico = {
                equipoData,
                descripcionTrabajo,
                ensayos: ensayosData,
                ensayosEntrada: includeEntryTests ? ensayosEntradaData : undefined,
                tareasSeleccionadas: reportTasks,
                subTareasMecanizadoSeleccionadas: reportSubTasks,
                repuestosSeleccionados: reportParts,
                imagenesSeleccionadas: selectedImages,
                imagenesEnsayos: foundOt.informe?.imagenesEnsayos || {},
            };

            const fullReportPayload: OtForReport = {
                ...foundOt,
                informe: reportData,
            };

            sessionStorage.setItem('tempReportData', JSON.stringify(fullReportPayload));
            window.open(`/informe-tecnico/${foundOt.id}`, '_blank');

        } catch (error) {
            console.error("Error generating PDF data:", error);
            toast({ title: "Error", description: "Ocurrió un error al preparar los datos para el informe.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleOpenCardModal = () => {
        setIsCardModalOpen(true);
    };

    const handleSaveAndPrintCard = async (cardData: any) => {
        if (!foundOt) return;
        
        setIsSaving(true);
        try {
            let token = foundOt.publicToken;
            if (!token) {
                // Generate a random 8 char token
                token = Math.random().toString(36).substring(2, 10);
                await updateOtPublicToken(foundOt.id, token);
                setFoundOt({...foundOt, publicToken: token});
            }
            
            // Pass the token to the card data so the print view can generate the QR
            cardData.publicToken = token;

            sessionStorage.setItem('tempTechnicalCardData', JSON.stringify(cardData));
            window.open(`/technical-card/${foundOt.id}`, '_blank');
            setIsCardModalOpen(false);
        } catch (error) {
            toast({ title: "Error", description: "Ocurrió un error al preparar los datos para la tarjeta.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen">
            <div className="text-center max-w-4xl mx-auto mb-4">
                <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-3">
                    <Newspaper className="h-8 w-8" />
                    Generador de Informes Técnicos
                </h1>
                <p className="text-muted-foreground mt-2">
                    Busque una OT para comenzar a generar el informe técnico para el cliente.
                </p>
            </div>

            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader>
                    <CardTitle>Buscador de Orden de Trabajo</CardTitle>
                    <CardDescription>
                        Ingrese el número de una OT en estado "Finalizado" o "En Proceso" para generar su informe técnico.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-end gap-4">
                        <div className="grid gap-2 w-full sm:flex-1">
                            <Label htmlFor="ot-search-input">Número de OT</Label>
                            <Input
                                id="ot-search-input"
                                placeholder="Ej: 25-0123"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                            />
                        </div>
                        <div className="w-full sm:w-auto">
                            <Button className="w-full" onClick={handleSearch} disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                Cargar Datos de OT
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {foundOt && (
                <div className="w-full max-w-4xl mx-auto animate-in fade-in-50 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informe para OT: {foundOt.id}</CardTitle>
                            <CardDescription>Cliente: {foundOt.cliente} - Equipo: {foundOt.type} {foundOt.power} {foundOt.rpm}RPM</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-base font-semibold flex items-center gap-2">
                                        <Info className="h-5 w-5 text-primary" /> Datos del Equipo
                                    </h3>
                                    <Dialog open={isEquipoEditorOpen} onOpenChange={setIsEquipoEditorOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm"><Edit className="mr-2 h-4 w-4" /> Editar Rótulo</Button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-2xl">
                                            <DialogHeader>
                                                <DialogTitle>Editar Rótulo de Equipo</DialogTitle>
                                                <DialogDescription>
                                                    Modifique la información que se mostrará en la cabecera del informe. Esto no afecta los datos originales de la OT.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
                                                <div className="space-y-2">
                                                    <Label>Cliente</Label>
                                                    <Input value={equipoData.cliente} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, cliente: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Cod. Interno Cliente</Label>
                                                    <Input value={equipoData.codInterno} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, codInterno: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2 sm:col-span-2">
                                                    <Label>Equipo (Tipo + Marca)</Label>
                                                    <Input value={equipoData.equipo} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, equipo: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Modelo</Label>
                                                    <Input value={equipoData.modelo} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, modelo: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Potencia / RPM</Label>
                                                    <Input value={equipoData.potenciaRpm} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, potenciaRpm: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Tensión</Label>
                                                    <Input value={equipoData.tension} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, tension: e.target.value }))} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Frecuencia</Label>
                                                    <Input value={equipoData.frecuencia} onChange={(e) => setEquipoData((prev: EquipoDataInforme) => ({ ...prev, frecuencia: e.target.value }))} />
                                                </div>
                                            </div>
                                            <DialogFooter>
                                                <Button onClick={() => setIsEquipoEditorOpen(false)}>Cerrar</Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 p-4 border rounded-md bg-muted/30 text-sm">
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Cliente:</span>
                                        <span>{equipoData.cliente}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Cod. Interno:</span>
                                        <span>{equipoData.codInterno || '-'}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Equipo:</span>
                                        <span>{equipoData.equipo}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Modelo:</span>
                                        <span>{equipoData.modelo || '-'}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Potencia / RPM:</span>
                                        <span>{equipoData.potenciaRpm}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Tensión:</span>
                                        <span>{equipoData.tension || '-'}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="font-semibold text-muted-foreground w-32">Frecuencia:</span>
                                        <span>{equipoData.frecuencia || '-'}</span>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <Label htmlFor="descripcion-tareas" className="text-base font-semibold">Descripción del Trabajo Realizado</Label>
                                <p className="text-sm text-muted-foreground">
                                    Detalle aquí las observaciones y conclusiones de cada etapa del proceso de reparación.
                                </p>
                                <Textarea id="descripcion-tareas" rows={8} placeholder="Ej: El equipo ingresa con fallas en el bobinado, se procede al desarmado completo..." value={descripcionTrabajo} onChange={(e) => setDescripcionTrabajo(e.target.value)} />
                            </div>
                            <Separator />
                            <Separator />
                            <div className="space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-base font-semibold flex items-center gap-2">
                                            <ArrowDownToLine className="h-5 w-5 text-blue-500" /> Ensayos de Entrada (Opcional)
                                        </h3>
                                        <div className="flex items-center space-x-2">
                                            <Label htmlFor="include-entry-tests" className="text-sm font-normal">Incluir en el informe</Label>
                                            <Switch
                                                id="include-entry-tests"
                                                checked={includeEntryTests}
                                                onCheckedChange={setIncludeEntryTests}
                                            />
                                        </div>
                                    </div>

                                    {includeEntryTests && (
                                        <div className="animate-in slide-in-from-top-2 duration-300">
                                            <EnsayosSection
                                                title="Valores Iniciales (Ingreso)"
                                                data={ensayosEntradaData}
                                                onChange={(cat, field, val) => handleEnsayosChange(cat, field, val, true)}
                                                icon={ArrowDownToLine}
                                            />
                                        </div>
                                    )}
                                </div>

                                <Separator />

                                <EnsayosSection
                                    title="Ensayos Eléctricos y Mediciones (Salida)"
                                    data={ensayosData}
                                    onChange={(cat, field, val) => handleEnsayosChange(cat, field, val, false)}
                                    icon={Zap}
                                />
                            </div>
                        </CardContent>
                    </Card>


                    {includeTasks && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Tareas Realizadas en la OT</CardTitle>
                                <Dialog open={isTaskEditorOpen} onOpenChange={setIsTaskEditorOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm" onClick={openTaskEditor}><Edit className="mr-2 h-4 w-4" /> Editar</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Seleccionar Tareas para el Informe</DialogTitle>
                                            <DialogDescription>Marque las tareas y sub-tareas que desea incluir en el informe final.</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                                {completedTasks.map(tarea => (
                                                    <div key={tarea.uniqueId} className="flex items-center space-x-2">
                                                        <Checkbox
                                                            id={`task-${tarea.details.task}`}
                                                            checked={tempSelectedTasks.includes(tarea.details.task)}
                                                            onCheckedChange={(checked) => handleTaskSelectionChange(tarea.details.task, !!checked)}
                                                        />
                                                        <Label htmlFor={`task-${tarea.details.task}`} className="font-normal">{tarea.taskName}</Label>
                                                    </div>
                                                ))}
                                            </div>
                                            {tempSelectedTasks.includes('mecanizado_torneria') && (
                                                <div className="p-3 border rounded-md bg-muted/50 space-y-2 animate-in fade-in-50">
                                                    <p className="font-semibold text-sm">Sub-tareas de Mecanizado</p>
                                                    {allMecanizadoSubTasks.map(subtask => (
                                                        <div key={subtask.id} className="flex items-center space-x-2">
                                                            <Checkbox
                                                                id={`subtask-${subtask.id}`}
                                                                checked={tempSelectedSubTasks.includes(subtask.id)}
                                                                onCheckedChange={(checked) => handleSubTaskSelectionChange(subtask.id, !!checked)}
                                                            />
                                                            <Label htmlFor={`subtask-${subtask.id}`} className="font-normal text-sm">{subtask.label}</Label>
                                                        </div>
                                                    ))}
                                                    <div className="flex items-center space-x-2">
                                                        <Checkbox
                                                            id="subtask-otros"
                                                            checked={tempSelectedSubTasks.includes('otros')}
                                                            onCheckedChange={(checked) => handleSubTaskSelectionChange('otros', !!checked)}
                                                        />
                                                        <Label htmlFor="subtask-otros" className="font-normal text-sm">Otros</Label>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setIsTaskEditorOpen(false)}>Cancelar</Button>
                                            <Button onClick={saveTaskChanges}>Guardar Cambios</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                                    <ul className="space-y-1">
                                        {firstColumnTasks.map((task) => (
                                            <li key={task.id} className="flex items-start text-sm text-muted-foreground">
                                                <span className="text-primary mr-2">•</span>
                                                <div>
                                                    <span>{task.label}</span>
                                                    {task.id === 'mecanizado_torneria' && isMecanizadoSelectedInReport && (
                                                        <ul className="ml-4 list-disc list-outside text-xs space-y-0.5 mt-1">
                                                            {foundOt.mecanizadoSubTasks?.filter(stId => reportSubTasks.includes(stId)).map(stId => allMecanizadoSubTasks.find(s => s.id === stId)?.label).filter(Boolean).map(label => (<li key={label}>{label}</li>))}
                                                            {foundOt.mecanizadoOtros && reportSubTasks.includes('otros') && (<li>Otros: {foundOt.mecanizadoOtros}</li>)}
                                                        </ul>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                    <ul className="space-y-1">
                                        {secondColumnTasks.map((task) => (
                                            <li key={task.id} className="flex items-start text-sm text-muted-foreground">
                                                <span className="text-primary mr-2">•</span>
                                                <div>
                                                    <span>{task.label}</span>
                                                    {task.id === 'mecanizado_torneria' && isMecanizadoSelectedInReport && (
                                                        <ul className="ml-4 list-disc list-outside text-xs space-y-0.5 mt-1">
                                                            {foundOt.mecanizadoSubTasks?.filter(stId => reportSubTasks.includes(stId)).map(stId => allMecanizadoSubTasks.find(s => s.id === stId)?.label).filter(Boolean).map(label => (<li key={label}>{label}</li>))}
                                                            {foundOt.mecanizadoOtros && reportSubTasks.includes('otros') && (<li>Otros: {foundOt.mecanizadoOtros}</li>)}
                                                        </ul>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {includeParts && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Repuestos Utilizados</CardTitle>
                                <Dialog open={isPartsEditorOpen} onOpenChange={setIsPartsEditorOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm" onClick={openPartsEditor}><Edit className="mr-2 h-4 w-4" /> Editar</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Editar Repuestos para el Informe</DialogTitle>
                                            <DialogDescription>Seleccione los repuestos y edite su descripción final.</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                                            {(foundOt?.voucherData?.items || []).map(item => {
                                                const isSelected = tempSelectedParts.some(p => p.id === item.id);
                                                const currentPart = tempSelectedParts.find(p => p.id === item.id);
                                                return (
                                                    <div key={item.id} className="flex items-center gap-4">
                                                        <Checkbox
                                                            id={`part-${item.id}`}
                                                            checked={isSelected}
                                                            onCheckedChange={(checked) => handlePartSelectionChange(item.id, !!checked)}
                                                        />
                                                        <div className="grid grid-cols-[1fr_2fr] gap-2 items-center flex-1">
                                                            <Label htmlFor={`part-${item.id}`}>{item.solicitado_label}</Label>
                                                            <Input
                                                                value={currentPart?.estado || ''}
                                                                onChange={(e) => handlePartChange(item.id, 'estado', e.target.value)}
                                                                disabled={!isSelected}
                                                            />
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setIsPartsEditorOpen(false)}>Cancelar</Button>
                                            <Button onClick={savePartChanges}>Guardar Cambios</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </CardHeader>
                            <CardContent>
                                {reportParts.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm text-muted-foreground">
                                        {reportParts.map(repuesto => (
                                            <div key={repuesto.id} className="flex items-center gap-2">
                                                <span className="text-primary">•</span>
                                                <span className="font-medium">{repuesto.label}:</span>
                                                <span>{repuesto.estado}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No se ha generado o no se han seleccionado repuestos para este informe.</p>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {includeImages && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader>
                                <CardTitle>Galería de Imágenes ({selectedImages.length}/10)</CardTitle>
                                <CardDescription>Seleccione las imágenes más representativas para incluir en el informe.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h4 className="text-sm font-semibold mb-2">Antes (Desarmado)</h4>
                                    {images.antes.length > 0 ? (
                                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                            {images.antes.map((src, index) => {
                                                const selectionIndex = selectedImages.findIndex(img => img.src === src);
                                                const isSelected = selectionIndex !== -1;
                                                return (
                                                    <button key={src} className="relative aspect-square rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring ring-offset-2 group" onClick={() => handleImageSelect(src, 'antes')}>
                                                        <Image src={src} alt="Antes" fill className="object-cover transition-transform group-hover:scale-105" data-ai-hint="equipment photo" />
                                                        {isSelected && (
                                                            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
                                                                <div className="absolute top-1 right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                                                                    {selectionIndex + 1}
                                                                </div>
                                                                <Button
                                                                    size="icon"
                                                                    variant="secondary"
                                                                    className="h-8 w-8 rounded-full shadow-lg"
                                                                    onClick={(e) => { e.stopPropagation(); handleOpenCropperForExisting(selectedImages[selectionIndex], selectionIndex); }}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No hay imágenes de "Antes" para esta OT.</p>
                                    )}
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold mb-2">Después (Armado / Ensayos)</h4>
                                    {images.despues.length > 0 ? (
                                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                            {images.despues.map((src, index) => {
                                                const selectionIndex = selectedImages.findIndex(img => img.src === src);
                                                const isSelected = selectionIndex !== -1;
                                                return (
                                                    <button key={src} className="relative aspect-square rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring ring-offset-2 group" onClick={() => handleImageSelect(src, 'despues')}>
                                                        <Image src={src} alt="Después" fill className="object-cover transition-transform group-hover:scale-105" data-ai-hint="equipment photo" />
                                                        {isSelected && (
                                                            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
                                                                <div className="absolute top-1 right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                                                                    {selectionIndex + 1}
                                                                </div>
                                                                <Button
                                                                    size="icon"
                                                                    variant="secondary"
                                                                    className="h-8 w-8 rounded-full shadow-lg"
                                                                    onClick={(e) => { e.stopPropagation(); handleOpenCropperForExisting(selectedImages[selectionIndex], selectionIndex); }}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No hay imágenes de "Después" para esta OT.</p>
                                    )}
                                </div>
                                <div className="flex justify-end">
                                    <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm">
                                                <FilePlus2 className="mr-2 h-4 w-4" /> Subir Otra Imagen
                                            </Button>
                                        </DialogTrigger>
                                        <UploadDialog onUpload={() => { setIsUploadDialogOpen(false); handleSearch(); }} otId={foundOt.id} tasksData={foundOt.tasksData} userId={user!.id} />
                                    </Dialog>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {includeTests && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader>
                                <CardTitle>Anexo: Informes de Ensayos Instrumentales</CardTitle>
                                <CardDescription>Adjunte las imágenes exportadas por el instrumental para respaldar las mediciones.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <AnexoUploader
                                    title="Resistencia de Aislación"
                                    category="aislacion"
                                    otId={foundOt.id}
                                    imageUrls={foundOt.informe?.imagenesEnsayos?.aislacion || []}
                                    onUpdate={handleSearch}
                                />
                                <AnexoUploader
                                    title="Resistencia Óhmica"
                                    category="ohmica"
                                    otId={foundOt.id}
                                    imageUrls={foundOt.informe?.imagenesEnsayos?.ohmica || []}
                                    onUpdate={handleSearch}
                                />
                                <div className="grid md:grid-cols-2 gap-6">
                                    <AnexoUploader
                                        title="Control de Vibraciones"
                                        category="vibraciones"
                                        otId={foundOt.id}
                                        imageUrls={foundOt.informe?.imagenesEnsayos?.vibraciones || []}
                                        onUpdate={handleSearch}
                                    />
                                    <AnexoUploader
                                        title="Balanceo Dinámico"
                                        category="balanceo"
                                        otId={foundOt.id}
                                        imageUrls={foundOt.informe?.imagenesEnsayos?.balanceo || []}
                                        onUpdate={handleSearch}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}


                    <Card>
                        <CardHeader>
                            <h3 className="text-base font-semibold">Secciones del Informe</h3>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border rounded-md bg-muted/50">
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-tareas" checked={includeTasks} onCheckedChange={(checked) => setIncludeTasks(Boolean(checked))} />
                                    <Label htmlFor="check-tareas" className="flex items-center gap-2"><CheckSquare className="h-4 w-4" /> Detalle de Tareas Realizadas</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-repuestos" checked={includeParts} onCheckedChange={(checked) => setIncludeParts(Boolean(checked))} />
                                    <Label htmlFor="check-repuestos" className="flex items-center gap-2"><Wrench className="h-4 w-4" /> Repuestos Utilizados</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-imagenes" checked={includeImages} onCheckedChange={(checked) => setIncludeImages(Boolean(checked))} />
                                    <Label htmlFor="check-imagenes" className="flex items-center gap-2"><ImageIcon className="h-4 w-4" /> Galería de Imágenes</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-ensayos" checked={includeTests} onCheckedChange={(checked) => setIncludeTests(Boolean(checked))} />
                                    <Label htmlFor="check-ensayos" className="flex items-center gap-2"><FilePlus2 className="h-4 w-4" /> Adjuntar Informes de Ensayos</Label>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col sm:flex-row gap-2">
                            <Button variant="outline" className="w-full sm:w-auto" onClick={handleSaveProgress} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Guardar Progreso
                            </Button>
                            <Button variant="secondary" className="w-full sm:flex-1" onClick={handleOpenCardModal} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Imprimir Tarjeta
                            </Button>
                            <Button className="w-full sm:flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleGeneratePdf} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Previsualizar y Generar PDF
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            )}

            <TechnicalCardPreviewModal
                isOpen={isCardModalOpen}
                onClose={() => setIsCardModalOpen(false)}
                otData={foundOt}
                reportData={{
                    equipoData,
                    descripcionTrabajo,
                    ensayos: ensayosData,
                    ensayosEntrada: includeEntryTests ? ensayosEntradaData : undefined,
                    tareasSeleccionadas: reportTasks,
                    subTareasMecanizadoSeleccionadas: reportSubTasks,
                    repuestosSeleccionados: reportParts,
                    imagenesSeleccionadas: selectedImages,
                    imagenesEnsayos: foundOt?.informe?.imagenesEnsayos || {},
                }}
                onSaveAndPrint={handleSaveAndPrintCard}
                isSaving={isSaving}
            />

            {!foundOt && !isLoading && searchError && (
                <Alert variant="destructive" className="max-w-4xl mx-auto">
                    <Search className="h-4 w-4" />
                    <AlertTitle>Búsqueda sin Resultados</AlertTitle>
                    <AlertDescription>
                        {searchError}
                    </AlertDescription>
                </Alert>
            )}

            {isCropperOpen && currentImageToCrop && (
                <ImageCropperModal
                    isOpen={isCropperOpen}
                    onClose={() => { setIsCropperOpen(false); setCurrentImageToCrop(null); }}
                    imageSrc={currentImageToCrop.src}
                    onCropComplete={handleCropComplete}
                    aspectRatio={4 / 3}
                />
            )}
        </div>
    );
}
