// src/app/(print)/technical-card/[id]/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

interface CardData {
    otId: string;
    cliente: string;
    fecha: string;
    descripcion: string;
    marca: string;
    potencia: string;
    rpm: string;
    frecuencia: string;
    tension: string;
    amp: string;
    serial: string;
    remito: string;
    ensayosVacio: {
        tension: { u: string, v: string, w: string },
        corriente: { u: string, v: string, w: string }
    };
    aislacion: { u: string, v: string, w: string, unidad: string };

    // Dorso
    clase: string;
    rodamientosLM: string;
    rodamientosLOM: string;
    bornera: boolean;
    ventilador: boolean;
    capuchon: boolean;
    ptc: boolean;
    retenes: boolean;
    pintado: boolean;
    detalleReparacion: string;
    publicToken?: string;
}

export default function TechnicalCardPage({ params }: { params: { id: string } }) {
    const [cardData, setCardData] = useState<CardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        try {
            const storedData = sessionStorage.getItem('tempTechnicalCardData');
            if (storedData) {
                const data = JSON.parse(storedData) as CardData;
                if (data.otId.toUpperCase() === params.id.toUpperCase()) {
                    setCardData(data);
                }
            }
        } catch (e) {
            console.error(e);
        }
        setIsLoading(false);
    }, [params.id]);

    useEffect(() => {
        if (!isLoading && cardData) {
            // Optional: Auto trigger print dialog after a short delay to let fonts load
            setTimeout(() => {
                window.print();
            }, 500);
        }
    }, [isLoading, cardData]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="animate-spin h-8 w-8 text-blue-500" />
            </div>
        );
    }

    if (!cardData) {
        return (
            <div className="p-8 text-center text-red-500 font-bold">
                Error: No se encontraron datos para la tarjeta. Asegúrese de generarla desde la página de Informes Técnicos.
            </div>
        );
    }

    return (
        <div className="bg-gray-200 min-h-screen py-8 flex flex-col items-center gap-8 print:bg-transparent print:p-0 print:block">

            {/* FRENTE */}
            <div className="bg-white relative print:shadow-none shadow-lg print:break-after-page print:mx-auto"
                style={{
                    width: '95mm',
                    height: '150mm',
                    boxSizing: 'border-box',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '12px',
                    overflow: 'hidden'
                }}>

                {/* 
                     NOTA DE CONFIGURACIÓN PARA IMPRESIÓN:
                     Las coordenadas (top, left) están en milímetros. 
                     Para ajustar la impresión en la tarjeta física, modifica estos valores 
                     basándote en la diferencia medida con una regla en la primera prueba.
                 */}

                <div style={{ position: 'absolute', top: '8mm', left: '82mm', fontWeight: 'bold' }}>{cardData.otId}</div>
                {cardData.publicToken && (
                    <div style={{ position: 'absolute', top: '14mm', left: '73mm' }}>
                        <QRCodeCanvas
                            value={`https://studio--control-horas-cfmch.us-central1.hosted.app/public/informe-tecnico/${cardData.otId}?token=${cardData.publicToken}`}
                            size={75} // Aprox 20mm (20mm * 3.78px/mm = ~75px)
                            level={"M"}
                        />
                    </div>
                )}

                <div style={{ position: 'absolute', top: '48mm', left: '20mm' }}>{cardData.cliente}</div>

                <div style={{ position: 'absolute', top: '54mm', left: '18mm' }}>{cardData.fecha}</div>

                <div style={{ position: 'absolute', top: '60mm', left: '28mm' }}>{cardData.descripcion}</div>

                <div style={{ position: 'absolute', top: '66mm', left: '20mm' }}>{cardData.marca}</div>

                {/* Potencia, RPM y Frecuencia separados para coincidir con la tarjeta */}
                <div style={{ position: 'absolute', top: '73mm', left: '22mm' }}>{cardData.potencia}</div>
                <div style={{ position: 'absolute', top: '73mm', left: '60mm' }}>{cardData.rpm}</div>
                <div style={{ position: 'absolute', top: '73mm', left: '83mm' }}>{cardData.frecuencia}</div>

                <div style={{ position: 'absolute', top: '80mm', left: '22mm' }}>{cardData.tension}</div>
                <div style={{ position: 'absolute', top: '80mm', left: '60mm' }}>{cardData.amp}</div>
                <div style={{ position: 'absolute', top: '80mm', left: '80mm' }}>{cardData.serial}</div>

                <div style={{ position: 'absolute', top: '85mm', left: '30mm' }}>{cardData.remito}</div>

                {/* Ensayos y Control de Calidad */}
                <div style={{ position: 'absolute', top: '105mm', left: '43mm' }}>{cardData.ensayosVacio.tension.u}</div>
                <div style={{ position: 'absolute', top: '105mm', left: '63mm' }}>{cardData.ensayosVacio.tension.v}</div>
                <div style={{ position: 'absolute', top: '105mm', left: '83mm' }}>{cardData.ensayosVacio.tension.w}</div>

                <div style={{ position: 'absolute', top: '111mm', left: '45mm' }}>{cardData.ensayosVacio.corriente.u}</div>
                <div style={{ position: 'absolute', top: '111mm', left: '65mm' }}>{cardData.ensayosVacio.corriente.v}</div>
                <div style={{ position: 'absolute', top: '111mm', left: '85mm' }}>{cardData.ensayosVacio.corriente.w}</div>

                <div style={{ position: 'absolute', top: '130mm', left: '65mm' }}>
                    {cardData.aislacion.u} - {cardData.aislacion.v} - {cardData.aislacion.w} {cardData.aislacion.unidad}
                </div>
            </div>

            {/* DORSO */}
            <div className="bg-white relative print:shadow-none shadow-lg print:mx-auto"
                style={{
                    width: '95mm',
                    height: '150mm',
                    boxSizing: 'border-box',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '12px',
                    overflow: 'hidden'
                }}>

                {/* 
                     NOTA DE CONFIGURACIÓN PARA IMPRESIÓN (DORSO):
                 */}

                <div style={{ position: 'absolute', top: '54mm', left: '45mm' }}>{cardData.clase}</div>

                <div style={{ position: 'absolute', top: '60mm', left: '35mm' }}>
                    {cardData.rodamientosLM || cardData.rodamientosLOM ? `LM: ${cardData.rodamientosLM} / LOM: ${cardData.rodamientosLOM}` : ''}
                </div>

                <div style={{ position: 'absolute', top: '66mm', left: '35mm' }}>{cardData.bornera ? 'SI' : ''}</div>
                <div style={{ position: 'absolute', top: '72mm', left: '35mm' }}>{cardData.ventilador ? 'SI' : ''}</div>
                <div style={{ position: 'absolute', top: '78mm', left: '35mm' }}>{cardData.capuchon ? 'SI' : ''}</div>
                <div style={{ position: 'absolute', top: '84mm', left: '35mm' }}>{cardData.ptc ? 'SI' : ''}</div>
                <div style={{ position: 'absolute', top: '90mm', left: '35mm' }}>{cardData.retenes ? 'SI' : ''}</div>
                <div style={{ position: 'absolute', top: '96mm', left: '35mm' }}>{cardData.pintado ? 'SI' : ''}</div>

                <div style={{ position: 'absolute', top: '114mm', left: '10mm', width: '75mm', lineHeight: '1.5' }}>
                    {cardData.detalleReparacion}
                </div>

            </div>

        </div>
    );
}
