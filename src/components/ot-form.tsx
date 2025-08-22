
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getEstimatedDuration } from '@/lib/actions';
import { useEffect, useState, useActionState, useCallback } from 'react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Terminal, Bot, Clock, Calendar as CalendarIcon, X, Truck, Handshake } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { availableTasks, rpmOptions, tensionOptions, historicalDataExample, mecanizadoSubTasks } from '@/lib/constants';
import type { OT, Priority } from '@/app/dashboard/ots/page';
import { Checkbox } from './ui/checkbox';
import { getClients, getIdealTimes, getTasksForOt } from '@/lib/firestore';
import type { ClientWithId, Specification } from './client-form';
import { debounce } from 'lodash';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/current/page';

interface OtFormProps {
    onSubmit: (data: any) => void;
    initialData?: OT | null;
}

const otFormSchema = z.object({
    id: z.string().min(1, 'El número de OT es requerido.'),
    cliente: z.string().min(1, 'El cliente es requerido.'),
    marca: z.string().min(1, 'La marca es requerida.'),
    type: z.string().min(1, 'El tipo es requerido.'),
    power: z.string().min(1, 'La potencia es requerida.'),
    rpm: z.string().min(1, 'Las RPM son requeridas.'),
    customRpm: z.string().optional(),
    tension: z.string().min(1, 'La tensión es requerida.'),
    prioridad: z.enum(['Normal', 'Alto', 'Urgente']).default('Normal'),
    deliveryDate: z.date().optional().nullable(),
    fallaAparente: z.string().optional(),
    observaciones: z.string().optional(),
    tasks: z.array(z.string()).optional(),
    mecanizadoSubTasks: z.array(z.string()).optional(),
    mecanizadoOtros: z.string().optional(),
    clientSpecifications: z.array(z.object({
        tasks: z.array(z.string()),
        description: z.string(),
        autoSelectTask: z.boolean(),
    })).optional(),
    outsourcedTasks: z.array(z.string()).optional(), // Add outsourcedTasks to the schema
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

function EstimateButton({ formAction }: { formAction: (payload: FormData) => void; }) {
     const [pending, setPending] = useState(false);
     
     const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
         e.preventDefault(); 
         const form = e.currentTarget.closest('form');
         if(form) {
            setPending(true);
            const formData = new FormData(form);
            formAction(formData);
            setTimeout(() => setPending(false), 2000); 
         }
     }
    return (
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={handleClick}>
            <Bot className="mr-2 h-4 w-4" />
            {pending ? 'Estimando...' : 'Estimar Duración con IA'}
        </Button>
    );
}

const defaultFormValues: Partial<OtFormData> = {
    id: '',
    type: '',
    power: '',
    rpm: '',
    customRpm: '',
    tension: '',
    prioridad: 'Normal',
    deliveryDate: null,
    tasks: [],
    mecanizadoSubTasks: [],
    mecanizadoOtros: '',
    cliente: '',
    marca: '',
    fallaAparente: '',
    observaciones: '',
    clientSpecifications: [],
    outsourcedTasks: [],
};

const BRAND_CATALOG_KEY = 'brand_catalog_data';

export function OtForm({ onSubmit, initialData }: OtFormProps) {
    const { toast } = useToast();
    const [estimationState, formAction] = useActionState(getEstimatedDuration, null);
    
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
        };
        fetchInitialData();
    }, []);

    const watchRpm = watch('rpm');
    const watchTasks = watch('tasks') || [];
    const watchMecanizadoSubTasks = watch('mecanizadoSubTasks') || [];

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
                .map(spec => spec.tasks[0]); // Assuming one task per auto-select spec

            if (autoSelectTasks.length > 0) {
                const currentTasks = watchTasks;
                const newTasks = [...new Set([...currentTasks, ...autoSelectTasks])];
                setValue('tasks', newTasks);
                toast({
                    title: "Tareas Automáticas Añadidas",
                    description: `Se han pre-seleccionado tareas basadas en las condiciones de ${client.name}. Puede modificarlas si es necesario.`,
                });
            }
        }
    };

    useEffect(() => {
        const initializeForm = async () => {
            if (initialData) {
                // Fetch existing tasks for the OT
                const existingTasks = await getTasksForOt(initialData.id);
                setOtTasks(existingTasks);
                
                // Extract task types from the fetched tasks to check the boxes
                const taskTypes = existingTasks.map(task => task.details.task);
                
                reset({ 
                    ...initialData, 
                    tasks: taskTypes, // Set the tasks for the checkboxes
                    deliveryDate: initialData.deliveryDate ? new Date(initialData.deliveryDate) : null 
                });
                setClientSearch(initialData.cliente || '');
            } else {
                reset(defaultFormValues);
                setClientSearch('');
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
            
            const hasOtros = newSubTasks.includes('otros');
            const isOtrosCheckedInForm = watchMecanizadoSubTasks.includes('otros');

            if (hasOtros && !isOtrosCheckedInForm) {
                setValue('mecanizadoSubTasks', [...newSubTasks]);
            } else if (!hasOtros && isOtrosCheckedInForm) {
                 setValue('mecanizadoSubTasks', [...newSubTasks, 'otros']);
            }
            else {
                 setValue('mecanizadoSubTasks', newSubTasks);
            }
        }
    };

    const handleFormSubmit = (data: OtFormData) => {
        // Clear 'mecanizadoOtros' if 'otros' is not selected
        if (!data.mecanizadoSubTasks?.includes('otros')) {
            data.mecanizadoOtros = '';
        }
        
        // Auto-append " HP" to power if it's just a number
        const powerValue = data.power.trim();
        if (powerValue && !isNaN(parseFloat(powerValue)) && !/hp/i.test(powerValue)) {
            data.power = `${powerValue} HP`;
        }

        // Add brand to catalog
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
        
        // Convert Date object to timestamp for Firestore
        const dataToSubmit = {
            ...data,
            deliveryDate: data.deliveryDate ? data.deliveryDate.getTime() : null,
        };

        const finalData = initialData ? { ...initialData, ...dataToSubmit } : dataToSubmit;
        onSubmit(finalData);
        if (!initialData) {
            reset(defaultFormValues);
            setClientSearch('');
        }
    };

    useEffect(() => {
        if(estimationState?.message && estimationState?.message !== 'Estimación exitosa.') {
            toast({
                title: "Error en la estimación",
                description: estimationState.message,
                variant: "destructive",
            });
        }
    }, [estimationState, toast]);
    
    const showSuggestions = clientSuggestions.length > 0 && clientSuggestions.some(c => c.name.toLowerCase() !== clientSearch.toLowerCase());

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="ot-number">Número de OT</Label>
                    <Input id="ot-number" {...register('id')} placeholder="Ej: OT-12345" />
                    {errors.id && <p className="text-sm text-destructive">{errors.id.message}</p>}
                </div>
                <div className="grid gap-2 relative">
                    <Label htmlFor="cliente">Cliente</Label>
                    <Input 
                        id="cliente" 
                        {...register('cliente')}
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        placeholder="Escriba para buscar o añadir nuevo cliente" 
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
                                    <SelectItem value="motor">Motor</SelectItem>
                                    <SelectItem value="bomba">Bomba</SelectItem>
                                    <SelectItem value="reductor">Reductor</SelectItem>
                                    <SelectItem value="estator">Estator</SelectItem>
                                    <SelectItem value="generador">Generador</SelectItem>
                                    <SelectItem value="maquina de soldar">Maquina de soldar</SelectItem>
                                    <SelectItem value="motor no normalizado">Motor no normalizado</SelectItem>
                                    <SelectItem value="transformador">Transformador</SelectItem>
                                    <SelectItem value="rotor">Rotor</SelectItem>
                                    <SelectItem value="tapa/s">Tapa/s</SelectItem>
                                    <SelectItem value="bobina/s">Bobina/s</SelectItem>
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
                    <Label htmlFor="delivery-date">Fecha de Entrega (Opcional)</Label>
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
                                {field.value && (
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
                    <Textarea id="observaciones" {...register('observaciones')} placeholder="Observaciones adicionales sobre el estado del equipo" />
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
                                const isLockedByProgress = !!existingTask && existingTask.status !== 'Pendiente';
                                const isLockedByOutsource = !!initialData?.outsourcedTasks?.includes(task.id);
                                const isDisabled = isLockedByProgress || isLockedByOutsource;

                                return (
                                <div key={task.id} className="flex items-center space-x-2">
                                    <Checkbox 
                                        id={`task-${task.id}`}
                                        checked={field.value?.includes(task.id) || false}
                                        disabled={isDisabled}
                                        onCheckedChange={(checked) => {
                                            if (isDisabled) return;
                                            const currentTasks = field.value || [];
                                            const newTasks = checked
                                                ? [...currentTasks, task.id]
                                                : currentTasks.filter(v => v !== task.id);
                                            field.onChange(newTasks);
                                        }}
                                    />
                                    <Label htmlFor={`task-${task.id}`} className={cn("text-sm font-normal flex items-center gap-2", isDisabled && "text-muted-foreground cursor-not-allowed")}>
                                      {task.label}
                                      {isLockedByOutsource && <Handshake className="h-4 w-4 text-primary" />}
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
                        <p className="text-xs text-muted-foreground">
                            Use una cadena de 12 dígitos (1 para marcar, 0 para desmarcar) para una selección rápida.
                        </p>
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
                                placeholder="Describa la tarea de mecanizado personalizada"
                            />
                             {errors.mecanizadoOtros && <p className="text-sm text-destructive">{errors.mecanizadoOtros.message}</p>}
                         </div>
                    )}
                </div>
            )}


            <div className="grid gap-3 rounded-lg border p-4">
                <h4 className="font-semibold text-sm">Asistente de Estimación IA</h4>
                 <div className="grid gap-3">
                    <div className="grid gap-2">
                         <Label htmlFor="taskType" className="text-xs">Tarea a Estimar</Label>
                         <Select name="taskType">
                            <SelectTrigger id="taskType"><SelectValue placeholder="Seleccione Tarea" /></SelectTrigger>
                            <SelectContent>
                                {availableTasks.map(task => (
                                    <SelectItem key={task.id} value={task.label}>{task.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <input type="hidden" name="powerHp" value={watch('power')} />
                    <input type="hidden" name="rpm" value={watchRpm === 'Otras' ? watch('customRpm') || '' : watchRpm} />
                    <div className="grid gap-2">
                        <Label htmlFor="historical-data" className="text-xs">Datos Históricos de Referencia</Label>
                        <Textarea id="historical-data" name="historicalData" placeholder="Ingrese datos históricos aquí..." rows={4} defaultValue={historicalDataExample}/>
                    </div>
                    <EstimateButton formAction={formAction} />
                </div>

                {estimationState?.estimation && (
                    <Alert className="mt-4 bg-primary/5 border-primary/20">
                      <Terminal className="h-4 w-4" />
                      <AlertTitle className="font-headline text-primary">Estimación de IA Generada</AlertTitle>
                      <AlertDescription className="mt-2 space-y-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-primary"/>
                          <strong>Duración Estimada:</strong>
                          <span>{estimationState.estimation.estimatedDuration}</span>
                        </div>
                        <p>
                          <strong>Justificación:</strong> {estimationState.estimation.reasoning}
                        </p>
                      </AlertDescription>
                    </Alert>
                )}
            </div>

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
              {initialData ? 'Guardar Cambios' : 'Crear OT'}
            </Button>
        </form>
    );
}
