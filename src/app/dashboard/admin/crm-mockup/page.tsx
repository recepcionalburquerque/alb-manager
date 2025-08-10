// src/app/dashboard/admin/crm-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { MoreHorizontal, FileText, Search, PackagePlus, FileDown, Trash2, PlusCircle, Calendar as CalendarIcon, Info } from 'lucide-react';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Logo } from '@/components/logo';
import { WegLogo } from '@/components/weg-logo';
import { format } from 'date-fns';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

type OrderStatus = 'Nuevo' | 'Aprobado' | 'En Presupuesto' | 'Presupuestado' | 'Rechazado';
type Priority = 'Normal' | 'Alto' | 'Urgente';

const mockOrders = [
    { id: 'PED-001', client: 'Acindar', description: 'Reparación de motor 75 HP con vibraciones.', priority: 'Alto' as Priority, status: 'Nuevo' as OrderStatus, type: 'Servicio', pedidoDate: '08/08/2024', limiteDate: '15/08/2024', registeredBy: 'FA' },
    { id: 'PED-002', client: 'Loma Negra', description: 'Provisión de 10x rodamientos SKF 6205.', priority: 'Normal' as Priority, status: 'Aprobado' as OrderStatus, type: 'Venta', pedidoDate: '05/08/2024', limiteDate: '12/08/2024', registeredBy: 'AA' },
    { id: 'PED-003', client: 'Arcor', description: 'Diagnóstico de bomba Grundfos, no levanta presión.', priority: 'Urgente' as Priority, status: 'En Presupuesto' as OrderStatus, type: 'Servicio', pedidoDate: '09/08/2024', limiteDate: null, registeredBy: 'FA' },
    { id: 'PED-004', client: 'Siderar', description: 'Cotización de 2x motores WEG 5.5 HP 1500 RPM.', priority: 'Normal' as Priority, status: 'Presupuestado' as OrderStatus, type: 'Venta', pedidoDate: '07/08/2024', limiteDate: '20/08/2024', registeredBy: 'RA' },
    { id: 'PED-005', client: 'Techint', description: 'Provisión y cambio de sellos mecánicos para bomba KSB.', priority: 'Alto' as Priority, status: 'Rechazado' as OrderStatus, type: 'Venta', pedidoDate: '06/08/2024', limiteDate: '18/08/2024', registeredBy: 'AA' },
];

