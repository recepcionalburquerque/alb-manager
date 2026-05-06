
// src/components/ot-form.tsx
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState, useCallback } from 'react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Terminal, Bot, Clock, Calendar as CalendarIcon, X, Truck, Handshake, User, Phone, Loader2, ChevronDown, Settings2, ClipboardList } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { availableTasks, rpmOptions, tensionOptions, historicalDataExample, mecanizadoSubTasks, equipmentTypes } from '@/lib/constants';
import { Checkbox } from './ui/checkbox';
import { getClients, getIdealTimes, getTasksForOt, getNextOtNumber } from '@/lib/firestore';
import { debounce } from 'lodash';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import type { OT, Priority, ClientWithId, Specification, CurrentTaskInfo, IdealTime } from '@/lib/types';

interface OtFormProps {
    onSubmit: (data: any) => void;
    initialData?: OT | null;
}

const otFormSchema = z.object({
    id: z.string().min(1, 'El número de OT es requerido.'),
    cliente: z.string().min(1, 'El cliente es requerido.'),
    marca: z.string().min(1, 'La marca es requerida.'),
    modelo: z.string().optional(),
    codCliente: z.string().optional(),
    type: z.string().min(1, 'El tipo es requerido.'),
    power: z.string().min(1, 'La potencia es requerida.'),
    rpm: z.string().min(1, 'Las RPM son requeridas.'),
    customRpm: z.string().optional(),
    tension: z.string().min(1, 'La tensión es requerida.'),
    hz: z.string().min(1, 'La frecuencia es requerida.'),
    prioridad: z.enum(['Normal', 'Alto', 'Urgente']).default('Normal'),
    deliveryDate: z.date({
        required_error: "La fecha de entrega es obligatoria.",
        invalid_type_error: "Debe seleccionar una fecha válida.",
    }),
    fallaAparente: z.string().optional(),
    trabajoSolicitado: z.string().optional(),
    observaciones: z.string().optional(),
    tasks: z.array(z.string()).optional(),
    mecanizadoSubTasks: z.array(z.string()).optional(),
    mecanizadoOtros: z.string().optional(),
    contactoNombre: z.string().optional(),
    contactoTel: z.string().optional(),
    clientSpecifications: z.array(z.object({
        tasks: z.array(z.string()),
        description: z.string(),
        autoSelectTask: z.boolean(),
    })).optional(),
    isWarranty: z.boolean().optional(),
    originalOtId: z.string().optional(),
}).refine(data => {
    if (data.rpm === 'Otras') {
        return !!data.customRpm && !isNaN(parseInt(data.customRpm, 10));
    }
    return true;
}, {
    message: 'Ingrese un valor de RPM personalizado.',
    path: ['customRpm'],
}).refine(data => {
    if (data.mecanizadoSubTasks?.includes('otros')) {
        return !!data.mecanizadoOtros && data.mecanizadoOtros.trim() !== '';
    }
    return true;
}, {
    message: 'Por favor, especifique la tarea en "Otros".',
    path: ['mecanizadoOtros'],
});


type OtFormData = z.infer<typeof otFormSchema>;

const defaultFormValues: Partial<OtFormData> = {
    id: '',
    type: '',
    power: '',
    rpm: '',
    customRpm: '',
    tension: '',
    hz: '50 Hz',
    prioridad: 'Normal',
    deliveryDate: undefined,
    tasks: [],
    mecanizadoSubTasks: [],
    mecanizadoOtros: '',
    cliente: '',
    marca: '',
    modelo: '',
    codCliente: '',
    fallaAparente: '',
    trabajoSolicitado: '',
    observaciones: '',
    contactoNombre: '',
    contactoTel: '',
    clientSpecifications: [],
    isWarranty: false,
    originalOtId: '',
};

const BRAND_CATALOG_KEY = 'brand_catalog_data';

