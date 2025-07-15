'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { getEstimatedDuration } from '@/lib/actions';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Terminal, Bot, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const availableTasks = [
    { id: 'presupuesto', label: 'Presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'barnizado', label: 'Barnizado' },
    { id: 'armado', label: 'Armado' },
    { id: 'pintura', label: 'Pintura' },
];

const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16 horas.
2. Motor, Bobinado, 60HP, 1500RPM, 18 horas.
3. Bomba, Armado, 20HP, 3000RPM, 4 horas.`;

interface OtFormProps {
    onSubmit: (data: any) => void;
}

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
            {pending ? 'Guardando...' : 'Guardar OT'}
        </Button>
    );
}

function EstimateButton() {
     const { pending } = useFormStatus();
    return (
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
            <Bot className="mr-2 h-4 w-4" />
            {pending ? 'Estimando...' : 'Estimar Duración con IA'}
        </Button>
    );
}

export function OtForm({ onSubmit }: OtFormProps) {
    const { toast } = useToast();
    const [state, formAction] = useFormState(getEstimatedDuration, null);
    const formRef = useRef<HTMLFormElement>(null);
    const estimationFormRef = useRef<HTMLFormElement>(null);
    const [isPending, startTransition] = useTransition();


    const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const data = {
            id: formData.get('ot-number') as string,
            type: formData.get('ot-type') as string,
            power: formData.get('powerHp') as string,
            rpm: formData.get('rpm') as string,
            tension: formData.get('ot-voltage') as string,
        };
        startTransition(() => {
            onSubmit(data);
        });
    };

    useEffect(() => {
        if(state?.message && state?.message !== 'Estimación exitosa.') {
            toast({
                title: "Error en la estimación",
                description: state.message,
                variant: "destructive",
            });
        }
    }, [state, toast]);

    return (
        <form ref={formRef} onSubmit={handleFormSubmit} className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="ot-number">Número de OT</Label>
                    <Input id="ot-number" name="ot-number" placeholder="Ej: OT-12345" />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-type">Tipo</Label>
                    <Select name="ot-type">
                        <SelectTrigger id="ot-type"><SelectValue placeholder="Seleccione un tipo" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="motor">Motor</SelectItem>
                            <SelectItem value="bomba">Bomba</SelectItem>
                            <SelectItem value="reductor">Reductor</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-power">Potencia en HP</Label>
                     <Select name="powerHp">
                        <SelectTrigger id="ot-power"><SelectValue placeholder="Seleccione HP" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="10 HP">10 HP</SelectItem>
                            <SelectItem value="20 HP">20 HP</SelectItem>
                            <SelectItem value="50 HP">50 HP</SelectItem>
                            <SelectItem value="75 HP">75 HP</SelectItem>
                            <SelectItem value="100 HP">100 HP</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="ot-rpm">RPM</Label>
                    <Select name="rpm">
                        <SelectTrigger id="ot-rpm"><SelectValue placeholder="Seleccione RPM" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="750">750 RPM</SelectItem>
                            <SelectItem value="1500">1500 RPM</SelectItem>
                            <SelectItem value="3000">3000 RPM</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="ot-voltage">Tensión</Label>
                    <Input name="ot-voltage" id="ot-voltage" placeholder="Ej: 380V" />
                </div>
            </div>
            
            <div className="grid gap-2">
                <Label>Tareas Disponibles</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-lg border p-4">
                    {availableTasks.map(task => (
                        <div key={task.id} className="flex items-center space-x-2">
                            <Checkbox id={`task-${task.id}`} name="tasks" value={task.id} />
                            <Label htmlFor={`task-${task.id}`} className="text-sm font-normal">{task.label}</Label>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid gap-3 rounded-lg border p-4">
                <h4 className="font-semibold text-sm">Asistente de Estimación IA</h4>
                 <form action={formAction} ref={estimationFormRef}>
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
                        <div className="grid gap-2">
                            <Label htmlFor="historical-data" className="text-xs">Datos Históricos de Referencia</Label>
                            <Textarea id="historical-data" name="historicalData" placeholder="Ingrese datos históricos aquí..." rows={4} defaultValue={historicalDataExample}/>
                        </div>
                        <EstimateButton />
                    </div>
                </form>

                {state?.estimation && (
                    <Alert className="mt-4 bg-primary/5 border-primary/20">
                      <Terminal className="h-4 w-4" />
                      <AlertTitle className="font-headline text-primary">Estimación de IA Generada</AlertTitle>
                      <AlertDescription className="mt-2 space-y-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-primary"/>
                          <strong>Duración Estimada:</strong>
                          <span>{state.estimation.estimatedDuration}</span>
                        </div>
                        <p>
                          <strong>Justificación:</strong> {state.estimation.reasoning}
                        </p>
                      </AlertDescription>
                    </Alert>
                )}
            </div>

            <SubmitButton />
        </form>
    );
}
