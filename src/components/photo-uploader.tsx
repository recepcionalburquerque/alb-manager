// src/components/photo-uploader.tsx
'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, CheckCircle, X, Camera } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { useDropzone } from "react-dropzone";
import imageCompression from 'browser-image-compression';
import { useToast } from '@/hooks/use-toast';
import { uploadImageAndUpdateDoc, deleteImageAndUpdateDoc } from '@/lib/firestore';

const MAX_PHOTOS = 10;

type PhotoStatus = 'uploading' | 'success';
interface Photo {
  id: string; // Use file name or a UUID
  file: File;
  preview: string;
  status: PhotoStatus;
  progress: number;
}

interface PhotoUploaderProps {
  documentId: string | null;
  collectionName: 'tasks' | 'requirements';
  storagePath: string;
  existingImageUrls: string[];
  onFilesSelect: (files: File[]) => void;
  onUploadComplete: (url: string) => void;
  onDeleteComplete: (url: string) => void;
  maxFiles?: number;
}

export const PhotoUploader = ({ 
    documentId, 
    collectionName,
    storagePath,
    existingImageUrls,
    onFilesSelect,
    onUploadComplete,
    onDeleteComplete,
    maxFiles = MAX_PHOTOS 
}: PhotoUploaderProps) => {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const { toast } = useToast();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        if (!documentId) {
            // Creation flow: just notify the parent form.
            onFilesSelect(acceptedFiles);
            return;
        }

        // Editing flow (documentId exists): proceed with direct upload.
        if ((existingImageUrls.length + photos.length + acceptedFiles.length) > maxFiles) {
            toast({ title: `Límite de ${maxFiles} fotos alcanzado`, description: `No puede subir más fotos.`, variant: "destructive" });
            return;
        }

        for (const file of acceptedFiles) {
            const photoId = `${file.name}-${Date.now()}`;
            const newPhoto: Photo = {
                id: photoId,
                file,
                preview: URL.createObjectURL(file),
                status: 'uploading',
                progress: 0,
            };
            setPhotos(prev => [...prev, newPhoto]);

            try {
                const options = {
                    maxSizeMB: 1.5,
                    maxWidthOrHeight: 1920,
                    useWebWorker: true,
                };
                const compressedFile = await imageCompression(file, options);

                uploadImageAndUpdateDoc(
                    compressedFile,
                    storagePath,
                    collectionName,
                    documentId,
                    (progress) => { // onProgress
                        setPhotos(current => current.map(p => p.id === photoId ? { ...p, progress } : p));
                    },
                    (downloadURL) => { // onComplete
                        setPhotos(current => current.map(p => p.id === photoId ? { ...p, status: 'success' } : p));
                        onUploadComplete(downloadURL);
                    },
                    (error) => { // onError
                        console.error("Upload failed:", error);
                        toast({ title: "Error de Subida", description: `No se pudo subir ${file.name}.`, variant: "destructive" });
                        setPhotos(current => current.filter(p => p.id !== photoId));
                    }
                );
            } catch (error) {
                console.error("Error comprimiendo imagen:", error);
                toast({ title: "Error de Compresión", description: `No se pudo comprimir la imagen ${file.name}.`, variant: "destructive" });
                setPhotos(current => current.filter(p => p.id !== photoId));
            }
        }
    }, [documentId, existingImageUrls.length, photos.length, maxFiles, storagePath, collectionName, onUploadComplete, toast, onFilesSelect]);


    const { getRootProps, getInputProps } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpeg', '.png', '.jpg'] },
        noClick: true,
        noKeyboard: true,
    });

    const handleRemovePhoto = async (urlToRemove: string, photoId?: string) => {
        if (!documentId) {
            toast({ title: "Error", description: "No se puede eliminar la imagen sin un ID de documento.", variant: "destructive"});
            return;
        }
        try {
            await deleteImageAndUpdateDoc(urlToRemove, collectionName, documentId);
            onDeleteComplete(urlToRemove);
            if(photoId) {
                setPhotos(currentPhotos => currentPhotos.filter(p => p.id !== photoId));
            }
            toast({ title: "Imagen eliminada", description: "El registro fotográfico ha sido actualizado." });
        } catch (error) {
            console.error("Failed to delete image:", error);
            toast({ title: "Error", description: "No se pudo eliminar la imagen.", variant: "destructive" });
        }
    };
    
    const combinedPhotos = useMemo(() => {
        const uploaded = existingImageUrls.map(url => ({
            id: url,
            preview: url,
            status: 'success' as const,
        }));
        
        const uploading = photos
            .filter(p => p.status === 'uploading')
            .map(p => ({
                id: p.id,
                preview: p.preview,
                status: 'uploading' as const,
                progress: p.progress
            }));
        
        return [...uploaded, ...uploading];

    }, [existingImageUrls, photos]);
    

    return (
        <Card {...getRootProps()}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Camera /> Registro Fotográfico</CardTitle>
                <CardDescription>Añada fotos. Arrastre imágenes aquí o use el botón.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
                    <CarouselContent className="-ml-2">
                        {combinedPhotos.map(photo => (
                             <CarouselItem key={photo.id} className="basis-1/2 sm:basis-1/3 md:basis-1/5 pl-2">
                                <div className="relative aspect-square group">
                                    <Image
                                        src={photo.preview}
                                        alt={`Registro fotográfico`}
                                        fill
                                        className={cn("rounded-md object-cover", photo.status === 'uploading' && 'opacity-40')}
                                        data-ai-hint="equipment photo"
                                    />
                                    {photo.status === 'uploading' && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 rounded-md p-2">
                                            <Loader2 className="h-8 w-8 animate-spin text-white" />
                                            {'progress' in photo && <Progress value={photo.progress} className="w-11/12 h-1.5 mt-2" />}
                                        </div>
                                    )}
                                    {photo.status === 'success' && (
                                        <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full p-0.5">
                                            <CheckCircle className="h-4 w-4" />
                                        </div>
                                    )}
                                    {photo.status === 'success' && (
                                        <Button 
                                            variant="destructive" 
                                            size="icon" 
                                            className="absolute bottom-1 right-1 h-6 w-6 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => handleRemovePhoto(photo.id)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                             </CarouselItem>
                        ))}
                         {combinedPhotos.length < maxFiles && (
                            <CarouselItem className="basis-1/2 sm:basis-1/3 md:basis-1/5 pl-2">
                                <label htmlFor="file-upload" className="h-full w-full">
                                    <div className="aspect-square flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer">
                                        <PlusCircle className="h-8 w-8 text-muted-foreground" />
                                        <span className="text-xs text-muted-foreground text-center">Añadir Foto ({combinedPhotos.length}/{maxFiles})</span>
                                    </div>
                                    <input {...getInputProps()} id="file-upload" className="sr-only" />
                                </label>
                            </CarouselItem>
                        )}
                    </CarouselContent>
                     <CarouselPrevious className="hidden md:flex" />
                    <CarouselNext className="hidden md:flex" />
                 </Carousel>
            </CardContent>
        </Card>
    );
};
