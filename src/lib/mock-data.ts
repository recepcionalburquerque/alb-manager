
// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrador' | 'Operario' | 'Coordinador';
  password?: string;
}

const operatorNames = [
    'PAEZ ALBERTO', 'PAEZ GABRIEL', 'OSCARI LUIS', 'PEDERNERA WALTER', 'SANCHEZ GONZALO',
    'CORONEL DANIEL', 'NUÑEZ VICTOR', 'FIGUEROA EMMANUEL', 'LEGUIZAMON GONZALO', 'GRAMAJO MATIAS',
    'PEDERNERA MATIAS', 'ARROYO JONATHAN', 'PEDERNERA FERMIN', 'RODRIGUEZ LEANDRO', 'MIANA GABRIEL'
];

export const initialUsers: User[] = [
    { id: 'admin01', name: 'Admin Principal', email: 'admin@alburquerque.com', role: 'Administrador', password: '123456' },
    { id: 'coord01', name: 'Coordinador Taller', email: 'coordinador@taller.com', role: 'Coordinador', password: '123456' },
    ...operatorNames.map((name, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@taller.com`,
        role: 'Operario' as const,
        password: '123456'
    })),
];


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
];
