// src/app/dashboard/admin/responsive-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreVertical, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { PriorityIcon } from "@/components/priority-icon";

const mockOts = [
    { id: 'OT-24001', cliente: 'Acindar', especificaciones: 'Motor / 75 HP / 1500 RPM', prioridad: 'Alto', status: 'En Proceso' },
    { id: 'OT-24003', cliente: 'Arcor', especificaciones: 'Bomba / 20 HP / 3000 RPM', prioridad: 'Urgente', status: 'Ingresado' },
    { id: 'OT-24005', cliente: 'Techint', especificaciones: 'Motor / 10 HP / 1000 RPM', prioridad: 'Normal', status: 'En Proceso' },
];

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white";
        case 'Ingresado': return "bg-gray-700 text-white";
        default: return "bg-gray-400";
    }
};


// Propuesta 1: Tabla con Scroll Horizontal
const HorizontalScrollTable = () => (
    <div className="w-full overflow-x-auto">
        <Table className="min-w-[600px]">
            <TableHeader>
                <TableRow>
                    <TableHead>OT Nº</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Especificaciones</TableHead>
                    <TableHead>Prioridad</TableHead>
                    <TableHead>Estado</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {mockOts.map(ot => (
                    <TableRow key={ot.id}>
                        <TableCell className="font-mono font-semibold">{ot.id}</TableCell>
                        <TableCell>{ot.cliente}</TableCell>
                        <TableCell>{ot.especificaciones}</TableCell>
                        <TableCell><PriorityIcon priority={ot.prioridad as any} /></TableCell>
                        <TableCell><Badge className={getStatusColor(ot.status)}>{ot.status}</Badge></TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </div>
);

// Propuesta 2: Filas que se expanden (Wrapping)
const WrappingTable = () => (
     <Table>
        <TableHeader>
            <TableRow>
                <TableHead>OT / Cliente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acción</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {mockOts.map(ot => (
                <TableRow key={ot.id}>
                    <TableCell>
                        <div className="font-mono font-semibold">{ot.id} ({ot.cliente})</div>
                        <div className="text-xs text-muted-foreground mt-1">{ot.especificaciones}</div>
                    </TableCell>
                    <TableCell>
                        <Badge className={cn("text-xs", getStatusColor(ot.status))}>{ot.status}</Badge>
                    </TableCell>
                    <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                    </TableCell>
                </TableRow>
            ))}
        </TableBody>
    </Table>
);

// Propuesta 3: Lista de Tarjetas
const CardList = () => (
    <div className="space-y-3 p-2">
        {mockOts.map(ot => (
            <Card key={ot.id}>
                <CardHeader className="p-3">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-base font-mono">{ot.id}</CardTitle>
                            <CardDescription>{ot.cliente}</CardDescription>
                        </div>
                        <PriorityIcon priority={ot.prioridad as any} />
                    </div>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                     <p className="text-sm text-muted-foreground">{ot.especificaciones}</p>
                     <div className="flex justify-between items-center mt-2">
                        <Badge className={getStatusColor(ot.status)}>{ot.status}</Badge>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                     </div>
                </CardContent>
            </Card>
        ))}
    </div>
);


export default function ResponsiveMockupPage() {
  const [device, setDevice] = useState<'mobile' | 'tablet'>('mobile');

  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center">
        <div className="mb-8 text-center max-w-3xl">
            <h1 className="text-3xl font-bold font-headline">Simulación: Diseño Adaptativo de Tablas</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual de tres estrategias para mostrar tablas en dispositivos móviles. Utilice los botones para cambiar el tamaño del dispositivo. Nada aquí es funcional.
            </p>
        </div>
        
        <div className="flex gap-4 mb-6">
            <Button variant={device === 'mobile' ? 'default' : 'outline'} onClick={() => setDevice('mobile')}><Smartphone className="mr-2"/> Móvil</Button>
            <Button variant={device === 'tablet' ? 'default' : 'outline'} onClick={() => setDevice('tablet')}><Tablet className="mr-2"/> Tablet</Button>
        </div>

      <div className={cn(
        "bg-background rounded-[40px] shadow-2xl p-4 border-[8px] border-black overflow-hidden transition-all duration-300",
        device === 'mobile' ? "w-[375px] h-[720px]" : "w-[768px] h-[920px]"
      )}>
        <div className="h-full w-full overflow-y-auto space-y-8 rounded-2xl">
            {/* Propuesta 1 */}
            <Card className="bg-card">
                <CardHeader>
                    <CardTitle>Propuesta 1: Scroll Horizontal</CardTitle>
                    <CardDescription>La tabla mantiene su estructura, pero requiere deslizar hacia los lados para ver todo el contenido.</CardDescription>
                </CardHeader>
                <CardContent>
                    <HorizontalScrollTable />
                </CardContent>
            </Card>

             {/* Propuesta 2 */}
            <Card className="bg-card">
                <CardHeader>
                    <CardTitle>Propuesta 2: Contenido Ajustado</CardTitle>
                    <CardDescription>Las columnas se reorganizan para caber en el ancho, haciendo las filas más altas. Se prioriza la info clave.</CardDescription>
                </CardHeader>
                <CardContent>
                    <WrappingTable />
                </CardContent>
            </Card>
            
            {/* Propuesta 3 */}
            <Card className="bg-card">
                <CardHeader>
                    <CardTitle>Propuesta 3: Lista de Tarjetas (Recomendado)</CardTitle>
                    <CardDescription>Cada fila se convierte en una tarjeta individual. Es la más clara y fácil de usar en pantallas pequeñas.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <CardList />
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