const getStatusBadgeColor = (status: OrderStatus) => {
    switch (status) {
        case 'Nuevo': return "bg-blue-500 hover:bg-blue-600";
        case 'Aprobado': return "bg-green-600 hover:bg-green-700";
        case 'En Presupuesto': return "bg-yellow-500 hover:bg-yellow-600";
        case 'Presupuestado': return "bg-purple-500 hover:bg-purple-600";
        case 'Rechazado': return "bg-red-600 hover:bg-red-700";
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


export default function CrmMockupPage() {
    return (
        <div className="p-4 md:p-8 space-y-8">
            {/* --- IMAGEN 1: BANDEJA DE ENTRADA DE PEDIDOS (REPLICA) --- */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2">Bandeja de Entrada de Pedidos</CardTitle>
                            <CardDescription>Listado de solicitudes de servicio y venta de clientes.</CardDescription>
                        </div>
                        <Button>
                            <PackagePlus className="mr-2 h-4 w-4" /> Nuevo Pedido
                        </Button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Buscar por cliente o descripción..." className="pl-8 sm:w-[300px]" />
                        </div>
                        <Select>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Todos los Estados" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Estados</SelectItem>
                                <SelectItem value="nuevo">Nuevo</SelectItem>
                                <SelectItem value="aprobado">Aprobado</SelectItem>
                            </SelectContent>
                        </Select>
                         <Select>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Todos los Tipos" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Tipos</SelectItem>
                                <SelectItem value="servicio">Servicio</SelectItem>
                                <SelectItem value="venta">Venta</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">Prioridad</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>Cliente / Pedido</TableHead>
                                <TableHead>Fechas Clave</TableHead>
                                <TableHead>Registrado Por</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {mockOrders.map(order => (
                                <TableRow key={order.id}>
                                    <TableCell><PriorityIcon priority={order.priority} className="h-8 w-8" /></TableCell>
                                    <TableCell><Badge variant={order.type === 'Venta' ? 'outline' : 'default'} className={cn("text-white", getTypeBadgeColor(order.type))}>{order.type}</Badge></TableCell>
                                    <TableCell><Badge className={cn("text-white", getStatusBadgeColor(order.status))}>{order.status}</Badge></TableCell>
                                    <TableCell>
                                        <div className="font-medium">{order.client}</div>
                                        <div className="text-muted-foreground text-xs">{order.description}</div>
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        <div>Pedido: {order.pedidoDate}</div>
                                        {order.limiteDate && <div className="text-red-600">Límite: {order.limiteDate}</div>}
                                    </TableCell>
                                    <TableCell>
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>{order.registeredBy}</AvatarFallback>
                                        </Avatar>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {order.status === 'Aprobado' && <Button size="sm"><PackagePlus className="mr-2 h-4 w-4" />Crear Req.</Button>}
                                        {order.status === 'Presupuestado' && <Button size="sm" variant="outline"><FileDown className="mr-2 h-4 w-4" />Generar PDF</Button>}
                                        {(order.status !== 'Aprobado' && order.status !== 'Presupuestado') && (
                                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-end items-center gap-4 text-sm">
                    <span>Página 1 de 2</span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm">Anterior</Button>
                        <Button variant="outline" size="sm">Siguiente</Button>
                    </div>
                </CardFooter>
            </Card>

            {/* --- IMAGEN 2: FORMULARIOS DE NUEVO PEDIDO Y EDICIÓN (REPLICA) --- */}
            <div className="grid md:grid-cols-2 gap-8">
                {/* Columna 1: Nuevo Pedido */}
                <Card className="border-dashed">
                    <CardHeader>
                        <CardTitle>Simulación: Nuevo Pedido</CardTitle>
                        <CardDescription>Así se vería el formulario para crear una nueva solicitud de cliente.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-4">
                             <div className="grid gap-1.5">
                                <Label htmlFor="cliente-nuevo">Cliente</Label>
                                <Input id="cliente-nuevo" value="Acindar" readOnly />
                            </div>
                             <div className="grid gap-1.5">
                                <Label htmlFor="tipo-pedido">Tipo de Pedido</Label>
                                <Select defaultValue="venta">
                                    <SelectTrigger id="tipo-pedido"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="venta">Venta</SelectItem>
                                        <SelectItem value="servicio">Servicio</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox id="guardar-cliente" />
                            <Label htmlFor="guardar-cliente" className="font-normal">Guardar como nuevo cliente</Label>
                        </div>
                         <div className="grid gap-1.5">
                            <Label htmlFor="fecha-limite">Fecha Límite para Cotizar (Opcional)</Label>
                            <div className="relative">
                                <Input id="fecha-limite" placeholder="dd/mm/aaaa" />
                                <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Ítems del Pedido</Label>
                            <div className="space-y-3">
                                <div className="flex items-start gap-2">
                                    <Input value="10" className="w-16 text-center" readOnly />
                                    <Textarea value="Rodamientos SKF 6205 para motor WEG." className="flex-1" rows={2} readOnly />
                                    <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                                 <div className="flex items-start gap-2">
                                    <Input value="1" className="w-16 text-center" readOnly />
                                    <Textarea value="Sello mecánico John Crane para bomba KSB." className="flex-1" rows={2} readOnly />
                                    <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                            </div>
                        </div>
                        <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Ítem</Button>
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full">Registrar Pedido</Button>
                    </CardFooter>
                </Card>

                {/* Columna 2: Editar y Presupuestar */}
                <Card className="border-dashed">
                     <CardHeader>
                        <CardTitle>Simulación: Editar y Presupuestar Pedido</CardTitle>
                        <CardDescription>Una vez creado, así se vería para añadir precios y plazos.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-4">
                             <div className="grid gap-1.5">
                                <Label htmlFor="cliente-editar">Cliente</Label>
                                <Input id="cliente-editar" value="Acindar" readOnly disabled />
                            </div>
                             <div className="grid gap-1.5">
                                <Label htmlFor="estado-pedido">Estado</Label>
                                <Select defaultValue="en-presupuesto">
                                    <SelectTrigger id="estado-pedido"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="nuevo">Nuevo</SelectItem>
                                        <SelectItem value="en-presupuesto">En Presupuesto</SelectItem>
                                        <SelectItem value="presupuestado">Presupuestado</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                         <div className="space-y-2">
                            <Label>Ítems a Cotizar</Label>
                            <div className="space-y-4">
                                <div className="p-3 border rounded-md space-y-3 bg-card">
                                    <div className="flex justify-between items-center">
                                        <p className="text-sm font-medium">Rodamientos SKF 6205 para motor WEG.</p>
                                        <Info className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <Input value="10" readOnly disabled />
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                                            <Input placeholder="Precio Unit." className="pl-6" />
                                        </div>
                                        <Input type="number" placeholder="Plazo (días)" />
                                    </div>
                                    <p className="text-xs text-green-600 font-medium text-right">Plazo de entrega: INMEDIATO</p>
                                </div>
                                <div className="p-3 border rounded-md space-y-3 bg-card">
                                    <p className="text-sm font-medium">Sello mecánico John Crane para bomba KSB.</p>
                                     <div className="grid grid-cols-3 gap-2">
                                        <Input value="1" readOnly disabled />
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                                            <Input placeholder="Precio Unit." className="pl-6" />
                                        </div>
                                         <Input type="number" value="5" readOnly />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full">Guardar Cambios y Notificar</Button>
                    </CardFooter>
                </Card>
            </div>

            {/* --- IMAGEN 3: MAQUETA DEL PDF --- */}
            <Card>
                <CardHeader>
                    <CardTitle>Simulación: Vista Previa del PDF de Cotización</CardTitle>
                    <CardDescription>Este es el diseño que se usará para generar el PDF.</CardDescription>
                </CardHeader>
                <CardContent className="p-0 flex justify-center bg-muted">
                    <div className="aspect-[1/1.41] w-full max-w-4xl bg-white text-black shadow-lg rounded-sm p-8 overflow-hidden text-[10px] leading-snug font-sans">
                         {/* Header del PDF */}
                         <div className="flex justify-between items-start mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-20 h-16">
                                    <Logo />
                                </div>
                                <div className="text-[9px] text-gray-700 space-y-0.5">
                                    <p className="font-bold text-base text-[#34495E]">ALBURQUERQUE S.R.L.</p>
                                    <p>Lamadrid 3570 - San Miguel de Tucumán (Tucumán)</p>
                                    <p>Tel.: 4230042 / 4518028 / 3815735930</p>
                                    <p>e-mail: administracion@alburquerquesrl.com.ar</p>
                                    <p>INICIO DE ACTIVIDAD: 03/2008</p>
                                </div>
                            </div>
                            <div className="text-center bg-[#34495E] text-[#E67E22] p-2 rounded-md w-48">
                                <p className="text-xl font-bold tracking-wider">COTIZACIÓN</p>
                                <p className="text-sm">N°: 001-00012345</p>
                            </div>
                        </div>

                        {/* Info del Cliente */}
                        <div className="border rounded-md p-4 mb-6 grid grid-cols-2 gap-4">
                            <div>
                                <p><span className="font-bold">CLIENTE:</span> Acindar</p>
                                <p><span className="font-bold">CUIT:</span> 30-50072230-5</p>
                            </div>
                            <div className="text-right">
                                <p><span className="font-bold">Fecha de cotización:</span> {format(new Date(), 'dd/MM/yyyy')}</p>
                            </div>
                        </div>

                        {/* Tabla de Items */}
                        <Table className="text-[9px]">
                            <TableHeader>
                                <TableRow className="bg-[#34495E] text-[#E67E22]">
                                    <TableHead className="text-[#E67E22] w-[10%]">CANT</TableHead>
                                    <TableHead className="text-[#E67E22]">DETALLE DE OFERTA</TableHead>
                                    <TableHead className="text-[#E67E22] w-[15%]">PLAZO</TableHead>
                                    <TableHead className="text-[#E67E22] text-right w-[15%]">P. UNITARIO</TableHead>
                                    <TableHead className="text-[#E67E22] text-right w-[15%]">SUBTOTAL</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="text-center">1</TableCell>
                                    <TableCell>Reparación de motor 75 HP con vibraciones. Incluye cambio de rodamientos y balanceo dinámico.</TableCell>
                                    <TableCell className="text-center">7 días</TableCell>
                                    <TableCell className="text-right">$ 250,000.00</TableCell>
                                    <TableCell className="text-right">$ 250,000.00</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>

                        {/* Footer del PDF */}
                        <div className="absolute bottom-8 left-8 right-8">
                            <div className="mt-6 flex justify-between items-start gap-4">
                                {/* Condiciones */}
                                <div className="w-3/5">
                                    <div className="bg-[#34495E] text-[#E67E22] p-1.5 rounded-t-md font-bold text-[9px]">
                                        PRECIO Y CONDICIONES:
                                    </div>
                                    <div className="border p-2 rounded-b-md grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-[9px]">
                                        <span className="font-bold">GARANTÍA:</span><span>12 meses</span>
                                        <span className="font-bold">COND. DE PAGO:</span><span>A convenir</span>
                                        <span className="font-bold">VALIDEZ DE LA OFERTA:</span><span>3 días, luego consultar</span>
                                    </div>
                                </div>
                                {/* Totales */}
                                <div className="w-2/5 text-right text-sm">
                                    <div className="flex justify-between">
                                        <span className="font-bold">SUBTOTAL:</span>
                                        <span>$ 250,000.00</span>
                                    </div>
                                     <div className="flex justify-between mt-2">
                                        <span className="font-bold">TOTAL:</span>
                                        <span className="font-bold">$ 250,000.00 + IVA</span>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-4 border-t pt-2 flex justify-between items-center">
                                <p className="text-xs text-gray-600">Representante oficial WEG para el NOA.</p>
                                <div className="h-8 w-24 text-gray-700">
                                    <WegLogo />
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
