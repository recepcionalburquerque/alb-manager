// src/components/bornera-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Bornera } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const borneraSchema = z.object({
    modelo: z.string().min(1, "El modelo es requerido."),
    marca: z.enum(['WEG', 'Genérica'], { required_error: "Debe seleccionar una marca." }),
    alto: z.coerce.number().positive("El alto debe ser un número positivo."),
    largo: z.coerce.number().positive("El largo debe ser un número positivo."),
    ancho: z.coerce.number().positive("El ancho debe ser un número positivo."),
    distanciaAnclaje: z.coerce.number().positive("La distancia de anclaje debe ser positiva."),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type BorneraFormData = z.infer<typeof borneraSchema>;

interface BorneraFormProps {
    bornera?: Bornera;
    onSave: (data: Bornera) => Promise<void>;
}

export const BorneraForm = ({ bornera, onSave }: BorneraFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<BorneraFormData>({
        resolver: zodResolver(borneraSchema),
        defaultValues: bornera || { marca: 'Genérica', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: BorneraFormData) => {
        const cleanedModelo = data.modelo.replace(/-/g, '').toUpperCase();
        const finalData: Bornera = {
            ...bornera,
            id: bornera?.id || `${cleanedModelo}-${data.marca}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="modelo">Modelo</Label>
                    <Input id="modelo" {...register('modelo')} placeholder="Ej: K1-M4" />
                    {errors.modelo && <p className="text-sm text-destructive">{errors.modelo.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="marca">Marca</Label>
                    <Controller
                        name="marca"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="marca"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WEG">WEG</SelectItem>
                                    <SelectItem value="Genérica">Genérica</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.marca && <p className="text-sm text-destructive">{errors.marca.message}</p>}
                </div>
            </div>
            <div className="p-4 border rounded-md">
                <p className="text-sm font-medium mb-3">Dimensiones (en mm)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                        <Label htmlFor="alto">Alto</Label>
                        <Input id="alto" type="number" step="0.01" {...register('alto')} />
                        {errors.alto && <p className="text-xs text-destructive">{errors.alto.message}</p>}
                    </div>
                     <div className="space-y-1">
                        <Label htmlFor="largo">Largo</Label>
                        <Input id="largo" type="number" step="0.01" {...register('largo')} />
                        {errors.largo && <p className="text-xs text-destructive">{errors.largo.message}</p>}
                    </div>
                     <div className="space-y-1">
                        <Label htmlFor="ancho">Ancho</Label>
                        <Input id="ancho" type="number" step="0.01" {...register('ancho')} />
                        {errors.ancho && <p className="text-xs text-destructive">{errors.ancho.message}</p>}
                    </div>
                     <div className="space-y-1">
                        <Label htmlFor="distanciaAnclaje">Anclaje</Label>
                        <Input id="distanciaAnclaje" type="number" step="0.01" {...register('distanciaAnclaje')} />
                        {errors.distanciaAnclaje && <p className="text-xs text-destructive">{errors.distanciaAnclaje.message}</p>}
                    </div>
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                 <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad</Label>
                    <Input id="cantidad" type="number" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo Unitario (AR$)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo</Label>
                    <Input id="stockMinimo" type="number" {...register('stockMinimo')} />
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
