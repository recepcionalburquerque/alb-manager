// src/app/dashboard/admin/requirements-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle, PackageSearch, ChevronsUpDown, Info } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Link from "next/link";
import { cn } from "@/lib/utils";

const getStatusBadge = (status: string) => {
    switch (status) {
        case 'Solicitado': return "bg-gray-500 text-white";
        case 'En Cotización': return "bg-blue-500 text-white";
        case 'Cotizado': return "bg-purple-500 text-white";
        case 'Pedido': return "bg-yellow-600 text-white";
        case 'Recibido': return "bg-green-600 text-white";
        default: return "bg-gray-400";
    }
}

const mockData = [
    {
        priority: 'Urgente',
        type: 'Adquisición',
        status: 'Solicitado',
        requirement: 'Rodamientos SKF 6203 (x4)',
        associatedTo: { ot: 'OT-24003', client: 'Arcor' },
        dates: { requested: '24/07/2024', otDelivery: '31/07/2024', received: null },
        requester: 'Gabriel Miana',
        purchaseInfo: null,
    },
    {
        priority: 'Alto',
        type: 'Adquisición',
        status: 'En Cotización',
        requirement: 'Bomba de aceite para reductor Siemens',
        associatedTo: { ot: 'OT-24002', client: 'Loma Negra' },
        dates: { requested: '23/07/2024', otDelivery: '05/08/2024', received: null },
        requester: 'Admin Principal',
        purchaseInfo: { provider: 'Proveedor A', cost: null, notes: 'Consultando disponibilidad...' },
    },
    {
        priority: 'Normal',
        type: 'Cotización',
        status: 'Cotizado',
        requirement: 'Caja de contactores 24V (x10)',
        associatedTo: { ot: null, client: 'Taller / Stock' },
        dates: { requested: '22/07/2024', otDelivery: null, received: null },
        requester: 'Gabriel Miana',
        purchaseInfo: { provider: 'Proveedor B', cost: 150000, notes: 'Precio por caja. Esperando aprobación.' },
    },
    {
        priority: 'Normal',
        type: 'Adquisición',
        status: 'Pedido',
        requirement: 'Barniz dieléctrico (Lata 20L)',
        associatedTo: { ot: null, client: 'Taller / Stock' },
        dates: { requested: '20/07/2024', otDelivery: null, received: null },
        requester: 'Admin Principal',
        purchaseInfo: { provider: 'Proveedor C', cost: 250000, notes: 'Llega en 3 días hábiles.' },
    },
     {
        priority: 'Alto',
        type: 'Adquisición',
        status: 'Recibido',
        requirement: 'Juego de sellos para bomba KSB',
        associatedTo: { ot: 'OT-24006', client: 'YPF' },
        dates: { requested: '15/07/2024', otDelivery: '25/07/2024', received: '22/07/2024' },
        requester: 'Gabriel Miana',
        purchaseInfo: { provider: 'Proveedor A', cost: 85000, notes: 'Entregado en depósito.' },
    },
];


export default function RequirementsMockupPage() {
  return (
    <div className="p-4 md:p-8 space-y-8">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <PackageSearch /> Simulación: Tabla de Requerimientos
                </h1>
                <p className="text-muted-foreground mt-1 max-w-2xl">
                    Esta es una simulación visual de la nueva tabla de requerimientos. Nada aquí es funcional.
                    El objetivo es validar el diseño, el flujo de información y los controles antes de la implementación.
                </p>
            </div>
             <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Requerimiento
            </Button>
        </div>
      
        <Card>
            <CardHeader>
                <CardTitle>Lista de Requerimientos de Materiales</CardTitle>
                <CardDescription>
                    Listado centralizado de cotizaciones y adquisiciones para el taller.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px]">Prioridad</TableHead>
                            <TableHead className="w-[120px]">Tipo</TableHead>
                            <TableHead className="w-[150px]">Estado</TableHead>
                            <TableHead>Requerimiento</TableHead>
                            <TableHead>Asociado a</TableHead>
                            <TableHead>Fechas Clave</TableHead>
                            <TableHead>Solicitante</TableHead>
                            <TableHead>Info Compra</TableHead>
                            <TableHead className="text-right w-[50px]"><span className="sr-only">Acciones</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {mockData.map((req, index) => (
                            <TableRow key={index}>
                                <TableCell><PriorityIcon priority={req.priority as any} className="mx-auto" /></TableCell>
                                <TableCell>
                                    <Badge variant={req.type === 'Adquisición' ? 'default' : 'secondary'}>
                                        {req.type}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                             <Button variant="outline" size="sm" className="w-full justify-between">
                                                <Badge className={cn("pointer-events-none", getStatusBadge(req.status))}>{req.status}</Badge>
                                                <ChevronsUpDown className="h-4 w-4 opacity-50 ml-1" />
                                             </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem>Solicitado</DropdownMenuItem>
                                            <DropdownMenuItem>En Cotización</DropdownMenuItem>
                                            <DropdownMenuItem>Cotizado</DropdownMenuItem>
                                            <DropdownMenuItem>Pedido</DropdownMenuItem>
                                            <DropdownMenuItem>Recibido</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                                <TableCell className="font-medium">{req.requirement}</TableCell>
                                <TableCell>
                                    {req.associatedTo.ot ? (
                                        <Link href="#" className="hover:underline text-primary">
                                            <div>{req.associatedTo.ot}</div>
                                            <div className="text-xs text-muted-foreground">{req.associatedTo.client}</div>
                                        </Link>
                                    ) : (
                                        <span className="text-muted-foreground">{req.associatedTo.client}</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div><span className="font-semibold text-xs">Solicitado:</span> {req.dates.requested}</div>
                                    {req.dates.otDelivery && <div><span className="font-semibold text-xs text-red-600">Entrega OT:</span> {req.dates.otDelivery}</div>}
                                    {req.dates.received && <div><span className="font-semibold text-xs text-green-600">Recibido:</span> {req.dates.received}</div>}
                                </TableCell>
                                <TableCell>{req.requester}</TableCell>
                                <TableCell>
                                    {req.purchaseInfo ? (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <Info />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent className="max-w-xs">
                                                    <p><span className="font-semibold">Proveedor:</span> {req.purchaseInfo.provider}</p>
                                                    <p><span className="font-semibold">Costo:</span> {req.purchaseInfo.cost ? `$${req.purchaseInfo.cost.toLocaleString('es-AR')}` : 'N/A'}</p>
                                                    <p className="mt-2"><span className="font-semibold">Notas:</span> {req.purchaseInfo.notes}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    ) : (
                                        <span className="text-muted-foreground text-xs">Sin datos</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                        </DropdownMenuTrigger>
                                         <DropdownMenuContent>
                                            <DropdownMenuItem>Editar</DropdownMenuItem>
                                            <DropdownMenuItem className="text-red-500">Eliminar</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
}
