// src/components/sello-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Sello } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const selloSchema = z.object({
    diametroEje: z.coerce.number().positive("El diámetro debe ser un número positivo."),
    tipo: z.enum(['AF', 'Cónico'], { required_error: "Debe seleccionar un tipo." }),
    proveedorMarca: z.string().optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type SelloFormData = z.infer<typeof selloSchema>;

interface SelloFormProps {
    sello?: Sello;
    onSave: (data: Sello) => Promise<void>;
}

export const SelloForm = ({ sello, onSave }: SelloFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<SelloFormData>({
        resolver: zodResolver(selloSchema),
        defaultValues: sello || { tipo: 'AF', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: SelloFormData) => {
        const finalData: Sello = {
            ...sello,
            id: sello?.id || `${data.diametroEje}-${data.tipo}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="diametroEje">Diámetro de Eje (Ø)</Label>
                    <Input id="diametroEje" type="number" step="any" {...register('diametroEje')} placeholder="Ej: 24" />
                    {errors.diametroEje && <p className="text-sm text-destructive">{errors.diametroEje.message}</p>}
                </div>
                 <div className="space-y-1">
                    <Label htmlFor="tipo">Tipo de Sello</Label>
                    <Controller
                        name="tipo"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="tipo"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="AF">AF</SelectItem>
                                    <SelectItem value="Cónico">Cónico</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.tipo && <p className="text-sm text-destructive">{errors.tipo.message}</p>}
                </div>
                <div className="sm:col-span-2 space-y-1">
                    <Label htmlFor="proveedorMarca">Proveedor/Marca (Opcional)</Label>
                    <Input id="proveedorMarca" {...register('proveedorMarca')} placeholder="Ej: SKF" />
                    {errors.proveedorMarca && <p className="text-sm text-destructive">{errors.proveedorMarca.message}</p>}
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
