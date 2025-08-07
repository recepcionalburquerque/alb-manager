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
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Montserrat } from 'next/font/google';

type OrderStatus = 'Nuevo' | 'En Presupuesto' | 'Presupuestado' | 'Aprobado' | 'Rechazado' | 'Cancelado';
type OrderType = 'Venta' | 'Servicio';
type Priority = 'Normal' | 'Alto' | 'Urgente';

const fontHeadline = Montserrat({
  subsets: ['latin'],
  variable: '--font-headline',
  weight: ['400', '700'],
});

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
    
    // Add "ALB" text
    doc.setFont('Montserrat', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(52, 73, 94); // Dark Blue
    doc.text("ALB", margin + 15, 36, { align: 'center' });

    doc.setFont('Helvetica', 'normal');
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
    doc.setFillColor(220, 235, 252); // Light Blue
    doc.roundedRect(quoteBoxX, quoteBoxY, 60, 20, 3, 3, 'F');
    
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(0, 0, 0); // Black
    doc.text("COTIZACIÓN", quoteBoxX + 30, quoteBoxY + 8, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(0, 0, 0); // Black
    doc.text(`N°: 001-00012345`, quoteBoxX + 30, quoteBoxY + 15, { align: 'center' });

    
    // --- Client and Info Box ---
    doc.setDrawColor(200); // Lighter gray for border
    doc.roundedRect(margin, 45, pageWidth - (margin * 2), 20, 3, 3, 'S'); // 'S' for stroke
    doc.setFontSize(11);
    doc.setTextColor(0);
    
    const clientX = margin + 5;
    const clientY = 53;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.text("CLIENTE:", clientX, clientY);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(14);
    doc.text("Loma Negra", clientX + 30, clientY);

    const dateX = pageWidth - margin - 65;
    const dateY = 53;
    doc.setFont('Helvetica', 'bold');
    doc.text("Fecha de cotización:", dateX, dateY);
    doc.setFont('Helvetica', 'normal');
    doc.text(format(new Date(), 'dd/MM/yyyy'), dateX + 48, dateY);
    

    // --- Items Table ---
    autoTable(doc, {
        startY: 72,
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
    
    // Box for conditions
    const conditionsBoxWidth = pageWidth / 2 + 10;
    doc.setDrawColor(200);
    const conditionsHeaderHeight = 8;
    const conditionsBodyHeight = 20;

    // Header for conditions
    doc.setFillColor(52, 73, 94); // Dark Blue
    doc.roundedRect(margin, conditionsY, conditionsBoxWidth, conditionsHeaderHeight, 3, 3, 'F');
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(230, 126, 34); // Orange
    doc.text("PRECIO Y CONDICIONES:", margin + 3, conditionsY + 5.5);

    // Body for conditions
    doc.roundedRect(margin, conditionsY + conditionsHeaderHeight, conditionsBoxWidth, conditionsBodyHeight, 3, 3, 'S');
    doc.setFontSize(7);
    doc.setTextColor(0);
    doc.setFont('Helvetica', 'bold');
    doc.text("GARANTÍA:", margin + 3, conditionsY + 14);
    doc.text("COND. DE PAGO:", margin + 3, conditionsY + 19);
    doc.text("VALIDEZ DE LA OFERTA:", margin + 3, conditionsY + 24);
    
    doc.setFont('Helvetica', 'normal');
    doc.text("12 meses", margin + 35, conditionsY + 14);
    doc.text("A convenir", margin + 35, conditionsY + 19);
    doc.text("3 días, luego consultar", margin + 35, conditionsY + 24);

    const totalsX = pageWidth - margin;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.text("SUBTOTAL:", totalsX - 50, conditionsY + 15);
    doc.text("TOTAL:", totalsX - 50, conditionsY + 20);
    
    doc.setFont('Helvetica', 'normal');
    doc.text("$ 235,000.00", totalsX, conditionsY + 15, { align: 'right' });
    doc.text("$ 235,000.00 + IVA", totalsX, conditionsY + 20, { align: 'right' });

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.getHeight();
    const footerY = pageHeight - 35; // Increased space for footer
    doc.setDrawColor(180);
    doc.line(margin, footerY, pageWidth - margin, footerY); // Horizontal line
    
    const wegLogoSvg = `<svg width="128" height="90" version="1.1" xmlns="http://www.w3.org/2000/svg" desc="Created with imagetracer.js version 1.2.6" ><path fill="rgb(0,10,18)" stroke="rgb(0,10,18)" stroke-width="1" opacity="0.027450980392156862" d="M 10 10 L 10.5 10 L 127.5 10 Q 128.3 9.8 128 10.5 L 128 19.5 L 128 20 L 127.5 20 L 98.5 20 L 98 20 L 98 20.5 L 98 69.5 L 98 70 L 98.5 70 L 117.5 70 L 118 70 L 118 70.5 L 118 78.5 L 118 79 L 117.5 79 L 0.5 79 Q -0.3 79.3 0 78.5 L 0 70.5 L 0 70 L 0.5 70 L 49.5 70 L 50 70 L 50 69.5 L 50 20.5 L 50 20 L 49.5 20 L 39.5 20 L 39 20 L 39 20.5 L 39 58.5 Q 39.3 59.3 38.5 59 L 30.5 59 L 30 59 L 30 58.5 L 30 20.5 Q 30.3 19.8 29.5 20 L 19.5 20 L 19 20 L 19 20.5 L 19 58.5 Q 19.3 59.3 18.5 59 L 10.5 59 L 10 59 L 10 58.5 L 10 10.5 L 10 10 Z M 59 20 L 59 21 L 59 70 L 59 70 L 60 70 L 89 70 L 89 70 L 89 70 L 89 60 L 89 59 L 89 59 L 70 59 L 69 59 L 69 59 L 69 51 L 69 50 L 70 50 L 89 50 L 89 50 L 89 50 L 89 21 L 89 20 L 89 20 L 60 20 L 59 20 Z " /><path fill="rgb(0,10,18)" stroke="rgb(0,10,18)" stroke-width="1" opacity="0.027450980392156862" d="M 69 30 L 69.5 30 L 77.5 30 L 78 30 L 78 30.5 L 78 38.5 L 78 39 L 77.5 39 L 69.5 39 L 69 39 L 69 38.5 L 69 30.5 L 69 30 Z " /><path fill="rgb(0,10,18)" stroke="rgb(0,10,18)" stroke-width="1" opacity="0.027450980392156862" d="M 109 30 L 109.5 30 L 117.5 30 Q 118.3 29.8 118 30.5 L 118 58.5 L 118 59 L 117.5 59 L 109.5 59 Q 108.8 59.3 109 58.5 L 109 30.5 L 109 30 Z " /><path fill="rgb(0,99,167)" stroke="rgb(0,99,167)" stroke-width="1" opacity="0.984313725490196" d="M 0 0 L 0.5 0 L 127.5 0 Q 128.3 -0.3 128 0.5 L 128 9.5 L 128 10 L 127.5 10 L 10.5 10 L 10 10 L 10 10.5 L 10 58.5 L 10 59 L 10.5 59 L 18.5 59 Q 19.3 59.3 19 58.5 L 19 20.5 L 19 20 L 19.5 20 L 29.5 20 L 30 20 L 30 20.5 L 30 58.5 Q 29.8 59.3 30.5 59 L 38.5 59 L 39 59 L 39 58.5 L 39 20.5 Q 38.8 19.8 39.5 20 L 49.5 20 L 50 20 L 50 20.5 L 50 69.5 L 50 70 L 49.5 70 L 0.5 70 L 0 70 L 0 69.5 L 0 0.5 L 0 0 Z " /><path fill="rgb(0,99,167)" stroke="rgb(0,99,167)" stroke-width="1" opacity="0.984313725490196" d="M 59 20 L 59.5 20 L 88.5 20 L 89 20 L 89 20.5 L 89 49.5 L 89 50 L 88.5 50 L 69.5 50 L 69 50 L 69 50.5 L 69 58.5 L 69 59 L 69.5 59 L 88.5 59 L 89 59 L 89 59.5 L 89 69.5 L 89 70 L 88.5 70 L 59.5 70 L 59 70 L 59 69.5 L 59 20.5 L 59 20 Z M 69 30 L 69 31 L 69 39 L 69 39 L 70 39 L 78 39 L 78 39 L 78 39 L 78 31 L 78 30 L 78 30 L 70 30 L 69 30 Z " /><path fill="rgb(0,99,167)" stroke="rgb(0,99,167)" stroke-width="1" opacity="0.984313725490196" d="M 98 20 L 98.5 20 L 127.5 20 L 128 20 L 128 20.5 L 128 89.5 L 128 90 L 127.5 90 L 0.5 90 Q -0.3 90.3 0 89.5 L 0 79.5 L 0 79 L 0.5 79 L 117.5 79 Q 118.3 79.3 118 78.5 L 118 70.5 L 118 70 L 117.5 70 L 98.5 70 L 98 70 L 98 69.5 L 98 20.5 L 98 20 Z M 109 30 L 109 31 L 109 59 Q 109 59 110 59 L 118 59 L 118 59 L 118 59 L 118 31 Q 118 30 118 30 L 110 30 L 109 30 Z " /></svg>`;
    doc.addSvgAsImage(wegLogoSvg, pageWidth / 2 - 32, footerY + 5, 64, 9);
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text("DISTRIBUIDOR", pageWidth / 2, footerY + 20, { align: 'center', charSpace: 1.5 });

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
                                    <TableHead className="w-[60px]">Prioridad</TableHead>
                                    <TableHead className="w-[120px]">Tipo</TableHead>
                                    <TableHead className="w-[150px]">Estado</TableHead>
                                    <TableHead>Cliente / Pedido</TableHead>
                                    <TableHead className="w-[180px]">Fechas Clave</TableHead>
                                    <TableHead className="w-[60px]">Registrado Por</TableHead>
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
                           <div className="text-center">
                                <Logo className="h-24 w-24 text-accent" />
                                <p className={cn("font-headline font-bold text-lg text-primary -mt-4", fontHeadline.variable)}>ALB</p>
                            </div>
                            <div className="text-[10px] text-gray-600 space-y-0.5 pt-2">
                                <p className="font-bold text-base text-gray-800">ALBURQUERQUE S.R.L.</p>
                                <p>Lamadrid 3570 - San Miguel de Tucumán (Tucumán)</p>
                                <p>Tel.: 4230042 / 4518028 / 3815735930</p>
                                <p>e-mail: administracion@alburquerquesrl.com.ar</p>
                                <p>INICIO DE ACTIVIDAD: 03/2008</p>
                            </div>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-blue-100 w-48">
                            <h2 className="text-lg font-bold text-black">COTIZACIÓN</h2>
                            <p className="text-sm text-black">N°: 001-00012345</p>
                        </div>
                    </header>

                    {/* Client Info Box */}
                    <div className="p-4 rounded-lg border border-gray-300 mb-8 grid grid-cols-2 items-center text-sm">
                        <div>
                             <p className="font-bold">CLIENTE:</p>
                             <p>Loma Negra</p>
                        </div>
                        <div className="text-right">
                             <p className="font-bold">Fecha de cotización:</p>
                             <p>{format(new Date(), 'dd/MM/yyyy')}</p>
                        </div>
                    </div>

                    {/* Items Table */}
                    <Table className="text-xs">
                        <TableHeader>
                            <TableRow className="bg-primary hover:bg-primary">
                                <TableHead className="w-16 text-center text-accent">CANT</TableHead>
                                <TableHead className="text-accent">DETALLE DE OFERTA</TableHead>
                                <TableHead className="w-24 text-center text-accent">PLAZO</TableHead>
                                <TableHead className="w-28 text-right text-accent">P. UNITARIO</TableHead>
                                <TableHead className="w-28 text-right text-accent">SUBTOTAL</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow>
                                <TableCell className="text-center text-[12px]">10</TableCell>
                                <TableCell className="text-[12px]">Rodamientos SKF 6205 para motor WEG.</TableCell>
                                <TableCell className="text-center text-[12px]">Inmediato</TableCell>
                                <TableCell className="text-right text-[12px]">$ 15,000.00</TableCell>
                                <TableCell className="text-right text-[12px]">$ 150,000.00</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="text-center text-[12px]">1</TableCell>
                                <TableCell className="text-[12px]">Sello mecánico John Crane para bomba KSB.</TableCell>
                                <TableCell className="text-center text-[12px]">5 días</TableCell>
                                <TableCell className="text-right text-[12px]">$ 85,000.00</TableCell>
                                <TableCell className="text-right text-[12px]">$ 85,000.00</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>

                    {/* Footer Section */}
                    <div className="mt-8 flex justify-between items-start">
                        <div className="border rounded-md w-auto">
                             <p className="font-bold p-2 text-accent bg-primary rounded-t-md text-sm">PRECIO Y CONDICIONES:</p>
                             <div className="space-y-1 p-2 text-[11px]">
                                <div className="flex"><p className="font-bold w-32">GARANTÍA:</p><p>12 meses</p></div>
                                <div className="flex"><p className="font-bold w-32">COND. DE PAGO:</p><p>A convenir</p></div>
                                <div className="flex"><p className="font-bold w-32">VALIDEZ DE LA OFERTA:</p><p>3 días, luego consultar</p></div>
                            </div>
                        </div>
                        <div className="text-right space-y-1 w-52 text-[12px]">
                            <div className="flex justify-between"><p className="font-bold">SUBTOTAL:</p><p>$ 235,000.00</p></div>
                            <div className="flex justify-between"><p className="font-bold">TOTAL:</p><p>$ 235,000.00 + IVA</p></div>
                        </div>
                    </div>

                    {/* Final Footer */}
                    <footer className="mt-12 pt-4 border-t border-gray-300">
                        <div className="flex flex-col items-center">
                            <div className="w-24">
                                <svg
                                    width="128" height="90" version="1.1" xmlns="http://www.w3.org/2000/svg"
                                    className="h-auto" fill="#0063a7"
                                    viewBox="0 0 128 90"
                                >
                                    <path d="M 0 0 L 0.5 0 L 127.5 0 Q 128.3 -0.3 128 0.5 L 128 9.5 L 128 10 L 127.5 10 L 10.5 10 L 10 10 L 10 10.5 L 10 58.5 L 10 59 L 10.5 59 L 18.5 59 Q 19.3 59.3 19 58.5 L 19 20.5 L 19 20 L 19.5 20 L 29.5 20 L 30 20 L 30 20.5 L 30 58.5 Q 29.8 59.3 30.5 59 L 38.5 59 L 39 59 L 39 58.5 L 39 20.5 Q 38.8 19.8 39.5 20 L 49.5 20 L 50 20 L 50 20.5 L 50 69.5 L 50 70 L 49.5 70 L 0.5 70 L 0 70 L 0 69.5 L 0 0.5 L 0 0 Z " /><path d="M 59 20 L 59.5 20 L 88.5 20 L 89 20 L 89 20.5 L 89 49.5 L 89 50 L 88.5 50 L 69.5 50 L 69 50 L 69 50.5 L 69 58.5 L 69 59 L 69.5 59 L 88.5 59 L 89 59 L 89 59.5 L 89 69.5 L 89 70 L 88.5 70 L 59.5 70 L 59 70 L 59 69.5 L 59 20.5 L 59 20 Z M 69 30 L 69 31 L 69 39 L 69 39 L 70 39 L 78 39 L 78 39 L 78 39 L 78 31 L 78 30 L 78 30 L 70 30 L 69 30 Z " /><path d="M 98 20 L 98.5 20 L 127.5 20 L 128 20 L 128 20.5 L 128 89.5 L 128 90 L 127.5 90 L 0.5 90 Q -0.3 90.3 0 89.5 L 0 79.5 L 0 79 L 0.5 79 L 117.5 79 Q 118.3 79.3 118 78.5 L 118 70.5 L 118 70 L 117.5 70 L 98.5 70 L 98 70 L 98 69.5 L 98 20.5 L 98 20 Z M 109 30 L 109 31 L 109 59 Q 109 59 110 59 L 118 59 L 118 59 L 118 59 L 118 31 Q 118 30 118 30 L 110 30 L 109 30 Z " />
                                </svg>
                            </div>
                            <p className="font-headline font-bold text-center text-xs tracking-[0.15em] text-[#0063a7] mt-1">DISTRIBUIDOR</p>
                        </div>
                    </footer>
                </Card>
            </div>
        </div>
    );
}

