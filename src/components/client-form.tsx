// src/components/client-form.tsx
'use client';

import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { Trash2, PlusCircle, CheckCircle, Building, User, Phone, Mail, Wallet } from 'lucide-react';
import { doc, setDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Separator } from './ui/separator';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';

const contactSchema = z.object({
    name: z.string().min(1, "El nombre es requerido."),
    phone: z.string().optional(),
    email: z.string().email("Debe ser un email válido.").optional().or(z.literal('')),
});

const specificationSchema = z.object({
    tasks: z.array(z.string()).min(1, "Debe seleccionar al menos una tarea."),
    description: z.string().min(1, "La descripción es requerida."),
    autoSelectTask: z.boolean().default(false),
});

const clientFormSchema = z.object({
    tradeName: z.string().min(1, 'El nombre de fantasía es requerido.'),
    businessName: z.string().optional(),
    cuit: z.string().optional(),
    paymentTerms: z.string().optional(),
    contacts: z.array(contactSchema).optional(),
});

export type Contact = z.infer<typeof contactSchema>;
export type Specification = z.infer<typeof specificationSchema>;
export type Client = Omit<z.infer<typeof clientFormSchema>, 'name'> & { name: string; businessName?: string; tradeName?: string; cuit?: string; paymentTerms?: string; contacts?: Contact[]; specifications?: Specification[] };
export interface ClientWithId extends Client {
    id: string;
}

interface ClientFormProps {
    initialData?: ClientWithId | null;
    onFormSubmit: () => void;
}

const defaultValues: Client = {
    name: '',
    tradeName: '',
    businessName: '',
    cuit: '',
    paymentTerms: '',
    contacts: [],
};

export function ClientForm({ initialData, onFormSubmit }: ClientFormProps) {
    const { toast } = useToast();
    const { register, handleSubmit, control, formState: { errors } } = useForm<Client>({
        resolver: zodResolver(clientFormSchema),
        defaultValues: initialData || defaultValues,
    });
    
    const { fields, append, remove } = useFieldArray({
        control,
        name: "contacts",
    });

    const handleFormSubmit = async (data: any) => {
        // Ensure name is synced with tradeName if it was the old primary identifier
        const finalData = { ...data, name: data.tradeName };
        
        try {
            if (initialData) {
                // Update existing client
                const clientRef = doc(db, 'clients', initialData.id);
                await setDoc(clientRef, finalData, { merge: true });
                toast({ 
                    title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Cliente Actualizado</span>
                        </div>
                    ), 
                    description: `Los datos de ${finalData.tradeName} han sido actualizados.` });
            } else {
                // Add new client
                await addDoc(collection(db, 'clients'), finalData);
                toast({ 
                     title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Cliente Creado</span>
                        </div>
                    ), 
                    description: `El cliente ${finalData.tradeName} ha sido añadido al catálogo.` });
            }
            onFormSubmit();
        } catch (error) {
            console.error("Error saving client:", error);
            toast({ title: "Error", description: "No se pudo guardar el cliente.", variant: "destructive" });
        }
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Building />Datos Fiscales</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-1.5">
                            <Label htmlFor="tradeName">Nombre de Fantasía</Label>
                            <Input id="tradeName" {...register('tradeName')} placeholder="Ej: Acindar" />
                            {errors.tradeName && <p className="text-sm text-destructive">{errors.tradeName.message}</p>}
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="businessName">Razón Social</Label>
                            <Input id="businessName" {...register('businessName')} placeholder="Ej: ACINDAR INDUSTRIA ARGENTINA..." />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="cuit">CUIT</Label>
                            <Input id="cuit" {...register('cuit')} placeholder="Ej: 30-50008932-9" />
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Wallet />Condiciones de Pago</CardTitle></CardHeader>
                    <CardContent>
                        <Textarea {...register('paymentTerms')} placeholder="Describa las condiciones de pago..." rows={6} />
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-lg">Contactos</CardTitle>
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ name: '', phone: '', email: '' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Contacto
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {fields.length > 0 ? fields.map((contact, index) => (
                             <div key={contact.id} className="grid sm:grid-cols-3 gap-4 items-start p-3 rounded-md border bg-muted/50 relative">
                                 <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                </Button>
                                <div className="grid gap-1.5">
                                    <Label><User className="inline h-4 w-4 mr-1"/> Nombre y Apellido</Label>
                                    <Input {...register(`contacts.${index}.name`)} placeholder="Juan Perez" />
                                    {errors.contacts?.[index]?.name && <p className="text-sm text-destructive">{errors.contacts[index]?.name?.message}</p>}
                                </div>
                                 <div className="grid gap-1.5">
                                    <Label><Phone className="inline h-4 w-4 mr-1"/> Teléfono</Label>
                                    <Input {...register(`contacts.${index}.phone`)} placeholder="381-4567890" />
                                </div>
                                 <div className="grid gap-1.5">
                                    <Label><Mail className="inline h-4 w-4 mr-1"/> Email</Label>
                                    <Input type="email" {...register(`contacts.${index}.email`)} placeholder="juan.perez@email.com" />
                                    {errors.contacts?.[index]?.email && <p className="text-sm text-destructive">{errors.contacts[index]?.email?.message}</p>}
                                </div>
                            </div>
                        )) : (
                            <p className="text-center text-sm text-muted-foreground py-4">No hay contactos agendados.</p>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Separator />
            <div className="flex justify-end">
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    {initialData ? 'Guardar Cambios' : 'Crear Cliente'}
                </Button>
            </div>
        </form>
    );
}
