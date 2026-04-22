// src/app/dashboard/admin/crm/pdf-template/[id]/page.tsx
'use client';
// ESTA PÁGINA ES UNA SIMULACIÓN VISUAL DE LA PLANTILLA DEL PDF

import { Logo } from '@/components/logo';
import { Separator } from '@/components/ui/separator';
import { Check } from 'lucide-react';
import Image from 'next/image';

// Mockup de datos para el informe
const reportData = {
    otId: '25-0123',
    cliente: 'ACINDAR',
    equipo: 'Motor Eléctrico WEG 75 HP 1500 RPM',
    fechaIngreso: '15/05/2024',
    fechaFinalizacion: '28/05/2024',
    descripcionTrabajo: `El equipo ingresa con fallas por bajo aislamiento y vibraciones excesivas en el lado acople. Se procede al desarme completo, donde se detecta contaminación en el bobinado y desgaste en el alojamiento del rodamiento del lado acople. 
  
Se realiza el bobinado completo a nuevo con alambre de cobre clase H y aislación clase F. Se mecaniza y encamiza el alojamiento del rodamiento afectado, llevándolo a sus medidas estándar. Se realiza el cambio de ambos rodamientos, se arma y se somete a ensayos finales con resultados satisfactorios.`,

    ensayos: {
        aislacionMasa: { valU: '>10GΩ', valV: '>10GΩ', valW: '>10GΩ' },
        aislacionMasa60: { valU: '>10GΩ', valV: '>10GΩ', valW: '>10GΩ' },
        resistenciaOhmica: { valU: '1.2Ω', valV: '1.2Ω', valW: '1.2Ω' },
        aislacionEntreFases: { valUV: '>10GΩ', valUW: '>10GΩ', valVW: '>10GΩ' },
        aislacionEntreFases60: { valUV: '>10GΩ', valUW: '>10GΩ', valVW: '>10GΩ' },
        proteccionTermica: 'OK',
    },

    ensayosVacio: {
        tensionFase: { valU: '220V', valV: '221V', valW: '220V' },
        corrienteFase: { valU: '5.1A', valV: '5.2A', valW: '5.1A' },
    },

    tareas: [
        'Desarmado y presupuesto',
        'Bobinado completo a nuevo',
        'Mecanizado y Tornería: Encamizado de alojamiento de rodamiento LM.',
        'Armado y ensayos finales',
        'Pintura'
    ],

    repuestos: [
        { label: 'Rodamiento LM', value: 'Cambio (SKF 6314 C3)' },
        { label: 'Rodamiento LOM', value: 'Cambio (SKF 6312 C3)' },
        { label: 'Retén LM', value: 'OK' },
        { label: 'Ventilador', value: 'OK' },
        { label: 'Bornera', value: 'OK' },
        { label: 'Sello', value: 'Cambio (Sello Mecánico 1.5")' },
    ],

    imagenes: Array.from({ length: 10 }, (_, i) => `https://picsum.photos/seed/report${i + 1}/400/400`),
};


