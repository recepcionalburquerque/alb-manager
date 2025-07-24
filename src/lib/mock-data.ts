
// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';
import type { CompletedTask } from '@/app/dashboard/tasks/page';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrador' | 'Operario' | 'Coordinador';
  password?: string;
  ratePerHour?: number;
}

const operatorNames = [
    'PAEZ ALBERTO', 'PAEZ GABRIEL', 'OSCARI LUIS', 'PEDERNERA WALTER', 'SANCHEZ GONZALO',
    'CORONEL DANIEL', 'NUÑEZ VICTOR', 'FIGUEROA EMMANUEL', 'LEGUIZAMON GONZALO', 'GRAMAJO MATIAS',
    'PEDERNERA MATIAS', 'ARROYO JONATHAN', 'PEDERNERA FERMIN', 'RODRIGUEZ LEANDRO', 'MIANA GABRIEL'
];

const initialUsers: User[] = [
    { id: 'admin01', name: 'Admin Principal', email: 'admin@alburquerque.com', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'admin02', name: 'Admin Secundario', email: 'albur1987@gmail.com', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'admin03', name: 'Roberto Alburquerque', email: 'roberto.o@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'admin04', name: 'Analia Alburquerque', email: 'analia@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'admin05', name: 'Fernando Alburquerque', email: 'fernando@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'admin06', name: 'Bruno Acevedo', email: 'administracion@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0 },
    { id: 'coord01', name: 'Coordinador Taller', email: 'coordinador@taller.com', role: 'Coordinador', password: '123456', ratePerHour: 0 },
    ...operatorNames.map((name, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@taller.com`,
        role: 'Operario' as const,
        password: '123456',
        ratePerHour: 0,
    })),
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
    tasks: ['desarmado_prespuesto', 'bobinado', 'armado_ensayos', 'pintura'],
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
