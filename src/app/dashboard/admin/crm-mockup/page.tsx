// src/app/dashboard/admin/crm-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Logo } from '@/components/logo';
import { WegLogo2 } from '@/components/weg-logo-2';
import { format } from 'date-fns';
import Image from 'next/image';


export default function CrmMockupPage() {
    const [currentDate, setCurrentDate] = useState<Date | null>(null);

    useEffect(() => {
        // Set the date only on the client side after hydration
        setCurrentDate(new Date());
    }, []);

    const brandLogos = [
        { src: "https://placehold.co/150x50.png", alt: "WEG Logo", dataHint: "weg logo" },
        { src: "https://placehold.co/150x50.png", alt: "Czerweny Logo", dataHint: "czerweny logo" },
        { src: "https://placehold.co/150x50.png", alt: "Tauro Logo", dataHint: "tauro logo" },
        { src: "https://placehold.co/150x50.png", alt: "MEC Logo", dataHint: "mec logo" },
        { src: "https://placehold.co/150x50.png", alt: "Saer Logo", dataHint: "saer logo" },
    ];

    return (
        <div className="p-4 md:p-8 space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Simulación: Vista Previa del PDF de Cotización</CardTitle>
                    <CardDescription>Este es el diseño que se usará para generar el PDF, incluyendo la nueva fila de logos de marcas.</CardDescription>
                </CardHeader>
                <CardContent className="p-0 flex justify-center bg-muted">
                    <div className="relative aspect-[1/1.414] w-full max-w-4xl bg-white text-black shadow-lg rounded-sm p-8 flex flex-col text-[10px] leading-snug font-sans">
                         {/* Header del PDF */}
                         <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-20 h-16 text-accent">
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
                            
                            <div className="flex flex-col items-center">
                                <div className="border-2 border-black h-16 w-16 flex items-center justify-center">
                                    <span className="text-4xl font-bold">X</span>
                                </div>
                                <p className="text-[8px] font-semibold mt-1 tracking-wider">DOCUMENTO NO VALIDO COMO FACTURA</p>
                            </div>

                            <div className="text-center bg-[#34495E] text-[#E67E22] p-2 rounded-md w-48">
                                <p className="text-xl font-bold tracking-wider">COTIZACIÓN</p>
                                <p className="text-sm">N°: 001-00012345</p>
                            </div>
                        </div>

                        {/* Info del Cliente */}
                        <div className="border rounded-md p-4 mb-6 grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p><span className="font-bold">CLIENTE:</span> Acindar</p>
                                <p><span className="font-bold">CUIT:</span> 30-50072230-5</p>
                            </div>
                            <div className="text-right">
                                <p><span className="font-bold">Fecha de cotización:</span> {currentDate ? format(currentDate, 'dd/MM/yyyy') : '...'}</p>
                            </div>
                        </div>

                        {/* Tabla de Items */}
                        <Table className="text-xs">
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
                                <TableRow>
                                    <TableCell className="text-center">2</TableCell>
                                    <TableCell>Provisión de rodamientos SKF 6309 para el lado opuesto acople.</TableCell>
                                    <TableCell className="text-center">Inmediato</TableCell>
                                    <TableCell className="text-right">$ 45,000.00</TableCell>
                                    <TableCell className="text-right">$ 90,000.00</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="text-center">1</TableCell>
                                    <TableCell>Mecanizado de eje y encamisado en zona de rodamiento lado acople.</TableCell>
                                    <TableCell className="text-center">3 días</TableCell>
                                    <TableCell className="text-right">$ 120,000.00</TableCell>
                                    <TableCell className="text-right">$ 120,000.00</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                                                
                        {/* Footer del PDF (Ahora adaptable) */}
                        <div className="pt-6 mt-auto">
                            <div className="flex justify-between items-start gap-4">
                                {/* Condiciones */}
                                <div className="w-3/5 text-xs">
                                    <div className="bg-[#34495E] text-[#E67E22] p-1.5 rounded-t-md font-bold">
                                        PRECIO Y CONDICIONES:
                                    </div>
                                    <div className="border p-2 rounded-b-md grid grid-cols-[auto_1fr] gap-x-2 gap-y-1">
                                        <span className="font-bold">GARANTÍA:</span><span>12 meses</span>
                                        <span className="font-bold">COND. DE PAGO:</span><span>A convenir</span>
                                        <span className="font-bold">VALIDEZ DE LA OFERTA:</span><span>3 días, luego consultar</span>
                                    </div>
                                </div>
                                {/* Totales */}
                                <div className="w-2/5 text-right text-sm">
                                    <div className="flex justify-between">
                                        <span className="font-bold">SUBTOTAL:</span>
                                        <span>$ 460,000.00</span>
                                    </div>
                                     <div className="flex justify-between mt-2">
                                        <span className="font-bold">TOTAL:</span>
                                        <span className="font-bold">$ 460,000.00 + IVA</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-center justify-center mt-8 pt-4 border-t">
                                <p className="text-[9px] font-semibold text-gray-600 mb-2">Service Oficial y Distribuidores:</p>
                                <div className="flex items-center justify-center gap-4">
                                    {brandLogos.map((logo, index) => (
                                        <div key={index} className="relative h-8 w-20">
                                            <Image 
                                                src={logo.src} 
                                                alt={logo.alt} 
                                                layout="fill"
                                                objectFit="contain"
                                                data-ai-hint={logo.dataHint}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
