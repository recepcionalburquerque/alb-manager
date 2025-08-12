// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';
import type { CompletedTask } from '@/app/dashboard/tasks/page';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrador' | 'Operario' | 'Coordinador' | 'Comprador';
  password?: string;
  ratePerHour?: number;
  avatarUrl?: string;
}

const operatorNames = [
    { name: 'PAEZ ALBERTO', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP' },
    { name: 'PAEZ GABRIEL', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP' },
    { name: 'OSCARI LUIS', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LO' },
    { name: 'PEDERNERA WALTER', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=WP' },
    { name: 'SANCHEZ GONZALO', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GS' },
    { name: 'CORONEL DANIEL', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=DC' },
    { name: 'NUÑEZ VICTOR', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=VN' },
    { name: 'FIGUEROA EMMANUEL', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=EF' },
    { name: 'LEGUIZAMON GONZALO', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GL' },
    { name: 'GRAMAJO MATIAS', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MG' },
    { name: 'PEDERNERA MATIAS', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MP' },
    { name: 'ARROYO JONATHAN', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=JA' },
    { name: 'PEDERNERA FERMIN', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=FP' },
    { name: 'RODRIGUEZ LEANDRO', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LR' },
    { name: 'MIANA GABRIEL', avatar: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GM' }
];

const initialUsers: User[] = [
    { id: 'admin01', name: 'Admin Principal', email: 'albur1987@gmail.com', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=AP' },
    { id: 'admin03', name: 'Roberto Alburquerque', email: 'roberto.o@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=RA' },
    { id: 'admin04', name: 'Analia Alburquerque', email: 'analia@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/E67E22/FFFFFF.png?text=AA' },
    { id: 'admin05', name: 'Fernando Alburquerque', email: 'fernando@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=FA' },
    { id: 'admin06', name: 'Bruno Acevedo', email: 'administracion@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=BA' },
    { id: 'coord01', name: 'Gabriel Miana', email: 'coordinador@taller.com', role: 'Coordinador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/95A5A6/FFFFFF.png?text=GM' },
    { id: 'coord02', name: 'Rafael Nuñez', email: 'recepcion@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=RN' },
    { id: 'coord03', name: 'Test Coordinador', email: 'test.coordinador@taller.com', role: 'Coordinador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=TC' },
    { id: 'buyer01', name: 'Usuario Compras', email: 'compras@alburquerquesrl.com.ar', role: 'Comprador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/16A085/FFFFFF.png?text=UC' },
    { id: 'buyer02', name: 'Test Comprador', email: 'test.comprador@taller.com', role: 'Comprador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/1ABC9C/FFFFFF.png?text=TC' },
    {
        id: 'user01',
        name: 'PAEZ ALBERTO',
        email: 'paez.alberto@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP'
    },
    {
        id: 'user02',
        name: 'PAEZ GABRIEL',
        email: 'paez.gabriel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP'
    },
    {
        id: 'user03',
        name: 'OSCARI LUIS',
        email: 'oscari.luis@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LO'
    },
    {
        id: 'user04',
        name: 'PEDERNERA WALTER',
        email: 'pedernera.walter@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=WP'
    },
    {
        id: 'user05',
        name: 'SANCHEZ GONZALO',
        email: 'sanchez.gonzalo@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GS'
    },
    {
        id: 'user06',
        name: 'CORONEL DANIEL',
        email: 'coronel.daniel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=DC'
    },
    {
        id: 'user07',
        name: 'NUÑEZ VICTOR',
        email: 'nunez.victor@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=VN'
    },
    {
        id: 'user08',
        name: 'FIGUEROA EMMANUEL',
        email: 'figueroa.emmanuel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=EF'
    },
    {
        id: 'user09',
        name: 'LEGUIZAMON GONZALO',
        email: 'leguizamon.gonzalo@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GL'
    },
    {
        id: 'user10',
        name: 'GRAMAJO MATIAS',
        email: 'gramajo.matias@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MG'
    },
    {
        id: 'user11',
        name: 'PEDERNERA MATIAS',
        email: 'pedernera.matias@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MP'
    },
    {
        id: 'user12',
        name: 'ARROYO JONATHAN',
        email: 'arroyo.jonathan@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=JA'
    },
    {
        id: 'user13',
        name: 'PEDERNERA FERMIN',
        email: 'pedernera.fermin@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=FP'
    },
    {
        id: 'user14',
        name: 'RODRIGUEZ LEANDRO',
        email: 'rodriguez.leandro@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LR'
    },
    {
        id: 'user15',
        name: 'MIANA GABRIEL',
        email: 'miana.gabriel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GM'
    },
    { 
        id: 'user16', 
        name: 'Test Operario', 
        email: 'test.operario@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=TO' 
    },
    { 
        id: 'user17', 
        name: 'Test Operario 2', 
        email: 'test.operario2@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=T2' 
    },
    { 
        id: 'user18', 
        name: 'Test Operario 3', 
        email: 'test.operario3@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=T3' 
    },
    { 
        id: 'user19', 
        name: 'Test Operario 4', 
        email: 'test.operario4@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=T4' 
    },
    { 
        id: 'user20', 
        name: 'Test Operario 5', 
        email: 'test.operario5@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=T5' 
    },
    { 
        id: 'user21', 
        name: 'Test Operario 6', 
        email: 'test.operario6@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=T6' 
    }
];

// We wrap the users array in an object to simulate a mutable "database"
// that can be updated from different parts of the application.
export const userDatabase = {
  users: initialUsers,
};

// Sample OTs that can be used across different pages (Coordinator's view, Operator's search)
export const initialOts: OT[] = [
  {
    id: 'OT-24001',
    cliente: 'Acindar',
    marca: 'WEG',
    type: 'Motor',
    power: '75 HP',
    rpm: '1500',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Alto',
    tasks: ['desarmado_presupuesto', 'bobinado', 'armado_ensayos', 'pintura'],
    fallaAparente: 'Bajo rendimiento y sobrecalentamiento.',
    observaciones: 'El equipo presenta vibraciones excesivas.'
  },
  {
    id: 'OT-24002',
    cliente: 'Loma Negra',
    marca: 'Siemens',
    type: 'Reductor',
    power: '50 HP',
    rpm: '750',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'mecanizado_torneria', 'limpieza_partes', 'armado_ensayos'],
    mecanizadoSubTasks: ['rellenar_eje_rod_lm', 'encamisar_alojamiento_sello_tapa'],
    fallaAparente: 'Ruido metálico y pérdida de aceite.',
    observaciones: 'Inspeccionar estado de los engranajes.'
  },
  {
    id: 'OT-24003',
    cliente: 'Arcor',
    marca: 'Grundfos',
    type: 'Bomba',
    power: '20 HP',
    rpm: '3000',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Urgente',
    tasks: ['desarmado_presupuesto', 'mecanizado_torneria', 'balanceos_dinamicos', 'armado_ensayos'],
    mecanizadoSubTasks: ['reparar_eje_reten_lom', 'encamisar_pta_eje_inox_ajuste_sello', 'otros'],
    mecanizadoOtros: 'Ajuste de sello mecánico especial',
    fallaAparente: 'Fuga por el sello mecánico.',
    observaciones: 'El cliente solicita cambio de rodamientos preventivo.'
  },
  {
    id: 'OT-24004',
    cliente: 'Siderar',
    marca: 'ABB',
    type: 'Motor',
    power: '100 HP',
    rpm: '1500',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Alto',
    tasks: ['desarmado_presupuesto', 'cortado_aislado', 'bobinado', 'barnizado', 'armado_ensayos', 'pintura'],
    fallaAparente: 'Motor quemado, no arranca.',
    observaciones: 'Revisar estado del eje.'
  },
  {
    id: 'OT-24005',
    cliente: 'Techint',
    marca: 'Voges',
    type: 'Motor',
    power: '10 HP',
    rpm: '1000',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'bobinado', 'armado_ensayos'],
    fallaAparente: 'Falla a tierra.',
    observaciones: 'Cliente reporta que el disyuntor salta al intentar arrancar.'
  },
  {
    id: 'OT-24006',
    cliente: 'YPF',
    marca: 'KSB',
    type: 'Bomba',
    power: '40 HP',
    rpm: '3000',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'mecanizado_torneria', 'armado_ensayos', 'inspeccion_ensayos_informes'],
    mecanizadoSubTasks: ['reparar_eje_ajuste_polea'],
    fallaAparente: 'No levanta presión.',
    observaciones: 'Impulsor con posible desgaste.'
  },
  {
    id: 'OT-24007',
    cliente: 'Minera Alumbrera',
    marca: 'SEW Eurodrive',
    type: 'Reductor',
    power: '30 HP',
    rpm: '1500',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'limpieza_partes', 'mecanizado_torneria', 'armado_ensayos'],
    mecanizadoSubTasks: ['soldar_pata', 'reparar_eje_ajuste_eje_ventilador'],
    fallaAparente: 'Vibraciones y ruido anormal.',
    observaciones: ''
  },
  {
    id: 'OT-24008',
    cliente: 'Ledesma',
    marca: 'WEG',
    type: 'Motor',
    power: '5.5 HP',
    rpm: '1500',
    tension: '220V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'bobinado', 'armado_ensayos', 'pintura'],
    fallaAparente: 'Bajo aislamiento.',
    observaciones: 'El motor trabaja en un ambiente muy húmedo.'
  },
  {
    id: 'OT-24009',
    cliente: 'Holcim',
    marca: 'Siemens',
    type: 'Motor',
    power: '125 HP',
    rpm: '1000',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Normal',
    tasks: ['desarmado_presupuesto', 'cortado_aislado', 'bobinado', 'barnizado', 'armado_ensayos', 'pintura', 'inspeccion_ensayos_informes'],
    fallaAparente: 'Mantenimiento general programado.',
    observaciones: 'Realizar megado y verificar estado de rodamientos.'
  },
  {
    id: 'OT-24010',
    cliente: 'Cervecería Quilmes',
    marca: 'Ebara',
    type: 'Bomba',
    power: '15 HP',
    rpm: '3000',
    tension: '380V',
    status: 'Ingresado',
    prioridad: 'Alto',
    tasks: ['desarmado_presupuesto', 'mecanizado_torneria', 'armado_ensayos'],
    mecanizadoSubTasks: ['rellenar_rect_pta_eje_inox_ajuste_turbina'],
    fallaAparente: 'Pérdida de caudal.',
    observaciones: 'El cliente sospecha de desgaste en el impulsor y los anillos.'
  }
];

// Start with an empty list of completed tasks
export const initialCompletedTasks: CompletedTask[] = [];
