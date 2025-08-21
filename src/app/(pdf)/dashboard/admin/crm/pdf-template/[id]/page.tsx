
'use client';
// src/app/(pdf)/dashboard/admin/crm/pdf-template/[id]/page.tsx
import { useState, useEffect, use } from 'react';
import { Logo } from '@/components/logo';
import { WegLogo2 } from '@/components/weg-logo-2';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { Pedido } from '@/lib/types';
import type { ClientWithId } from '@/components/client-form';
import { Loader2 } from 'lucide-react';

export default function CrmPdfTemplate({ params }: { params: { id: string } }) {
    // This hook is used to resolve the params promise, as recommended by the latest Next.js version.
    const { id } = use(params);
    const [order, setOrder] = useState<Pedido | null>(null);
    const [client, setClient] = useState<ClientWithId | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        const fetchOrderAndClient = async () => {
            try {
                setLoading(true);
                const orderDocRef = doc(db, 'pedidos', id);
                const orderSnap = await getDoc(orderDocRef);
                
                if (orderSnap.exists()) {
                    const orderData = orderSnap.data() as Pedido;
                    setOrder(orderData);

                    // Now fetch the client using the clienteId from the order
                    if (orderData.clienteId) {
                        const clientDocRef = doc(db, 'clients', orderData.clienteId);
                        const clientSnap = await getDoc(clientDocRef);
                        if (clientSnap.exists()) {
                            setClient(clientSnap.data() as ClientWithId);
                        }
                    }
                } else {
                    setError('No se encontró el pedido.');
                }
            } catch (err) {
                setError('Error al cargar los datos del pedido o del cliente.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchOrderAndClient();
    }, [id]);

    const formatCurrency = (amount: number) => `$ ${amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    
    const formatDeliveryTime = (days: number | null | undefined): string => {
        if (days === null || days === undefined || isNaN(days) || days < 0) return 'A convenir';
        if (days === 0) return 'Inmediato';
        return `${days} día(s)`;
    };


    if (loading) {
        return (
            <main className="bg-muted flex justify-center items-center p-4 min-h-screen">
                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                    <Loader2 className="h-12 w-12 animate-spin" />
                    <p>Generando cotización...</p>
                </div>
            </main>
        );
    }
    
    if (error || !order) {
        return (
             <main className="bg-muted flex justify-center items-center p-4 min-h-screen">
                <p className="text-destructive">{error || "No se pudo cargar el pedido."}</p>
            </main>
        )
    }
    
    // Calculations
    const subtotal = order.items.reduce((acc, item) => acc + (item.quantity * (item.unitPrice || 0)), 0);
    const totalIva = order.items.reduce((acc, item) => {
        const itemSubtotal = item.quantity * (item.unitPrice || 0);
        const ivaRate = item.ivaType ? parseFloat(item.ivaType) / 100 : 0;
        return acc + (itemSubtotal * ivaRate);
    }, 0);
    const total = subtotal + totalIva;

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
        <main className="bg-white flex justify-center items-center p-4">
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
                        <p className="text-sm">N°: {order.numeroPedido}</p>
                    </div>
                </div>

                {/* Info del Cliente */}
                <div className="border rounded-md p-4 mb-6 grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p><span className="font-bold">CLIENTE:</span> {order.clienteName}</p>
                        {client?.cuit && <p><span className="font-bold">CUIT:</span> {client.cuit}</p>}
                    </div>
                    <div className="text-right">
                        <p><span className="font-bold">Fecha de cotización:</span> {format(order.fechaCreacion.toDate(), 'dd/MM/yyyy')}</p>
                    </div>
                </div>

                {/* Tabla de Items */}
                <Table className="text-[12px]">
                    <TableHeader>
                        <TableRow className="bg-[#34495E] text-[#E67E22]">
                            <TableHead className="text-[#E67E22]">CANT</TableHead>
                            <TableHead className="text-[#E67E22]">DETALLE DE OFERTA</TableHead>
                            <TableHead className="text-[#E67E22]">PLAZO</TableHead>
                            <TableHead className="text-[#E67E22] text-right">P. UNITARIO</TableHead>
                            <TableHead className="text-[#E67E22] text-right">SUBTOTAL</TableHead>
                            <TableHead className="text-[#E67E22] text-right">IVA</TableHead>
                            <TableHead className="text-[#E67E22] text-right">TOTAL POR ÍTEM</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {order.items.map((item) => {
                             const itemSubtotal = item.quantity * (item.unitPrice || 0);
                             const ivaRate = item.ivaType ? parseFloat(item.ivaType) / 100 : 0;
                             const itemIva = itemSubtotal * ivaRate;
                             const itemTotal = itemSubtotal + itemIva;
                             return (
                                <TableRow key={item.id}>
                                    <TableCell className="text-center">{item.quantity}</TableCell>
                                    <TableCell>{item.description}</TableCell>
                                    <TableCell className="text-center">{formatDeliveryTime(item.deliveryTime)}</TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(item.unitPrice || 0)}</TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(itemSubtotal)}</TableCell>
                                    <TableCell className="text-right">{item.ivaType || 0}%</TableCell>
                                    <TableCell className="text-right font-mono font-semibold">{formatCurrency(itemTotal)}</TableCell>
                                </TableRow>
                             )
                        })}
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
                                <span className="font-bold">COND. DE PAGO:</span><span>{order.condicionesPago || 'A convenir'}</span>
                                <span className="font-bold">VALIDEZ DE LA OFERTA:</span><span>3 días, luego consultar</span>
                            </div>
                        </div>
                        {/* Totales */}
                        <div className="w-2/5 text-right text-sm space-y-1 font-mono">
                            <div className="flex justify-between">
                                <span className="font-bold font-sans">SUBTOTAL:</span>
                                <span>{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="font-bold font-sans">IVA:</span>
                                <span>{formatCurrency(totalIva)}</span>
                            </div>
                            <div className="flex justify-between mt-2 pt-2 border-t font-bold text-base">
                                <span className="font-sans">TOTAL:</span>
                                <span>{formatCurrency(total)}</span>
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
