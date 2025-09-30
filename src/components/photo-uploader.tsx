// src/components/photo-uploader.tsx
'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, CheckCircle, X, Camera, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { useDropzone } from "react-dropzone";
import { useToast } from '@/hooks/use-toast';
import { deleteImageAndUpdateDoc } from '@/lib/firestore';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const MAX_PHOTOS = 10;

interface PhotoUploaderProps {
  documentId: string | null;
  collectionName: 'tasks' | 'requirements';
  storagePath: string;
  existingImageUrls: string[];
  
  onDeleteComplete: (url: string) => void;
  
  // For deferred upload (like in requirements)
  onFilesSelect?: (files: File[]) => void;
  onPendingFileRemove?: (fileName: string) => void;
  pendingFiles?: File[];

  // For immediate upload (like in tasks)
  onFileSelectForImmediateUpload?: (file: File) => Promise<void>;
  maxFiles?: number;
}

export const PhotoUploader = ({ 
    documentId, 
    collectionName,
    storagePath,
    existingImageUrls,
    pendingFiles = [], // Default to empty array
    onFilesSelect,
    onPendingFileRemove,
    onDeleteComplete,
    onFileSelectForImmediateUpload, // New prop
    maxFiles = MAX_PHOTOS 
}: PhotoUploaderProps) => {
    const { toast } = useToast();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        // If the immediate upload function is provided, use it.
        if (onFileSelectForImmediateUpload) {
            for (const file of acceptedFiles) {
                // No need to manage pending state here, the parent component handles it.
                await onFileSelectForImmediateUpload(file);
            }
        } 
        // Otherwise, use the deferred upload mechanism.
        else if (onFilesSelect) {
            onFilesSelect(acceptedFiles);
        }
    }, [onFileSelectForImmediateUpload, onFilesSelect]);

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
        
        return [...uploaded, ...pending];

    }, [existingImageUrls, pendingFiles]);
    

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
                                        className="rounded-md object-cover"
                                        data-ai-hint="equipment photo"
                                    />
                                    {photo.status === 'success' && (
                                        <>
                                            <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full p-0.5">
                                                <CheckCircle className="h-4 w-4" />
                                            </div>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button 
                                                        variant="destructive" 
                                                        size="icon" 
                                                        className="absolute bottom-1 right-1 h-6 w-6 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>¿Está seguro de eliminar esta imagen?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Esta acción no se puede deshacer. La imagen se eliminará permanentemente del almacenamiento.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleRemoveExistingImage(photo.id)} className="bg-destructive hover:bg-destructive/90">
                                                            Sí, eliminar
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </>
                                    )}
                                     {photo.status === 'pending' && onPendingFileRemove && (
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
