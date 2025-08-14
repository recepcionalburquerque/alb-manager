// src/app/dashboard/admin/crm/page.tsx
'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { MoreHorizontal, FileText, Search, PackagePlus, FileDown, Trash2, PlusCircle, Calendar as CalendarIcon, Info, Edit, Loader2, CheckCircle, Save, X } from 'lucide-react';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { addPedido, getClients, updatePedido, deletePedido, convertPedidoToRequirement } from '@/lib/firestore';
import { useTabSession } from '@/hooks/use-tab-session';
import type { Pedido, OrderStatus, OrderType, ItemPedido, IvaType } from '@/lib/types';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ClientWithId } from '@/components/client-form';
import { debounce } from 'lodash';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';


const PEDIDOS_PER_PAGE = 10;

const itemPedidoSchema = z.object({
  id: z.string(),
  quantity: z.coerce.number().min(1, "La cantidad debe ser al menos 1."),
  description: z.string().min(5, "La descripción es muy corta."),
});

const nuevoPedidoSchema = z.object({
  clienteId: z.string().optional(),
  clienteName: z.string().min(1, "El nombre del cliente es obligatorio."),
  type: z.enum(['Venta', 'Servicio'], { required_error: "Debe seleccionar un tipo." }),
  priority: z.enum(['Normal', 'Alto', 'Urgente']),
  fechaLimiteCotizacion: z.date().optional().nullable(),
  items: z.array(itemPedidoSchema).min(1, "Debe añadir al menos un ítem al pedido."),
});

type NuevoPedidoFormData = z.infer<typeof nuevoPedidoSchema>;


const getStatusBadgeColor = (status: OrderStatus) => {
    switch (status) {
        case 'Nuevo': return "bg-blue-500 hover:bg-blue-600";
        case 'Aprobado': return "bg-green-600 hover:bg-green-700";
        case 'En Presupuesto': return "bg-yellow-500 hover:bg-yellow-600 text-black";
        case 'Presupuestado': return "bg-purple-500 hover:bg-purple-600";
        case 'Rechazado': return "bg-red-600 hover:bg-red-700";
        case 'Cancelado': return "bg-gray-700 hover:bg-gray-800";
        default: return "bg-gray-400";
    }
}

const getTypeBadgeColor = (type: string) => {
    switch (type) {
        case 'Servicio': return "bg-gray-700 hover:bg-gray-800";
        case 'Venta': return "bg-gray-200 text-gray-800 border-gray-300";
        default: return "bg-gray-400";
    }
}

