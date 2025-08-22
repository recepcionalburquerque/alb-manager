// src/components/cable-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp, doc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Cable } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const cableSchema = z.object({
    seccion: z.string().min(1, "La sección es requerida. Ej: 2.5mm²").toUpperCase(),
    aplicacion: z.enum(['Bobinados', 'Soldadura', 'Otra']).optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type CableFormData = z.infer<typeof cableSchema>;

interface CableFormProps {
    cable?: Cable;
    onSave: (data: Cable) => Promise<void>;
}

export const CableForm = ({ cable, onSave }: CableFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<CableFormData>({
        resolver: zodResolver(cableSchema),
        defaultValues: cable || { aplicacion: 'Bobinados', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: CableFormData) => {
        const docRef = cable ? doc(db, 'almacen_cables', cable.id) : doc(collection(db, 'almacen_cables'));
        
        const finalData: Cable = {
            ...cable,
            id: docRef.id,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="seccion">Sección</Label>
                    <Input id="seccion" {...register('seccion')} placeholder="Ej: 2.5mm² o 2x1.5mm²" />
                    {errors.seccion && <p className="text-sm text-destructive">{errors.seccion.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="aplicacion">Aplicación (Opcional)</Label>
                    <Controller
                        name="aplicacion"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="aplicacion"><SelectValue placeholder="Seleccione una aplicación..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Bobinados">Bobinados</SelectItem>
                                    <SelectItem value="Soldadura">Soldadura</SelectItem>
                                    <SelectItem value="Otra">Otra</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
                 <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad (m)</Label>
                    <Input id="cantidad" type="number" step="any" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo por Metro (AR$)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo (m)</Label>
                    <Input id="stockMinimo" type="number" step="any" {...register('stockMinimo')} />
                    {errors.stockMinimo && <p className="text-sm text-destructive">{errors.stockMinimo.message}</p>}
                </div>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
            </Button>
        </form>
    );
};
