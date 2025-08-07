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


type OrderStatus = 'Nuevo' | 'En Presupuesto' | 'Presupuestado' | 'Aprobado' | 'Rechazado' | 'Cancelado';
type OrderType = 'Venta' | 'Servicio';
type Priority = 'Normal' | 'Alto' | 'Urgente';

const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
        case 'Nuevo': return "bg-blue-500 text-white";
        case 'En Presupuesto': return "bg-yellow-500 text-white";
        case 'Presupuestado': return "bg-purple-500 text-white";
        case 'Aprobado': return "bg-green-600 text-white";
        case 'Rechazado': return "bg-red-600 text-white";
        case 'Cancelado': return "bg-gray-700 text-white";
        default: return "bg-gray-400";
    }
}

const mockOrders = [
  { id: 'PED-001', priority: 'Alto' as Priority, type: 'Servicio' as OrderType, client: 'Acindar', description: 'Reparación de motor 75 HP con vibraciones.', quoteDeadline: new Date(2024, 7, 15), requester: 'Fernando Alburquerque', status: 'Nuevo' as OrderStatus, createdAt: new Date(2024, 7, 8) },
  { id: 'PED-002', priority: 'Normal' as Priority, type: 'Venta' as OrderType, client: 'Loma Negra', description: 'Provisión de 10x rodamientos SKF 6205.', quoteDeadline: new Date(2024, 7, 12), requester: 'Analia Alburquerque', status: 'Aprobado' as OrderStatus, createdAt: new Date(2024, 7, 5) },
  { id: 'PED-003', priority: 'Urgente' as Priority, type: 'Servicio' as OrderType, client: 'Arcor', description: 'Diagnóstico de bomba Grundfos, no levanta presión.', quoteDeadline: null, requester: 'Fernando Alburquerque', status: 'En Presupuesto' as OrderStatus, createdAt: new Date(2024, 7, 9) },
  { id: 'PED-004', priority: 'Normal' as Priority, type: 'Venta' as OrderType, client: 'Siderar', description: 'Cotización de 2x motores WEG 5.5 HP 1500 RPM.', quoteDeadline: new Date(2024, 7, 20), requester: 'Roberto Alburquerque', status: 'Presupuestado' as OrderStatus, createdAt: new Date(2024, 7, 7) },
  { id: 'PED-005', priority: 'Alto' as Priority, type: 'Venta' as OrderType, client: 'Techint', description: 'Provisión y cambio de sellos mecánicos para bomba KSB.', quoteDeadline: new Date(2024, 7, 18), requester: 'Analia Alburquerque', status: 'Rechazado' as OrderStatus, createdAt: new Date(2024, 7, 6) },
  { id: 'PED-006', priority: 'Normal' as Priority, type: 'Servicio' as OrderType, client: 'Cliente Nuevo SA', description: 'Mantenimiento general de reductor 20 HP.', quoteDeadline: null, requester: 'Fernando Alburquerque', status: 'Aprobado' as OrderStatus, createdAt: new Date(2024, 7, 4) },
];

const ORDERS_PER_PAGE = 5;

