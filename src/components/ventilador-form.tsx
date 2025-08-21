// src/components/ventilador-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Ventilador } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const ventiladorSchema = z.object({
    diametroEje: z.coerce.number().positive("El Ø del eje debe ser un número positivo."),
    diametroExterior: z.coerce.number().positive("El Ø exterior debe ser un número positivo."),
    marca: z.enum(['WEG', 'Genérica'], { required_error: "Debe seleccionar una marca." }),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type VentiladorFormData = z.infer<typeof ventiladorSchema>;

interface VentiladorFormProps {
    ventilador?: Ventilador;
    onSave: (data: Ventilador) => Promise<void>;
}

export const VentiladorForm = ({ ventilador, onSave }: VentiladorFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<VentiladorFormData>({
        resolver: zodResolver(ventiladorSchema),
        defaultValues: ventilador || { marca: 'Genérica', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: VentiladorFormData) => {
        const finalData: Ventilador = {
            ...ventilador,
            id: ventilador?.id || `${data.diametroEje}x${data.diametroExterior}-${data.marca}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="diametroEje">Ø Eje (mm)</Label>
                    <Input id="diametroEje" type="number" step="any" {...register('diametroEje')} placeholder="Ej: 25" />
                    {errors.diametroEje && <p className="text-sm text-destructive">{errors.diametroEje.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="diametroExterior">Ø Exterior (mm)</Label>
                    <Input id="diametroExterior" type="number" step="any" {...register('diametroExterior')} placeholder="Ej: 180" />
                    {errors.diametroExterior && <p className="text-sm text-destructive">{errors.diametroExterior.message}</p>}
                </div>
                 <div className="sm:col-span-2 space-y-1">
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
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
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