export default function PdfTemplatePage({ params }: { params: { id: string } }) {
    // En una implementación real, usaríamos el `params.id` para fetchear los datos de la OT.
    // Por ahora, usamos los datos de mockup.

    return (
        <div className="bg-white text-black min-h-screen w-full flex justify-center p-4 sm:p-8">
            {/* Contenedor A4 */}
            <div className="w-[210mm] min-h-[297mm] shadow-lg p-12 border bg-white text-gray-900">

                {/* Cabecera */}
                <header className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-4">
                        <Logo className="h-24 w-24 text-accent" />
                        <div>
                            <h1 className="font-headline text-3xl font-bold text-primary">INFORME TÉCNICO</h1>
                            <p className="text-gray-600">Alburquerque S.R.L.</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p><span className="font-bold">OT N°:</span> {reportData.otId}</p>
                        <p><span className="font-bold">Fecha:</span> {reportData.fechaFinalizacion}</p>
                    </div>
                </header>

                <Separator className="my-8 bg-gray-300" />

                {/* Información del Cliente y Equipo */}
                <section className="mb-8">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DATOS DEL EQUIPO</h2>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                        <p><span className="font-semibold text-gray-700">Cliente:</span> {reportData.cliente}</p>
                        <p><span className="font-semibold text-gray-700">Equipo:</span> {reportData.equipo}</p>
                        <p><span className="font-semibold text-gray-700">Fecha de Ingreso:</span> {reportData.fechaIngreso}</p>
                        <p><span className="font-semibold text-gray-700">Fecha de Finalización:</span> {reportData.fechaFinalizacion}</p>
                    </div>
                </section>

                {/* Descripción del Trabajo */}
                <section className="mb-8">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">DESCRIPCIÓN DEL TRABAJO</h2>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{reportData.descripcionTrabajo}</p>
                </section>

                {/* Ensayos Eléctricos y Mediciones */}
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">ENSAYOS ELÉCTRICOS Y MEDICIONES</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border p-2 text-left font-semibold">Aislación a Masa</th>
                                    <th className="border p-2 text-center font-semibold">U</th>
                                    <th className="border p-2 text-center font-semibold">V</th>
                                    <th className="border p-2 text-center font-semibold">W</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="border p-2 font-medium">Aislación:</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa.valU}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa.valV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa.valW}</td>
                                </tr>
                                <tr>
                                    <td className="border p-2 font-medium">Aislación 60 seg:</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa60.valU}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa60.valV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionMasa60.valW}</td>
                                </tr>
                                <tr>
                                    <td className="border p-2 font-medium">Resistencia Óhmica:</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.resistenciaOhmica.valU}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.resistenciaOhmica.valV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.resistenciaOhmica.valW}</td>
                                </tr>
                            </tbody>
                        </table>
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border p-2 text-left font-semibold">Aislación entre Fases</th>
                                    <th className="border p-2 text-center font-semibold">U-V</th>
                                    <th className="border p-2 text-center font-semibold">U-W</th>
                                    <th className="border p-2 text-center font-semibold">V-W</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="border p-2 font-medium">Aislación:</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases.valUV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases.valUW}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases.valVW}</td>
                                </tr>
                                <tr>
                                    <td className="border p-2 font-medium">Aislación 60 seg:</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases60.valUV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases60.valUW}</td>
                                    <td className="border p-2 text-center">{reportData.ensayos.aislacionEntreFases60.valVW}</td>
                                </tr>
                                <tr>
                                    <td className="border p-2 font-medium">Protección térmica:</td>
                                    <td colSpan={3} className="border p-2 text-center">{reportData.ensayos.proteccionTermica}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    {/* NEW TABLE */}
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
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.tensionFase.valU}</td>
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.tensionFase.valV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.tensionFase.valW}</td>
                                </tr>
                                <tr>
                                    <td className="border p-2 font-medium">Corriente de fase (Amperes)</td>
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.corrienteFase.valU}</td>
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.corrienteFase.valV}</td>
                                    <td className="border p-2 text-center">{reportData.ensayosVacio.corrienteFase.valW}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Tareas y Repuestos en Bloques Separados */}
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">TAREAS REALIZADAS</h2>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                        {reportData.tareas.map((tarea, index) => (
                            <li key={index} className="flex items-start text-sm list-none">
                                <Check className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                                <span>{tarea}</span>
                            </li>
                        ))}
                    </div>
                </section>

                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REPUESTOS UTILIZADOS</h2>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                        {reportData.repuestos.map((repuesto, index) => (
                            <li key={index} className="flex items-start text-sm list-none">
                                <span className="font-semibold text-gray-700 w-32">{repuesto.label}:</span>
                                <span>{repuesto.value}</span>
                            </li>
                        ))}
                    </div>
                </section>


                {/* Galería de Imágenes */}
                <section className="mb-8 break-inside-avoid">
                    <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-accent pb-2 text-primary">REGISTRO FOTOGRÁFICO</h2>
                    <div className="grid grid-cols-3 gap-4">
                        {reportData.imagenes.map((src, index) => (
                            <div key={index} className="aspect-w-4 aspect-h-3">
                                <Image src={src} alt={`Registro ${index + 1}`} width={300} height={225} className="rounded-md object-cover border" data-ai-hint="equipment photo" />
                            </div>
                        ))}
                    </div>
                </section>

                {/* Pie de Página Fijo (simulado) */}
                <footer className="text-center text-xs text-gray-500 mt-auto pt-8">
                    <Separator className="mb-4 bg-gray-300" />
                    <p>Alburquerque S.R.L. - Lamadrid 3570, San Miguel de Tucumán</p>
                    <p>Tel: 381-5735930 - Email: administracion@alburquerquesrl.com.ar</p>
                </footer>

            </div>
        </div>
    );
}
