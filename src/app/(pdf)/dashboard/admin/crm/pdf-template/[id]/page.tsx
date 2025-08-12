'use client';
// src/app/(pdf)/dashboard/admin/crm/pdf-template/[id]/page.tsx
// Esta es la plantilla visual que se mostrará al usuario para imprimir como PDF.

import { Logo } from '@/components/logo';
import { WegLogo2 } from '@/components/weg-logo-2';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';

// Mock data - En una implementación real, esto vendría de la base de datos
const getMockOrderData = (id: string) => ({
    id: id,
    client: 'Acindar',
    cuit: '30-50072230-5',
    date: new Date(),
    items: [
      { quantity: 1, description: 'Reparación de motor 75 HP con vibraciones. Incluye cambio de rodamientos y balanceo dinámico.', plazo: '7 días', unitPrice: 250000, subtotal: 250000 },
      { quantity: 2, description: 'Provisión de rodamientos SKF 6309 para el lado opuesto acople.', plazo: 'Inmediato', unitPrice: 45000, subtotal: 90000 },
      { quantity: 1, description: 'Mecanizado de eje y encamisado en zona de rodamiento lado acople.', plazo: '3 días', unitPrice: 120000, subtotal: 120000 },
    ],
    subtotal: 460000,
    total: 460000,
});


export default function CrmPdfTemplate({ params }: { params: { id: string } }) {
    const order = getMockOrderData(params.id);
    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <>
         <style jsx global>{`
            @page {
              margin: 0;
              size: A4;
            }
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              main {
                 height: 100vh;
                 width: 100%;
              }
              /* Ocultar barras de scroll al imprimir */
              ::-webkit-scrollbar {
                display: none;
              }
            }
          `}</style>
        <main className="bg-muted flex justify-center items-center p-4">
            <div className="relative aspect-[1/1.414] w-full max-w-4xl bg-white text-black shadow-lg rounded-sm p-8 flex flex-col text-[10px] leading-snug font-sans">
                {/* Header del PDF */}
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-20 h-16 text-accent">
                            <Logo className="text-[#E67E22]" />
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
                        <p className="text-sm">N°: {order.id}</p>
                    </div>
                </div>

                {/* Info del Cliente */}
                <div className="border rounded-md p-4 mb-6 grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p><span className="font-bold">CLIENTE:</span> {order.client}</p>
                        <p><span className="font-bold">CUIT:</span> {order.cuit}</p>
                    </div>
                    <div className="text-right">
                        <p><span className="font-bold">Fecha de cotización:</span> {format(order.date, 'dd/MM/yyyy')}</p>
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
                        {order.items.map((item, index) => (
                             <TableRow key={index}>
                                <TableCell className="text-center">{item.quantity}</TableCell>
                                <TableCell>{item.description}</TableCell>
                                <TableCell className="text-center">{item.plazo}</TableCell>
                                <TableCell className="text-right">$ {formatCurrency(item.unitPrice)}</TableCell>
                                <TableCell className="text-right">$ {formatCurrency(item.subtotal)}</TableCell>
                            </TableRow>
                        ))}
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
                                <span>$ {formatCurrency(order.subtotal)}</span>
                            </div>
                                <div className="flex justify-between mt-2">
                                <span className="font-bold">TOTAL:</span>
                                <span className="font-bold">$ {formatCurrency(order.total)} + IVA</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col items-center justify-center mt-4 pt-4 border-t">
                        <div className="w-16">
                           <WegLogo2 />
                        </div>
                        <div className="mt-2">
                            <p className="font-sans font-bold text-[10px] tracking-wider text-[rgb(0,100,166)]">DISTRIBUIDOR</p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
        </>
    );
}
