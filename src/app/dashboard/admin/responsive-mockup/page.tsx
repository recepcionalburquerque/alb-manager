// src/app/dashboard/admin/responsive-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Smartphone, Tablet, PlusCircle, ChevronDown, Tool, Truck } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { PriorityIcon } from "@/components/priority-icon";
import { Separator } from "@/components/ui/separator";


// --- Componente del Mock-up: Split Button ---
const SplitButtonMockup = () => {
    return (
        <div className="flex rounded-md shadow-sm">
            <Button className="rounded-r-none">
                <PlusCircle className="mr-2 h-4 w-4" />
                Crear Nueva OT
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="default" size="icon" className="rounded-l-none w-10 border-l border-primary-foreground/20">
                        <ChevronDown className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                        <Truck className="mr-2 h-4 w-4" />
                        <span>Crear Servicio Externo</span>
                    </DropdownMenuItem>
                     <DropdownMenuItem>
                        <Tool className="mr-2 h-4 w-4" />
                        <span>Asignar Tarea Interna</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
};


export default function ResponsiveMockupPage() {
  const [device, setDevice] = useState<'mobile' | 'desktop'>('desktop');

  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center">
        <div className="mb-8 text-center max-w-3xl">
            <h1 className="text-3xl font-bold font-headline">Simulación: Botón de Creación Dividido (Split Button)</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual de cómo se comportaría el nuevo botón de creación en la página de OTs, tanto en escritorio como en móvil. Nada aquí es funcional.
            </p>
        </div>
        
        <div className="flex gap-4 mb-6">
            <Button variant={device === 'desktop' ? 'default' : 'outline'} onClick={() => setDevice('desktop')}><Tablet className="mr-2"/> Escritorio</Button>
            <Button variant={device === 'mobile' ? 'default' : 'outline'} onClick={() => setDevice('mobile')}><Smartphone className="mr-2"/> Móvil</Button>
        </div>

      <div className={cn(
        "bg-background rounded-[20px] shadow-2xl p-4 border-[8px] border-black overflow-hidden transition-all duration-300 w-full",
        device === 'mobile' ? "max-w-[400px] h-[720px]" : "max-w-6xl h-[400px]"
      )}>
        <div className="h-full w-full overflow-y-auto rounded-lg space-y-8">
            <Card className="bg-card">
                <CardHeader>
                    {/* --- Cabecera de la página de OTs --- */}
                    <div className={cn(
                        "flex items-center justify-between gap-4",
                        device === 'mobile' && "flex-col items-start"
                    )}>
                        <div>
                            <CardTitle>Gestión de Órdenes de Trabajo</CardTitle>
                            <CardDescription>Cree, importe y administre las OTs de la planta.</CardDescription>
                        </div>
                        <div className={cn(
                           "flex items-center gap-2",
                           device === 'mobile' && "w-full flex-col items-stretch"
                        )}>
                            {/* Los botones de importar/exportar se ocultarían o moverían en móvil */}
                             <div className={cn("flex items-center gap-2", device === 'mobile' && "hidden")}>
                                <Button variant="outline">Importar</Button>
                                <Button variant="outline">Exportar</Button>
                            </div>
                            <SplitButtonMockup />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-center text-muted-foreground py-10 border-2 border-dashed rounded-lg">
                        <p>(Aquí iría la tabla de Órdenes de Trabajo)</p>
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
