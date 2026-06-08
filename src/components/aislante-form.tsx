// src/components/aislante-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { Aislante } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

const aislanteSchema = z.object({
    tipo: z.enum(['NPN', 'DMD', 'NOMEX', 'AMA'], { required_error: "Debe seleccionar un tipo." }),
    espesor: z.coerce.number().positive("El espesor debe ser un número positivo."),
    proveedor: z.string().min(1, "El proveedor es requerido."),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
});

type AislanteFormData = z.infer<typeof aislanteSchema>;

interface AislanteFormProps {
    aislante?: Aislante;
    onSave: (data: Aislante) => Promise<void>;
}

export const AislanteForm = ({ aislante, onSave }: AislanteFormProps) => {
    const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<AislanteFormData>({
        resolver: zodResolver(aislanteSchema),
        defaultValues: aislante || { tipo: 'NPN', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const onSubmit = async (data: AislanteFormData) => {
        const finalData: Aislante = {
            ...aislante,
            id: aislante?.id || `${data.tipo}-${data.espesor}-${data.proveedor}`,
            ...data,
            ultimaActualizacion: Timestamp.now(),
        };
        await onSave(finalData);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="tipo">Tipo</Label>
                    <Controller
                        name="tipo"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="tipo"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="NPN">NPN (Nomex-Poliéster-Nomex)</SelectItem>
                                    <SelectItem value="DMD">DMD (Dacron-Mylar-Dacron)</SelectItem>
                                    <SelectItem value="NOMEX">NOMEX</SelectItem>
                                    <SelectItem value="AMA">AMA (Aramida-Mylar-Aramida)</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.tipo && <p className="text-sm text-destructive">{errors.tipo.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="espesor">Espesor (mm)</Label>
                    <Input id="espesor" type="number" step="0.01" {...register('espesor')} />
                    {errors.espesor && <p className="text-sm text-destructive">{errors.espesor.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="proveedor">Proveedor</Label>
                    <Input id="proveedor" {...register('proveedor')} />
                    {errors.proveedor && <p className="text-sm text-destructive">{errors.proveedor.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="cantidad">Cantidad (Kg)</Label>
                    <Input id="cantidad" type="number" step="0.01" {...register('cantidad')} />
                    {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="costoUnitario">Costo por Kg (AR$)</Label>
                    <Input id="costoUnitario" type="number" step="0.01" {...register('costoUnitario')} />
                    {errors.costoUnitario && <p className="text-sm text-destructive">{errors.costoUnitario.message}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor="stockMinimo">Stock Mínimo (Kg)</Label>
                    <Input id="stockMinimo" type="number" step="0.01" {...register('stockMinimo')} />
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