const NewOrderDialog = ({ clients }: { clients: ClientWithId[] }) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isOpen, setIsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [clientSearch, setClientSearch] = useState('');
    const [clientSuggestions, setClientSuggestions] = useState<ClientWithId[]>([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [createClientCheck, setCreateClientCheck] = useState(false);
    const [showNewClientOption, setShowNewClientOption] = useState(false);
    
    const { register, handleSubmit, control, setValue, reset, watch, formState: { errors, isValid } } = useForm<NuevoPedidoFormData>({
        resolver: zodResolver(nuevoPedidoSchema),
        mode: 'onChange',
        defaultValues: {
            priority: 'Normal',
            items: [{ id: uuidv4(), quantity: 1, description: '' }],
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "items",
    });

    const debouncedClientSearch = useCallback(
      debounce((query: string) => {
          if (query.length > 2) {
              const queryLower = query.toLowerCase();
              const results = clients.filter(c => c.tradeName.toLowerCase().includes(queryLower));
              setClientSuggestions(results);
              setShowNewClientOption(results.length === 0);
          } else {
              setClientSuggestions([]);
              setShowNewClientOption(false);
          }
      }, 300),
    [clients]);
    
    useEffect(() => {
        setValue('clienteName', clientSearch, { shouldValidate: true });
        debouncedClientSearch(clientSearch);
    }, [clientSearch, debouncedClientSearch, setValue]);
    
    const handleClientSelect = (client: ClientWithId) => {
        setClientSearch(client.tradeName);
        setValue('clienteId', client.id);
        setValue('clienteName', client.tradeName, { shouldValidate: true });
        setClientSuggestions([]);
        setIsSuggestionsOpen(false);
        setShowNewClientOption(false);
    };
    
    const onSubmit = async (data: NuevoPedidoFormData) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        setIsSaving(true);
        try {
            await addPedido(data, user, createClientCheck && showNewClientOption);
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Pedido Creado</span></div>,
                description: `El pedido para ${data.clienteName} ha sido registrado.`,
            });
            reset();
            setClientSearch('');
            setCreateClientCheck(false);
            setShowNewClientOption(false);
            setIsOpen(false);
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo crear el pedido.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => {
            setIsOpen(open);
            if (!open) {
                reset();
                setClientSearch('');
                setClientSuggestions([]);
                setShowNewClientOption(false);
                setCreateClientCheck(false);
            }
        }}>
            <DialogTrigger asChild>
                <Button>
                    <PackagePlus className="mr-2 h-4 w-4" /> Nuevo Pedido
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Nuevo Pedido</DialogTitle>
                    <DialogDescription>Complete los datos para crear una nueva solicitud de cliente.</DialogDescription>
                </DialogHeader>
                 <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 overflow-y-auto pr-2">
                        <div className="grid md:grid-cols-2 gap-4">
                             <div className="grid gap-1.5 relative">
                                <Label htmlFor="cliente-nuevo">Cliente</Label>
                                 <Input 
                                    id="cliente-nuevo" 
                                    placeholder="Buscar o crear cliente..." 
                                    value={clientSearch}
                                    onChange={(e) => {
                                        setClientSearch(e.target.value);
                                        setValue('clienteId', undefined); // Clear ID on manual change
                                        setIsSuggestionsOpen(true);
                                    }}
                                    onFocus={() => setIsSuggestionsOpen(true)}
                                    onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                    autoComplete="off"
                                />
                                {isSuggestionsOpen && (clientSuggestions.length > 0) && (
                                    <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg max-h-48 overflow-y-auto">
                                        {clientSuggestions.map(client => (
                                            <div 
                                                key={client.id}
                                                className="p-2 hover:bg-muted cursor-pointer text-sm"
                                                onMouseDown={() => handleClientSelect(client)}
                                            >
                                                <p className="font-medium">{client.tradeName}</p>
                                                <p className="text-xs text-muted-foreground">{client.businessName}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {errors.clienteName && <p className="text-sm text-destructive">{errors.clienteName.message}</p>}
                            </div>
                             <div className="grid gap-1.5">
                                <Label htmlFor="tipo-pedido">Tipo de Pedido</Label>
                                <Controller name="type" control={control} render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <SelectTrigger id="tipo-pedido"><SelectValue placeholder="Seleccione..."/></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Venta">Venta</SelectItem>
                                            <SelectItem value="Servicio">Servicio</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )} />
                                {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
                            </div>
                        </div>

                         {showNewClientOption && (
                            <div className="p-3 bg-muted/50 border rounded-md animate-in fade-in-50">
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="create-client" checked={createClientCheck} onCheckedChange={(checked) => setCreateClientCheck(!!checked)} />
                                    <Label htmlFor="create-client" className="font-normal text-sm">
                                        Registrar "{clientSearch}" como nuevo cliente al guardar este pedido.
                                    </Label>
                                </div>
                            </div>
                        )}

                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="grid gap-1.5">
                                <Label htmlFor="fecha-limite">Fecha Límite para Cotizar (Opcional)</Label>
                                <Controller name="fechaLimiteCotizacion" control={control} render={({ field }) => (
                                    <div className="relative">
                                        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                                            <PopoverTrigger asChild>
                                                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccione fecha</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value || undefined}
                                                    onSelect={(date) => {
                                                        field.onChange(date);
                                                        setIsCalendarOpen(false);
                                                    }}
                                                    initialFocus
                                                    locale={es}
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        {field.value && (
                                            <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => field.onChange(null)}>
                                                <X className="h-4 w-4 text-muted-foreground" />
                                            </Button>
                                        )}
                                    </div>
                                )} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="prioridad-pedido">Prioridad</Label>
                                <Controller name="priority" control={control} render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <SelectTrigger id="prioridad-pedido"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Normal">Normal</SelectItem>
                                            <SelectItem value="Alto">Alto</SelectItem>
                                            <SelectItem value="Urgente">Urgente</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Ítems del Pedido</Label>
                            <div className="space-y-3">
                                {fields.map((item, index) => (
                                    <div key={item.id} className="flex items-start gap-2">
                                        <Input {...register(`items.${index}.quantity`)} placeholder="Cant." type="number" className="w-20 text-center" />
                                        <Textarea {...register(`items.${index}.description`)} placeholder={`Descripción del ítem #${index + 1}...`} className="flex-1" rows={2} />
                                        <Button type="button" variant="ghost" size="icon" onClick={() => fields.length > 1 && remove(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>
                                ))}
                                {errors.items && !Array.isArray(errors.items) && <p className="text-sm text-destructive">{errors.items.message}</p>}
                                {Array.isArray(errors.items) && errors.items.map((itemError, index) => (
                                    <div key={index}>
                                        {itemError?.quantity && <p className="text-sm text-destructive">{itemError.quantity.message}</p>}
                                        {itemError?.description && <p className="text-sm text-destructive">{itemError.description.message}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <Button type="button" variant="outline" onClick={() => append({ id: uuidv4(), quantity: 1, description: '' })}><PlusCircle className="mr-2 h-4 w-4" /> Añadir Ítem</Button>
                <DialogFooter className="pt-4 mt-auto">
                    <Button type="submit" className="w-full" disabled={isSaving || !isValid}>
                         {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Registrar Pedido
                    </Button>
                </DialogFooter>
                 </form>
            </DialogContent>
        </Dialog>
    );
};

const itemEditarSchema = z.object({
  id: z.string(),
  quantity: z.coerce.number().min(1, "Debe ser mayor a 0."),
  description: z.string(),
  unitPrice: z.coerce.number().nullable().optional(),
  deliveryTime: z.coerce.number().nullable().optional(),
  ivaType: z.enum(['21', '10.5', '0']).nullable().optional(),
});


const editarPedidoSchema = z.object({
  status: z.enum(['Nuevo', 'Aprobado', 'En Presupuesto', 'Presupuestado', 'Rechazado', 'Cancelado']),
  items: z.array(itemEditarSchema),
  condicionesPago: z.string().nullable().optional(),
  motivoRechazo: z.object({
    razones: z.array(z.string()),
    detalle: z.string().optional(),
  }).nullable().optional(),
}).refine(data => {
    if (data.status === 'Rechazado') {
        return !!data.motivoRechazo?.razones && data.motivoRechazo.razones.length > 0;
    }
    return true;
}, {
    message: "Debe seleccionar al menos un motivo de rechazo.",
    path: ["motivoRechazo"],
});


type EditarPedidoFormData = z.infer<typeof editarPedidoSchema>;

const motivosRechazo = [
    { id: 'Precio', label: 'Precio' },
    { id: 'Marca', label: 'Marca' },
    { id: 'Condiciones de pago', label: 'Condiciones de pago' },
    { id: 'Plazo de entrega', label: 'Plazo de entrega' },
    { id: 'Otro', label: 'Otro' },
];

const EditOrderDialog = ({ order, isOpen, onOpenChange, clients }: { order: Pedido | null, isOpen: boolean, onOpenChange: (open: boolean) => void, clients: ClientWithId[] }) => {
    const { user } = useTabSession();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [overrideConditions, setOverrideConditions] = useState(false);
    
    const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<EditarPedidoFormData>({
        resolver: zodResolver(editarPedidoSchema),
        mode: 'onChange',
    });

    const { fields } = useFieldArray({
        control,
        name: "items",
    });

    const selectedStatus = watch('status');
    const razonesRechazo = watch('motivoRechazo.razones') || [];

    useEffect(() => {
        if (order) {
            const clientData = clients.find(c => c.id === order.clienteId);
            reset({
                status: order.status,
                items: order.items.map(item => ({
                    ...item,
                    ivaType: item.ivaType ?? '21'
                })),
                condicionesPago: order.condicionesPago ?? clientData?.paymentTerms ?? '',
                motivoRechazo: order.motivoRechazo ?? { razones: [], detalle: '' },
            });
            setOverrideConditions(!!order.condicionesPago);
        }
    }, [order, clients, reset]);


    const onSubmit = async (data: EditarPedidoFormData) => {
        if (!order || !user) return;
        setIsSaving(true);
        try {
            await updatePedido(order.id, data, user);
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Pedido Actualizado</span></div>,
                description: `El pedido ${order.numeroPedido} ha sido actualizado correctamente.`,
            });
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo actualizar el pedido.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const formatDeliveryTime = (days: number | null | undefined): string => {
        if (days === null || days === undefined || isNaN(days) || days < 0) return 'A convenir';
        if (days === 0) return 'Inmediato';
        return `${days} día(s)`;
    };


    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
                 <DialogHeader>
                    <DialogTitle>Editar y Presupuestar Pedido</DialogTitle>
                    <DialogDescription>Añada precios y plazos para generar la cotización para {order?.clienteName}.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 overflow-y-auto pr-2">
                    <div className="grid md:grid-cols-2 gap-4">
                         <div className="grid gap-1.5">
                            <Label htmlFor="cliente-editar">Cliente</Label>
                            <Input id="cliente-editar" value={order?.clienteName || ''} readOnly disabled />
                        </div>
                         <div className="grid gap-1.5">
                            <Label htmlFor="estado-pedido">Estado</Label>
                            <Controller name="status" control={control} render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger id="estado-pedido"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Nuevo">Nuevo</SelectItem>
                                        <SelectItem value="En Presupuesto">En Presupuesto</SelectItem>
                                        <SelectItem value="Presupuestado">Presupuestado</SelectItem>
                                        <SelectItem value="Aprobado">Aprobado</SelectItem>
                                        <SelectItem value="Rechazado">Rechazado</SelectItem>
                                        <SelectItem value="Cancelado">Cancelado</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}/>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label>Ítems a Cotizar</Label>
                        <div className="space-y-4">
                            {fields.map((item, index) => (
                                <div key={item.id} className="p-3 border rounded-md space-y-3 bg-card">
                                    <p className="text-sm font-medium">{item.description}</p>
                                    <div className={cn(
                                        "grid grid-cols-1 gap-2",
                                        selectedStatus === 'Presupuestado' ? "sm:grid-cols-4" : "sm:grid-cols-3"
                                    )}>
                                        <Input {...register(`items.${index}.quantity`)} type="number" placeholder="Cantidad" />
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                                            <Input {...register(`items.${index}.unitPrice`)} type="number" step="0.01" placeholder="Precio Unit." className="pl-6" />
                                        </div>
                                        <Input {...register(`items.${index}.deliveryTime`)} type="number" placeholder="Plazo (días)" />
                                        {selectedStatus === 'Presupuestado' && (
                                            <Controller
                                                name={`items.${index}.ivaType`}
                                                control={control}
                                                defaultValue={item.ivaType ?? '21'}
                                                render={({ field }) => (
                                                    <Select onValueChange={field.onChange} value={field.value ?? '21'}>
                                                        <SelectTrigger><SelectValue/></SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="21">IVA 21%</SelectItem>
                                                            <SelectItem value="10.5">IVA 10.5%</SelectItem>
                                                            <SelectItem value="0">Exento</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            />
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground text-right">
                                       Plazo de entrega: {formatDeliveryTime(watch(`items.${index}.deliveryTime`))}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {selectedStatus === 'Presupuestado' && (
                        <div className="space-y-4 p-3 border rounded-md bg-card animate-in fade-in-50">
                             <div>
                                <Label>Condiciones de Pago</Label>
                                <Controller name="condicionesPago" control={control} render={({ field }) => (
                                    <Textarea 
                                        {...field}
                                        placeholder="Condiciones de pago heredadas del cliente..."
                                        readOnly={!overrideConditions}
                                        disabled={!overrideConditions}
                                        className="mt-1.5 disabled:cursor-not-allowed disabled:bg-muted/50"
                                    />
                                )} />
                                <div className="flex items-center space-x-2 mt-2">
                                    <Checkbox 
                                        id="override-conditions"
                                        checked={overrideConditions}
                                        onCheckedChange={(checked) => setOverrideConditions(!!checked)}
                                    />
                                    <Label htmlFor="override-conditions" className="font-normal text-sm">
                                        Modificar condiciones para esta cotización
                                    </Label>
                                </div>
                             </div>
                        </div>
                    )}

                    {selectedStatus === 'Rechazado' && (
                        <div className="space-y-3 p-3 border rounded-md bg-destructive/10 animate-in fade-in-50">
                            <Label>Motivo(s) del Rechazo</Label>
                            <Controller
                                name="motivoRechazo.razones"
                                control={control}
                                render={({ field }) => (
                                    <div className="grid grid-cols-2 gap-2">
                                        {motivosRechazo.map((motivo) => (
                                            <div key={motivo.id} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`motivo-${motivo.id}`}
                                                    checked={field.value?.includes(motivo.id)}
                                                    onCheckedChange={(checked) => {
                                                        const newValue = checked
                                                            ? [...(field.value || []), motivo.id]
                                                            : (field.value || []).filter(v => v !== motivo.id);
                                                        field.onChange(newValue);
                                                    }}
                                                />
                                                <Label htmlFor={`motivo-${motivo.id}`} className="font-normal text-sm">{motivo.label}</Label>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            />
                            {razonesRechazo.includes('Otro') && (
                                <Controller
                                    name="motivoRechazo.detalle"
                                    control={control}
                                    render={({ field }) => (
                                        <Textarea {...field} placeholder="Especifique el motivo del rechazo..." />
                                    )}
                                />
                            )}
                            {errors.motivoRechazo && <p className="text-sm text-destructive">{errors.motivoRechazo.message || (errors.motivoRechazo.razones as any)?.message}</p>}
                        </div>
                    )}
                    <DialogFooter className="pt-4 mt-auto">
                        <Button type="submit" className="w-full" disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Guardar Cambios y Notificar
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default function CrmPage() {
    const { user } = useTabSession();
    const [pedidos, setPedidos] = useState<Pedido[]>([]);
    const [clients, setClients] = useState<ClientWithId[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Pedido | null>(null);
    const { toast } = useToast();
    
    // State for filters and pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
    const [typeFilter, setTypeFilter] = useState<OrderType | 'all'>('all');
    const [rejectionFilter, setRejectionFilter] = useState<string>('all');
    const [currentPage, setCurrentPage] = useState(1);


    useEffect(() => {
        setIsLoading(true);
        const q = query(collection(db, 'pedidos'), orderBy('fechaCreacion', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const firestorePedidos = snapshot.docs.map(doc => doc.data() as Pedido);
            setPedidos(firestorePedidos);
            setIsLoading(false);
        }, (error) => {
            console.error("Failed to fetch pedidos:", error);
            toast({ title: "Error", description: "No se pudieron cargar los pedidos.", variant: "destructive" });
            setIsLoading(false);
        });
        
        getClients().then(setClients).catch(console.error);

        return () => unsubscribe();
    }, [toast]);

    const filteredPedidos = useMemo(() => {
        return pedidos.filter(order => {
            const searchLower = searchQuery.toLowerCase();
            const searchMatch = searchQuery === '' ||
                order.clienteName.toLowerCase().includes(searchLower) ||
                order.numeroPedido.toLowerCase().includes(searchLower) ||
                (order.items.map(i => i.description).join(' ').toLowerCase().includes(searchLower));
            
            const statusMatch = statusFilter === 'all' || order.status === statusFilter;
            const typeMatch = typeFilter === 'all' || order.type === typeFilter;

            const rejectionMatch = statusFilter !== 'Rechazado' || rejectionFilter === 'all' || 
                (order.motivoRechazo?.razones?.includes(rejectionFilter));

            return searchMatch && statusMatch && typeMatch && rejectionMatch;
        });
    }, [pedidos, searchQuery, statusFilter, typeFilter, rejectionFilter]);
    
    const paginatedPedidos = useMemo(() => {
        const startIndex = (currentPage - 1) * PEDIDOS_PER_PAGE;
        return filteredPedidos.slice(startIndex, startIndex + PEDIDOS_PER_PAGE);
    }, [filteredPedidos, currentPage]);
    
    const totalPages = Math.ceil(filteredPedidos.length / PEDIDOS_PER_PAGE);

    const handleEditClick = (order: Pedido) => {
        setSelectedOrder(order);
        setIsEditDialogOpen(true);
    };

    const handleGeneratePdf = (order: Pedido) => {
        window.open(`/dashboard/admin/crm/pdf-template/${order.id}`, '_blank');
    };
    
    const handleDeletePedido = async (pedidoId: string) => {
        try {
            await deletePedido(pedidoId);
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Pedido Eliminado</span></div>,
                description: "El pedido ha sido eliminado correctamente.",
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo eliminar el pedido.", variant: "destructive" });
        }
    };
    
    const handleCreateRequirement = async (pedido: Pedido) => {
        if (!user) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        try {
            await convertPedidoToRequirement(pedido, user);
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Requerimiento Creado</span></div>,
                description: `Se ha generado un nuevo requerimiento a partir del pedido ${pedido.numeroPedido}.`,
            });
        } catch (error) {
            console.error("Error converting pedido to requirement:", error);
            toast({ title: "Error", description: "No se pudo crear el requerimiento.", variant: "destructive" });
        }
    };

    const formatDate = (timestamp: any) => {
        if (!timestamp) return 'N/A';
        return format(timestamp.toDate(), 'dd/MM/yyyy');
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2">Bandeja de Entrada de Pedidos</CardTitle>
                            <CardDescription>Listado de solicitudes de servicio y venta de clientes.</CardDescription>
                        </div>
                        <NewOrderDialog clients={clients} />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por cliente, pedido o descripción..." 
                                className="pl-8 sm:w-[300px]" 
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value as any); setCurrentPage(1); }}>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Estados</SelectItem>
                                <SelectItem value="Nuevo">Nuevo</SelectItem>
                                <SelectItem value="En Presupuesto">En Presupuesto</SelectItem>
                                <SelectItem value="Presupuestado">Presupuestado</SelectItem>
                                <SelectItem value="Aprobado">Aprobado</SelectItem>
                                <SelectItem value="Rechazado">Rechazado</SelectItem>
                                <SelectItem value="Cancelado">Cancelado</SelectItem>
                            </SelectContent>
                        </Select>
                         <Select value={typeFilter} onValueChange={(value) => { setTypeFilter(value as any); setCurrentPage(1); }}>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Tipos</SelectItem>
                                <SelectItem value="Servicio">Servicio</SelectItem>
                                <SelectItem value="Venta">Venta</SelectItem>
                            </SelectContent>
                        </Select>
                        {statusFilter === 'Rechazado' && (
                            <Select value={rejectionFilter} onValueChange={(value) => { setRejectionFilter(value); setCurrentPage(1); }}>
                                <SelectTrigger className="w-full sm:w-[220px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los Motivos de Rechazo</SelectItem>
                                    {motivosRechazo.map(motivo => (
                                        <SelectItem key={motivo.id} value={motivo.id}>{motivo.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                   {isLoading ? (
                         <div className="flex justify-center items-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                         </div>
                   ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">Prioridad</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>Cliente / Pedido</TableHead>
                                <TableHead>Fechas Clave</TableHead>
                                <TableHead>Registrado Por</TableHead>
                                <TableHead>Última Gestión</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedPedidos.length > 0 ? paginatedPedidos.map(order => (
                                <TableRow key={order.id}>
                                    <TableCell><PriorityIcon priority={order.priority} className="h-8 w-8" /></TableCell>
                                    <TableCell><Badge variant={order.type === 'Venta' ? 'outline' : 'default'} className={cn("text-white", getTypeBadgeColor(order.type))}>{order.type}</Badge></TableCell>
                                    <TableCell><Badge className={cn("text-white", getStatusBadgeColor(order.status))}>{order.status}</Badge></TableCell>
                                    <TableCell>
                                        <div className="font-medium">{order.numeroPedido} - {order.clienteName}</div>
                                        <div className="text-muted-foreground text-xs">{order.items[0]?.description || 'Sin descripción'}</div>
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        <div>Pedido: {formatDate(order.fechaCreacion)}</div>
                                        {order.fechaLimiteCotizacion && <div className="text-red-600">Límite: {formatDate(order.fechaLimiteCotizacion)}</div>}
                                    </TableCell>
                                    <TableCell>
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>{order.creadoPor.userName.substring(0, 2)}</AvatarFallback>
                                        </Avatar>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback>{order.ultimaGestion.userName.substring(0, 2)}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-xs text-muted-foreground">{formatDate(order.ultimaGestion.timestamp)}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {order.status === 'Aprobado' && order.type === 'Venta' && !order.requerimientoGeneradoId && (
                                            <Button size="sm" onClick={() => handleCreateRequirement(order)}>
                                                <PackagePlus className="mr-2 h-4 w-4" />Crear Req.
                                            </Button>
                                        )}
                                        {order.status === 'Presupuestado' && (
                                            <Button size="sm" variant="outline" onClick={() => handleGeneratePdf(order)}>
                                                <FileDown className="mr-2 h-4 w-4" />
                                                Ver PDF
                                            </Button>
                                        )}
                                         <AlertDialog>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem onSelect={() => handleEditClick(order)}>
                                                        <Edit className="mr-2 h-4 w-4" />
                                                        Editar / Presupuestar
                                                    </DropdownMenuItem>
                                                    {!['Aprobado', 'Rechazado'].includes(order.status) && (
                                                        <>
                                                            <DropdownMenuSeparator />
                                                            <AlertDialogTrigger asChild>
                                                                <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={e => e.preventDefault()}>
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    Eliminar Pedido
                                                                </DropdownMenuItem>
                                                            </AlertDialogTrigger>
                                                        </>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                             <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Está seguro de eliminar el pedido {order.numeroPedido}?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta acción no se puede deshacer. Se eliminará permanentemente el pedido.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeletePedido(order.id)} className="bg-destructive hover:bg-destructive/90">
                                                        Sí, eliminar
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center">
                                        No hay pedidos que coincidan con los filtros.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    )}
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">
                            Mostrando {paginatedPedidos.length} de {filteredPedidos.length} pedidos.
                        </span>
                        <div className="flex items-center gap-4">
                            <span>Página {currentPage} de {totalPages > 0 ? totalPages : 1}</span>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Anterior</Button>
                                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage >= totalPages}>Siguiente</Button>
                            </div>
                        </div>
                    </CardFooter>
                )}
            </Card>
            
            <EditOrderDialog 
                isOpen={isEditDialogOpen} 
                onOpenChange={setIsEditDialogOpen} 
                order={selectedOrder} 
                clients={clients}
            />
        </div>
    );
}
    
