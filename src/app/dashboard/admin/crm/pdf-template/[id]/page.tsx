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
    aislacionMasa: {
      label: 'Aislación a Masa',
      inicial: '1 MΩ',
      final: '>10 GΩ',
      unidad: 'Ω'
    },
    resistenciaOhmica: {
        label: 'Resistencia Óhmica',
        uv: '1.2 Ω',
        vw: '1.2 Ω',
        wu: '1.2 Ω',
    },
    vibraciones: {
        label: 'Control de Vibraciones',
        lm: '1.5 mm/s (OK)',
        lom: '1.8 mm/s (OK)'
    },
    ensayoVacio: {
        label: 'Ensayo en Vacío',
        tension: '380 V',
        corriente: '25 A (U) / 24.9 A (V) / 25.1 A (W)',
    }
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
  ],

  imagenes: Array.from({ length: 6 }, (_, i) => `https://picsum.photos/seed/report${i + 1}/600/400`),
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
                <Logo className="h-24 w-24 text-black" />
                <div>
                    <h1 className="font-headline text-3xl font-bold">INFORME TÉCNICO</h1>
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
            <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">DATOS DEL EQUIPO</h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                <p><span className="font-semibold text-gray-700">Cliente:</span> {reportData.cliente}</p>
                <p><span className="font-semibold text-gray-700">Equipo:</span> {reportData.equipo}</p>
                <p><span className="font-semibold text-gray-700">Fecha de Ingreso:</span> {reportData.fechaIngreso}</p>
                <p><span className="font-semibold text-gray-700">Fecha de Finalización:</span> {reportData.fechaFinalizacion}</p>
            </div>
        </section>

        {/* Descripción del Trabajo */}
        <section className="mb-8">
            <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">DESCRIPCIÓN DEL TRABAJO</h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{reportData.descripcionTrabajo}</p>
        </section>

        {/* Ensayos Eléctricos y Mediciones */}
        <section className="mb-8 break-inside-avoid">
            <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">ENSAYOS ELÉCTRICOS Y MEDICIONES</h2>
            <table className="w-full text-sm border-collapse">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border p-2 text-left font-semibold">Ensayo</th>
                        <th className="border p-2 text-left font-semibold">Valores Registrados</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td className="border p-2 font-medium">{reportData.ensayos.aislacionMasa.label}</td>
                        <td className="border p-2">Inicial: {reportData.ensayos.aislacionMasa.inicial} / Final: {reportData.ensayos.aislacionMasa.final}</td>
                    </tr>
                    <tr>
                        <td className="border p-2 font-medium">{reportData.ensayos.resistenciaOhmica.label}</td>
                        <td className="border p-2">U-V: {reportData.ensayos.resistenciaOhmica.uv}, V-W: {reportData.ensayos.resistenciaOhmica.vw}, W-U: {reportData.ensayos.resistenciaOhmica.wu}</td>
                    </tr>
                     <tr>
                        <td className="border p-2 font-medium">{reportData.ensayos.ensayoVacio.label}</td>
                        <td className="border p-2">Tensión: {reportData.ensayos.ensayoVacio.tension} / Corriente: {reportData.ensayos.ensayoVacio.corriente}</td>
                    </tr>
                    <tr>
                        <td className="border p-2 font-medium">{reportData.ensayos.vibraciones.label}</td>
                        <td className="border p-2">Lado Acople: {reportData.ensayos.vibraciones.lm} / Lado Opuesto: {reportData.ensayos.vibraciones.lom}</td>
                    </tr>
                </tbody>
            </table>
        </section>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 break-inside-avoid">
          {/* Tareas Realizadas */}
          <section className="mb-8">
              <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">TAREAS REALIZADAS</h2>
              <ul className="space-y-2">
                  {reportData.tareas.map((tarea, index) => (
                      <li key={index} className="flex items-start text-sm">
                          <Check className="h-4 w-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
                          <span>{tarea}</span>
                      </li>
                  ))}
              </ul>
          </section>

          {/* Repuestos Utilizados */}
          <section className="mb-8">
              <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">REPUESTOS UTILIZADOS</h2>
              <ul className="space-y-2">
                  {reportData.repuestos.map((repuesto, index) => (
                      <li key={index} className="flex items-start text-sm">
                          <span className="font-semibold text-gray-700 w-32">{repuesto.label}:</span>
                          <span>{repuesto.value}</span>
                      </li>
                  ))}
              </ul>
          </section>
        </div>


        {/* Galería de Imágenes */}
        <section className="mb-8 break-inside-avoid">
            <h2 className="text-xl font-headline font-bold mb-4 border-b-2 border-gray-300 pb-2">REGISTRO FOTOGRÁFICO</h2>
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
            <Separator className="mb-4 bg-gray-300"/>
            <p>Alburquerque S.R.L. - Av. de Circunvalación y Lavalle, San Miguel de Tucumán</p>
            <p>Tel: (0381) 427-6831 - Email: info@alburquerquesrl.com.ar</p>
        </footer>

      </div>
    </div>
  );
}