const UserAvatar = ({ name }: { name: string }) => {
    const initials = name.split(' ').map(n => n[0]).join('');
    return (
         <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                     <Avatar className="h-8 w-8">
                        <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{name}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
};

export default function CrmMockupPage() {
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterPriority, setFilterPriority] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    const filteredOrders = useMemo(() => {
        return mockOrders.filter(order => {
            const statusMatch = filterStatus === 'all' || order.status === filterStatus;
            const priorityMatch = filterPriority === 'all' || order.priority === filterPriority;
            const searchMatch = searchQuery === '' || 
                                order.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                order.description.toLowerCase().includes(searchQuery.toLowerCase());
            return statusMatch && priorityMatch && searchMatch;
        });
    }, [filterStatus, filterPriority, searchQuery]);

    const paginatedOrders = useMemo(() => {
        const startIndex = (currentPage - 1) * ORDERS_PER_PAGE;
        return filteredOrders.slice(startIndex, startIndex + ORDERS_PER_PAGE);
    }, [filteredOrders, currentPage]);

    const totalPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE);

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="text-center max-w-4xl mx-auto">
                <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-3"><FileText /> Simulación: Gestión de Pedidos (CRM)</h1>
                <p className="text-muted-foreground mt-2">
                    Esta es una simulación visual para el nuevo módulo de gestión de pedidos y presupuestos. Permite visualizar el flujo desde la solicitud del cliente hasta la conversión en una OT o un Requerimiento. Nada aquí es funcional.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div>
                            <CardTitle>Bandeja de Entrada de Pedidos</CardTitle>
                            <CardDescription>Listado de solicitudes de servicio y venta de clientes.</CardDescription>
                        </div>
                        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                            <PackagePlus className="mr-2 h-4 w-4" />
                            Nuevo Pedido
                        </Button>
                    </div>
                     <div className="flex flex-col sm:flex-row gap-2 pt-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar por cliente o descripción..."
                                className="pl-8 sm:w-[300px]"
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            />
                        </div>
                        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setCurrentPage(1); }}>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los Estados</SelectItem>
                                <SelectItem value="Nuevo">Nuevo</SelectItem>
                                <SelectItem value="En Presupuesto">En Presupuesto</SelectItem>
                                <SelectItem value="Presupuestado">Presupuestado</SelectItem>
                                <SelectItem value="Aprobado">Aprobado</SelectItem>
                                <SelectItem value="Rechazado">Rechazado</SelectItem>
                                <SelectItem value="Cancelado">Cancelado</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={filterPriority} onValueChange={(v) => { setFilterPriority(v); setCurrentPage(1); }}>
                            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las Prioridades</SelectItem>
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Alto">Alto</SelectItem>
                                <SelectItem value="Urgente">Urgente</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Prioridad</TableHead>
                                    <TableHead className="w-[120px]">Tipo</TableHead>
                                    <TableHead className="w-[150px]">Estado</TableHead>
                                    <TableHead>Cliente / Pedido</TableHead>
                                    <TableHead className="w-[180px]">Fechas Clave</TableHead>
                                    <TableHead className="w-[80px]">Registrado Por</TableHead>
                                    <TableHead className="text-right w-[150px]">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedOrders.length > 0 ? (
                                    paginatedOrders.map(order => (
                                        <TableRow key={order.id}>
                                            <TableCell><PriorityIcon priority={order.priority} className="mx-auto" /></TableCell>
                                            <TableCell>
                                                <Badge variant={order.type === 'Servicio' ? 'default' : 'secondary'}>{order.type}</Badge>
                                            </TableCell>
                                            <TableCell><Badge className={cn(getStatusBadge(order.status))}>{order.status}</Badge></TableCell>
                                            <TableCell>
                                                <p className="font-semibold">{order.client}</p>
                                                <p className="text-sm text-muted-foreground truncate max-w-sm">{order.description}</p>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                 <div><span className="font-semibold">Pedido:</span> {format(order.createdAt, 'dd/MM/yyyy')}</div>
                                                {order.quoteDeadline ? <div><span className="font-semibold text-red-600">Límite:</span> {format(order.quoteDeadline, 'dd/MM/yyyy')}</div> : ''}
                                            </TableCell>
                                            <TableCell><UserAvatar name={order.requester} /></TableCell>
                                            <TableCell className="text-right">
                                                 {order.status === 'Aprobado' ? (
                                                    <Button size="sm" className="bg-green-600 hover:bg-green-700">
                                                        {order.type === 'Venta' ? <PackagePlus className="mr-2 h-4 w-4"/> : <HardHat className="mr-2 h-4 w-4"/>}
                                                        {order.type === 'Venta' ? 'Crear Req.' : 'Crear OT'}
                                                    </Button>
                                                 ) : order.status === 'Presupuestado' ? (
                                                    <Button variant="outline" size="sm"><FileDown className="mr-2 h-4 w-4"/>Generar PDF</Button>
                                                 ) : (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem>Editar</DropdownMenuItem>
                                                            <DropdownMenuItem>Cambiar Estado</DropdownMenuItem>
                                                            {order.status === 'Rechazado' && <DropdownMenuItem>Ver Motivo</DropdownMenuItem>}
                                                            <DropdownMenuItem className="text-red-500">Eliminar</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                 )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">No se encontraron pedidos con los filtros seleccionados.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                     {/* Mobile Card List */}
                    <div className="md:hidden space-y-4">
                        {paginatedOrders.length > 0 ? (
                            paginatedOrders.map(order => (
                               <Card key={order.id}>
                                   <CardHeader className="p-4 pb-2">
                                       <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base leading-tight">{order.client}</CardTitle>
                                                <CardDescription className="mt-1 flex items-center gap-2">
                                                     <Badge variant={order.type === 'Servicio' ? 'default' : 'secondary'}>{order.type}</Badge>
                                                     <Badge className={cn(getStatusBadge(order.status))}>{order.status}</Badge>
                                                </CardDescription>
                                            </div>
                                            <PriorityIcon priority={order.priority} />
                                       </div>
                                   </CardHeader>
                                   <CardContent className="p-4 pt-2 space-y-3">
                                        <p className="text-sm text-muted-foreground">{order.description}</p>
                                        <div className="flex justify-end">
                                             {order.status === 'Aprobado' ? (
                                                <Button size="sm" className="bg-green-600 hover:bg-green-700 w-full">
                                                    {order.type === 'Venta' ? <PackagePlus className="mr-2 h-4 w-4"/> : <HardHat className="mr-2 h-4 w-4"/>}
                                                     {order.type === 'Venta' ? 'Crear Requerimiento' : 'Crear OT'}
                                                </Button>
                                             ) : order.status === 'Presupuestado' ? (
                                                 <Button variant="outline" size="sm" className="w-full"><FileDown className="mr-2 h-4 w-4"/>Generar PDF</Button>
                                             ) : (
                                                <Button variant="outline" size="sm">Ver Acciones</Button>
                                             )}
                                        </div>
                                   </CardContent>
                               </Card>
                            ))
                        ) : (
                             <p className="text-center text-muted-foreground py-10">No se encontraron pedidos.</p>
                        )}
                    </div>
                </CardContent>
                 {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-end space-x-2 py-4 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {currentPage} de {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            Siguiente
                        </Button>
                    </CardFooter>
                )}
            </Card>

            <div className="grid md:grid-cols-2 gap-8 pt-8">
                {/* --- Mock-up: Formulario de Nuevo Pedido --- */}
                <Card className="border-dashed">
                    <CardHeader>
                        <CardTitle>Simulación: Nuevo Pedido</CardTitle>
                        <CardDescription>Así se vería el formulario para crear una nueva solicitud de cliente.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label>Cliente</Label>
                                <Input defaultValue="Acindar" />
                                <div className="flex items-center space-x-2 pt-1">
                                    <Checkbox id="new-client" />
                                    <Label htmlFor="new-client" className="text-xs font-normal text-muted-foreground">
                                        Guardar como nuevo cliente
                                    </Label>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Tipo de Pedido</Label>
                                <Select defaultValue="Venta"><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Venta">Venta</SelectItem><SelectItem value="Servicio">Servicio</SelectItem></SelectContent></Select>
                            </div>
                        </div>
                         <div className="space-y-1.5">
                            <Label>Fecha Límite para Cotizar (Opcional)</Label>
                            <Input type="date" />
                        </div>
                        <div className="space-y-2">
                             <Label>Ítems del Pedido</Label>
                             <div className="p-3 border rounded-md bg-muted/50 space-y-3">
                                {/* Item 1 */}
                                <div className="flex items-start gap-2">
                                    <Input defaultValue="10" className="w-16" />
                                    <Textarea defaultValue="Rodamientos SKF 6205 para motor WEG." className="flex-1" rows={2}/>
                                    <Button variant="ghost" size="icon" className="shrink-0"><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                </div>
                                 {/* Item 2 */}
                                <div className="flex items-start gap-2">
                                    <Input defaultValue="1" className="w-16" />
                                    <Textarea defaultValue="Sello mecánico John Crane para bomba KSB." className="flex-1" rows={2}/>
                                    <Button variant="ghost" size="icon" className="shrink-0"><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                </div>
                             </div>
                             <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" />Añadir Ítem</Button>
                        </div>
                        <Button className="w-full">Registrar Pedido</Button>
                    </CardContent>
                </Card>

                 {/* --- Mock-up: Formulario de Edición/Presupuesto --- */}
                <Card className="border-dashed">
                    <CardHeader>
                        <CardTitle>Simulación: Editar y Presupuestar Pedido</CardTitle>
                        <CardDescription>Una vez creado, así se vería para añadir precios y plazos.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-1.5">
                                <Label>Cliente</Label>
                                <Input defaultValue="Acindar" disabled />
                            </div>
                             <div className="space-y-1.5">
                                <Label>Estado</Label>
                                <Select defaultValue="En Presupuesto"><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="En Presupuesto">En Presupuesto</SelectItem><SelectItem value="Presupuestado">Presupuestado</SelectItem></SelectContent></Select>
                            </div>
                        </div>
                         <div className="space-y-2">
                             <Label>Ítems a Cotizar</Label>
                             <div className="p-3 border rounded-md bg-muted/50 space-y-3">
                                {/* Item 1 */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Textarea defaultValue="Rodamientos SKF 6205 para motor WEG." rows={2} />
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="shrink-0 ml-2"><Info className="h-4 w-4 text-muted-foreground"/></Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Añadido por R. Alburquerque el 07/08/24</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <Input type="number" defaultValue="10" placeholder="Cant." />
                                        <div className="relative">
                                             <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                             <Input type="number" placeholder="Precio Unit." className="pl-8" />
                                        </div>
                                         <Input type="number" defaultValue="0" placeholder="Plazo (días)" />
                                    </div>
                                    <p className="text-xs text-green-600 font-semibold text-right">Plazo de entrega: INMEDIATO</p>
                                </div>
                                <Separator />
                                 {/* Item 2 */}
                                <div className="space-y-2">
                                    <Textarea defaultValue="Sello mecánico John Crane para bomba KSB." rows={2} />
                                     <div className="grid grid-cols-3 gap-2">
                                        <Input type="number" defaultValue="1" placeholder="Cant." />
                                        <div className="relative">
                                             <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                             <Input type="number" placeholder="Precio Unit." className="pl-8" />
                                        </div>
                                        <Input type="number" defaultValue="5" placeholder="Plazo (días)" />
                                    </div>
                                </div>
                             </div>
                        </div>
                        <Button className="w-full">Guardar Cambios y Notificar</Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
