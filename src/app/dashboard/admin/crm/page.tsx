// src/app/dashboard/admin/crm/page.tsx
'use client';

import { useState, useMemo, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { MoreHorizontal, FileText, Search, PackagePlus, FileDown, Trash2, PlusCircle, Calendar as CalendarIcon, Info, Edit, Loader2, CheckCircle } from 'lucide-react';
import { PriorityIcon } from '@/components/priority-icon';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { generatePdfFromHtml } from '@/lib/pdf';
import CrmPdfTemplate from './pdf-template/[id]/page';
import ReactDOMServer from 'react-dom/server';
import React from 'react';


type OrderStatus = 'Nuevo' | 'Aprobado' | 'En Presupuesto' | 'Presupuestado' | 'Rechazado';
type Priority = 'Normal' | 'Alto' | 'Urgente';

interface MockOrder {
    id: string;
    client: string;
    description: string;
    priority: Priority;
    status: OrderStatus;
    type: 'Servicio' | 'Venta';
    pedidoDate: string;
    limiteDate: string | null;
    registeredBy: string;
}

const mockOrders: MockOrder[] = [
    { id: 'PED-001', client: 'Acindar', description: 'Reparación de motor 75 HP con vibraciones.', priority: 'Alto' as Priority, status: 'Nuevo' as OrderStatus, type: 'Servicio', pedidoDate: '08/08/2024', limiteDate: '15/08/2024', registeredBy: 'FA' },
    { id: 'PED-002', client: 'Loma Negra', description: 'Provisión de 10x rodamientos SKF 6205.', priority: 'Normal' as Priority, status: 'Aprobado' as OrderStatus, type: 'Venta', pedidoDate: '05/08/2024', limiteDate: '12/08/2024', registeredBy: 'AA' },
    { id: 'PED-003', client: 'Arcor', description: 'Diagnóstico de bomba Grundfos, no levanta presión.', priority: 'Urgente' as Priority, status: 'En Presupuesto' as OrderStatus, type: 'Servicio', pedidoDate: '09/08/2024', limiteDate: null, registeredBy: 'FA' },
    { id: 'PED-004', client: 'Siderar', description: 'Cotización de 2x motores WEG 5.5 HP 1500 RPM.', priority: 'Normal' as Priority, status: 'Presupuestado' as OrderStatus, type: 'Venta', pedidoDate: '07/08/2024', limiteDate: '20/08/2024', registeredBy: 'RA' },
    { id: 'PED-005', client: 'Techint', description: 'Provisión y cambio de sellos mecánicos para bomba KSB.', priority: 'Alto' as Priority, status: 'Rechazado' as OrderStatus, type: 'Venta', pedidoDate: '06/08/2024', limiteDate: '18/08/2024', registeredBy: 'AA' },
];

async function generatePdfAction(orderId: string) {
  'use server';
  try {
    // Render the React component to an HTML string on the server
    const htmlContent = ReactDOMServer.renderToString(
      React.createElement(CrmPdfTemplate, { params: { id: orderId } })
    );

    // Pass the HTML string to the PDF generation function
    const pdfBuffer = await generatePdfFromHtml(htmlContent);
    return { success: true, pdfBuffer: Buffer.from(pdfBuffer).toString('base64') };

  } catch (error) {
    console.error('Error in PDF generation server action:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: `Failed to generate PDF: ${errorMessage}` };
  }
}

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

const NewOrderDialog = () => {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <PackagePlus className="mr-2 h-4 w-4" /> Nuevo Pedido
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Nuevo Pedido</DialogTitle>
                    <DialogDescription>Complete los datos para crear una nueva solicitud de cliente.</DialogDescription>
                </DialogHeader>
                 <div className="space-y-6 py-4">
                        <div className="grid md:grid-cols-2 gap-4">
                             <div className="grid gap-1.5">
                                <Label htmlFor="cliente-nuevo">Cliente</Label>
                                <Input id="cliente-nuevo" placeholder="Buscar o crear cliente..."/>
                            </div>
                             <div className="grid gap-1.5">
                                <Label htmlFor="tipo-pedido">Tipo de Pedido</Label>
                                <Select>
                                    <SelectTrigger id="tipo-pedido"><SelectValue placeholder="Seleccione..."/></SelectTrigger>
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
                        <div className="grid md:grid-cols-2 gap-4">
                             <div className="grid gap-1.5">
                                <Label htmlFor="fecha-limite">Fecha Límite para Cotizar (Opcional)</Label>
                                <div className="relative">
                                    <Input id="fecha-limite" placeholder="dd/mm/aaaa" />
                                    <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                </div>
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="prioridad-pedido">Prioridad</Label>
                                <Select>
                                    <SelectTrigger id="prioridad-pedido"><SelectValue placeholder="Normal"/></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="normal">Normal</SelectItem>
                                        <SelectItem value="alto">Alto</SelectItem>
                                        <SelectItem value="urgente">Urgente</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Ítems del Pedido</Label>
                            <div className="space-y-3">
                                <div className="flex items-start gap-2">
                                    <Input placeholder="Cant." className="w-16 text-center" />
                                    <Textarea placeholder="Descripción del ítem..." className="flex-1" rows={2} />
                                    <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                            </div>
                        </div>
                        <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Ítem</Button>
                    </div>
                <DialogFooter>
                    <Button type="submit" className="w-full">Registrar Pedido</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const EditOrderDialog = ({ order, isOpen, onOpenChange }: { order: MockOrder | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
    const [plazo, setPlazo] = useState('');

    const handlePlazoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        // Allow empty string or non-negative integers
        if (value === '' || (Number.isInteger(Number(value)) && Number(value) >= 0)) {
            setPlazo(value);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                 <DialogHeader>
                    <DialogTitle>Editar y Presupuestar Pedido</DialogTitle>
                    <DialogDescription>Añada precios y plazos para generar la cotización para {order?.client}.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    <div className="grid md:grid-cols-2 gap-4">
                         <div className="grid gap-1.5">
                            <Label htmlFor="cliente-editar">Cliente</Label>
                            <Input id="cliente-editar" value={order?.client || ''} readOnly disabled />
                        </div>
                         <div className="grid gap-1.5">
                            <Label htmlFor="estado-pedido">Estado</Label>
                            <Select defaultValue={order?.status}>
                                <SelectTrigger id="estado-pedido"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Nuevo">Nuevo</SelectItem>
                                    <SelectItem value="En Presupuesto">En Presupuesto</SelectItem>
                                    <SelectItem value="Presupuestado">Presupuestado</SelectItem>
                                    <SelectItem value="Aprobado">Aprobado</SelectItem>
                                    <SelectItem value="Rechazado">Rechazado</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label>Ítems a Cotizar</Label>
                        <div className="space-y-4">
                            <div className="p-3 border rounded-md space-y-3 bg-card">
                                <div className="flex justify-between items-center">
                                    <p className="text-sm font-medium">{order?.description || 'Descripción del ítem...'}</p>
                                    <Info className="h-4 w-4 text-muted-foreground" />
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <Input value="1" readOnly disabled />
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                                        <Input placeholder="Precio Unit." className="pl-6" />
                                    </div>
                                    <Input 
                                        type="number" 
                                        placeholder="Plazo (días)"
                                        value={plazo}
                                        onChange={handlePlazoChange}
                                        min="0"
                                    />
                                </div>
                                {plazo === '0' && (
                                    <p className="text-xs text-green-600 font-medium text-right">
                                        Plazo de entrega: INMEDIATO
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" className="w-full">Guardar Cambios y Notificar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default function CrmPage() {
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<MockOrder | null>(null);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    const handleEditClick = (order: MockOrder) => {
        setSelectedOrder(order);
        setIsEditDialogOpen(true);
    };

    const handleGeneratePdf = (order: MockOrder) => {
        startTransition(async () => {
            try {
                const result = await generatePdfAction(order.id);
                
                if (!result.success || !result.pdfBuffer) {
                    throw new Error(result.error || 'La respuesta del servidor no fue OK');
                }

                const byteCharacters = atob(result.pdfBuffer);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/pdf' });

                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cotizacion-${order.id}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                toast({
                    title: (
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="font-semibold">PDF Generado</span>
                        </div>
                    ),
                    description: `La cotización ${order.id} se ha descargado.`,
                });
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "Error desconocido";
                console.error("Error generating PDF:", error);
                toast({
                    title: "Error al generar PDF",
                    description: `No se pudo crear el archivo. Detalles: ${errorMessage}`,
                    variant: "destructive",
                });
            }
        });
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2">Bandeja de Entrada de Pedidos</CardTitle>
                            <CardDescription>Listado de solicitudes de servicio y venta de clientes.</CardDescription>
                        </div>
                        <NewOrderDialog />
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
                                        {order.status === 'Presupuestado' && (
                                            <Button size="sm" variant="outline" onClick={() => handleGeneratePdf(order)} disabled={isPending}>
                                                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                                                Generar PDF
                                            </Button>
                                        )}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onSelect={() => handleEditClick(order)}>
                                                    <Edit className="mr-2 h-4 w-4" />
                                                    Editar / Presupuestar
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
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
            
            <EditOrderDialog 
                isOpen={isEditDialogOpen} 
                onOpenChange={setIsEditDialogOpen} 
                order={selectedOrder} 
            />
        </div>
    );
}
