// src/app/dashboard/reports/technical-reports/template/[id]/page.tsx
'use client';

import { useEffect, useState, useRef } from 'react';
import { Logo } from '@/components/logo';
import { Separator } from '@/components/ui/separator';
import { Check, Loader2, Download } from 'lucide-react';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { getOtForReport } from '@/lib/firestore';
import type { OtForReport, EnsayoData, RepuestoInforme, ImagenInforme } from '@/lib/types';
import { availableTasks, mecanizadoSubTasks } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Helper to safely access nested properties
const get = (obj: any, path: string, defaultValue: any = '') => {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj) || defaultValue;
};

export default function ReportTemplatePage({ params }: { params: { id: string } }) {
  const [reportData, setReportData] = useState<OtForReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (params.id) {
      getOtForReport(params.id)
        .then(data => {
          if (data) {
            setReportData(data);
          }
          setIsLoading(false);
        })
        .catch(err => {
          console.error(err);
          setIsLoading(false);
        });
    }
  }, [params.id]);

  const handleDownload = () => {
    if (!reportRef.current || !reportData) return;
    setIsGenerating(true);

    const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
    });
    
    setTimeout(() => {
      doc.html(reportRef.current!, {
          callback: function (doc) {
              doc.save(`Informe-OT-${reportData.id}.pdf`);
              setIsGenerating(false);
          },
          margin: [15, 15, 15, 15],
          autoPaging: 'text',
          width: 180,
          windowWidth: reportRef.current!.scrollWidth
      });
    }, 1500); // Increased timeout to ensure all assets are loaded
  };

  if (!isClient) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg text-muted-foreground">Cargando previsualización...</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg text-muted-foreground">Cargando datos del informe...</p>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white text-destructive">
        <p>Error: No se pudieron cargar los datos del informe para la OT {params.id}.</p>
      </div>
    );
  }

  const ensayos = reportData.informe?.ensayos || {} as EnsayoData;
  const tareasSeleccionadas = availableTasks.filter(t => reportData.informe?.tareasSeleccionadas?.includes(t.id));
  const subTareasMecanizadoSeleccionadas = mecanizadoSubTasks.filter(st => reportData.informe?.subTareasMecanizadoSeleccionadas?.includes(st.id));
  const otrosMecanizado = reportData.informe?.subTareasMecanizadoSeleccionadas?.includes('otros') ? reportData.mecanizadoOtros : null;

  return (
    <div className="bg-gray-100 min-h-screen py-8">
        <div 
            className="fixed bottom-6 right-6 z-50"
        >
            <Button onClick={handleDownload} disabled={isGenerating} size="lg">
                {isGenerating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Download className="mr-2 h-4 w-4" />
                )}
                {isGenerating ? 'Generando...' : 'Descargar PDF'}
            </Button>
        </div>
        <div ref={reportRef} className="bg-white text-black w-[210mm] min-h-[297mm] mx-auto shadow-lg p-12 text-gray-900">
        
            <header className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                    <Logo className="h-24 w-24 text-accent" />
                    <div>
                        <h1 className="font-headline text-3xl font-bold text-primary">INFORME TÉCNICO</h1>
                        <p className="text-gray-600">Alburquerque S.R.L.</p>
                    </div>
                </div>
                <div className="text-right">
                    <p><span className="font-bold">OT N°:</span> {reportData.id}</p>
                    <p><span className="font-bold">Fecha:</span> {reportData.informe?.ensayos?.vacio ? new Date().toLocaleDateString('es-AR') : 'N/A'}</p>
                </div>
            </header>

            <Separator className="my-8 bg-gray-300" />
            
            <section className="mb-8">
                <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DATOS DEL EQUIPO</h2>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                    <p><span className="font-semibold text-gray-700">Cliente:</span> {reportData.cliente}</p>
                    <p><span className="font-semibold text-gray-700">Equipo:</span> {reportData.type} {reportData.marca}</p>
                    <p><span className="font-semibold text-gray-700">Potencia/RPM:</span> {reportData.power} / {reportData.rpm}</p>
                    <p><span className="font-semibold text-gray-700">Fecha de Ingreso:</span> {reportData.id.split('-')[1] ? `20${reportData.id.split('-')[0]}` : 'N/A'}</p>
                </div>
            </section>

            <section className="mb-8">
                <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DESCRIPCIÓN DEL TRABAJO</h2>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{reportData.informe?.descripcionTrabajo || 'No se proporcionó descripción.'}</p>
            </section>

            <section className="mb-8 break-inside-avoid">
                <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">ENSAYOS ELÉCTRICOS Y MEDICIONES</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border p-2 text-left font-semibold">Aislación a Masa ({get(ensayos, 'aislacion.unidad', 'GΩ')})</th>
                                <th className="border p-2 text-center font-semibold">U</th>
                                <th className="border p-2 text-center font-semibold">V</th>
                                <th className="border p-2 text-center font-semibold">W</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border p-2 font-medium">Aislación:</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion.u')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion.v')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion.w')}</td>
                            </tr>
                            <tr>
                                <td className="border p-2 font-medium">Aislación 60 seg:</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion60.u')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion60.v')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'aislacion60.w')}</td>
                            </tr>
                            <tr>
                                <td className="border p-2 font-medium">Resistencia Óhmica ({get(ensayos, 'resistencia.unidad', 'Ω')}):</td>
                                <td className="border p-2 text-center">{get(ensayos, 'resistencia.uv')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'resistencia.vw')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'resistencia.wu')}</td>
                            </tr>
                        </tbody>
                    </table>
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border p-2 text-left font-semibold">Aislación entre Fases ({get(ensayos, 'entreFases.unidad', 'GΩ')})</th>
                                <th className="border p-2 text-center font-semibold">U-V</th>
                                <th className="border p-2 text-center font-semibold">U-W</th>
                                <th className="border p-2 text-center font-semibold">V-W</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border p-2 font-medium">Aislación:</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases.uv')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases.uw')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases.vw')}</td>
                            </tr>
                            <tr>
                                <td className="border p-2 font-medium">Aislación 60 seg:</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases60.uv')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases60.uw')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'entreFases60.vw')}</td>
                            </tr>
                            <tr>
                                <td className="border p-2 font-medium">Protección térmica:</td>
                                <td colSpan={3} className="border p-2 text-center">{get(ensayos, 'termica')}</td>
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
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.tension.u')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.tension.v')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.tension.w')}</td>
                            </tr>
                            <tr>
                                <td className="border p-2 font-medium">Corriente de fase (Amperes)</td>
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.corriente.u')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.corriente.v')}</td>
                                <td className="border p-2 text-center">{get(ensayos, 'vacio.corriente.w')}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
            
            {reportData.informe?.tareasSeleccionadas && reportData.informe.tareasSeleccionadas.length > 0 && (
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">TAREAS REALIZADAS</h2>
                    <ul className="grid grid-cols-2 gap-x-8 gap-y-1">
                        {tareasSeleccionadas.map((tarea, index) => (
                            <li key={index} className="flex items-start text-sm list-none">
                                <Check className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                                <span>{tarea.label}
                                    {tarea.id === 'mecanizado_torneria' && (
                                        <ul className="list-disc list-inside ml-4 text-xs">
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
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REPUESTOS UTILIZADOS</h2>
                    <ul className="grid grid-cols-2 gap-x-8 gap-y-1">
                        {reportData.informe.repuestosSeleccionados.map((repuesto, index) => (
                            <li key={index} className="flex items-start text-sm list-none">
                                <span className="font-semibold text-gray-700 w-32">{repuesto.label}:</span>
                                <span>{repuesto.estado}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {reportData.informe?.imagenesSeleccionadas && reportData.informe.imagenesSeleccionadas.length > 0 && (
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REGISTRO FOTOGRÁFICO</h2>
                    <div className="grid grid-cols-3 gap-4">
                        {reportData.informe.imagenesSeleccionadas.map((img, index) => (
                            <div key={index} className="aspect-w-4 aspect-h-3">
                                <Image src={img.src} alt={`Registro ${index + 1}`} width={300} height={225} className="rounded-md object-cover border" data-ai-hint="equipment photo" />
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {reportData.informe?.imagenesEnsayos && Object.values(reportData.informe.imagenesEnsayos).flat().length > 0 && (
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">ANEXO: INFORMES INSTRUMENTALES</h2>
                    {Object.entries(reportData.informe.imagenesEnsayos).map(([category, urls]) => (
                        urls.length > 0 && (
                        <div key={category} className="mb-4">
                            <h3 className="font-semibold capitalize border-b mb-2">{category.replace('_', ' ')}</h3>
                            <div className="grid grid-cols-2 gap-4">
                                {urls.map((url, index) => (
                                    <div key={index} className="aspect-w-16 aspect-h-9">
                                        <Image src={url} alt={`Anexo ${category} ${index + 1}`} width={400} height={225} className="rounded-md object-cover border" />
                                    </div>
                                ))}
                            </div>
                        </div>
                        )
                    ))}
                </section>
            )}
            
            <footer className="text-center text-xs text-gray-500 mt-auto pt-8">
                <Separator className="mb-4 bg-gray-300"/>
                <p>Alburquerque S.R.L. - Av. de Circunvalación y Lavalle, San Miguel de Tucumán</p>
                <p>Tel: (0381) 427-6831 - Email: info@alburquerquesrl.com.ar</p>
            </footer>
        </div>
    </div>
  );
}
