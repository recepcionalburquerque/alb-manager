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
import { getClients, getNextOtNumber } from '@/lib/firestore';
import { debounce } from 'lodash';
import { type ClientWithId, type Priority } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { userDatabase } from '@/lib/mock-data';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Loader2 } from 'lucide-react';


interface ServiceFormProps {
    onSubmit: (data: any) => void;
    busyOperators: string[];
}

const serviceFormSchema = z.object({
    id: z.string().min(1, 'El número de OT es requerido.'),
    cliente: z.string().min(1, 'El cliente es requerido.'),
    serviceDescription: z.string().min(1, 'La descripción del servicio es requerida.'),
    prioridad: z.enum(['Normal', 'Alto', 'Urgente']).default('Normal'),
    operatorIds: z.array(z.string()).min(1, 'Debe seleccionar al menos un operario.'),
});

type ServiceFormData = z.infer<typeof serviceFormSchema>;

const defaultValues: Omit<ServiceFormData, 'operatorIds'> & { operatorIds: string[] } = {
    id: '',
    cliente: '',
    serviceDescription: '',
    prioridad: 'Normal',
    operatorIds: [],
};

const operators = userDatabase.users.filter(u => u.role === 'Operario');

export function ServiceForm({ onSubmit, busyOperators }: ServiceFormProps) {
    const { register, handleSubmit, control, setValue, watch, formState: { errors } } = useForm<ServiceFormData>({
        resolver: zodResolver(serviceFormSchema),
        defaultValues,
    });
    
    const [allClients, setAllClients] = useState<ClientWithId[]>([]);
    const [clientSearch, setClientSearch] = useState('');
    const [clientSuggestions, setClientSuggestions] = useState<ClientWithId[]>([]);
    const [isAutoNumbering, setIsAutoNumbering] = useState(false);

    useEffect(() => {
        const fetchInitialData = async () => {
            getClients().then(setAllClients);
            
            // Numeración automática sugerida
            setIsAutoNumbering(true);
            try {
                const suggestedId = await getNextOtNumber();
                setValue('id', suggestedId);
            } catch (error) {
                console.error("Failed to suggest OT number:", error);
            } finally {
                setIsAutoNumbering(false);
            }
        };
        fetchInitialData();
    }, [setValue]);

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

    const selectedOperators = watch('operatorIds') || [];

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-4">
             <div className="grid gap-2">
                <Label htmlFor="ot-id-service">Número de OT</Label>
                <div className="relative">
                    <Input 
                        id="ot-id-service" 
                        {...register('id')}
                        placeholder="Ej: 26-4691" 
                        disabled={isAutoNumbering}
                    />
                    {isAutoNumbering && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                    )}
                </div>
                {errors.id && <p className="text-sm text-destructive">{errors.id.message}</p>}
            </div>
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
                    {...register('serviceDescription')} 
                    placeholder="Ej: Medición de vibraciones en motor de cinta transportadora." 
                />
                {errors.serviceDescription && <p className="text-sm text-destructive">{errors.serviceDescription.message}</p>}
            </div>

            <div className="grid gap-2">
                <Label>Asignar a Operario(s)</Label>
                 <Controller
                    name="operatorIds"
                    control={control}
                    render={({ field }) => (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                    {selectedOperators.length > 0 ? `${selectedOperators.length} operario(s) seleccionado(s)` : "Seleccione operarios..."}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
                                <ScrollArea className="h-48">
                                {operators.map(op => (
                                    <DropdownMenuItem key={op.id} onSelect={e => e.preventDefault()}>
                                        <div className="flex items-center space-x-2 w-full">
                                            <Checkbox
                                                id={`op-${op.id}`}
                                                checked={field.value?.includes(op.id)}
                                                onCheckedChange={checked => {
                                                    return checked
                                                        ? field.onChange([...(field.value || []), op.id])
                                                        : field.onChange(field.value?.filter(value => value !== op.id))
                                                }}
                                            />
                                            <Label htmlFor={`op-${op.id}`} className="flex-1 cursor-pointer flex justify-between items-center">
                                                <span>{op.name}</span>
                                                {busyOperators.includes(op.id) && <Badge variant="destructive">Ocupado</Badge>}
                                            </Label>
                                        </div>
                                    </DropdownMenuItem>
                                ))}
                                </ScrollArea>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                />
                 {errors.operatorIds && <p className="text-sm text-destructive">{errors.operatorIds.message}</p>}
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
                Asignar Servicio
            </Button>
        </form>
    );
}