export function OtForm({ onSubmit, initialData }: OtFormProps) {
    const { toast } = useToast();
    
    const { register, handleSubmit, control, watch, formState: { errors }, reset, setValue } = useForm<OtFormData>({
        resolver: zodResolver(otFormSchema),
        defaultValues: defaultFormValues
    });
    
    const [allClients, setAllClients] = useState<ClientWithId[]>([]);
    const [clientSearch, setClientSearch] = useState('');
    const [clientSuggestions, setClientSuggestions] = useState<ClientWithId[]>([]);
    const [binaryShortcut, setBinaryShortcut] = useState('');
    const [hpOptions, setHpOptions] = useState<string[]>([]);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [otTasks, setOtTasks] = useState<CurrentTaskInfo[]>([]);
    const [isAutoNumbering, setIsAutoNumbering] = useState(false);
    const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

    useEffect(() => {
        const fetchInitialData = async () => {
            const clients = await getClients();
            setAllClients(clients);
            
            const idealTimes = await getIdealTimes();
            const allHps = [...new Set(idealTimes.map(it => it.power))];
            allHps.sort((a, b) => {
                const numA = parseFloat(a.replace(' HP', ''));
                const numB = parseFloat(b.replace(' HP', ''));
                if (isNaN(numA)) return 1;
                if (isNaN(numB)) return -1;
                return numA - numB;
            });
            setHpOptions(allHps);

            // Numeración automática sugerida para nuevas OTs
            if (!initialData) {
                setIsAutoNumbering(true);
                try {
                    const suggestedId = await getNextOtNumber();
                    setValue('id', suggestedId);
                } catch (error) {
                    console.error("Failed to suggest OT number:", error);
                } finally {
                    setIsAutoNumbering(false);
                }
            }
        };
        fetchInitialData();
    }, [initialData, setValue]);

    const watchRpm = watch('rpm');
    const watchTasks = watch('tasks') || [];
    const watchMecanizadoSubTasks = watch('mecanizadoSubTasks') || [];
    const watchIsWarranty = watch('isWarranty');

    const debouncedClientSearch = useCallback(
        debounce((query: string) => {
            if (query && query.length > 1) {
                const suggestions = allClients.filter(client =>
                    client.name.toLowerCase().includes(query.toLowerCase())
                );
                setClientSuggestions(suggestions);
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
        setValue('clientSpecifications', client.specifications || []);
        setClientSearch(client.name);
        setClientSuggestions([]);
        
        if (client.specifications) {
            const autoSelectTasks = client.specifications
                .filter(spec => spec.autoSelectTask && spec.tasks.length > 0)
                .map(spec => spec.tasks[0]);

            if (autoSelectTasks.length > 0) {
                const currentTasks = watchTasks;
                const newTasks = [...new Set([...currentTasks, ...autoSelectTasks])];
                setValue('tasks', newTasks);
                toast({
                    title: "Tareas Automáticas Añadidas",
                    description: `Se han pre-seleccionado tareas basadas en las condiciones de ${client.name}.`,
                });
            }
        }
    };

    useEffect(() => {
        const initializeForm = async () => {
            if (initialData) {
                const existingTasks = await getTasksForOt(initialData.id);
                setOtTasks(existingTasks);
                const taskTypes = existingTasks.map(task => task.details.task);
                
                reset({ 
                    ...initialData, 
                    tasks: taskTypes,
                    deliveryDate: initialData.deliveryDate ? new Date(initialData.deliveryDate) : undefined,
                    hz: initialData.hz || '50 Hz'
                });
                setClientSearch(initialData.cliente || '');
                
                // Si hay datos avanzados, abrir el colapsable
                if (initialData.contactoNombre || initialData.contactoTel || initialData.modelo || initialData.codCliente || initialData.trabajoSolicitado) {
                    setIsAdvancedOpen(true);
                }
            } else {
                setOtTasks([]);
            }
        };
        initializeForm();
    }, [initialData, reset]);


    const showMecanizadoSubTasks = watchTasks?.includes('mecanizado_torneria');
    const showMecanizadoOtrosInput = watchMecanizadoSubTasks?.includes('otros');
    
    useEffect(() => {
        const binaryString = mecanizadoSubTasks
            .map(subtask => (watchMecanizadoSubTasks.includes(subtask.id) ? '1' : '0'))
            .join('');
        setBinaryShortcut(binaryString);
    }, [watchMecanizadoSubTasks]);

    const handleBinaryShortcutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/[^01]/g, '').slice(0, 12);
        setBinaryShortcut(value);

        if (value.length === 12) {
            const newSubTasks = mecanizadoSubTasks
                .filter((subtask, index) => value[index] === '1')
                .map(subtask => subtask.id);
            
            const isOtrosCheckedInForm = watchMecanizadoSubTasks.includes('otros');
            if (isOtrosCheckedInForm) {
                 setValue('mecanizadoSubTasks', [...newSubTasks, 'otros']);
            } else {
                 setValue('mecanizadoSubTasks', newSubTasks);
            }
        }
    };

    const handleFormSubmit = (data: OtFormData) => {
        // Sanitizar campos opcionales para evitar errores 'undefined' en Firestore
        const dataToSubmit = {
            ...data,
            modelo: data.modelo || "",
            codCliente: data.codCliente || "",
            customRpm: data.customRpm || "",
            fallaAparente: data.fallaAparente || "",
            trabajoSolicitado: data.trabajoSolicitado || "",
            observaciones: data.observaciones || "",
            mecanizadoOtros: data.mecanizadoSubTasks?.includes('otros') ? (data.mecanizadoOtros || "") : "",
            contactoNombre: data.contactoNombre || "",
            contactoTel: data.contactoTel || "",
            deliveryDate: data.deliveryDate ? data.deliveryDate.getTime() : null,
            isWarranty: data.isWarranty || false,
            originalOtId: data.isWarranty ? (data.originalOtId || "") : "",
        };

        if (data.marca) {
            try {
                const storedBrands = localStorage.getItem(BRAND_CATALOG_KEY);
                const brands: string[] = storedBrands ? JSON.parse(storedBrands) : [];
                if (!brands.includes(data.marca.trim())) {
                    brands.push(data.marca.trim());
                    localStorage.setItem(BRAND_CATALOG_KEY, JSON.stringify(brands));
                }
            } catch (e) {
                console.error("Failed to update brand catalog:", e);
            }
        }
        
        const finalData = initialData ? { ...initialData, ...dataToSubmit } : dataToSubmit;
        onSubmit(finalData);
        if (!initialData) {
            reset(defaultFormValues);
            setClientSearch('');
        }
    };
    
    const showSuggestions = clientSuggestions.length > 0 && clientSuggestions.some(c => c.name.toLowerCase() !== clientSearch.toLowerCase());

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="ot-number">Número de OT</Label>
                    <div className="relative">
                        <Input id="ot-number" {...register('id')} placeholder="Ej: 26-4691" disabled={isAutoNumbering} />
                        {isAutoNumbering && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            </div>
                        )}
                    </div>
                    {errors.id && <p className="text-sm text-destructive">{errors.id.message}</p>}
                </div>
                <div className="grid gap-2 relative">
                    <Label htmlFor="cliente">Cliente</Label>
                    <Input 
                        id="cliente" 
                        {...register('cliente')}
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        placeholder="Escriba para buscar cliente" 
                        autoComplete="off"
                    />
                    {showSuggestions && (
                        <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-md shadow-lg max-h-48 overflow-y-auto">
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
            </div>

            {/* SECCIÓN AVANZADA COLAPSABLE */}
            <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen} className="border rounded-lg bg-muted/20">
                <CollapsibleTrigger asChild>
                    <Button 
                        variant="ghost" 
                        className="w-full flex items-center justify-between p-4 h-auto hover:bg-transparent hover:text-accent group transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <Settings2 className="h-4 w-4 text-primary group-hover:text-accent transition-colors" />
                            <span className="text-sm font-bold uppercase tracking-tight">Información Avanzada</span>
                        </div>
                        <ChevronDown className={cn("h-4 w-4 transition-transform group-hover:text-accent", isAdvancedOpen ? "rotate-180" : "")} />
                    </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="px-4 pb-4">
                    <Separator className="mb-4" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="contacto-nombre">Nombre de Contacto</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="contacto-nombre" {...register('contactoNombre')} placeholder="Nombre de quien entrega" className="pl-10" />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="contacto-tel">Teléfono de Contacto</Label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="contacto-tel" {...register('contactoTel')} placeholder="Teléfono" className="pl-10" />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="ot-modelo">Modelo del Equipo</Label>
                            <Input id="ot-modelo" {...register('modelo')} placeholder="Ej: W22 Premium / Carcasa 132M" />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="ot-cod-cliente">Cod. Interno Cliente</Label>
                            <Input id="ot-cod-cliente" {...register('codCliente')} placeholder="Ej: AC-99" />
                        </div>
                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="trabajo-solicitado">Trabajo Solicitado</Label>
                            <div className="relative">
                                <ClipboardList className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Textarea id="trabajo-solicitado" {...register('trabajoSolicitado')} placeholder="Ej: Reparación integral / Cambio de rodamientos y bobinado..." className="pl-10" rows={2} />
                            </div>
                        </div>
                        <div className="md:col-span-2 space-y-4 pt-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox 
                                    id="is-warranty" 
                                    checked={watchIsWarranty} 
                                    onCheckedChange={(checked) => setValue('isWarranty', !!checked)} 
                                />
                                <Label htmlFor="is-warranty" className="font-bold text-primary">Ingreso por Garantía</Label>
                            </div>
                            {watchIsWarranty && (
                                <div className="grid gap-2 animate-in fade-in-50 slide-in-from-top-1">
                                    <Label htmlFor="original-ot-id">Nº de OT Original</Label>
                                    <Input id="original-ot-id" {...register('originalOtId')} placeholder="Ej: 26-4000" />
                                </div>
                            )}
                        </div>
                    </div>
                </CollapsibleContent>
            </Collapsible>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="marca">Marca</Label>
                    <Input id="marca" {...register('marca')} placeholder="Marca del equipo" />
                    {errors.marca && <p className="text-sm text-destructive">{errors.marca.message}</p>}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="ot-type">Tipo</Label>
                    <Controller
                        name="type"
                        control={control}
                        render={({ field }) => (
                             <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="ot-type"><SelectValue placeholder="Seleccione un tipo" /></SelectTrigger>
                                <SelectContent>
                                    {equipmentTypes.map(type => (
                                        <SelectItem key={type.id} value={type.id}>{type.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-power">Potencia en HP</Label>
                    <Input id="ot-power" {...register('power')} list="hp-options" placeholder="Ej: 10 HP" />
                    <datalist id="hp-options">
                        {hpOptions.map(hp => <option key={hp} value={hp} />)}
                    </datalist>
                    {errors.power && <p className="text-sm text-destructive">{errors.power.message}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-rpm">RPM</Label>
                    <Input id="ot-rpm" {...register('rpm')} list="rpm-options" placeholder="Ej: 1500" />
                    <datalist id="rpm-options">
                        {rpmOptions.map(rpm => <option key={rpm} value={rpm} />)}
                    </datalist>
                    {errors.rpm && <p className="text-sm text-destructive">{errors.rpm.message}</p>}
                </div>
                {watchRpm === 'Otras' && (
                    <div className="grid gap-2">
                        <Label htmlFor="custom-rpm">RPM Personalizadas</Label>
                        <Input 
                            id="custom-rpm" 
                            type="number" 
                            {...register('customRpm')} 
                            placeholder="Ej: 2500" 
                        />
                        {errors.customRpm && <p className="text-sm text-destructive">{errors.customRpm.message}</p>}
                    </div>
                )}
                 <div className="grid gap-2">
                    <Label htmlFor="ot-voltage">Tensión</Label>
                    <Input id="ot-voltage" {...register('tension')} list="tension-options" placeholder="Ej: 380V" />
                    <datalist id="tension-options">
                        {tensionOptions.map(tension => <option key={tension} value={tension} />)}
                    </datalist>
                    {errors.tension && <p className="text-sm text-destructive">{errors.tension.message}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-hz">Frecuencia (Hz)</Label>
                    <Controller
                        name="hz"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="ot-hz"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="50 Hz">50 Hz</SelectItem>
                                    <SelectItem value="60 Hz">60 Hz</SelectItem>
                                    <SelectItem value="Otra">Otra</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.hz && <p className="text-sm text-destructive">{errors.hz.message}</p>}
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="ot-priority">Prioridad</Label>
                     <Controller
                        name="prioridad"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger id="ot-priority"><SelectValue placeholder="Seleccione Prioridad" /></SelectTrigger>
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
                <div className="grid gap-2">
                    <Label htmlFor="delivery-date">Fecha de Entrega</Label>
                    <Controller
                        name="deliveryDate"
                        control={control}
                        render={({ field }) => (
                            <div className="relative">
                                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {field.value ? format(field.value, "dd 'de' LLLL 'de' yyyy", { locale: es }) : <span>Seleccione una fecha</span>}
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
                                            disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                                            initialFocus
                                            locale={es}
                                        />
                                    </PopoverContent>
                                </Popover>
                                {field.value && !initialData && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                                        onClick={() => field.onChange(null)}
                                    >
                                        <X className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                )}
                            </div>
                        )}
                    />
                    {errors.deliveryDate && <p className="text-sm text-destructive">{errors.deliveryDate.message}</p>}
                </div>
            </div>
            
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="falla-aparente">Falla Aparente</Label>
                    <Textarea id="falla-aparente" {...register('fallaAparente')} placeholder="Describa la falla que presenta el equipo" />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="observaciones">Observaciones</Label>
                    <Textarea id="observaciones" {...register('observaciones')} placeholder="Observaciones adicionales" />
                </div>
            </div>

            <div className="grid gap-2">
                <Label>Tareas Disponibles</Label>
                <Controller
                    name="tasks"
                    control={control}
                    render={({ field }) => (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-lg border p-4">
                            {availableTasks.map(task => {
                                const existingTask = otTasks.find(t => t.details.task === task.id);
                                const isLocked = !!existingTask && existingTask.status !== 'Pendiente';

                                return (
                                <div key={task.id} className="flex items-center space-x-2">
                                    <Checkbox 
                                        id={`task-${task.id}`}
                                        checked={field.value?.includes(task.id) || false}
                                        disabled={isLocked}
                                        onCheckedChange={(checked) => {
                                            if (isLocked) return;
                                            const currentTasks = field.value || [];
                                            const newTasks = checked
                                                ? [...currentTasks, task.id]
                                                : currentTasks.filter(v => v !== task.id);
                                            field.onChange(newTasks);
                                        }}
                                    />
                                    <Label htmlFor={`task-${task.id}`} className={cn("text-sm font-normal flex items-center gap-2", isLocked && "text-muted-foreground cursor-not-allowed")}>
                                      {task.label}
                                      {isLocked && existingTask?.origin === 'outsourced' && <Handshake className="h-4 w-4 text-primary" />}
                                    </Label>
                                </div>
                            )})}
                        </div>
                    )}
                />
                 {errors.tasks && <p className="text-sm text-destructive">{errors.tasks.message}</p>}
            </div>

            {showMecanizadoSubTasks && (
                <div className="grid gap-4 animate-in fade-in-50 rounded-lg border bg-muted/20 p-4">
                    <div className="grid gap-2">
                        <Label htmlFor="binary-shortcut">Atajo de Selección</Label>
                        <Input
                            id="binary-shortcut"
                            placeholder="Ej: 110000000000"
                            value={binaryShortcut}
                            onChange={handleBinaryShortcutChange}
                            maxLength={12}
                        />
                    </div>

                    <Label>Subtareas de Mecanizado y Tornería</Label>
                    <Controller
                        name="mecanizadoSubTasks"
                        control={control}
                        render={({ field }) => (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2">
                                {mecanizadoSubTasks.map(subtask => (
                                    <div key={subtask.id} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`subtask-${subtask.id}`}
                                            checked={field.value?.includes(subtask.id) || false}
                                            onCheckedChange={(checked) => {
                                                const currentSubTasks = field.value || [];
                                                const newSubTasks = checked
                                                    ? [...currentSubTasks, subtask.id]
                                                    : currentSubTasks.filter(v => v !== subtask.id);
                                                field.onChange(newSubTasks);
                                            }}
                                        />
                                        <Label htmlFor={`subtask-${subtask.id}`} className="text-sm font-normal">{subtask.label}</Label>
                                    </div>
                                ))}
                                 <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="subtask-otros"
                                        checked={field.value?.includes('otros') || false}
                                        onCheckedChange={(checked) => {
                                            const currentSubTasks = field.value || [];
                                            const newSubTasks = checked
                                                ? [...currentSubTasks, 'otros']
                                                : currentSubTasks.filter(v => v !== 'otros');
                                            field.onChange(newSubTasks);
                                        }}
                                    />
                                    <Label htmlFor="subtask-otros" className="text-sm font-normal">Otros</Label>
                                </div>
                            </div>
                        )}
                    />
                    {showMecanizadoOtrosInput && (
                         <div className="grid gap-2 animate-in fade-in-50">
                            <Label htmlFor="mecanizado-otros-input">Especificar "Otros"</Label>
                            <Input
                                id="mecanizado-otros-input"
                                {...register('mecanizadoOtros')}
                                placeholder="Describa la tarea personalizada"
                            />
                             {errors.mecanizadoOtros && <p className="text-sm text-destructive">{errors.mecanizadoOtros.message}</p>}
                         </div>
                    )}
                </div>
            )}

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
              {initialData ? 'Guardar Cambios' : 'Crear OT'}
            </Button>
        </form>
    );
}
