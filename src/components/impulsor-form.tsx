// src/components/impulsor-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Impulsor } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { Textarea } from './ui/textarea';

const impulsorSchema = z.object({
    codigoInterno: z.string().min(1, "El código es requerido.").toUpperCase(),
    modelosCompatibles: z.string().min(1, "Especifique al menos un modelo compatible."),
    diametroExterior: z.coerce.number().positive("El Ø exterior debe ser un número positivo."),
    material: z.enum(['Noryl', 'Bronce'], { required_error: "Debe seleccionar un material." }),
    marca: z.string().optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type ImpulsorFormData = z.infer<typeof impulsorSchema>;

interface ImpulsorFormProps {
    impulsor?: Impulsor;
    onSave: (data: Impulsor) => Promise<void>;
}

export const ImpulsorForm = ({ impulsor, onSave }: ImpulsorFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<ImpulsorFormData>({
        resolver: zodResolver(impulsorSchema),
        defaultValues: impulsor || { material: 'Noryl', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: ImpulsorFormData) => {
        const finalData: Impulsor = {
            ...impulsor,
            id: data.codigoInterno,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="codigoInterno">Código Interno / SKU</Label>
                    <Input id="codigoInterno" {...register('codigoInterno')} placeholder="Ej: IMP-001" disabled={!!impulsor} />
                    {errors.codigoInterno && <p className="text-sm text-destructive">{errors.codigoInterno.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="marca">Marca (Opcional)</Label>
                    <Input id="marca" {...register('marca')} placeholder="Ej: Czerweny" />
                </div>
                <div className="sm:col-span-2 space-y-1">
                    <Label htmlFor="modelosCompatibles">Modelos Compatibles (separados por coma)</Label>
                    <Textarea id="modelosCompatibles" {...register('modelosCompatibles')} placeholder="Ej: Tauro V2, Czerweny Z4, 50-32-200-1" />
                    {errors.modelosCompatibles && <p className="text-sm text-destructive">{errors.modelosCompatibles.message}</p>}
                </div>
            </div>
            <div className="p-4 border rounded-md">
                <p className="text-sm font-medium mb-3">Datos Técnicos</p>
                <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <Label htmlFor="diametroExterior">Ø Exterior (mm)</Label>
                        <Input id="diametroExterior" type="number" step="any" {...register('diametroExterior')} />
                        {errors.diametroExterior && <p className="text-sm text-destructive">{errors.diametroExterior.message}</p>}
                    </div>
                     <div className="space-y-1">
                        <Label htmlFor="material">Material</Label>
                        <Controller
                            name="material"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger id="material"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Noryl">Noryl</SelectItem>
                                        <SelectItem value="Bronce">Bronce</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {errors.material && <p className="text-sm text-destructive">{errors.material.message}</p>}
                    </div>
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
