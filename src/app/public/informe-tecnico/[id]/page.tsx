// src/app/public/informe-tecnico/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { Separator } from '@/components/ui/separator';
import { Check, Loader2, Download, ShieldAlert } from 'lucide-react';
import Image from 'next/image';
import { getOtForReport } from '@/lib/firestore';
import type { OtForReport, EnsayoData } from '@/lib/types';
import { availableTasks, mecanizadoSubTasks } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';

// Helper to safely access nested properties
const get = (obj: any, path: string, defaultValue: any = '') => {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj) || defaultValue;
};

const TestTableGroup = ({ title, data }: { title: string, data: EnsayoData }) => {
    if (!data) return null;
    return (
        <section className="mb-8" style={{ breakInside: 'avoid' }}>
            <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">{title}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="border p-2 text-left font-semibold">Aislación a Masa ({get(data, 'aislacion.unidad', 'GΩ')})</th>
                            <th className="border p-2 text-center font-semibold">U</th>
                            <th className="border p-2 text-center font-semibold">V</th>
                            <th className="border p-2 text-center font-semibold">W</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="border p-2 font-medium">Aislación:</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion.u')}</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion.v')}</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion.w')}</td>
                        </tr>
                        <tr>
                            <td className="border p-2 font-medium">Aislación 60 seg:</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion60.u')}</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion60.v')}</td>
                            <td className="border p-2 text-center">{get(data, 'aislacion60.w')}</td>
                        </tr>
                        <tr>
                            <td className="border p-2 font-medium">Resistencia Óhmica ({get(data, 'resistencia.unidad', 'Ω')}):</td>
                            <td className="border p-2 text-center">{get(data, 'resistencia.uv')}</td>
                            <td className="border p-2 text-center">{get(data, 'resistencia.vw')}</td>
                            <td className="border p-2 text-center">{get(data, 'resistencia.wu')}</td>
                        </tr>
                    </tbody>
                </table>
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="border p-2 text-left font-semibold">Aislación entre Fases ({get(data, 'entreFases.unidad', 'GΩ')})</th>
                            <th className="border p-2 text-center font-semibold">U-V</th>
                            <th className="border p-2 text-center font-semibold">U-W</th>
                            <th className="border p-2 text-center font-semibold">V-W</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="border p-2 font-medium">Aislación:</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases.uv')}</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases.uw')}</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases.vw')}</td>
                        </tr>
                        <tr>
                            <td className="border p-2 font-medium">Aislación 60 seg:</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases60.uv')}</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases60.uw')}</td>
                            <td className="border p-2 text-center">{get(data, 'entreFases60.vw')}</td>
                        </tr>
                        <tr>
                            <td className="border p-2 font-medium">Protección térmica:</td>
                            <td colSpan={3} className="border p-2 text-center">{get(data, 'termica')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className="mt-4">
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="border p-2 text-left font-semibold">Ensayos en Vacío</th>
                            <th className="border p-2 text-center font-semibold">U</th>
                            <th className="border p-2 text-center font-semibold">V</th>
                            <th className="border p-2 text-center font-semibold">W</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="border p-2 font-medium">Tensión de fase (Volts)</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.tension.u')}</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.tension.v')}</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.tension.w')}</td>
                        </tr>
                        <tr>
                            <td className="border p-2 font-medium">Corriente de fase (Amperes)</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.corriente.u')}</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.corriente.v')}</td>
                            <td className="border p-2 text-center">{get(data, 'vacio.corriente.w')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    );
};

