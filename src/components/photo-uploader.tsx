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

type PhotoStatus = 'uploading' | 'success' | 'pending';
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
  pendingFiles: File[];
  onFilesSelect: (files: File[]) => void;
  onUploadComplete: (url: string) => void;
  onDeleteComplete: (url: string) => void;
  onPendingFileRemove: (fileName: string) => void;
  maxFiles?: number;
}

export const PhotoUploader = ({ 
    documentId, 
    collectionName,
    storagePath,
    existingImageUrls,
    pendingFiles,
    onFilesSelect,
    onUploadComplete,
    onDeleteComplete,
    onPendingFileRemove,
    maxFiles = MAX_PHOTOS 
}: PhotoUploaderProps) => {
    const [uploadingPhotos, setUploadingPhotos] = useState<Photo[]>([]);
    const { toast } = useToast();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        // Always pass selected files to the parent form.
        // The parent will decide whether to hold them (creation flow) or trigger uploads (editing flow).
        onFilesSelect(acceptedFiles);
    }, [onFilesSelect]);

    const { getRootProps, getInputProps } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpeg', '.png', '.jpg'] },
        noClick: true,
        noKeyboard: true,
    });
    
    const handleRemoveExistingImage = async (urlToRemove: string) => {
        if (!documentId) {
            toast({ title: "Error", description: "No se puede eliminar la imagen sin un ID de documento.", variant: "destructive"});
            return;
        }
        try {
            await deleteImageAndUpdateDoc(urlToRemove, collectionName, documentId);
            onDeleteComplete(urlToRemove);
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
        
        const pending = pendingFiles.map(file => ({
             id: file.name,
             preview: URL.createObjectURL(file),
             status: 'pending' as const,
        }));
        
        const uploading = uploadingPhotos
            .filter(p => p.status === 'uploading')
            .map(p => ({
                id: p.id,
                preview: p.preview,
                status: 'uploading' as const,
                progress: p.progress
            }));
        
        return [...uploaded, ...pending, ...uploading];

    }, [existingImageUrls, pendingFiles, uploadingPhotos]);
    

    return (
        <Card {...getRootProps()}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Camera /> Registro Fotográfico</CardTitle>
                <CardDescription>Añada hasta {maxFiles} fotos. Arrastre imágenes aquí o use el botón.</CardDescription>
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
                                        <>
                                            <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full p-0.5">
                                                <CheckCircle className="h-4 w-4" />
                                            </div>
                                            <Button 
                                                variant="destructive" 
                                                size="icon" 
                                                className="absolute bottom-1 right-1 h-6 w-6 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={() => handleRemoveExistingImage(photo.id)}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </>
                                    )}
                                     {photo.status === 'pending' && (
                                        <Button 
                                            variant="destructive" 
                                            size="icon" 
                                            className="absolute top-1 right-1 h-6 w-6"
                                            onClick={() => onPendingFileRemove(photo.id)}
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
