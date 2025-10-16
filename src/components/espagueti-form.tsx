// src/components/espagueti-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Espagueti } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const espaguetiSchema = z.object({
    diametro: z.coerce.number().positive("El diámetro debe ser un número positivo."),
    clase: z.enum(['F', 'H'], { required_error: "Debe seleccionar una clase." }),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type EspaguetiFormData = z.infer<typeof espaguetiSchema>;

interface EspaguetiFormProps {
    espagueti?: Espagueti;
    onSave: (data: Espagueti) => Promise<void>;
}

export const EspaguetiForm = ({ espagueti, onSave }: EspaguetiFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<EspaguetiFormData>({
        resolver: zodResolver(espaguetiSchema),
        defaultValues: espagueti || { clase: 'F', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: EspaguetiFormData) => {
        const finalData: Espagueti = {
            ...espagueti,
            id: espagueti?.id || `${data.diametro}-${data.clase}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="diametro">Diámetro (mm)</Label>
                    <Input id="diametro" type="number" step="0.1" {...register('diametro')} placeholder="Ej: 1.5" />
                    {errors.diametro && <p className="text-sm text-destructive">{errors.diametro.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="clase">Clase Térmica</Label>
                    <Controller
                        name="clase"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="clase"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="F">Clase F (155°C)</SelectItem>
                                    <SelectItem value="H">Clase H (180°C)</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.clase && <p className="text-sm text-destructive">{errors.clase.message}</p>}
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
                 <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad (unidades)</Label>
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
