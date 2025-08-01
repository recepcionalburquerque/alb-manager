// src/app/dashboard/admin/requirements-forms-mockup-2/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PackagePlus, PenLine } from "lucide-react";


const MockNewRequirementForm = () => {
    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><PackagePlus /> Simulación: Crear Nuevo Requerimiento</CardTitle>
                <CardDescription>
                    Así verían los Administradores/Coordinadores el formulario para solicitar un nuevo material o cotización.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label>Tipo de Requerimiento</Label>
                        <Select disabled>
                            <SelectTrigger><SelectValue placeholder="Adquisición" /></SelectTrigger>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Asociar a OT (Opcional)</Label>
                        <Input disabled placeholder="OT-24003" />
                         <p className="text-xs text-muted-foreground pt-1">
                            Si se asocia, la prioridad se hereda automáticamente de la OT.
                        </p>
                    </div>
                </div>
                 <div className="space-y-1.5">
                    <Label>Prioridad</Label>
                    <Select disabled>
                        <SelectTrigger><SelectValue placeholder="Normal" /></SelectTrigger>
                    </Select>
                     <p className="text-xs text-muted-foreground pt-1">
                        Si no se asocia a una OT, se puede definir manualmente.
                    </p>
                </div>
                <div className="space-y-1.5">
                    <Label>Descripción del Material/Servicio</Label>
                    <Textarea disabled placeholder="Rodamientos SKF 6203 (x4 unidades)" />
                </div>
                <Button disabled className="w-full">Crear Requerimiento</Button>
            </CardContent>
        </Card>
    )
}

const MockEditRequirementForm = () => {
     return (
        <Card className="w-full max-w-2xl border-dashed">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><PenLine /> Simulación: Editar Requerimiento (Comprador)</CardTitle>
                <CardDescription>
                    Así vería el Comprador el formulario para gestionar un requerimiento existente.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Read-only section */}
                <div className="p-4 rounded-lg bg-muted/70 space-y-3">
                    <h4 className="font-semibold text-sm">Detalles de la Solicitud (Solo Lectura)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div><span className="text-muted-foreground">Requerimiento:</span> Rodamientos SKF 6203 (x4)</div>
                        <div><span className="text-muted-foreground">Tipo:</span> Adquisición</div>
                        <div><span className="text-muted-foreground">Asociado a:</span> OT-24003 (Arcor)</div>
                        <div><span className="text-muted-foreground">Solicitante:</span> Gabriel Miana</div>
                    </div>
                </div>
                {/* Editable section */}
                <div className="space-y-4 pt-2">
                     <div className="space-y-1.5">
                        <Label>Estado</Label>
                        <Select disabled>
                            <SelectTrigger><SelectValue placeholder="En Cotización" /></SelectTrigger>
                        </Select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Proveedor</Label>
                            <Input disabled placeholder="Proveedor de Ejemplo S.A." />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Costo (AR$)</Label>
                            <Input disabled type="number" placeholder="150000" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Notas de Compra</Label>
                        <Textarea disabled placeholder="Se contactó por mail, esperando respuesta. Plazo estimado 48hs." />
                    </div>
                </div>

                <Button disabled className="w-full">Guardar Cambios</Button>
            </CardContent>
        </Card>
    )
}


export default function RequirementsFormsMockupPage2() {
  return (
    <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
       <div className="text-center max-w-3xl mb-4">
            <h1 className="text-3xl font-headline font-bold">Simulación: Formularios de Requerimientos (V2)</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual de los formularios para crear y editar requerimientos, incluyendo el campo de Prioridad. Nada aquí es funcional.
            </p>
        </div>
        <div className="w-full space-y-8 flex flex-col items-center">
            <MockNewRequirementForm />
            <MockEditRequirementForm />
        </div>
    </div>
  );
}
