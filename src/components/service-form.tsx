// src/components/service-form.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getClients } from '@/lib/firestore';
import type { ClientWithId } from './client-form';
import { debounce } from 'lodash';
import { type Priority } from '@/app/dashboard/ots/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface ServiceFormProps {
    onSubmit: (data: any) => void;
}

const serviceFormSchema = z.object({
    cliente: z.string().min(1, 'El cliente es requerido.'),
    observaciones: z.string().min(1, 'La descripción del servicio es requerida.'),
    prioridad: z.enum(['Normal', 'Alto', 'Urgente']).default('Normal'),
});

type ServiceFormData = z.infer<typeof serviceFormSchema>;

const defaultValues: ServiceFormData = {
    cliente: '',
    observaciones: '',
    prioridad: 'Normal',
};

export function ServiceForm({ onSubmit }: ServiceFormProps) {
    const { register, handleSubmit, control, setValue, formState: { errors } } = useForm<ServiceFormData>({
        resolver: zodResolver(serviceFormSchema),
        defaultValues,
    });
    
    const [allClients, setAllClients] = useState<ClientWithId[]>([]);
    const [clientSearch, setClientSearch] = useState('');
    const [clientSuggestions, setClientSuggestions] = useState<ClientWithId[]>([]);

    useEffect(() => {
        getClients().then(setAllClients);
    }, []);

    const debouncedClientSearch = useCallback(
        debounce((query: string) => {
            if (query && query.length > 1) {
                setClientSuggestions(allClients.filter(client =>
                    client.name.toLowerCase().includes(query.toLowerCase())
                ));
            } else {
                setClientSuggestions([]);
            }
        }, 300),
        [allClients]
    );

    useEffect(() => {
        debouncedClientSearch(clientSearch);
    }, [clientSearch, debouncedClientSearch]);
    
    const handleClientSelect = (client: ClientWithId) => {
        setValue('cliente', client.name);
        setClientSearch(client.name);
        setClientSuggestions([]);
    };
    
    const showSuggestions = clientSuggestions.length > 0 && clientSuggestions.some(c => c.name.toLowerCase() !== clientSearch.toLowerCase());

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <div className="grid gap-2 relative">
                <Label htmlFor="cliente-service">Cliente</Label>
                <Input 
                    id="cliente-service" 
                    {...register('cliente')}
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Buscar o añadir cliente" 
                    autoComplete="off"
                />
                {showSuggestions && (
                    <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg">
                        {clientSuggestions.map(client => (
                            <div 
                                key={client.id}
                                className="p-2 hover:bg-muted cursor-pointer"
                                onClick={() => handleClientSelect(client)}
                            >
                                {client.name}
                            </div>
                        ))}
                    </div>
                )}
                {errors.cliente && <p className="text-sm text-destructive">{errors.cliente.message}</p>}
            </div>

            <div className="grid gap-2">
                <Label htmlFor="observaciones-service">Descripción del Servicio</Label>
                <Textarea 
                    id="observaciones-service" 
                    {...register('observaciones')} 
                    placeholder="Ej: Medición de vibraciones en motor de cinta transportadora." 
                />
                {errors.observaciones && <p className="text-sm text-destructive">{errors.observaciones.message}</p>}
            </div>

            <div className="grid gap-2">
                <Label htmlFor="ot-priority-service">Prioridad</Label>
                 <Controller
                    name="prioridad"
                    control={control}
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger id="ot-priority-service"><SelectValue placeholder="Seleccione Prioridad" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Alto">Alto</SelectItem>
                                <SelectItem value="Urgente">Urgente</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
                {errors.prioridad && <p className="text-sm text-destructive">{errors.prioridad.message}</p>}
            </div>
            
            <Button type="submit" className="w-full">
                Registrar Servicio
            </Button>
        </form>
    );
}
