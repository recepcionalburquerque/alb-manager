// src/components/ImageGalleryDialog.tsx
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera, Download, Loader2, X, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import type { OT, CurrentTaskInfo, TaskWithImages } from '@/lib/types';
import { availableTasks } from '@/lib/constants';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from './ui/carousel';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { deleteImageAndUpdateDoc } from '@/lib/firestore';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


interface ImageGalleryDialogProps {
  ot: OT;
  trigger: React.ReactNode;
}

interface ImageData {
  recepcion: string[];
  before: string[];
  after: string[];
}

interface SelectedImage {
  src: string;
  index: number;
  section: keyof ImageData;
}

export function ImageGalleryDialog({ ot, trigger }: ImageGalleryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [images, setImages] = useState<ImageData>({ recepcion: [], before: [], after: [] });
  const [tasksWithImages, setTasksWithImages] = useState<TaskWithImages[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const isMobile = useIsMobile();
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const fetchImages = async () => {
    if (!isOpen) return;
    setIsLoading(true);
    try {
      const tasksQuery = query(collection(db, 'tasks'), where('otId', '==', ot.id));
      const snapshot = await getDocs(tasksQuery);
      const tasks = snapshot.docs.map(doc => doc.data() as TaskWithImages);
      setTasksWithImages(tasks);
      
      const beforeTaskName = availableTasks.find(t => t.id === 'desarmado_presupuesto')?.label;
      const afterTaskName = availableTasks.find(t => t.id === 'armado_ensayos')?.label;

      const beforeImages = tasks
        .filter(t => t.taskName === beforeTaskName && t.imageUrls)
        .flatMap(t => t.imageUrls!);
        
      const afterImages = tasks
        .filter(t => t.taskName === afterTaskName && t.imageUrls)
        .flatMap(t => t.imageUrls!);

      setImages({ 
        recepcion: ot.entryImageUrls || [],
        before: beforeImages, 
        after: afterImages 
      });
    } catch (error) {
      console.error("Error fetching task images:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, ot.id, ot.entryImageUrls]);

  const handleRemovePhoto = async (urlToRemove: string, section: keyof ImageData) => {
    try {
        if (section === 'recepcion') {
            await deleteImageAndUpdateDoc(urlToRemove, 'ots', ot.id);
        } else {
            const taskContainingImage = tasksWithImages.find(t => t.imageUrls?.includes(urlToRemove));
            if (!taskContainingImage) {
                toast({ title: "Error", description: "No se encontró la tarea asociada a la imagen.", variant: "destructive" });
                return;
            }
            await deleteImageAndUpdateDoc(urlToRemove, 'tasks', taskContainingImage.uniqueId);
        }
        
        toast({ title: "Imagen Eliminada", description: "El registro fotográfico ha sido actualizado." });
        await fetchImages();
    } catch (error) {
        console.error("Failed to delete image:", error);
        toast({ title: "Error", description: "No se pudo eliminar la imagen.", variant: "destructive" });
    }
  };


  const handleImageClick = (src: string, index: number, section: keyof ImageData, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImage({ src, index, section });
  };

  const navigateImages = (direction: 'next' | 'prev', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedImage) return;

    const currentSectionImages = images[selectedImage.section];
    let newIndex = selectedImage.index + (direction === 'next' ? 1 : -1);

    if (newIndex >= currentSectionImages.length) newIndex = 0;
    if (newIndex < 0) newIndex = currentSectionImages.length - 1;

    setSelectedImage({
      src: currentSectionImages[newIndex],
      index: newIndex,
      section: selectedImage.section,
    });
  };

  const renderImageGrid = (imageList: string[], section: keyof ImageData) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      {imageList.map((src, index) => (
        <div key={src} className="group relative aspect-square rounded-md overflow-hidden">
            <button className="aspect-square w-full relative focus:outline-none focus:ring-2 focus:ring-ring ring-offset-2 rounded-md" onClick={(e) => handleImageClick(src, index, section, e)}>
                <Image src={src} alt={`Imagen de ${section} ${index + 1}`} fill className="object-cover transition-transform group-hover:scale-105" data-ai-hint="equipment photo" />
            </button>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon" className="absolute bottom-2 right-2 h-7 w-7 md:opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                        <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará permanentemente la imagen del registro.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleRemovePhoto(src, section)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
      ))}
    </div>
  );

  const renderImageCarousel = (imageList: string[], section: keyof ImageData) => (
    <Carousel opts={{ align: "start" }} className="w-full">
      <CarouselContent className="-ml-2">
        {imageList.map((src, index) => (
          <CarouselItem key={src} className="basis-1/2 pl-2">
            <div className="group relative aspect-square rounded-md overflow-hidden">
                <button className="aspect-square w-full relative focus:outline-none focus:ring-2 focus:ring-ring ring-offset-1 rounded-md" onClick={(e) => handleImageClick(src, index, section, e)}>
                    <Image src={src} alt={`Imagen de ${section} ${index + 1}`} fill className="object-cover" data-ai-hint="equipment photo" />
                </button>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="icon" className="absolute bottom-2 right-2 h-7 w-7" onClick={(e) => e.stopPropagation()}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará permanentemente la imagen del registro.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleRemovePhoto(src, section)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="ml-12" />
      <CarouselNext className="mr-12" />
    </Carousel>
  );
  
  const renderContent = () => {
    if (!isClient) {
      return (
        <div className="flex-grow flex items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      );
    }

    return (
      <div className="flex-grow overflow-y-auto pr-4 space-y-6">
        <div className="space-y-3">
          <h3 className="font-semibold text-lg">Recepción (Ingreso al Taller)</h3>
          {images.recepcion.length > 0 ? (
            isMobile ? renderImageCarousel(images.recepcion, 'recepcion') : renderImageGrid(images.recepcion, 'recepcion')
          ) : (
            <p className="text-sm text-muted-foreground">No hay imágenes de recepción.</p>
          )}
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold text-lg">Antes (Desarmado y Presupuesto)</h3>
          {images.before.length > 0 ? (
            isMobile ? renderImageCarousel(images.before, 'before') : renderImageGrid(images.before, 'before')
          ) : (
            <p className="text-sm text-muted-foreground">No hay imágenes de "Antes".</p>
          )}
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold text-lg">Después (Armado / Ensayos)</h3>
          {images.after.length > 0 ? (
            isMobile ? renderImageCarousel(images.after, 'after') : renderImageGrid(images.after, 'after')
          ) : (
            <p className="text-sm text-muted-foreground">No hay imágenes de "Después".</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Registro Fotográfico: {ot.id}</DialogTitle>
          <DialogDescription>Cliente: {ot.cliente}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex-grow flex items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          renderContent()
        )}
        <DialogFooter>
          <Button disabled><Download className="mr-2 h-4 w-4" /> Descargar Todo (.zip)</Button>
        </DialogFooter>

        {selectedImage && (
          <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
            <DialogContent className="max-w-[90vw] w-auto max-h-[90vh] h-auto flex items-center justify-center p-2 sm:p-4" onClick={(e) => e.stopPropagation()}>
                <DialogHeader className="sr-only">
                  <DialogTitle>Vista Ampliada de Imagen</DialogTitle>
                  <DialogDescription>Imagen del registro fotográfico en tamaño completo.</DialogDescription>
                </DialogHeader>
                <div className="relative max-w-full max-h-full w-auto h-auto">
                    <Image 
                      src={selectedImage.src} 
                      alt="Vista ampliada" 
                      width={1200} 
                      height={1200}
                      className="object-contain max-w-full max-h-[80vh] rounded-lg"
                    />
                </div>
                <Button variant="ghost" size="icon" className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white hover:text-white" onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}><X /></Button>
                <Button variant="ghost" size="icon" className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white hover:text-white" onClick={(e) => navigateImages('prev', e)}><ChevronLeft /></Button>
                <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white hover:text-white" onClick={(e) => navigateImages('next', e)}><ChevronRight /></Button>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
}
