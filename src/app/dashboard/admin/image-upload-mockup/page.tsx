// src/app/dashboard/admin/image-upload-mockup/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, CheckCircle, X, Camera } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

const MAX_PHOTOS = 10;

type PhotoStatus = 'uploading' | 'success';
interface Photo {
  id: number;
  src: string;
  status: PhotoStatus;
  progress: number;
}

const PhotoUploader = ({ title, description }: { title: string, description: string }) => {
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    const uploadingPhotos = photos.filter(p => p.status === 'uploading');
    if (uploadingPhotos.length === 0) return;

    const interval = setInterval(() => {
      setPhotos(currentPhotos => 
        currentPhotos.map(p => {
          if (p.status === 'uploading') {
            const newProgress = p.progress + Math.random() * 20;
            if (newProgress >= 100) {
              return { ...p, progress: 100, status: 'success' };
            }
            return { ...p, progress: newProgress };
          }
          return p;
        })
      );
    }, 300);

    return () => clearInterval(interval);
  }, [photos]);

  const handleAddPhoto = () => {
    if (photos.length >= MAX_PHOTOS) return;
    const newId = Date.now();
    const newPhoto: Photo = {
      id: newId,
      src: `https://picsum.photos/seed/${newId}/200/200`,
      status: 'uploading',
      progress: 0,
    };
    setPhotos(prev => [...prev, newPhoto]);
  };

  const handleRemovePhoto = (id: number) => {
    setPhotos(prev => prev.filter(p => p.id !== id));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {photos.map(photo => (
            <div key={photo.id} className="relative aspect-square group">
              <Image
                src={photo.src}
                alt={`Placeholder ${photo.id}`}
                layout="fill"
                className={cn("rounded-md object-cover", photo.status === 'uploading' && 'opacity-40')}
                data-ai-hint="equipment photo"
              />
              {photo.status === 'uploading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 rounded-md p-2">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                    <Progress value={photo.progress} className="w-11/12 h-1.5 mt-2" />
                </div>
              )}
              {photo.status === 'success' && (
                 <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full p-0.5">
                    <CheckCircle className="h-4 w-4" />
                </div>
              )}
               <Button 
                    variant="destructive" 
                    size="icon" 
                    className="absolute bottom-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleRemovePhoto(photo.id)}
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>
          ))}
           {photos.length < MAX_PHOTOS && (
                <Button 
                    variant="outline" 
                    className="aspect-square flex-col gap-2 h-full w-full border-dashed"
                    onClick={handleAddPhoto}
                >
                    <PlusCircle className="h-8 w-8 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground text-center">Añadir Foto ({photos.length}/{MAX_PHOTOS})</span>
                </Button>
           )}
        </div>
      </CardContent>
    </Card>
  );
};


export default function ImageUploadMockupPage() {
  return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
        <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-2"><Camera /> Simulación: Carga de Imágenes en Tarea</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación de la vista que tendrá el operario para subir fotos del "antes" y "después" en las tareas correspondientes. Nada aquí es funcional, es solo para validar el diseño y la experiencia.
            </p>
        </div>
        
        <div className="w-full max-w-4xl space-y-8">
            <PhotoUploader 
                title="Antes (Desarmado y presupuesto)"
                description="Suba fotos que muestren el estado inicial del equipo al momento del desarmado."
            />
            <PhotoUploader 
                title="Después (Armado / ensayos)"
                description="Suba fotos del equipo ya reparado, armado y listo para los ensayos finales."
            />
        </div>
    </div>
  );
}
