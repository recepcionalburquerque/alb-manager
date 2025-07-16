

export const hpOptions = [
    '0.5 HP', '0.75 HP', '1 HP', '1.5 HP', '2 HP', '3 HP', '4 HP', '5.5 HP', 
    '7.5 HP', '10 HP', '13.5 HP', '15 HP', '20 HP', '25 HP', '30 HP', '40 HP', 
    '50 HP', '60 HP', '75 HP', '100 HP', '125 HP'
];

export const rpmOptions = ['600', '750', '1000', '1500', '3000', 'Otras'];
export const tensionOptions = ['220V', '380V', 'Otras'];

export const availableTasks = [
    { id: 'presupuesto', label: 'Presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'limpieza_armado_ensayos', label: 'Limpieza / Armado / Ensayos'},
    { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera'},
    { id: 'pintura', label: 'Pintura' },
    { id: 'barnizado', label: 'Barnizado' }
];

export const suggestedTimes: Record<string, Record<string, number>> = {
  '0.5 HP': { 'presupuesto': 0.5, 'cortado_aislado': 1.5, 'bobinado': 3.5, 'limpieza_armado_ensayos': 1.5, 'raspado_armado_bornera': 0.58, 'pintura': 0.5, 'barnizado': 0.25 },
  '0.75 HP': { 'presupuesto': 0.5, 'cortado_aislado': 1.5, 'bobinado': 3.5, 'limpieza_armado_ensayos': 1.5, 'raspado_armado_bornera': 0.58, 'pintura': 0.5, 'barnizado': 0.25 },
  '1 HP': { 'presupuesto': 0.5, 'cortado_aislado': 1.5, 'bobinado': 3.5, 'limpieza_armado_ensayos': 1.5, 'raspado_armado_bornera': 0.58, 'pintura': 0.5, 'barnizado': 0.25 },
  '1.5 HP': { 'presupuesto': 0.5, 'cortado_aislado': 1.5, 'bobinado': 4.0, 'limpieza_armado_ensayos': 1.5, 'raspado_armado_bornera': 0.58, 'pintura': 0.5, 'barnizado': 0.25 },
  '2 HP': { 'presupuesto': 0.5, 'cortado_aislado': 1.5, 'bobinado': 4.0, 'limpieza_armado_ensayos': 1.5, 'raspado_armado_bornera': 0.58, 'pintura': 0.5, 'barnizado': 0.25 },
  '3 HP': { 'presupuesto': 0.67, 'cortado_aislado': 2.0, 'bobinado': 4.5, 'limpieza_armado_ensayos': 2.0, 'raspado_armado_bornera': 0.67, 'pintura': 0.58, 'barnizado': 0.33 },
  '4 HP': { 'presupuesto': 0.67, 'cortado_aislado': 2.0, 'bobinado': 4.5, 'limpieza_armado_ensayos': 2.0, 'raspado_armado_bornera': 0.67, 'pintura': 0.58, 'barnizado': 0.33 },
  '5.5 HP': { 'presupuesto': 1.0, 'cortado_aislado': 2.0, 'bobinado': 4.5, 'limpieza_armado_ensayos': 2.0, 'raspado_armado_bornera': 0.67, 'pintura': 0.67, 'barnizado': 0.33 },
  '7.5 HP': { 'presupuesto': 1.0, 'cortado_aislado': 2.0, 'bobinado': 5.0, 'limpieza_armado_ensayos': 2.5, 'raspado_armado_bornera': 0.75, 'pintura': 0.67, 'barnizado': 0.5 },
  '10 HP': { 'presupuesto': 1.0, 'cortado_aislado': 2.5, 'bobinado': 5.0, 'limpieza_armado_ensayos': 2.5, 'raspado_armado_bornera': 0.75, 'pintura': 0.67, 'barnizado': 0.5 },
  '13.5 HP': { 'presupuesto': 1.0, 'cortado_aislado': 2.5, 'bobinado': 5.5, 'limpieza_armado_ensayos': 2.5, 'raspado_armado_bornera': 0.75, 'pintura': 0.67, 'barnizado': 0.5 },
  '15 HP': { 'presupuesto': 1.5, 'cortado_aislado': 3.0, 'bobinado': 6.5, 'limpieza_armado_ensayos': 3.0, 'raspado_armado_bornera': 1.0, 'pintura': 1.0, 'barnizado': 0.5 },
  '20 HP': { 'presupuesto': 1.5, 'cortado_aislado': 3.0, 'bobinado': 6.5, 'limpieza_armado_ensayos': 3.0, 'raspado_armado_bornera': 1.0, 'pintura': 1.0, 'barnizado': 0.5 },
  '25 HP': { 'presupuesto': 1.5, 'cortado_aislado': 3.5, 'bobinado': 9.0, 'limpieza_armado_ensayos': 3.5, 'raspado_armado_bornera': 1.0, 'pintura': 1.0, 'barnizado': 0.67 },
  '30 HP': { 'presupuesto': 1.5, 'cortado_aislado': 3.5, 'bobinado': 9.0, 'limpieza_armado_ensayos': 3.5, 'raspado_armado_bornera': 1.0, 'pintura': 1.0, 'barnizado': 0.67 },
  '40 HP': { 'presupuesto': 2.5, 'cortado_aislado': 4.5, 'bobinado': 10.0, 'limpieza_armado_ensayos': 4.5, 'raspado_armado_bornera': 1.5, 'pintura': 1.5, 'barnizado': 0.67 },
  '50 HP': { 'presupuesto': 2.5, 'cortado_aislado': 7.0, 'bobinado': 12.0, 'limpieza_armado_ensayos': 4.5, 'raspado_armado_bornera': 1.5, 'pintura': 1.5, 'barnizado': 0.83 },
  '60 HP': { 'presupuesto': 2.5, 'cortado_aislado': 7.0, 'bobinado': 12.0, 'limpieza_armado_ensayos': 5.0, 'raspado_armado_bornera': 1.5, 'pintura': 1.5, 'barnizado': 0.83 },
  '75 HP': { 'presupuesto': 3.5, 'cortado_aislado': 8.0, 'bobinado': 15.0, 'limpieza_armado_ensayos': 6.0, 'raspado_armado_bornera': 2.5, 'pintura': 2.0, 'barnizado': 1.5 },
  '100 HP': { 'presupuesto': 3.5, 'cortado_aislado': 10.0, 'bobinado': 18.0, 'limpieza_armado_ensayos': 8.0, 'raspado_armado_bornera': 2.5, 'pintura': 2.0, 'barnizado': 1.5 },
  '125 HP': { 'presupuesto': 3.5, 'cortado_aislado': 10.0, 'bobinado': 18.0, 'limpieza_armado_ensayos': 8.0, 'raspado_armado_bornera': 2.5, 'pintura': 2.0, 'barnizado': 1.5 },
};

export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16h 0min.
2. Motor, Bobinado, 60HP, 1500RPM, 18h 0min.
3. Bomba, Armado, 20HP, 3000RPM, 4h 0min.`;
