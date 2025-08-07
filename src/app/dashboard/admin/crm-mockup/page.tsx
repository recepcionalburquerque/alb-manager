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
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

// --- PDF Generation Logic ---
const generateSalesQuotePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;

    // --- Header ---
    const logoSvg = `<svg width="147" height="110" viewBox="0 0 147 110" fill="#E67E22" xmlns="http://www.w3.org/2000/svg"><g><path d="M 74 19 L 75 20.5 L 117 110 Q 77.3 79.9 31 61.5 L 26.5 60 L 54.5 60 L 55 58.5 L 73 21 Z M 72 46 L 67 61 L 82 61 L 73 41 L 74 41 Z M 85 69 L 76 71 L 87 76 L 88 76,5 L 76 71 L 85 68 Z" /><path d="M 47.5 75 C 40 74, 57 76, 58 78.5 L 43.5 104 C 40 108, 35 110, 31 110 L 47.5 75 Z" /></g></svg>`;
    doc.addSvgAsImage(logoSvg, margin, 10, 30, 22);
    
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text("ALBURQUERQUE S.R.L.", margin + 35, 15);
    doc.text("Lamadrid 3570 - San Miguel de Tucumán (Tucumán)", margin + 35, 19);
    doc.text("Tel.: 4230042 / 4518028 / 3815735930", margin + 35, 23);
    doc.text("e-mail: administracion@alburquerquesrl.com.ar", margin + 35, 27);
    doc.text("INICIO DE ACTIVIDAD: 03/2008", margin + 35, 31);


    // Box for "COTIZACIÓN"
    const quoteBoxX = pageWidth - margin - 60;
    const quoteBoxY = 10;
    // HSL(210, 22%, 29%) -> RGB(52, 73, 94) -> Dark Blue from theme
    doc.setFillColor(52, 73, 94);
    doc.roundedRect(quoteBoxX, quoteBoxY, 60, 20, 3, 3, 'F');
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    // HSL(24, 80%, 51%) -> RGB(230, 126, 34) -> Orange from theme
    doc.setTextColor(230, 126, 34);
    doc.text("COTIZACIÓN", quoteBoxX + 30, quoteBoxY + 8, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(255, 255, 255);
    doc.text(`N°: 001-00012345`, quoteBoxX + 30, quoteBoxY + 15, { align: 'center' });

    
    // --- Client and Info Box ---
    doc.setDrawColor(200); // Lighter gray for border
    doc.roundedRect(margin, 40, pageWidth - (margin * 2), 30, 3, 3, 'S'); // 'S' for stroke
    doc.setFontSize(9);
    doc.setTextColor(0);
    
    const clientX = margin + 3;
    const clientY = 46;
    doc.setFont('helvetica', 'bold');
    doc.text("CLIENTE:", clientX, clientY);
    doc.text("FECHA:", clientX, clientY + 5);

    doc.setFont('helvetica', 'normal');
    doc.text("Loma Negra", clientX + 20, clientY);
    doc.text(format(new Date(), 'dd/MM/yyyy'), clientX + 20, clientY + 5);

    const techDetailsX = pageWidth / 2 + 10;
    const techDetailsY = 46;
    doc.setFont('helvetica', 'bold');
    doc.text("EQUIPO:", techDetailsX, techDetailsY);
    doc.text("MARCA:", techDetailsX, techDetailsY + 5);
    doc.text("HP:", techDetailsX, techDetailsY + 10);
    doc.text("RPM:", techDetailsX, techDetailsY + 15);
    doc.text("TENSIÓN:", techDetailsX, techDetailsY + 20);
    doc.text("OT:", techDetailsX, techDetailsY + 25);
    doc.setFont('helvetica', 'normal');
    // Values are left blank as requested for sales quotes

    // --- Items Table ---
    autoTable(doc, {
        startY: 78,
        head: [['CANT', 'DETALLE DE OFERTA', 'PLAZO', 'P. UNITARIO', 'SUBTOTAL']],
        body: [
            ['10', 'Rodamientos SKF 6205 para motor WEG.', 'Inmediato', '$ 15,000.00', '$ 150,000.00'],
            ['1', 'Sello mecánico John Crane para bomba KSB.', '5 días', '$ 85,000.00', '$ 85,000.00'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [52, 73, 94], textColor: [230, 126, 34], fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8 },
        columnStyles: {
            0: { cellWidth: 15, halign: 'center' },
            1: { cellWidth: 'auto' },
            2: { cellWidth: 20, halign: 'center' },
            3: { cellWidth: 25, halign: 'right' },
            4: { cellWidth: 25, halign: 'right' },
        },
        margin: { left: margin, right: margin }
    });

    const finalY = (doc as any).lastAutoTable.finalY;

    // --- Conditions and Totals ---
    const conditionsY = finalY + 5;
    const conditionsBoxHeight = 25;
    doc.setDrawColor(200);
    doc.roundedRect(margin, conditionsY, pageWidth / 2, conditionsBoxHeight, 3, 3, 'S');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text("PRECIO Y CONDICIONES:", margin + 3, conditionsY + 5);
    doc.setFontSize(7);
    doc.text("GARANTÍA:", margin + 3, conditionsY + 10);
    doc.text("COND. DE PAGO:", margin + 3, conditionsY + 15);
    doc.text("VALIDEZ DE LA OFERTA:", margin + 3, conditionsY + 20);
    
    doc.setFont('helvetica', 'normal');
    doc.text("12 meses", margin + 35, conditionsY + 10);
    doc.text("A convenir", margin + 35, conditionsY + 15);
    doc.text("3 días, luego consultar", margin + 35, conditionsY + 20);

    const totalsX = pageWidth - margin;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text("SUBTOTAL:", totalsX - 50, conditionsY + 15);
    doc.text("TOTAL:", totalsX - 50, conditionsY + 20);
    
    doc.setFont('helvetica', 'normal');
    doc.text("$ 235,000.00", totalsX, conditionsY + 15, { align: 'right' });
    doc.text("$ 235,000.00 + IVA", totalsX, conditionsY + 20, { align: 'right' });

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.getHeight();
    const footerY = pageHeight - 28;
    doc.setDrawColor(180);
    doc.line(margin, footerY, pageWidth - margin, footerY); // Horizontal line
    doc.setFontSize(7);
    doc.setTextColor(100);
    doc.text("El retiro del equipo implica la aceptación de la presente cotización.", pageWidth / 2, footerY + 5, { align: 'center' });
    doc.text("Transcurridos los 90 días de la fecha de terminación, el taller no se responsabiliza por la existencia del equipo.", pageWidth / 2, footerY + 9, { align: 'center' });
    
    const wegLogoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 50" fill="#006442"><path d="M22.18,17.28l-6.8,15.44H8.58l6.8-15.44H2.45V14h22.93v3.28H22.18z M3.08,42.5h7.2l3.4-7.79l3.4,7.79h7.2l-7-15.82l-3.6,8.12l-3.6-8.12L3.08,42.5z M37,17.28l-6.8,15.44H23.4l6.8-15.44H17.28V14H40.2v3.28H37z M52.5,14h20.6v3.3H55.8v9.4h15.9v3.3H55.8v9.2h17.3v3.3H52.5V14z M81.1,14h23.7v3.3h-9.9v25.2h-3.9V17.3h-9.9V14z M116.3,14h3.9v28.5h-3.9V14z M131.2,14h20.5c6.3,0,9.9,3.7,9.9,8.9c0,5.3-3.6,8.9-9.9,8.9h-16.7v10.7h-3.9V14zm16.7,14.6c4.1,0,6.2-2.6,6.2-5.6s-2.1-5.6-6.2-5.6h-12.8v11.2h12.8z M171.2,14h22.9l-4.1,9.4l4.1,9.4h-4.4l-2.9-6.7h-9.4l-2.9,6.7h-4.4l4.1-9.4l-4.1-9.4h4.4l2.9,6.7h9.4L171.2,14z M204.9,23.3c0-5.3,3.8-9.3,10-9.3s10,4,10,9.3c0,5.3-3.8,9.3-10,9.3S204.9,28.6,204.9,23.3zm20,0c0-3.4-2.3-6-6.1-6s-6.1,2.6-6.1,6s2.3,6,6.1,6S224.9,26.7,224.9,23.3z"></path></svg>`;
    doc.addSvgAsImage(wegLogoSvg, pageWidth / 2 - 25, footerY + 12, 50, 10);

    doc.save("cotizacion-venta-simulacion.pdf");
};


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
                                                    <Button variant="outline" size="sm" onClick={generateSalesQuotePDF}><FileDown className="mr-2 h-4 w-4"/>Generar PDF</Button>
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
                                                 <Button variant="outline" size="sm" className="w-full" onClick={generateSalesQuotePDF}><FileDown className="mr-2 h-4 w-4"/>Generar PDF</Button>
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
            
            <Separator className="my-12" />

            {/* --- PDF Preview Mock-up --- */}
            <div className="space-y-4">
                <div className="text-center">
                    <h2 className="text-2xl font-headline font-bold">Simulación: Previsualización de PDF</h2>
                    <p className="text-muted-foreground">Así se vería el PDF generado para la cotización de venta.</p>
                </div>
                <Card className="max-w-4xl mx-auto p-8 shadow-2xl font-sans text-xs text-gray-800 bg-white">
                    {/* Header */}
                    <header className="flex justify-between items-start mb-8">
                        <div className="flex items-start gap-4">
                            <Logo className="h-20 w-20 text-accent" />
                            <div className="text-[10px] text-gray-600 space-y-0.5">
                                <p className="font-bold text-base text-gray-800">ALBURQUERQUE S.R.L.</p>
                                <p>Lamadrid 3570 - San Miguel de Tucumán (Tucumán)</p>
                                <p>Tel.: 4230042 / 4518028 / 3815735930</p>
                                <p>e-mail: administracion@alburquerquesrl.com.ar</p>
                                <p>INICIO DE ACTIVIDAD: 03/2008</p>
                            </div>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-primary w-48">
                            <h2 className="text-lg font-bold text-accent">COTIZACIÓN</h2>
                            <p className="text-sm text-primary-foreground">N°: 001-00012345</p>
                        </div>
                    </header>

                    {/* Client Info Box */}
                    <div className="p-3 rounded-lg border border-gray-300 mb-8 grid grid-cols-2 gap-4 text-[11px]">
                        <div>
                            <div className="flex"><p className="font-bold w-20">CLIENTE:</p><p>Loma Negra</p></div>
                            <div className="flex mt-1"><p className="font-bold w-20">FECHA:</p><p>{format(new Date(), 'dd/MM/yyyy')}</p></div>
                        </div>
                        <div className="space-y-0.5">
                             <div className="flex"><p className="font-bold w-20">EQUIPO:</p><p>---</p></div>
                             <div className="flex"><p className="font-bold w-20">MARCA:</p><p>---</p></div>
                             <div className="flex"><p className="font-bold w-20">HP:</p><p>---</p></div>
                             <div className="flex"><p className="font-bold w-20">RPM:</p><p>---</p></div>
                             <div className="flex"><p className="font-bold w-20">TENSIÓN:</p><p>---</p></div>
                             <div className="flex"><p className="font-bold w-20">OT:</p><p>---</p></div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <Table className="text-[11px]">
                        <TableHeader className="bg-primary">
                            <TableRow>
                                <TableHead className="w-16 text-center text-accent">CANT</TableHead>
                                <TableHead className="text-accent">DETALLE DE OFERTA</TableHead>
                                <TableHead className="w-24 text-center text-accent">PLAZO</TableHead>
                                <TableHead className="w-28 text-right text-accent">P. UNITARIO</TableHead>
                                <TableHead className="w-28 text-right text-accent">SUBTOTAL</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow>
                                <TableCell className="text-center">10</TableCell>
                                <TableCell>Rodamientos SKF 6205 para motor WEG.</TableCell>
                                <TableCell className="text-center">Inmediato</TableCell>
                                <TableCell className="text-right">$ 15,000.00</TableCell>
                                <TableCell className="text-right">$ 150,000.00</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="text-center">1</TableCell>
                                <TableCell>Sello mecánico John Crane para bomba KSB.</TableCell>
                                <TableCell className="text-center">5 días</TableCell>
                                <TableCell className="text-right">$ 85,000.00</TableCell>
                                <TableCell className="text-right">$ 85,000.00</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>

                    {/* Footer Section */}
                    <div className="mt-8 flex justify-between items-start text-[10px]">
                        <div className="border p-2 rounded-md">
                             <p className="font-bold pb-1 mb-1 border-b">PRECIO Y CONDICIONES:</p>
                             <div className="space-y-1">
                                <div className="flex"><p className="font-bold w-32">GARANTÍA:</p><p>12 meses</p></div>
                                <div className="flex"><p className="font-bold w-32">COND. DE PAGO:</p><p>A convenir</p></div>
                                <div className="flex"><p className="font-bold w-32">VALIDEZ DE LA OFERTA:</p><p>3 días, luego consultar</p></div>
                            </div>
                        </div>
                        <div className="text-right space-y-1 w-48">
                            <div className="flex justify-between"><p className="font-bold">SUBTOTAL:</p><p>$ 235,000.00</p></div>
                            <div className="flex justify-between"><p className="font-bold">TOTAL:</p><p>$ 235,000.00 + IVA</p></div>
                        </div>
                    </div>

                    {/* Final Footer */}
                    <footer className="mt-16 pt-4 border-t border-gray-300 text-center text-gray-500 text-[9px]">
                        <p>El retiro del equipo implica la aceptación de la presente cotización.</p>
                        <p>Transcurridos los 90 días de la fecha de terminación, el taller no se responsabiliza por la existencia del equipo.</p>
                        <WegLogo className="h-10 mx-auto mt-4 text-[#006442]" />
                    </footer>
                </Card>
            </div>
        </div>
    );
}
