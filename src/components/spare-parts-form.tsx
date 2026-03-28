// src/components/spare-parts-form.tsx
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { addSparePartsVoucher } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import type { OT, SparePartItem } from '@/lib/types';

const sparePartFields = [
    { id: 'bornera', label: 'Cambio de Bornera' },
    { id: 'caja_conexion', label: 'Cambio Caja Conexión' },
    { id: 'rodamiento_lm', label: 'Rodamiento LM' },
    { id: 'rodamiento_lom', label: 'Rodamiento LOM' },
    { id: 'reten_lm', label: 'Retén/V-Ring LM' },
    { id: 'reten_lom', label: 'Retén/V-Ring LOM' },
    { id: 'rodamiento_caja_1', label: 'Rodamiento CAJA N°1' },
    { id: 'rodamiento_caja_2', label: 'Rodamiento CAJA N° 2' },
    { id: 'reten_caja_1', label: 'Retén/V-Ring CAJA N° 1' },
    { id: 'reten_caja_2', label: 'Retén/V-Ring CAJA N° 2' },
    { id: 'ventilador', label: 'Ventilador' },
    { id: 'condensador', label: 'Condensador' },
    { id: 'capuchon', label: 'Capuchón' },
    { id: 'alemites', label: 'Alemites' },
    { id: 'sello', label: 'Sello' },
    { id: 'impulsor', label: 'Impulsor' },
    { id: 'difusor', label: 'Difusor' },
    { id: 'otros', label: 'Otros' },
];

const formSchema = z.record(z.string());

type SparePartsFormData = z.infer<typeof formSchema>;

interface SparePartsFormProps {
    ot: OT;
    onFormSubmit: () => void;
}

export function SparePartsForm({ ot, onFormSubmit }: SparePartsFormProps) {
    const { user } = useTabSession();
    const { toast } = useToast();
    const { register, handleSubmit } = useForm<SparePartsFormData>({
        resolver: zodResolver(formSchema),
    });
    
    const handleFormSubmit = async (data: SparePartsFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }

        const items: SparePartItem[] = sparePartFields
            .map((field, index) => {
                const requestedValue = data[field.id as keyof SparePartsFormData] || '';
                return {
                    id: `${field.id}_${index}`,
                    solicitado_label: field.label, // "Rodamiento LM"
                    solicitado_value: requestedValue, // Lo que el operario escribió, ej: "6203 2RS"
                    entregado_value: requestedValue, // Por defecto igual al pedido
                    entregado_stockId: null,
                    reservado: false,
                    notes: '',
                };
            })
            .filter(item => item.solicitado_value.trim() !== '');


        if (items.length === 0) {
            toast({ title: "Vale Vacío", description: "Debe solicitar al menos un repuesto.", variant: "destructive" });
            return;
        }

        try {
            await addSparePartsVoucher(ot, items, user);
            toast({
                title: "Vale de Repuestos Creado",
                description: `Se ha enviado la solicitud para la OT ${ot.id}.`,
            });
            onFormSubmit();
        } catch (error) {
            console.error("Error creating spare parts voucher:", error);
            toast({ title: "Error", description: "No se pudo crear el vale de repuestos.", variant: "destructive" });
        }
    };
    
    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 max-h-[50vh] overflow-y-auto pr-3">
                {sparePartFields.map((field, index) => (
                    <div key={field.id} className="grid gap-1.5">
                        <Label htmlFor={field.id}>{`${index + 1}. ${field.label}`}</Label>
                        <Input id={field.id} {...register(field.id)} placeholder="Ej: 6203 2RS C3" />
                    </div>
                ))}
            </div>
             <Button type="submit" className="w-full">
                Guardar y Enviar a Compras
            </Button>
        </form>
    );
}
