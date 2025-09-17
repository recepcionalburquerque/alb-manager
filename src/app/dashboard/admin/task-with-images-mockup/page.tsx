// src/app/dashboard/admin/task-with-images-mockup/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, CheckCircle, X, Camera, Clock, SkipForward, Pause, Utensils, AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

const MAX_PHOTOS = 10;

type PhotoStatus = 'uploading' | 'success';
interface Photo {
  id: number;
  src: string;
  status: PhotoStatus;
  progress: number;
}

const PhotoUploader = ({ title, description, initialPhotos = [] }: { title: string, description: string, initialPhotos?: Photo[] }) => {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);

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
        <CardTitle className="flex items-center gap-2"><Camera /> {title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Carousel
          opts={{
            align: "start",
            dragFree: true,
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-2">
            {photos.map(photo => (
              <CarouselItem key={photo.id} className="basis-1/2 sm:basis-1/3 md:basis-1/5 pl-2">
                <div className="relative aspect-square group">
                  <Image
                    src={photo.src}
                    alt={`Placeholder ${photo.id}`}
                    fill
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
                        className="absolute bottom-1 right-1 h-6 w-6 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleRemovePhoto(photo.id)}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
              </CarouselItem>
            ))}
            {photos.length < MAX_PHOTOS && (
              <CarouselItem className="basis-1/2 sm:basis-1/3 md:basis-1/5 pl-2">
                  <Button 
                      variant="outline" 
                      className="aspect-square flex-col gap-2 h-full w-full border-dashed"
                      onClick={handleAddPhoto}
                  >
                      <PlusCircle className="h-8 w-8 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground text-center">Añadir Foto ({photos.length}/{MAX_PHOTOS})</span>
                  </Button>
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

const MockTaskTracker = () => {
    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="font-headline text-xl">Desarmado y presupuesto</CardTitle>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <Clock className="h-4 w-4" />
                            <span>Tiempo Sugerido: 3h 0min</span>
                        </div>
                    </div>
                    <Badge variant="default" className="bg-blue-500">En Proceso</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="border bg-background rounded-lg p-4 flex flex-col items-center justify-center gap-4">
                    <div className="text-center">
                        <span className="text-5xl font-mono font-semibold text-primary">01:23:45</span>
                        <p className="text-sm font-medium text-muted-foreground">Tiempo de Ejecución</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button variant="outline"><Pause className="mr-2"/>Pausar Tarea</Button>
                        <Button variant="secondary"><Utensils className="mr-2"/>Almuerzo</Button>
                        <Button variant="destructive"><SkipForward className="mr-2"/>Finalizar Tarea</Button>
                    </div>
                </div>
                <Button variant="outline" className="w-full bg-yellow-400/20 hover:bg-yellow-400/30 text-yellow-800 border-yellow-500/50">
                    <AlertTriangle className="mr-2"/> Suspender Tarea
                </Button>
            </CardContent>
        </Card>
    )
}


export default function TaskWithImagesMockupPage() {
  const examplePhotos: Photo[] = [
    { id: 101, src: 'https://picsum.photos/seed/101/200/200', status: 'success', progress: 100 },
    { id: 102, src: 'https://picsum.photos/seed/102/200/200', status: 'success', progress: 100 },
  ];

  return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
        <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold">Simulación: Tarea con Carga de Imágenes</h1>
            <p className="text-muted-foreground mt-2">
                Esta simulación muestra cómo el operario vería la opción de cargar imágenes directamente en su pantalla de tarea en curso. Solo sería visible para tareas como "Desarmado" o "Armado".
            </p>
        </div>
        
        <div className="w-full max-w-4xl space-y-8">
            <MockTaskTracker />
            <PhotoUploader 
                title="Registro Fotográfico (Antes)"
                description="Suba fotos que muestren el estado inicial del equipo."
                initialPhotos={examplePhotos}
            />
        </div>
    </div>
  );
}
