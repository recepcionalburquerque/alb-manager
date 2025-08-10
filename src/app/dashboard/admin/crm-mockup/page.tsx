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
import { WegLogo } from '@/components/weg-logo';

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
    doc.setFillColor(52, 73, 94); // Dark Blue
    doc.roundedRect(quoteBoxX, quoteBoxY, 60, 20, 3, 3, 'F');
    
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(230, 126, 34); // Orange
    doc.text("COTIZACIÓN", quoteBoxX + 30, quoteBoxY + 8, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(230, 126, 34); // Orange
    doc.text(`N°: 001-00012345`, quoteBoxX + 30, quoteBoxY + 15, { align: 'center' });

    
    // --- Client and Info Box ---
    doc.setDrawColor(200); // Lighter gray for border
    doc.roundedRect(margin, 45, pageWidth - (margin * 2), 25, 3, 3, 'S'); // 'S' for stroke
    
    const clientX = margin + 5;
    const clientY = 52;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("CLIENTE:", clientX, clientY);
    doc.text("CUIT:", clientX, clientY + 6);


    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(11);
    doc.text("Loma Negra", clientX + 25, clientY);
    doc.text("30-50072230-5", clientX + 25, clientY + 6);


    const dateX = pageWidth - margin - 65;
    const dateY = 52;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("Fecha de cotización:", dateX, dateY);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(format(new Date(), 'dd/MM/yyyy'), dateX + 48, dateY);
    

    // --- Items Table ---
    autoTable(doc, {
        startY: 78,
        head: [['CANT', 'DETALLE DE OFERTA', 'PLAZO', 'P. UNITARIO', 'SUBTOTAL']],
        body: [
            ['10', 'Rodamientos SKF 6205 para motor WEG.', 'Inmediato', '$ 15,000.00', '$ 150,000.00'],
            ['1', 'Sello mecánico John Crane para bomba KSB.', '5 días', '$ 85,000.00', '$ 85,000.00'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [52, 73, 94], textColor: [230, 126, 34], fontSize: 10, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9 },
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
    doc.setDrawColor(200);
    doc.roundedRect(margin, conditionsY + conditionsHeaderHeight, conditionsBoxWidth, conditionsBodyHeight, 3, 3, 'S');
    doc.setFontSize(8);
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
    doc.setFontSize(9);
    doc.text("SUBTOTAL:", totalsX - 50, conditionsY + 15);
    doc.text("TOTAL:", totalsX - 50, conditionsY + 20);
    
    doc.setFont('Helvetica', 'normal');
    doc.text("$ 235,000.00", totalsX, conditionsY + 15, { align: 'right' });
    doc.text("$ 235,000.00 + IVA", totalsX, conditionsY + 20, { align: 'right' });

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.getHeight();
    const footerY = pageHeight - 35; 
    doc.setDrawColor(180);
    doc.line(margin, footerY, pageWidth - margin, footerY); // Horizontal line
    
    const footerTextX = pageWidth / 2;
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text("Gracias por su confianza.", footerTextX, footerY + 8, { align: 'center' });
    doc.text("ALBURQUERQUE S.R.L.", footerTextX, footerY + 13, { align: 'center' });
    doc.save('cotizacion.pdf');
}


export default function CrmMockupPage() {
    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="text-center max-w-3xl mx-auto">
                <h1 className={cn("text-3xl font-headline font-bold flex items-center justify-center gap-2", fontHeadline.variable)}><FileText /> Simulación: Módulo de Pedidos (CRM)</h1>
                <p className="text-muted-foreground mt-2">
                    Esta es una propuesta visual para la nueva vista de gestión de pedidos. Permitirá crear, presupuestar y convertir pedidos en OTs o Requerimientos. Nada aquí es funcional.
                </p>
            </div>
            
             <div className="flex flex-col lg:flex-row gap-8 w-full max-w-7xl mx-auto">
                {/* --- Left Panel: List of Orders --- */}
                <div className="w-full lg:w-2/5">
                     <Card>
                        <CardHeader>
                            <CardTitle>Bandeja de Pedidos</CardTitle>
                            <CardDescription>2 de 6 pedidos mostrados</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {/* Order Card 1 */}
                            <Card className="hover:bg-muted/50 cursor-pointer border-primary ring-2 ring-primary">
                                <CardHeader className="flex flex-row items-start justify-between p-4">
                                    <div>
                                        <p className="font-semibold">PED-001 - Loma Negra</p>
                                        <p className="text-sm text-muted-foreground">Venta de repuestos</p>
                                    </div>
                                     <Badge className={getStatusBadge('Aprobado')}>Aprobado</Badge>
                                </CardHeader>
                            </Card>
                            {/* Order Card 2 */}
                             <Card className="hover:bg-muted/50 cursor-pointer">
                                <CardHeader className="flex flex-row items-start justify-between p-4">
                                    <div>
                                        <p className="font-semibold">PED-002 - Acindar</p>
                                        <p className="text-sm text-muted-foreground">Servicio de reparación</p>
                                    </div>
                                    <Badge className={getStatusBadge('En Presupuesto')}>En Presupuesto</Badge>
                                </CardHeader>
                            </Card>
                        </CardContent>
                    </Card>
                </div>
                 {/* --- Right Panel: Order Details --- */}
                <div className="flex-1">
                     <Card>
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="font-mono">PED-001</CardTitle>
                                    <CardDescription>Cliente: Loma Negra</CardDescription>
                                </div>
                                <div className="flex gap-2">
                                     <Button variant="outline" size="sm" onClick={() => generateSalesQuotePDF()}><FileDown className="mr-2 h-4 w-4" />Descargar PDF</Button>
                                    <Button size="sm"><PackagePlus className="mr-2 h-4 w-4" />Convertir a Requerimiento</Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50px]">Cant.</TableHead>
                                        <TableHead>Descripción</TableHead>
                                        <TableHead>P. Unitario</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    <TableRow>
                                        <TableCell>10</TableCell>
                                        <TableCell>Rodamientos SKF 6205 para motor WEG.</TableCell>
                                        <TableCell>$ 15,000.00</TableCell>
                                    </TableRow>
                                     <TableRow>
                                        <TableCell>1</TableCell>
                                        <TableCell>Sello mecánico John Crane para bomba KSB.</TableCell>
                                        <TableCell>$ 85,000.00</TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
             {/* --- PDF Preview Section --- */}
            <div className="w-full max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Vista Previa del PDF de Cotización</CardTitle>
                        <CardDescription>Así es como el cliente verá la cotización generada por el sistema.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {/* A4 Aspect Ratio Container: 210mm x 297mm. We'll use a simplified ratio like 1 / 1.41 */}
                        <div className="aspect-[1/1.41] w-full bg-white text-black shadow-lg rounded-sm p-8 overflow-hidden text-[10px] leading-snug font-sans">
                            {/* PDF Header */}
                             <div className="flex justify-between items-start mb-8">
                                <div className="flex items-center gap-2">
                                    <div className="w-20 h-14">
                                        <Logo />
                                    </div>
                                    <div className="text-[9px] text-gray-700">
                                        <p className="font-bold text-base">ALBURQUERQUE S.R.L.</p>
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

                             {/* Client Info */}
                             <div className="border rounded-md p-4 mb-6 grid grid-cols-2 gap-4">
                                <div>
                                    <p><span className="font-bold">CLIENTE:</span> Loma Negra</p>
                                    <p><span className="font-bold">CUIT:</span> 30-50072230-5</p>
                                </div>
                                <div className="text-right">
                                    <p><span className="font-bold">Fecha de cotización:</span> {format(new Date(), 'dd/MM/yyyy')}</p>
                                </div>
                            </div>
                             {/* Items Table */}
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

                             {/* Footer */}
                            <div className="absolute bottom-8 left-8 right-8">
                                <div className="mt-6 flex justify-between items-start gap-4">
                                    {/* Conditions */}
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
                                    {/* Totals */}
                                    <div className="w-2/5 text-right text-sm">
                                        <div className="flex justify-between">
                                            <span className="font-bold">SUBTOTAL:</span>
                                            <span>$ 235,000.00</span>
                                        </div>
                                         <div className="flex justify-between mt-2">
                                            <span className="font-bold">TOTAL:</span>
                                            <span className="font-bold">$ 235,000.00 + IVA</span>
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
        </div>
    );
}
