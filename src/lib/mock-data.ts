// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';

// Sample OTs that can be used across different pages (Coordinator's view, Operator's search)
export const initialOts: OT[] = [
  { 
    id: 'OT-00001', 
    cliente: 'Metalúrgica Acindar', 
    marca: 'WEG', 
    type: 'Motor', 
    power: '10 HP', 
    rpm: '1500', 
    tension: '380V', 
    status: 'Ingresado', 
    fallaAparente: 'No arranca, hace ruido', 
    observaciones: 'Carcasa oxidada',
    tasks: ['desarmado_presupuesto', 'bobinado', 'pintura']
  },
  { 
    id: 'OT-00002', 
    cliente: 'Frigorífico Paladini', 
    marca: 'Grundfos', 
    type: 'Bomba', 
    power: '5.5 HP', 
    rpm: '3000', 
    tension: '220V', 
    status: 'En Proceso', 
    fallaAparente: 'Pierde agua por el sello', 
    observaciones: 'Requiere cambio de rodamientos',
    tasks: ['desarmado_presupuesto', 'mecanizado_torneria', 'armado_ensayos']
  },
  { 
    id: 'OT-00003', 
    cliente: 'Aceitera General Deheza', 
    marca: 'Siemens', 
    type: 'Motor', 
    power: '25 HP', 
    rpm: '1500', 
    tension: '380V', 
    status: 'Ingresado', 
    fallaAparente: 'Vibración excesiva', 
    observaciones: '',
    tasks: ['desarmado_presupuesto', 'balanceos_dinamicos', 'armado_ensayos']
  },
  { 
    id: 'OT-00004', 
    cliente: 'Molinos Río de la Plata', 
    marca: 'Cestari', 
    type: 'Reductor', 
    power: '7.5 HP', 
    rpm: '750', 
    tension: '380V', 
    status: 'Finalizado', 
    fallaAparente: 'Fuga de aceite', 
    observaciones: 'Se cambió retén',
    tasks: ['desarmado_presupuesto', 'limpieza_partes', 'mecanizado_torneria', 'armado_ensayos']
  },
];
