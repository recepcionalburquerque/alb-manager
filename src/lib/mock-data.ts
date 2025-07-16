
// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';
import type { CompletedTask } from '@/app/dashboard/tasks/page';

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
export const initialOts: OT[] = [];

// Start with an empty list of completed tasks
export const initialCompletedTasks: CompletedTask[] = [];
