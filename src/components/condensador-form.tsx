// src/components/condensador-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Condensador } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const condensadorSchema = z.object({
    capacidad: z.string().min(1, "La capacidad es requerida (ej: 25 o 200-240)."),
    voltaje: z.string().min(1, "El voltaje es requerido."),
    marca: z.string().min(1, "La marca es requerida.").toUpperCase(),
    aplicacion: z.enum(['Arranque', 'Trabajo'], { required_error: "Debe seleccionar una aplicación."}),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type CondensadorFormData = z.infer<typeof condensadorSchema>;

interface CondensadorFormProps {
    condensador?: Condensador;
    onSave: (data: Condensador) => Promise<void>;
}

export const CondensadorForm = ({ condensador, onSave }: CondensadorFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<CondensadorFormData>({
        resolver: zodResolver(condensadorSchema),
        defaultValues: condensador || { aplicacion: 'Trabajo', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: CondensadorFormData) => {
        const finalData: Condensador = {
            ...condensador,
            id: condensador?.id || `${data.capacidad}-${data.marca}`.replace(/\s/g, '_'),
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="aplicacion">Aplicación</Label>
                    <Controller
                        name="aplicacion"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="aplicacion"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Trabajo">Trabajo (Valor Fijo)</SelectItem>
                                    <SelectItem value="Arranque">Arranque (Rango)</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.aplicacion && <p className="text-sm text-destructive">{errors.aplicacion.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="capacidad">Capacidad (uF)</Label>
                    <Input id="capacidad" {...register('capacidad')} placeholder="Ej: 25 o 200-240" />
                    {errors.capacidad && <p className="text-sm text-destructive">{errors.capacidad.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="voltaje">Voltaje (ej: 450V)</Label>
                    <Input id="voltaje" {...register('voltaje')} />
                    {errors.voltaje && <p className="text-sm text-destructive">{errors.voltaje.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="marca">Marca</Label>
                    <Input id="marca" {...register('marca')} />
                    {errors.marca && <p className="text-sm text-destructive">{errors.marca.message}</p>}
                </div>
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
                <div className="sm:col-span-2 space-y-1">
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
