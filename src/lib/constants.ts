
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

export const suggestedTimes = {
  '0.5 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '0.75 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '1 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '3.5h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '1.5 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '4.0h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '2 HP': { 'presupuesto': '0.50h', 'cortado_aislado': '1.5h', 'bobinado': '4.0h', 'limpieza_armado_ensayos': '1.5h', 'raspado_armado_bornera': '0.58h', 'pintura': '0.50h', 'barnizado': '0.25h' },
  '3 HP': { 'presupuesto': '0.67h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.58h', 'barnizado': '0.33h' },
  '4 HP': { 'presupuesto': '0.67h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.58h', 'barnizado': '0.33h' },
  '5.5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.0h', 'bobinado': '4.5h', 'limpieza_armado_ensayos': '2.0h', 'raspado_armado_bornera': '0.67h', 'pintura': '0.67h', 'barnizado': '0.33h' },
  '7.5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.0h', 'bobinado': '5.0h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '10 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.5h', 'bobinado': '5.0h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '13.5 HP': { 'presupuesto': '1.00h', 'cortado_aislado': '2.5h', 'bobinado': '5.5h', 'limpieza_armado_ensayos': '2.5h', 'raspado_armado_bornera': '0.75h', 'pintura': '0.67h', 'barnizado': '0.50h' },
  '15 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.0h', 'bobinado': '6.5h', 'limpieza_armado_ensayos': '3.0h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.50h' },
  '20 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.0h', 'bobinado': '6.5h', 'limpieza_armado_ensayos': '3.0h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.50h' },
  '25 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.5h', 'bobinado': '9.0h', 'limpieza_armado_ensayos': '3.5h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.67h' },
  '30 HP': { 'presupuesto': '1.5h', 'cortado_aislado': '3.5h', 'bobinado': '9.0h', 'limpieza_armado_ensayos': '3.5h', 'raspado_armado_bornera': '1.00h', 'pintura': '1.00h', 'barnizado': '0.67h' },
  '40 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '4.5h', 'bobinado': '10.0h', 'limpieza_armado_ensayos': '4.5h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.67h' },
  '50 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '7.0h', 'bobinado': '12.0h', 'limpieza_armado_ensayos': '4.5h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.83h' },
  '60 HP': { 'presupuesto': '2.5h', 'cortado_aislado': '7.0h', 'bobinado': '12.0h', 'limpieza_armado_ensayos': '5.0h', 'raspado_armado_bornera': '1.50h', 'pintura': '1.50h', 'barnizado': '0.83h' },
  '75 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '8.0h', 'bobinado': '15.0h', 'limpieza_armado_ensayos': '6.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
  '100 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '10.0h', 'bobinado': '18.0h', 'limpieza_armado_ensayos': '8.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
  '125 HP': { 'presupuesto': '3.5h', 'cortado_aislado': '10.0h', 'bobinado': '18.0h', 'limpieza_armado_ensayos': '8.0h', 'raspado_armado_bornera': '2.50h', 'pintura': '2.00h', 'barnizado': '1.5h' },
};


export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16 horas.
2. Motor, Bobinado, 60HP, 1500RPM, 18 horas.
3. Bomba, Armado, 20HP, 3000RPM, 4 horas.`;
