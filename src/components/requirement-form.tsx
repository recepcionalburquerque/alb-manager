// src/components/requirement-form.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { type OT, type Priority } from '@/app/dashboard/ots/page';
import { type Requirement } from '@/app/dashboard/requirements/page';
import { addRequirement, getOts } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { CheckCircle, Search, X } from 'lucide-react';
import { debounce } from 'lodash';

const requirementFormSchema = z.object({
    type: z.enum(['Adquisición', 'Cotización'], { required_error: "Debe seleccionar un tipo." }),
    description: z.string().min(3, "La descripción es requerida."),
    otId: z.string().optional(),
    priority: z.enum(['Normal', 'Alto', 'Urgente']),
    // Buyer fields (optional for creation)
    purchaseProvider: z.string().optional(),
    purchaseCost: z.number().optional(),
    purchaseNotes: z.string().optional(),
});

type RequirementFormData = z.infer<typeof requirementFormSchema>;

interface RequirementFormProps {
    initialData?: Requirement | null;
    onFormSubmit: () => void;
}

const defaultValues: RequirementFormData = {
    type: 'Adquisición',
    description: '',
    priority: 'Normal',
};

export function RequirementForm({ initialData, onFormSubmit }: RequirementFormProps) {
    const { user } = useTabSession();
    const { toast } = useToast();
    const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<RequirementFormData>({
        resolver: zodResolver(requirementFormSchema),
        defaultValues: initialData || defaultValues,
    });

    const [allOts, setAllOts] = useState<OT[]>([]);
    const [otSearchQuery, setOtSearchQuery] = useState(initialData?.otId || '');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [searchMessage, setSearchMessage] = useState<string | null>(null);

    const isOtAssociated = !!watch('otId');

    useEffect(() => {
        getOts().then(ots => setAllOts(ots.filter(ot => ot.status !== 'Finalizado')));
    }, []);

    const debouncedSearch = useCallback(
        debounce((query: string) => {
            if (!query) {
                setSelectedOt(null);
                setValue('otId', '');
                setSearchMessage(null);
                return;
            }
            const results = allOts.filter(ot => ot.id.toLowerCase().includes(query.toLowerCase()));
            if (results.length === 1) {
                const ot = results[0];
                setSelectedOt(ot);
                setValue('otId', ot.id);
                setValue('priority', ot.prioridad || 'Normal');
                setSearchMessage(null);
            } else {
                setSelectedOt(null);
                setValue('otId', '');
                setSearchMessage(results.length > 1 ? `${results.length} coincidencias. Sea más específico.` : 'OT no encontrada.');
            }
        }, 300),
        [allOts, setValue]
    );

    useEffect(() => {
        debouncedSearch(otSearchQuery);
    }, [otSearchQuery, debouncedSearch]);

    const handleFormSubmit = async (data: RequirementFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }

        try {
            if (initialData) {
                // Update logic will go here in Phase 3
            } else {
                await addRequirement(data, user, selectedOt);
                toast({
                    title: (
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="font-semibold">Requerimiento Creado</span>
                        </div>
                    ),
                    description: `El requerimiento "${data.description}" ha sido añadido a la lista.`,
                });
            }
            onFormSubmit();
        } catch (error) {
            console.error("Error saving requirement:", error);
            toast({ title: "Error", description: "No se pudo guardar el requerimiento.", variant: "destructive" });
        }
    };
    
    const handleClearOt = () => {
        setOtSearchQuery('');
        setSelectedOt(null);
        setValue('otId', '');
        setValue('priority', 'Normal');
        setSearchMessage(null);
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label>Tipo de Requerimiento</Label>
                    <Controller
                        name="type"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Adquisición">Adquisición</SelectItem>
                                    <SelectItem value="Cotización">Cotización</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
                </div>
                <div className="space-y-1.5">
                    <Label>Asociar a OT (Opcional)</Label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={otSearchQuery}
                            onChange={(e) => setOtSearchQuery(e.target.value)}
                            placeholder="Buscar OT..."
                            className="pl-10"
                        />
                         {isOtAssociated && (
                            <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6" 
                                onClick={handleClearOt}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                     {searchMessage && <p className="text-xs text-muted-foreground pt-1">{searchMessage}</p>}
                </div>
            </div>
            <div className="space-y-1.5">
                <Label>Prioridad</Label>
                <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value} disabled={isOtAssociated}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Alto">Alto</SelectItem>
                                <SelectItem value="Urgente">Urgente</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
                 {isOtAssociated && (
                    <p className="text-xs text-muted-foreground pt-1">
                        La prioridad se hereda automáticamente de la OT asociada.
                    </p>
                )}
            </div>
            <div className="space-y-1.5">
                <Label>Descripción del Material/Servicio</Label>
                <Textarea {...register('description')} placeholder="Ej: Rodamientos SKF 6203 (x4 unidades)" />
                {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
            </div>
            <Button type="submit" className="w-full">
                {initialData ? 'Guardar Cambios' : 'Crear Requerimiento'}
            </Button>
        </form>
    );
}
