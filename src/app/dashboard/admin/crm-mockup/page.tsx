// src/app/dashboard/admin/crm-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { MoreHorizontal, FileText, Search, PackagePlus, HardHat, PlusCircle, Trash2, DollarSign, Info, FileDown, Calendar as CalendarIcon, User } from 'lucide-react';
import { PriorityIcon } from '@/components/priority-icon';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Logo } from '@/components/logo';
import { WegLogo } from '@/components/weg-logo';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type OrderStatus = 'Nuevo' | 'En Presupuesto' | 'Presupuestado' | 'Aprobado' | 'Rechazado' | 'Cancelado';
type OrderType = 'Venta' | 'Servicio';
type Priority = 'Normal' | 'Alto' | 'Urgente';

const mockOrders = [
    { id: 'PED-001', client: 'Acindar', description: 'Reparación de motor 75 HP con vibraciones.', priority: 'Alto' as Priority, status: 'En Presupuesto' as OrderStatus, type: 'Servicio' as OrderType },
    { id: 'PED-002', client: 'Loma Negra', description: 'Venta de rodamientos SKF 6205 para motor WEG (x10)', priority: 'Normal' as Priority, status: 'Aprobado' as OrderStatus, type: 'Venta' as OrderType },
    { id: 'PED-003', client: 'Arcor', description: 'Cotización de servicio de balanceo dinámico para rotor.', priority: 'Normal' as Priority, status: 'Presupuestado' as OrderStatus, type: 'Servicio' as OrderType },
];

const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
        case 'Nuevo': return "bg-gray-500 text-white";
        case 'En Presupuesto': return "bg-blue-500 text-white";
        case 'Presupuestado': return "bg-purple-500 text-white";
        case 'Aprobado': return "bg-green-600 text-white";
        case 'Rechazado': return "bg-red-600 text-white";
        case 'Cancelado': return "bg-gray-700 text-white";
        default: return "bg-gray-400";
    }
}

