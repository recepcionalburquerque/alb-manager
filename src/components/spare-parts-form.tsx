// src/components/spare-parts-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, Loader2 } from 'lucide-react';
import { addSparePartsVoucher } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import { useState, useEffect } from 'react';
import type { OT, SparePartItem } from '@/lib/types';

const sparePartFields = [
    { id: 'bornera', label: 'Cambio de Bornera' },
    { id: 'caja_conexion', label: 'Cambio Caja Conexión' },
    { id: 'rodamiento_lm', label: 'Rodamiento LM' },
    { id: 'rodamiento_lom', label: 'Rodamiento LOM' },
    { id: 'ventilador', label: 'Ventilador' },
    { id: 'reten_lm', label: 'Retén/V-Ring LM' },
    { id: 'reten_lom', label: 'Retén/V-Ring LOM' },
    { id: 'condensador', label: 'Condensador' },
    { id: 'capuchon', label: 'Capuchón' },
    { id: 'alemites', label: 'Alemites' },
    { id: 'sello', label: 'Sello' },
    { id: 'impulsor', label: 'Impulsor' },
    { id: 'difusor', label: 'Difusor' },
    { id: 'suplemento_sello', label: 'Suplemento Sello' },
    { id: 'otros', label: 'Otros' },
];

const formSchema = z.object({
  ...Object.fromEntries(sparePartFields.map(field => [field.id, z.string().optional()])),
});

type SparePartsFormData = z.infer<typeof formSchema>;

interface SparePartsFormProps {
    ot: OT;
    onFormSubmit: () => void;
}

export function SparePartsForm({ ot, onFormSubmit }: SparePartsFormProps) {
    const { user } = useTabSession();
    const { toast } = useToast();
    const { register, handleSubmit, setValue, getValues, formState: { errors } } = useForm<SparePartsFormData>({
        resolver: zodResolver(formSchema),
    });
    
    const [shortcut, setShortcut] = useState('');

    useEffect(() => {
        const values = getValues();
        const shortcutString = sparePartFields.map(field => values[field.id as keyof SparePartsFormData] || '0').join(';');
        setShortcut(shortcutString);
    }, [getValues]);


    const handleShortcutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newShortcut = e.target.value;
        setShortcut(newShortcut);
        
        const values = newShortcut.split(';');
        sparePartFields.forEach((field, index) => {
            const value = values[index]?.trim() || '';
            const finalValue = value === '0' ? '' : value;
            setValue(field.id as keyof SparePartsFormData, String(finalValue));
        });
    };
    
    const handleFormSubmit = async (data: SparePartsFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }

        const items: SparePartItem[] = sparePartFields
            .map((field, index) => ({
                id: `${field.id}_${index}`,
                solicitado_label: field.label,
                entregado_value: data[field.id as keyof SparePartsFormData] || '',
                entregado_stockId: null,
                reservado: false,
                notes: '',
            }))
            .filter(item => item.entregado_value.trim() !== '');


        if (items.length === 0) {
            toast({ title: "Vale Vacío", description: "Debe solicitar al menos un repuesto.", variant: "destructive" });
            return;
        }

        try {
            await addSparePartsVoucher(ot, items, user);
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Vale de Repuestos Creado</span></div>,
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
             <div className="grid gap-2">
                <Label htmlFor="shortcut-input">Atajo Rápido (separado por ";")</Label>
                <Input
                    id="shortcut-input"
                    placeholder="Ej: 0;0;6203 2RS;6205 2RS;..."
                    value={shortcut}
                    onChange={handleShortcutChange}
                />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 max-h-[50vh] overflow-y-auto pr-3">
                {sparePartFields.map((field, index) => (
                    <div key={field.id} className="grid gap-1.5">
                        <Label htmlFor={field.id}>{`${index + 1}. ${field.label}`}</Label>
                        <Input id={field.id} {...register(field.id as keyof SparePartsFormData)} />
                    </div>
                ))}
            </div>
             <Button type="submit" className="w-full">
                Guardar y Enviar a Compras
            </Button>
        </form>
    );
}
