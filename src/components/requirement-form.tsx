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
import { addRequirement, updateRequirement, getOts } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { CheckCircle, Search, X } from 'lucide-react';
import { debounce } from 'lodash';
import { Separator } from './ui/separator';

const requirementFormSchema = z.object({
    // Creator fields
    type: z.enum(['Adquisición', 'Cotización'], { required_error: "Debe seleccionar un tipo." }),
    description: z.string().min(3, "La descripción es requerida."),
    otId: z.string().nullable().optional(),
    priority: z.enum(['Normal', 'Alto', 'Urgente']),
    
    // Buyer fields
    status: z.enum(['Solicitado', 'En Cotización', 'Cotizado', 'Pedido', 'Recibido']).optional(),
    purchaseProvider: z.string().optional(),
    purchaseCost: z.coerce.number().optional(),
    purchaseNotes: z.string().optional(),
});

type RequirementFormData = z.infer<typeof requirementFormSchema>;

interface RequirementFormProps {
    initialData?: Requirement | null;
    onFormSubmit: () => void;
}

export function RequirementForm({ initialData, onFormSubmit }: RequirementFormProps) {
    const { user } = useTabSession();
    const { toast } = useToast();
    const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<RequirementFormData>({
        resolver: zodResolver(requirementFormSchema),
        defaultValues: initialData || { type: 'Adquisición', description: '', priority: 'Normal', otId: null },
    });

    const [allOts, setAllOts] = useState<OT[]>([]);
    const [otSearchQuery, setOtSearchQuery] = useState(initialData?.otId || '');
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [searchMessage, setSearchMessage] = useState<string | null>(null);

    const isOtAssociated = !!watch('otId');
    const isBuyerEditing = (user?.role === 'Comprador' || user?.role === 'Administrador') && !!initialData;


    useEffect(() => {
        getOts().then(ots => setAllOts(ots.filter(ot => ot.status !== 'Finalizado')));
    }, []);

    const debouncedSearch = useCallback(
        debounce((query: string) => {
            if (!query) {
                setSelectedOt(null);
                setValue('otId', null);
                setSearchMessage(null);
                if (!initialData) setValue('priority', 'Normal');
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
                setValue('otId', null);
                if (!initialData) setValue('priority', 'Normal');
                setSearchMessage(results.length > 1 ? `${results.length} coincidencias. Sea más específico.` : 'OT no encontrada.');
            }
        }, 300),
        [allOts, setValue, initialData]
    );

    useEffect(() => {
        debouncedSearch(otSearchQuery);
    }, [otSearchQuery, debouncedSearch]);
    
     useEffect(() => {
        if (initialData && initialData.otId) {
            const ot = allOts.find(o => o.id === initialData.otId);
            if (ot) setSelectedOt(ot);
        }
    }, [initialData, allOts]);

    const handleFormSubmit = async (data: RequirementFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }

        try {
            if (initialData) {
                await updateRequirement(initialData.id, data);
                 toast({
                    title: (
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="font-semibold">Requerimiento Actualizado</span>
                        </div>
                    ),
                    description: `El requerimiento "${data.description}" ha sido actualizado.`,
                });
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
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
            {isBuyerEditing ? (
                 <div className="p-4 rounded-lg bg-muted/70 space-y-3">
                    <h4 className="font-semibold text-sm">Detalles de la Solicitud (Solo Lectura)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div><span className="text-muted-foreground">Requerimiento:</span> {initialData?.description}</div>
                        <div><span className="text-muted-foreground">Tipo:</span> {initialData?.type}</div>
                        <div><span className="text-muted-foreground">Asociado a:</span> {initialData?.otId ? `${initialData.otId} (${initialData.otCliente})` : 'Taller / Stock'}</div>
                        <div><span className="text-muted-foreground">Solicitante:</span> {initialData?.requesterName}</div>
                    </div>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Tipo de Requerimiento</Label>
                            <Controller name="type" control={control} render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Adquisición">Adquisición</SelectItem>
                                        <SelectItem value="Cotización">Cotización</SelectItem>
                                    </SelectContent>
                                </Select>
                            )} />
                            {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Asociar a OT (Opcional)</Label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input value={otSearchQuery} onChange={(e) => setOtSearchQuery(e.target.value)} placeholder="Buscar OT..." className="pl-10" />
                                {isOtAssociated && (
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6" onClick={handleClearOt}>
                                        <X className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                            {searchMessage && <p className="text-xs text-muted-foreground pt-1">{searchMessage}</p>}
                        </div>
                    </div>

                    {selectedOt && (
                        <div className="p-3 rounded-md border bg-muted/50 flex items-center gap-3 animate-in fade-in-50">
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold">OT Vinculada: {selectedOt.id} - {selectedOt.cliente}</p>
                                <p className="text-xs text-muted-foreground">{selectedOt.type} / {selectedOt.power} / {selectedOt.rpm} RPM</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label>Prioridad</Label>
                        <Controller name="priority" control={control} render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value} disabled={isOtAssociated}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Normal">Normal</SelectItem>
                                    <SelectItem value="Alto">Alto</SelectItem>
                                    <SelectItem value="Urgente">Urgente</SelectItem>
                                </SelectContent>
                            </Select>
                        )} />
                        {isOtAssociated && (<p className="text-xs text-muted-foreground pt-1">La prioridad se hereda automáticamente de la OT asociada.</p>)}
                    </div>
                    <div className="space-y-1.5">
                        <Label>Descripción del Material/Servicio</Label>
                        <Textarea {...register('description')} placeholder="Ej: Rodamientos SKF 6203 (x4). Sea lo más específico posible (medida, material, etc.)" />
                        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                    </div>
                </>
            )}

            {isBuyerEditing && (
                <div className="space-y-4 pt-2">
                    <Separator />
                     <div className="space-y-1.5">
                        <Label>Estado</Label>
                        <Controller name="status" control={control} render={({ field }) => (
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                     <SelectItem value="Solicitado">Solicitado</SelectItem>
                                    <SelectItem value="En Cotización">En Cotización</SelectItem>
                                    <SelectItem value="Cotizado">Cotizado</SelectItem>
                                    <SelectItem value="Pedido">Pedido</SelectItem>
                                    <SelectItem value="Recibido">Recibido</SelectItem>
                                </SelectContent>
                            </Select>
                        )} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Proveedor</Label>
                            <Input {...register('purchaseProvider')} placeholder="Nombre del proveedor" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Costo (AR$)</Label>
                            <Input {...register('purchaseCost')} type="number" placeholder="Ej: 150000" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Notas de Compra</Label>
                        <Textarea {...register('purchaseNotes')} placeholder="Añadir notas sobre la cotización, plazos de entrega, etc." />
                    </div>
                </div>
            )}
            <Button type="submit" className="w-full">
                {initialData ? 'Guardar Cambios' : 'Crear Requerimiento'}
            </Button>
        </form>
    );
}
