// src/app/dashboard/admin/forms-mockup-2/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { PenSquare, PlusCircle, Save } from "lucide-react";

export default function FormsMockupPage2() {
  return (
    <div className="p-4 md:p-8 space-y-8">
        <div>
            <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                <PenSquare /> Simulación V2: Formularios (con Prioridad)
            </h1>
            <p className="text-muted-foreground mt-1 max-w-3xl">
                Esta es una simulación visual actualizada para incluir el campo de Prioridad en la creación de requerimientos.
            </p>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* === Formulario de Creación (Admin/Coordinador) === */}
        <Card>
          <CardHeader>
            <CardTitle>Crear Nuevo Requerimiento</CardTitle>
            <CardDescription>
              Formulario para que Administradores y Coordinadores soliciten un material.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
             <div className="space-y-2">
                <Label>Tipo de Requerimiento</Label>
                <RadioGroup defaultValue="adquisicion" className="flex gap-4">
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="adquisicion" id="r-adq" />
                        <Label htmlFor="r-adq">Adquisición (Compra)</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="cotizacion" id="r-cot" />
                        <Label htmlFor="r-cot">Cotización (Averiguación)</Label>
                    </div>
                </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label htmlFor="req-desc">Descripción del Material o Servicio</Label>
              <Textarea id="req-desc" placeholder="Ej: Rodamientos SKF 6203 ZZ C3 (x4)" rows={3} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="req-ot">Asociar a OT (Opcional)</Label>
              <Input id="req-ot" placeholder="Buscar por N° de OT o Cliente..." />
              <p className="text-xs text-muted-foreground">
                Si se asocia a una OT, se heredará su prioridad y cliente.
              </p>
            </div>
             <div className="space-y-2">
                <Label htmlFor="req-priority">Prioridad (Si no se asocia a OT)</Label>
                <Select defaultValue="Normal">
                    <SelectTrigger id="req-priority">
                        <SelectValue placeholder="Seleccione prioridad..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Normal">Normal</SelectItem>
                        <SelectItem value="Alto">Alto</SelectItem>
                        <SelectItem value="Urgente">Urgente</SelectItem>
                    </SelectContent>
                </Select>
                 <p className="text-xs text-muted-foreground">
                    Este campo se ignora si el requerimiento está asociado a una OT.
                 </p>
            </div>
            <Button className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" />
                Crear Requerimiento
            </Button>
          </CardContent>
        </Card>

        {/* === Formulario de Edición (Comprador) === */}
        <Card>
          <CardHeader>
            <CardTitle>Gestionar Requerimiento</CardTitle>
            <CardDescription>
              Formulario para que Compras actualice el estado y la información de un requerimiento existente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 rounded-lg bg-muted/50 border space-y-2">
                <p className="text-sm font-semibold">Requerimiento: Rodamientos SKF 6203 (x4)</p>
                <div className="text-xs text-muted-foreground">
                    <p>Solicitado por: <span className="font-medium">Gabriel Miana</span></p>
                    <p>Asociado a: <span className="font-medium text-primary">OT-24003 (Arcor)</span></p>
                </div>
            </div>
            
            <Separator />

            <div className="space-y-2">
                <Label htmlFor="req-status">Estado del Pedido</Label>
                <Select defaultValue="en-cotizacion">
                    <SelectTrigger id="req-status">
                        <SelectValue placeholder="Seleccione un estado..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="solicitado">Solicitado</SelectItem>
                        <SelectItem value="en-cotizacion">En Cotización</SelectItem>
                        <SelectItem value="cotizado">Cotizado / Espera Aprobación</SelectItem>
                        <SelectItem value="pedido">Pedido / En Curso</SelectItem>
                        <SelectItem value="recibido">Recibido / Completado</SelectItem>
                    </SelectContent>
                </Select>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="req-provider">Proveedor</Label>
                    <Input id="req-provider" placeholder="Nombre del proveedor" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="req-cost">Costo (AR$)</Label>
                    <Input id="req-cost" type="number" placeholder="Ej: 150000" />
                </div>
            </div>
             <div className="space-y-2">
              <Label htmlFor="req-notes">Notas del Comprador</Label>
              <Textarea id="req-notes" placeholder="Ej: Llega en 3 días hábiles. Se pagó con transferencia." rows={3} />
            </div>

            <Button className="w-full">
                <Save className="mr-2 h-4 w-4" />
                Guardar Cambios
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
