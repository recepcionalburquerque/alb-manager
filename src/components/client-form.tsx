// src/components/client-form.tsx
'use client';

import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { availableTasks } from '@/lib/constants';
import { Checkbox } from './ui/checkbox';
import { Trash2, PlusCircle, CheckCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { doc, setDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Separator } from './ui/separator';

const specificationSchema = z.object({
    tasks: z.array(z.string()).min(1, "Debe seleccionar al menos una tarea."),
    description: z.string().min(1, "La descripción es requerida."),
    autoSelectTask: z.boolean().default(false),
});

const clientFormSchema = z.object({
    name: z.string().min(1, 'El nombre del cliente es requerido.'),
    specifications: z.array(specificationSchema).optional(),
});

export type Specification = z.infer<typeof specificationSchema>;
export type Client = z.infer<typeof clientFormSchema>;
export interface ClientWithId extends Client {
    id: string;
}

interface ClientFormProps {
    initialData?: ClientWithId | null;
    onFormSubmit: () => void;
}

const defaultValues: Client = {
    name: '',
    specifications: [],
};

export function ClientForm({ initialData, onFormSubmit }: ClientFormProps) {
    const { toast } = useToast();
    const { register, handleSubmit, control, formState: { errors }, reset } = useForm<Client>({
        resolver: zodResolver(clientFormSchema),
        defaultValues: initialData || defaultValues,
    });
    
    const { fields, append, remove } = useFieldArray({
        control,
        name: "specifications",
    });

    const handleFormSubmit = async (data: Client) => {
        try {
            if (initialData) {
                // Update existing client
                const clientRef = doc(db, 'clients', initialData.id);
                await setDoc(clientRef, data, { merge: true });
                toast({ 
                    title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Cliente Actualizado</span>
                        </div>
                    ), 
                    description: `Los datos de ${data.name} han sido actualizados.` });
            } else {
                // Add new client
                await addDoc(collection(db, 'clients'), data);
                toast({ 
                     title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Cliente Creado</span>
                        </div>
                    ), 
                    description: `El cliente ${data.name} ha sido añadido al catálogo.` });
            }
            onFormSubmit();
            reset(defaultValues);
        } catch (error) {
            console.error("Error saving client:", error);
            toast({ title: "Error", description: "No se pudo guardar el cliente.", variant: "destructive" });
        }
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 pt-4">
            <div className="grid gap-2">
                <Label htmlFor="client-name">Nombre del Cliente</Label>
                <Input id="client-name" {...register('name')} placeholder="Ej: Acindar" />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            
            <div className="space-y-4">
                <Label>Condiciones Específicas</Label>
                {fields.map((field, index) => (
                    <div key={field.id} className="grid gap-4 rounded-lg border p-4 relative">
                        <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
                            <Trash2 className="h-4 w-4 text-destructive"/>
                        </Button>
                        <div className="grid gap-2">
                            <Label htmlFor={`spec-${index}-tasks`}>Mostrar durante la(s) tarea(s)</Label>
                            <Controller
                                control={control}
                                name={`specifications.${index}.tasks`}
                                render={({ field: { onChange, value } }) => (
                                    <Select onValueChange={(val) => onChange(val ? [val] : [])} value={value?.[0] || ''}>
                                        <SelectTrigger id={`spec-${index}-tasks`}>
                                            <SelectValue placeholder="Seleccione una tarea..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableTasks.map(task => (
                                                <SelectItem key={task.id} value={task.id}>{task.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                             {errors.specifications?.[index]?.tasks && <p className="text-sm text-destructive">{errors.specifications?.[index]?.tasks?.message}</p>}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor={`spec-${index}-description`}>Descripción de la Condición</Label>
                            <Textarea id={`spec-${index}-description`} {...register(`specifications.${index}.description`)} placeholder="Ej: Usar siempre rodamientos SKF." />
                             {errors.specifications?.[index]?.description && <p className="text-sm text-destructive">{errors.specifications?.[index]?.description?.message}</p>}
                        </div>
                         <div className="flex items-center space-x-2">
                            <Controller
                                control={control}
                                name={`specifications.${index}.autoSelectTask`}
                                render={({ field: { onChange, value, ref } }) => (
                                    <Checkbox
                                        id={`spec-${index}-autoSelect`}
                                        checked={value}
                                        onCheckedChange={onChange}
                                        ref={ref}
                                    />
                                )}
                            />
                            <Label htmlFor={`spec-${index}-autoSelect`} className="text-sm font-normal">
                                Marcar esta tarea automáticamente al crear una OT para este cliente.
                            </Label>
                        </div>
                    </div>
                ))}
                <Button type="button" variant="outline" onClick={() => append({ tasks: [], description: '', autoSelectTask: false })}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Condición
                </Button>
            </div>
            <Separator />
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                {initialData ? 'Guardar Cambios' : 'Crear Cliente'}
            </Button>
        </form>
    );
}
