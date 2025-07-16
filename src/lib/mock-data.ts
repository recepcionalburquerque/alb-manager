// This file contains shared mock data for the application.

import type { OT } from '@/app/dashboard/ots/page';

// Sample OTs that can be used across different pages (Coordinator's view, Operator's search)
export const initialOts: OT[] = [
  { id: 'OT-00001', type: 'Motor', power: '10 HP', rpm: '1500', tension: '380V', status: 'Ingresado' },
  { id: 'OT-00002', type: 'Bomba', power: '5.5 HP', rpm: '3000', tension: '220V', status: 'En Proceso' },
  { id: 'OT-00003', type: 'Motor', power: '25 HP', rpm: '1500', tension: '380V', status: 'Ingresado' },
  { id: 'OT-00004', type: 'Reductor', power: '7.5 HP', rpm: '750', tension: '380V', status: 'Finalizado' },
];
