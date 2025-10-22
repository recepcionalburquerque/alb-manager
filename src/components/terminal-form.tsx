// src/components/terminal-form.tsx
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
import type { Terminal } from '@/lib/types';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { useToast } from '@/hooks/use-toast';


const terminalSchema = z.object({
    tipo: z.enum(['Ojal', 'Pala', 'Tubo de Empalme'], { required_error: "Debe seleccionar un tipo." }),
    seccion: z.coerce.number().positive("La sección debe ser un número positivo.").optional(),
    diametroOjal: z.string().optional(),
    subtipo: z.enum(['Macho', 'Hembra']).optional(),
    ancho: z.coerce.number().optional(),
    cantidad: z.coerce.number().min(0, "La cantidad no puede ser negativa."),
    costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo."),
    stockMinimo: z.coerce.number().min(0, "El stock mínimo no puede ser negativo."),
}).superRefine((data, ctx) => {
    if (data.tipo === 'Ojal') {
        if (!data.seccion || data.seccion <= 0) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "La sección es requerida.", path: ["seccion"] });
        }
        if (!data.diametroOjal || data.diametroOjal.trim() === '') {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "El Ø del ojal es requerido.", path: ["diametroOjal"] });
        }
    }
    if (data.tipo === 'Tubo de Empalme') {
        if (!data.seccion || data.seccion <= 0) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "La sección es requerida.", path: ["seccion"] });
        }
    }
    if (data.tipo === 'Pala') {
        if (!data.subtipo) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "El subtipo es requerido.", path: ["subtipo"] });
        }
        if (!data.ancho || data.ancho <= 0) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "El ancho es requerido.", path: ["ancho"] });
        }
    }
});


type TerminalFormData = z.infer<typeof terminalSchema>;

interface TerminalFormProps {
    terminal?: Terminal;
    onSave: (data: Terminal) => Promise<void>;
}

export const TerminalForm = ({ terminal, onSave }: TerminalFormProps) => {
    const { toast } = useToast();
    const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<TerminalFormData>({
        resolver: zodResolver(terminalSchema),
        defaultValues: terminal ? { ...terminal, seccion: parseFloat(terminal.seccion) || undefined } : { tipo: 'Ojal', cantidad: 0, costoUnitario: 0, stockMinimo: 0 }
    });

    const tipoSeleccionado = watch('tipo');

    const onSubmit = async (data: TerminalFormData) => {
        let id: string;
        try {
            switch (data.tipo) {
                case 'Ojal': {
                    const seccionStr = String(data.seccion || '').replace('.', ',');
                    const diametroStr = (data.diametroOjal ?? '').replace('/', '-');
                    if (!seccionStr || !diametroStr) throw new Error("Datos incompletos para terminal Ojal.");
                    id = `${data.tipo}-${seccionStr}-${diametroStr}`;
                    break;
                }
                case 'Pala': {
                    const anchoStr = String(data.ancho || '');
                    const subtipoStr = data.subtipo || '';
                    if (!anchoStr || !subtipoStr) throw new Error("Datos incompletos para terminal Pala.");
                    id = `${data.tipo}-${subtipoStr}-${anchoStr}`;
                    break;
                }
                case 'Tubo de Empalme': {
                    const seccionStr = String(data.seccion || '').replace('.', ',');
                    if (!seccionStr) throw new Error("Datos incompletos para Tubo de Empalme.");
                    id = `${data.tipo}-${seccionStr}`;
                    break;
                }
                default:
                    throw new Error("Tipo de terminal no válido.");
            }
        } catch (error: any) {
            toast({
                title: "Error de Validación Interna",
                description: `Error al generar el ID: ${error.message}`,
                variant: "destructive",
            });
            return;
        }

        const finalData: Terminal = {
            ...terminal,
            id: terminal?.id || id.replace(/\s/g, '_').toUpperCase(),
            tipo: data.tipo,
            seccion: String(data.seccion || ''), // Store as string in Firestore
            diametroOjal: data.diametroOjal,
            subtipo: data.subtipo,
            ancho: data.ancho,
            cantidad: data.cantidad,
            costoUnitario: data.costoUnitario,
            stockMinimo: data.stockMinimo,
            ultimaActualizacion: Timestamp.now(),
        };
        
        try {
            await onSave(finalData);
        } catch (error: any) {
            console.error("Error saving terminal:", error);
            toast({
              title: "Error al Guardar",
              description: error.message || "No se pudo guardar el terminal. Revise la consola para más detalles.",
              variant: "destructive",
            });
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1">
                <Label htmlFor="tipo">Tipo de Terminal</Label>
                <Controller
                    name="tipo"
                    control={control}
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting || !!terminal}>
                            <SelectTrigger id="tipo"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Ojal">Ojal</SelectItem>
                                <SelectItem value="Pala">Pala</SelectItem>
                                <SelectItem value="Tubo de Empalme">Tubo de Empalme</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
                {errors.tipo && <p className="text-sm text-destructive">{errors.tipo.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(tipoSeleccionado === 'Ojal' || tipoSeleccionado === 'Tubo de Empalme') && (
                    <div className="space-y-1 animate-in fade-in-50">
                        <Label htmlFor="seccion">Sección del Cable (mm²)</Label>
                        <Input id="seccion" type="number" step="any" {...register('seccion')} placeholder="Ej: 2.5" disabled={isSubmitting || !!terminal} />
                        {errors.seccion && <p className="text-sm text-destructive">{errors.seccion.message}</p>}
                    </div>
                )}
                {tipoSeleccionado === 'Ojal' && (
                    <div className="space-y-1 animate-in fade-in-50">
                        <Label htmlFor="diametroOjal">Diámetro Ojal (pulgadas)</Label>
                        <Input id="diametroOjal" {...register('diametroOjal')} placeholder="Ej: 5/32" disabled={isSubmitting || !!terminal}/>
                        {errors.diametroOjal && <p className="text-sm text-destructive">{errors.diametroOjal.message}</p>}
                    </div>
                )}
                 {tipoSeleccionado === 'Pala' && (
                    <>
                        <div className="space-y-1 animate-in fade-in-50">
                            <Label htmlFor="subtipo">Subtipo</Label>
                            <Controller
                                name="subtipo"
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting || !!terminal}>
                                        <SelectTrigger id="subtipo"><SelectValue placeholder="Seleccione..."/></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Macho">Macho</SelectItem>
                                            <SelectItem value="Hembra">Hembra</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.subtipo && <p className="text-sm text-destructive">{errors.subtipo.message}</p>}
                        </div>
                         <div className="space-y-1 animate-in fade-in-50">
                            <Label htmlFor="ancho">Ancho (mm)</Label>
                            <Input id="ancho" type="number" step="any" {...register('ancho')} placeholder="Ej: 6.3" disabled={isSubmitting || !!terminal}/>
                            {errors.ancho && <p className="text-sm text-destructive">{errors.ancho.message}</p>}
                        </div>
                    </>
                 )}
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
