// src/app/dashboard/admin/crm-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Logo } from '@/components/logo';
import { WegLogo } from '@/components/weg-logo';
import { CzerwenyLogo } from '@/components/icons/czerweny-logo';
import { TauroLogo } from '@/components/icons/tauro-logo';
import { MecLogo } from '@/components/icons/mec-logo';
import { SaerLogo } from '@/components/icons/saer-logo';
import { format } from 'date-fns';
import Image from 'next/image';


export default function CrmMockupPage() {
    const [currentDate, setCurrentDate] = useState<Date | null>(null);

    useEffect(() => {
        // Set the date only on the client side after hydration
        setCurrentDate(new Date());
    }, []);

    const brandLogos = [
        { component: WegLogo, alt: "WEG Logo" },
        { component: CzerwenyLogo, alt: "Czerweny Logo" },
        { component: TauroLogo, alt: "Tauro Logo" },
        { component: MecLogo, alt: "MEC Logo" },
        { component: SaerLogo, alt: "Saer Logo" },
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
                                    <div className="relative h-8 w-20">
                                        <WegLogo />
                                    </div>
                                    <div className="relative h-32 w-80">
                                        <Image 
                                            src="data:image/png;base64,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"
                                            alt="Czerweny Logo"
                                            layout="fill"
                                            objectFit="contain"
                                            data-ai-hint="czerweny logo"
                                        />
                                    </div>
                                    <div className="relative h-8 w-20">
                                        <TauroLogo />
                                    </div>
                                    <div className="relative h-8 w-20">
                                        <MecLogo />
                                    </div>
                                    <div className="relative h-8 w-20">
                                        <SaerLogo />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

    
