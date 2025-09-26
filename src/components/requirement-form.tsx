// src/components/requirement-form.tsx
'use client';

import { useState, useEffect, useCallback, useMemo, useRef, useImperativeHandle, forwardRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { addRequirement, updateRequirement, getOts, uploadImageAndUpdateDoc } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { CheckCircle, Search, X, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { debounce } from 'lodash';
import { Separator } from './ui/separator';
import type { OT, Priority, Requirement, RequirementFormData } from '@/lib/types';
import Image from 'next/image';
import { useDropzone } from "react-dropzone";
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';

// --- PhotoUploader Component (kept inside for simplicity of this refactor) ---

const MAX_PHOTOS = 3;

type PhotoStatus = 'pending' | 'uploading' | 'success';
interface Photo {
  id: string;
  file: File;
  preview: string;
  status: PhotoStatus;
  progress: number;
}

interface PhotoUploaderProps {
  documentId: string | null;
  onFilesSelect: (files: File[]) => void;
  onUploadStatusChange: (isUploading: boolean) => void;
}

const PhotoUploader = forwardRef(
  ({ documentId, onFilesSelect, onUploadStatusChange }: PhotoUploaderProps, ref) => {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const { toast } = useToast();

    useImperativeHandle(ref, () => ({
      startUploads: async (newDocumentId: string, filesToUpload: File[]) => {
        onUploadStatusChange(true);
        const uploadPromises = filesToUpload.map(file => {
          const photoId = `${file.name}-${Date.now()}`;
          const newPhoto: Photo = {
            id: photoId,
            file,
            preview: URL.createObjectURL(file),
            status: 'uploading',
            progress: 0,
          };
          
          setPhotos(prev => [...prev, newPhoto]);

          return new Promise<void>(async (resolve, reject) => {
            try {
              const options = { maxSizeMB: 1.5, maxWidthOrHeight: 1920, useWebWorker: true };
              const compressedFile = await imageCompression(file, options);

              uploadImageAndUpdateDoc(
                compressedFile,
                `requirements/${newDocumentId}`,
                'requirements',
                newDocumentId,
                (progress) => setPhotos(current => current.map(p => p.id === photoId ? { ...p, progress } : p)),
                (downloadURL) => {
                    setPhotos(current => current.map(p => p.id === photoId ? { ...p, status: 'success' } : p));
                    resolve();
                },
                (error) => {
                    toast({ title: "Error de Subida", description: `No se pudo subir ${file.name}.`, variant: "destructive" });
                    setPhotos(current => current.filter(p => p.id !== photoId));
                    reject(error);
                }
              );
            } catch (error) {
              toast({ title: "Error de Compresión", description: `No se pudo comprimir la imagen ${file.name}.`, variant: "destructive" });
              setPhotos(current => current.filter(p => p.id !== photoId));
              reject(error);
            }
          });
        });

        await Promise.all(uploadPromises);
        onUploadStatusChange(false);
      }
    }));

    const onDrop = useCallback((acceptedFiles: File[]) => {
      onFilesSelect(acceptedFiles);
      const newPhotos: Photo[] = acceptedFiles.map(file => ({
        id: `${file.name}-${Date.now()}`,
        file,
        preview: URL.createObjectURL(file),
        status: 'pending',
        progress: 0,
      }));
      setPhotos(newPhotos);
    }, [onFilesSelect]);

    const { getRootProps, getInputProps } = useDropzone({
      onDrop,
      accept: { 'image/*': ['.jpeg', '.png', '.jpg'] },
      maxFiles: MAX_PHOTOS,
    });

    if (!documentId) { // Only show dropzone when creating
        return (
            <div {...getRootProps()} className="p-4 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors hover:border-primary/50">
                <input {...getInputProps()} />
                {photos.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                        {photos.map(p => (
                            <div key={p.id} className="relative aspect-square">
                                <Image src={p.preview} alt="Vista previa" fill className="object-cover rounded-md" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <PlusCircle className="h-8 w-8" />
                        <p className="text-sm">Añadir hasta {MAX_PHOTOS} imágenes (opcional)</p>
                    </div>
                )}
            </div>
        );
    }

    return null; // Don't show anything after creation in this simplified flow
  }
);
PhotoUploader.displayName = 'PhotoUploader';


// --- RequirementForm Component ---

interface RequirementFormProps {
    initialData?: Requirement | null;
    onFormSubmit: () => void;
}

const requirementFormSchema = z.object({
    type: z.enum(['Adquisición', 'Cotización']),
    description: z.string().min(3, "La descripción es requerida."),
    otId: z.string().nullable().optional(),
    priority: z.enum(['Normal', 'Alto', 'Urgente']),
    status: z.enum(['Solicitado', 'En Cotización', 'Cotizado', 'Pedido', 'Recibido']).optional(),
    purchaseProvider: z.string().optional(),
    purchaseCost: z.coerce.number().optional(),
    purchaseNotes: z.string().optional(),
});

export function RequirementForm({ initialData, onFormSubmit }: RequirementFormProps) {
    const { user } = useTabSession();
    const { toast } = useToast();
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);
    const [createdRequirementId, setCreatedRequirementId] = useState<string | null>(initialData?.id || null);

    const uploaderRef = useRef<{ startUploads: (docId: string, files: File[]) => Promise<void> }>(null);

    const formDefaultValues: Partial<RequirementFormData> = initialData
        ? { ...initialData, otId: initialData.otId ?? undefined }
        : { type: 'Adquisición' as const, description: '', priority: 'Normal' as Priority, otId: undefined };

    const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<RequirementFormData>({
        resolver: zodResolver(requirementFormSchema),
        defaultValues: formDefaultValues,
    });

    const [allOts, setAllOts] = useState<OT[]>([]);
    const [otSearchQuery, setOtSearchQuery] = useState(initialData?.otId || '');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [searchMessage, setSearchMessage] = useState<string | null>(null);

    const isOtAssociated = !!watch('otId');
    const isBuyerEditing = (user?.role === 'Comprador' || user?.role === 'Administrador') && !!initialData;

    useEffect(() => {
        getOts().then(ots => setAllOts(ots.filter(ot => ot.status !== 'Finalizado')));
    }, []);

    const debouncedSearch = useCallback(
        debounce((query: string) => {
            if (!query) {
                setSelectedOt(null);
                setValue('otId', undefined);
                setSearchMessage(null);
                if (!initialData) setValue('priority', 'Normal');
                return;
            }
            const results = allOts.filter(ot => ot.id.toLowerCase().includes(query.toLowerCase()));
            if (results.length === 1) {
                const ot = results[0];
                setSelectedOt(ot);
                setValue('otId', ot.id);
                setValue('priority', ot.prioridad || 'Normal');
                setSearchMessage(null);
            } else {
                setSelectedOt(null);
                setValue('otId', undefined);
                if (!initialData) setValue('priority', 'Normal');
                setSearchMessage(results.length > 1 ? `${results.length} coincidencias.` : 'OT no encontrada.');
            }
        }, 300),
        [allOts, setValue, initialData]
    );

    useEffect(() => {
        debouncedSearch(otSearchQuery);
    }, [otSearchQuery, debouncedSearch]);
    
    useEffect(() => {
        if (initialData && initialData.otId) {
            const ot = allOts.find(o => o.id === initialData.otId);
            if (ot) setSelectedOt(ot);
        }
    }, [initialData, allOts]);

    const handleFormSubmit = async (data: RequirementFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        try {
            if (initialData) {
                await updateRequirement(initialData.id, data);
                toast({
                    title: "Requerimiento Actualizado",
                    description: `El requerimiento "${data.description}" ha sido actualizado.`,
                });
                onFormSubmit(); // Close immediately on edit
            } else {
                const newId = await addRequirement(data, user, selectedOt);
                setCreatedRequirementId(newId);
                toast({
                    title: "Requerimiento Creado",
                    description: `Guardado. Ahora subiendo imágenes...`,
                });
                if (pendingFiles.length > 0 && uploaderRef.current) {
                    await uploaderRef.current.startUploads(newId, pendingFiles);
                }
                onFormSubmit(); // Close after everything
            }
        } catch (error) {
            console.error("Error saving requirement:", error);
            toast({ title: "Error", description: "No se pudo guardar el requerimiento.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleClearOt = () => {
        setOtSearchQuery('');
    };
    
    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
             {isBuyerEditing ? (
                 <div className="p-4 rounded-lg bg-muted/70 space-y-3">
                    <h4 className="font-semibold text-sm">Detalles de la Solicitud (Solo Lectura)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div><span className="text-muted-foreground">Requerimiento:</span> {initialData?.description}</div>
                        <div><span className="text-muted-foreground">Tipo:</span> {initialData?.type}</div>
                        <div><span className="text-muted-foreground">Asociado a:</span> {initialData?.otId ? `${initialData.otId} (${initialData.otCliente})` : 'Taller / Stock'}</div>
                        <div><span className="text-muted-foreground">Solicitante:</span> {initialData?.requesterName}</div>
                    </div>
                    {initialData?.imageUrls && initialData.imageUrls.length > 0 && (
                        <div className="pt-2">
                             <Label className="text-xs">Imágenes Adjuntas:</Label>
                             <div className="flex gap-2 mt-1.5 flex-wrap">
                                {initialData.imageUrls.map(url => (
                                    <div key={url} className="relative h-16 w-16 rounded-md overflow-hidden border">
                                        <Image src={url} alt="Imagen de requerimiento" fill className="object-cover" data-ai-hint="part drawing" />
                                    </div>
                                ))}
                             </div>
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Tipo de Requerimiento</Label>
                            <Controller name="type" control={control} render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Adquisición">Adquisición</SelectItem>
                                        <SelectItem value="Cotización">Cotización</SelectItem>
                                    </SelectContent>
                                </Select>
                            )} />
                            {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Asociar a OT (Opcional)</Label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input value={otSearchQuery} onChange={(e) => setOtSearchQuery(e.target.value)} placeholder="Buscar OT..." className="pl-10" disabled={isSubmitting} />
                                {isOtAssociated && (
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6" onClick={handleClearOt} disabled={isSubmitting}>
                                        <X className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                            {searchMessage && <p className="text-xs text-muted-foreground pt-1">{searchMessage}</p>}
                        </div>
                    </div>
                    {selectedOt && (
                        <div className="p-3 rounded-md border bg-muted/50 flex items-center gap-3 animate-in fade-in-50">
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold">OT Vinculada: {selectedOt.id} - {selectedOt.cliente}</p>
                                <p className="text-xs text-muted-foreground">{selectedOt.type} / {selectedOt.power} / {selectedOt.rpm} RPM</p>
                            </div>
                        </div>
                    )}
                    <div className="space-y-1.5">
                        <Label>Prioridad</Label>
                        <Controller name="priority" control={control} render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value} disabled={isOtAssociated || isSubmitting}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Normal">Normal</SelectItem>
                                    <SelectItem value="Alto">Alto</SelectItem>
                                    <SelectItem value="Urgente">Urgente</SelectItem>
                                </SelectContent>
                            </Select>
                        )} />
                        {isOtAssociated && (<p className="text-xs text-muted-foreground pt-1">La prioridad se hereda de la OT.</p>)}
                    </div>
                    <div className="space-y-1.5">
                        <Label>Descripción del Material/Servicio</Label>
                        <Textarea {...register('description')} placeholder="Ej: Rodamientos SKF 6203 (x4)..." disabled={isSubmitting} />
                        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                    </div>

                    <PhotoUploader
                        ref={uploaderRef}
                        documentId={null} // Null during creation
                        onFilesSelect={setPendingFiles}
                        onUploadStatusChange={() => {}}
                    />
                </>
            )}

            {isBuyerEditing && (
                <div className="space-y-4 pt-2">
                    <Separator />
                     <div className="space-y-1.5">
                        <Label>Estado</Label>
                        <Controller name="status" control={control} render={({ field }) => (
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                     <SelectItem value="Solicitado">Solicitado</SelectItem>
                                    <SelectItem value="En Cotización">En Cotización</SelectItem>
                                    <SelectItem value="Cotizado">Cotizado</SelectItem>
                                    <SelectItem value="Pedido">Pedido</SelectItem>
                                    <SelectItem value="Recibido">Recibido</SelectItem>
                                </SelectContent>
                            </Select>
                        )} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Proveedor</Label>
                            <Input {...register('purchaseProvider')} placeholder="Nombre del proveedor" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Costo (AR$)</Label>
                            <Input {...register('purchaseCost')} type="number" placeholder="Ej: 150000" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Notas de Compra</Label>
                        <Textarea {...register('purchaseNotes')} placeholder="Añadir notas sobre la cotización, plazos, etc." />
                    </div>
                </div>
            )}
             
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {initialData ? 'Guardar Cambios' : 'Crear Requerimiento'}
            </Button>
        </form>
    );
}