export default function PublicReportPage({ params }: { params: { id: string } }) {
    const [reportData, setReportData] = useState<OtForReport | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isClient, setIsClient] = useState(false);
    const [accessDenied, setAccessDenied] = useState(false);

    useEffect(() => {
        setIsClient(true); 
        
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');

        if (!token) {
            setAccessDenied(true);
            setIsLoading(false);
            return;
        }

        // Fetch securely from Firestore directly
        getOtForReport(params.id)
            .then(data => {
                if (data && data.publicToken === token) {
                    setReportData(data);
                } else {
                    setAccessDenied(true);
                }
                setIsLoading(false);
            })
            .catch(err => {
                console.error(err);
                setIsLoading(false);
                setAccessDenied(true);
            });

    }, [params.id]);

    const handlePrint = () => {
        window.print();
    };

    if (isLoading || !isClient) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-100 print:hidden">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="ml-4 text-lg text-muted-foreground">Cargando datos del informe...</p>
            </div>
        );
    }

    if (accessDenied) {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-100 text-center px-4 print:hidden">
                <ShieldAlert className="h-24 w-24 text-destructive mb-6" />
                <h1 className="text-3xl font-bold mb-4">Acceso Denegado</h1>
                <p className="text-muted-foreground max-w-md text-lg">
                    El enlace utilizado para acceder a este informe no es válido o ha expirado. Por favor, escanee el código QR desde la tarjeta técnica original nuevamente.
                </p>
            </div>
        );
    }

    if (!reportData) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-100 text-destructive print:hidden">
                <p>Error: No se pudieron cargar los datos del informe para la OT {params.id}.</p>
            </div>
        );
    }

    const ensayos = reportData.informe?.ensayos || {} as EnsayoData;
    const tareasSeleccionadas = availableTasks.filter(t => reportData.informe?.tareasSeleccionadas?.includes(t.id));
    const subTareasMecanizadoSeleccionadas = mecanizadoSubTasks.filter(st => reportData.informe?.subTareasMecanizadoSeleccionadas?.includes(st.id));
    const otrosMecanizado = reportData.informe?.subTareasMecanizadoSeleccionadas?.includes('otros') ? reportData.mecanizadoOtros : null;

    return (
        <div className="bg-gray-100 min-h-screen py-8 print:bg-white print:py-0">
            <div className="fixed bottom-6 right-6 z-50 print:hidden">
                <Button onClick={handlePrint} size="lg" className="shadow-xl">
                    <Download className="mr-2 h-4 w-4" />
                    Descargar / Imprimir
                </Button>
            </div>
            {/* The report card template */}
            <div className="bg-white text-black w-full max-w-[210mm] min-h-[297mm] mx-auto shadow-lg p-6 md:p-12 text-gray-900 print:shadow-none print:border-none print:p-8 print:m-0">

                <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 text-center md:text-left">
                    <div className="flex items-center gap-4 flex-col md:flex-row">
                        <Logo className="h-16 w-16 md:h-24 md:w-24 text-accent" />
                        <div>
                            <h1 className="font-headline text-2xl md:text-3xl font-bold text-primary">INFORME TÉCNICO</h1>
                            <p className="text-gray-600">Alburquerque S.R.L.</p>
                        </div>
                    </div>
                    <div className="md:text-right mt-4 md:mt-0 bg-gray-50 p-4 rounded-lg md:bg-transparent md:p-0">
                        <p><span className="font-bold">OT N°:</span> {reportData.id}</p>
                        <p><span className="font-bold">Fecha de Emisión:</span> {new Date().toLocaleDateString('es-AR')}</p>
                    </div>
                </header>

                <Separator className="my-8 bg-gray-300" />

                <section className="mb-8" style={{ breakInside: 'avoid' }}>
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DATOS DEL EQUIPO</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm bg-gray-50 p-4 rounded-lg">
                        <p><span className="font-semibold text-gray-700">Cliente:</span> {reportData.informe?.equipoData?.cliente || reportData.cliente}</p>
                        {reportData.informe?.equipoData?.codInterno && (
                            <p><span className="font-semibold text-gray-700">Cod. Interno Cliente:</span> {reportData.informe.equipoData.codInterno}</p>
                        )}
                        <p><span className="font-semibold text-gray-700">Equipo:</span> {reportData.informe?.equipoData?.equipo || `${reportData.type} ${reportData.marca}`}</p>
                        {reportData.informe?.equipoData?.modelo && (
                            <p><span className="font-semibold text-gray-700">Modelo:</span> {reportData.informe.equipoData.modelo}</p>
                        )}
                        <p><span className="font-semibold text-gray-700">Potencia/RPM:</span> {reportData.informe?.equipoData?.potenciaRpm || `${reportData.power} / ${reportData.rpm}`}</p>
                        {reportData.informe?.equipoData?.tension && (
                            <p><span className="font-semibold text-gray-700">Tensión:</span> {reportData.informe.equipoData.tension}</p>
                        )}
                        {reportData.informe?.equipoData?.frecuencia && (
                            <p><span className="font-semibold text-gray-700">Frecuencia:</span> {reportData.informe.equipoData.frecuencia}</p>
                        )}
                    </div>
                </section>

                <section className="mb-8" style={{ breakInside: 'avoid' }}>
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DESCRIPCIÓN DEL TRABAJO</h2>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{reportData.informe?.descripcionTrabajo || 'No se proporcionó descripción.'}</p>
                </section>

                {reportData.informe?.ensayosEntrada && (
                    <TestTableGroup title="ENSAYOS DE ENTRADA" data={reportData.informe.ensayosEntrada} />
                )}

                <TestTableGroup title="ENSAYOS ELÉCTRICOS Y MEDICIONES" data={ensayos} />


                {reportData.informe?.tareasSeleccionadas && reportData.informe.tareasSeleccionadas.length > 0 && (
                    <section className="mb-8" style={{ breakInside: 'avoid' }}>
                        <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">TAREAS REALIZADAS</h2>
                        <ul className="text-sm list-none columns-1 md:columns-2 gap-8">
                            {tareasSeleccionadas.map((tarea, index) => (
                                <li key={index} className="flex items-start mb-2" style={{ breakInside: 'avoid' }}>
                                    <Check className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                                    <span>{tarea.label}
                                        {tarea.id === 'mecanizado_torneria' && (
                                            <ul className="list-disc list-inside ml-4 mt-1 text-xs text-gray-600">
                                                {subTareasMecanizadoSeleccionadas.map(st => <li key={st.id}>{st.label}</li>)}
                                                {otrosMecanizado && <li>Otros: {otrosMecanizado}</li>}
                                            </ul>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {reportData.informe?.repuestosSeleccionados && reportData.informe.repuestosSeleccionados.length > 0 && (
                    <section className="mb-8" style={{ breakInside: 'avoid' }}>
                        <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REPUESTOS UTILIZADOS</h2>
                        <ul className="text-sm list-none columns-1 md:columns-2 gap-8">
                            {reportData.informe.repuestosSeleccionados.map((repuesto, index) => (
                                <li key={index} className="flex items-start mb-2" style={{ breakInside: 'avoid' }}>
                                    <span className="text-primary mr-2 flex-shrink-0">•</span>
                                    <div>
                                        <span className="font-semibold text-gray-700">{repuesto.label}:</span>
                                        <span className="ml-1 text-gray-600">{repuesto.estado}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {reportData.complementosData && reportData.complementosData.length > 0 && (
                    <section className="mb-8" style={{ breakInside: 'avoid' }}>
                        <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">COMPLEMENTOS Y SUMINISTROS</h2>
                        <ul className="text-sm list-none columns-1 md:columns-2 gap-8">
                            {reportData.complementosData.map((comp, index) => (
                                <li key={index} className="flex items-start mb-2" style={{ breakInside: 'avoid' }}>
                                    <span className="text-primary mr-2 flex-shrink-0">•</span>
                                    <div>
                                        <span className="font-semibold text-gray-700">{comp.itemLabel}:</span>
                                        <span className="ml-1 text-gray-600">{Math.abs(comp.cantidad)} unidades</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {reportData.informe?.imagenesSeleccionadas && reportData.informe.imagenesSeleccionadas.length > 0 && (
                    <section className="mb-8" style={{ breakInside: 'avoid' }}>
                        <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REGISTRO FOTOGRÁFICO</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {reportData.informe.imagenesSeleccionadas.map((img, index) => (
                                <div key={index} className="relative aspect-[4/3] w-full" style={{ breakInside: 'avoid' }}>
                                    <Image src={img.croppedSrc || img.src} alt={`Registro ${index + 1}`} fill className="rounded-md object-cover border" data-ai-hint="equipment photo" />
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {reportData.informe?.imagenesEnsayos && Object.values(reportData.informe.imagenesEnsayos).flat().length > 0 && (
                    <section className="mb-8" style={{ breakInside: 'avoid' }}>
                        <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">ANEXO: INFORMES INSTRUMENTALES</h2>
                        {Object.entries(reportData.informe.imagenesEnsayos).map(([category, urls]) => (
                            urls.length > 0 && (
                                <div key={category} className="mb-4" style={{ breakInside: 'avoid' }}>
                                    <h3 className="font-semibold capitalize border-b mb-2">{category.replace('_', ' ')}</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {urls.map((url, index) => (
                                            <div key={index} className="relative aspect-video w-full" style={{ breakInside: 'avoid' }}>
                                                <Image src={url} alt={`Anexo ${category} ${index + 1}`} fill className="rounded-md object-cover border" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        ))}
                    </section>
                )}

                <footer className="text-center text-xs text-gray-500 mt-auto pt-8 print:block" style={{ pageBreakBefore: 'auto' }}>
                    <Separator className="mb-4 bg-gray-300" />
                    <p className="font-bold">Alburquerque S.R.L.</p>
                    <p>Lamadrid 3570, San Miguel de Tucumán</p>
                    <p>Tel: 0381-5735930 - Email: administracion@alburquerquesrl.com.ar</p>
                    <p className="mt-4 text-gray-400">Generado digitalmente. Escanee el código QR de su tarjeta para ver la versión más reciente.</p>
                </footer>
            </div>
        </div>
    );
}