export default function CrmMockupPage() {
    const [orders, setOrders] = useState(mockOrders);
    const [selectedOrder, setSelectedOrder] = useState(mockOrders[0]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isNew, setIsNew] = useState(false);
    
    const handleOpenForm = (order?: typeof mockOrders[0]) => {
        if (order) {
            setSelectedOrder(order);
            setIsNew(false);
        } else {
            // A simplified new order object for the form
            setSelectedOrder({ id: `PED-00${orders.length + 1}`, client: '', description: '', priority: 'Normal', status: 'Nuevo', type: 'Servicio' });
            setIsNew(true);
        }
        setIsFormOpen(true);
    };

    return (
        <div className="p-4 md:p-8 space-y-8">
            {/* --- IMAGEN 1 y 2: BANDEJA Y FORMULARIO DE CARGA --- */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2"><FileText /> Bandeja de Entrada de Pedidos</CardTitle>
                            <CardDescription>Simulación de la consola para gestionar cotizaciones y ventas.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar por cliente..." className="pl-8 sm:w-[240px]" />
                            </div>
                            <Button onClick={() => handleOpenForm()}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Pedido
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID Pedido</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Descripción</TableHead>
                                <TableHead>Prioridad</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.map(order => (
                                <TableRow key={order.id} className={selectedOrder?.id === order.id ? 'bg-muted/50' : ''}>
                                    <TableCell className="font-mono">{order.id}</TableCell>
                                    <TableCell>{order.client}</TableCell>
                                    <TableCell className="max-w-xs truncate">{order.description}</TableCell>
                                    <TableCell><PriorityIcon priority={order.priority} /></TableCell>
                                    <TableCell><Badge className={cn(getStatusBadge(order.status))}>{order.status}</Badge></TableCell>
                                    <TableCell>{order.type}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onClick={() => handleOpenForm(order)}>
                                                    {order.status === 'Nuevo' ? <PackagePlus className="mr-2 h-4 w-4" /> : <HardHat className="mr-2 h-4 w-4" />}
                                                    {order.status === 'Nuevo' ? 'Presupuestar' : 'Gestionar'}
                                                </DropdownMenuItem>
                                                 {order.status === 'Aprobado' && order.type === 'Venta' && <DropdownMenuItem><PackagePlus className="mr-2 h-4 w-4" />Crear Req.</DropdownMenuItem>}
                                                 {order.status === 'Aprobado' && order.type === 'Servicio' && <DropdownMenuItem><HardHat className="mr-2 h-4 w-4" />Crear OT</DropdownMenuItem>}
                                                 {order.status === 'Presupuestado' && <DropdownMenuItem><FileDown className="mr-2 h-4 w-4" />Descargar PDF</DropdownMenuItem>}
                                                <DropdownMenuItem className="text-red-500"><Trash2 className="mr-2 h-4 w-4" />Cancelar Pedido</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Modal para Carga y Edición */}
             <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{isNew ? 'Crear Nuevo Pedido' : `Gestionar Pedido: ${selectedOrder?.id}`}</DialogTitle>
                        <DialogDescription>
                            {isNew ? 'Complete la información inicial del pedido.' : `Actualice el estado y los detalles del pedido para ${selectedOrder?.client}.`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid md:grid-cols-2 gap-6 py-4">
                        {/* Columna de Datos */}
                        <div className="space-y-4">
                            <h3 className="font-semibold">Información del Pedido</h3>
                             <div className="grid gap-2">
                                <Label>Cliente</Label>
                                <Input defaultValue={selectedOrder?.client} />
                            </div>
                            <div className="grid gap-2">
                                <Label>Descripción / Ítems</Label>
                                <Textarea defaultValue={selectedOrder?.description} rows={5} />
                            </div>
                             <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Tipo</Label>
                                    <Select defaultValue={selectedOrder?.type}>
                                        <SelectTrigger><SelectValue/></SelectTrigger>
                                        <SelectContent><SelectItem value="Servicio">Servicio</SelectItem><SelectItem value="Venta">Venta</SelectItem></SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label>Prioridad</Label>
                                    <Select defaultValue={selectedOrder?.priority}>
                                        <SelectTrigger><SelectValue/></SelectTrigger>
                                        <SelectContent><SelectItem value="Normal">Normal</SelectItem><SelectItem value="Alto">Alto</SelectItem><SelectItem value="Urgente">Urgente</SelectItem></SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                        {/* Columna de Estado y Presupuesto */}
                         <div className="space-y-4">
                            <h3 className="font-semibold">Gestión de Estado y Costos</h3>
                            <div className="grid gap-2">
                                <Label>Cambiar Estado</Label>
                                <Select defaultValue={selectedOrder?.status}>
                                    <SelectTrigger><SelectValue/></SelectTrigger>
                                    <SelectContent>
                                        {Object.values(['Nuevo', 'En Presupuesto', 'Presupuestado', 'Aprobado', 'Rechazado', 'Cancelado']).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="grid gap-2">
                                <Label className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-muted-foreground"/> Costo Total Presupuestado (AR$)</Label>
                                <Input type="number" placeholder="Ej: 150000" />
                            </div>
                             <div className="grid gap-2">
                                <Label className="flex items-center gap-2"><Info className="h-4 w-4 text-muted-foreground"/> Notas Internas del Presupuesto</Label>
                                <Textarea placeholder="Detalles de proveedores, márgenes, etc." rows={3} />
                            </div>
                            <Button className="w-full" onClick={() => setIsFormOpen(false)}>Guardar Cambios</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>


            {/* --- IMAGEN 3: MAQUETA DEL PDF --- */}
            <Card>
                <CardHeader>
                    <CardTitle>Simulación: Vista Previa del PDF de Cotización</CardTitle>
                    <CardDescription>Este es el diseño final que se usará para generar el PDF.</CardDescription>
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
