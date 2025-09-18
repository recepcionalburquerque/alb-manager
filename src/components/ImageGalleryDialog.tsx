// src/components/ImageGalleryDialog.tsx
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera, Download, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import type { CurrentTaskInfo, TaskWithImages } from '@/app/dashboard/tasks/current/page';
import type { OT } from '@/app/dashboard/ots/page';
import { availableTasks } from '@/lib/constants';

interface ImageGalleryDialogProps {
  ot: OT;
  trigger: React.ReactNode;
}

interface ImageData {
  before: string[];
  after: string[];
}

export function ImageGalleryDialog({ ot, trigger }: ImageGalleryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [images, setImages] = useState<ImageData>({ before: [], after: [] });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const fetchImages = async () => {
        setIsLoading(true);
        try {
          const tasksQuery = query(collection(db, 'tasks'), where('otId', '==', ot.id));
          const snapshot = await getDocs(tasksQuery);
          const tasks = snapshot.docs.map(doc => doc.data() as CurrentTaskInfo & TaskWithImages);
          
          const beforeTaskName = availableTasks.find(t => t.id === 'desarmado_presupuesto')?.label;
          const afterTaskName = availableTasks.find(t => t.id === 'armado_ensayos')?.label;

          const beforeImages = tasks
            .filter(t => t.taskName === beforeTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);
            
          const afterImages = tasks
            .filter(t => t.taskName === afterTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);

          setImages({ before: beforeImages, after: afterImages });
        } catch (error) {
          console.error("Error fetching task images:", error);
        } finally {
          setIsLoading(false);
        }
      };
      fetchImages();
    }
  }, [isOpen, ot.id]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Registro Fotográfico: {ot.id}</DialogTitle>
          <DialogDescription>Cliente: {ot.cliente}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
            <div className="flex-grow flex items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        ) : (
            <div className="grid md:grid-cols-2 gap-6 overflow-y-auto pr-4 flex-grow">
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Antes (Desarmado y Presupuesto)</h3>
                    {images.before.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {images.before.map((src, index) => (
                                <div key={index} className="aspect-square relative rounded-md overflow-hidden">
                                    <Image src={src} alt={`Imagen de antes ${index + 1}`} fill className="object-cover" data-ai-hint="equipment before" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">No hay imágenes de "Antes".</p>
                    )}
                </div>
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Después (Armado / Ensayos)</h3>
                    {images.after.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {images.after.map((src, index) => (
                                <div key={index} className="aspect-square relative rounded-md overflow-hidden">
                                    <Image src={src} alt={`Imagen de después ${index + 1}`} fill className="object-cover" data-ai-hint="equipment after" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">No hay imágenes de "Después".</p>
                    )}
                </div>
            </div>
        )}
        <DialogFooter>
            <Button disabled><Download className="mr-2 h-4 w-4" /> Descargar Todo (.zip)</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
