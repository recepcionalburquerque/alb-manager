

export const VARNISH_TASK_ID = 'barnizado';
export const VARNISH_SESSION_TASK_ID = 'BARNIZADO-SESION-LOTE';

export const workSchedule = {
  morning: { start: { hour: 8, minute: 0 }, end: { hour: 12, minute: 30 } },
  afternoon: { start: { hour: 13, minute: 30 }, end: { hour: 18, minute: 0 } },
  lunchDurationMinutes: 60,
};

export const hpOptions = [
    '0.5 HP', '0.75 HP', '1 HP', '1.5 HP', '2 HP', '3 HP', '4 HP', '5.5 HP', 
    '7.5 HP', '10 HP', '13.5 HP', '15 HP', '20 HP', '25 HP', '30 HP', '40 HP', 
    '50 HP', '60 HP', '75 HP', '100 HP', '125 HP', 'N/A'
];

export const rpmOptions = ['600', '750', '1000', '1500', '3000', 'Otras', 'N/A'];
export const tensionOptions = ['220V', '380V', 'Otras'];

export const availableTasks = [
    { id: 'desarmado_presupuesto', label: 'Desarmado y presupuesto' },
    { id: 'cortado_aislado', label: 'Cortado y Aislado' },
    { id: 'bobinado', label: 'Bobinado' },
    { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera' },
    { id: VARNISH_TASK_ID, label: 'Barnizado' },
    { id: 'limpieza_partes', label: 'Limpieza de partes' },
    { id: 'lavado_estator', label: 'Lavado de estator' },
    { id: 'mecanizado_torneria', label: 'Mecanizado y tornería' },
    { id: 'armado_ensayos', label: 'Armado / ensayos' },
    { id: 'pintura', label: 'Pintura' },
    { id: 'inspeccion_ensayos_informes', label: 'Inspección, Ensayos y armado de informes técnicos' },
    { id: 'balanceos_dinamicos', label: 'Balanceos dinámicos' },
];

export const mecanizadoSubTasks = [
    { id: 'encamizar_tapa_rod_lm', label: 'Encamizar tapa/rod (LM)' },
    { id: 'encamizar_tapa_rod_lom', label: 'Encamizar tapa/rod (LOM)' },
    { id: 'rellenar_eje_rod_lm', label: 'Rellenar eje/rod (LM)' },
    { id: 'rellenar_eje_rod_lom', label: 'Rellenar eje/rod (LOM)' },
    { id: 'reparar_eje_reten_lm', label: 'Reparar eje/reten (LM)' },
    { id: 'reparar_eje_reten_lom', label: 'Reparar eje/reten (LOM)' },
    { id: 'reparar_eje_ajuste_polea', label: 'Reparar eje ajuste polea' },
    { id: 'reparar_eje_ajuste_eje_ventilador', label: 'Reparar eje ajuste eje ventilador' },
    { id: 'soldar_pata', label: 'Soldar pata' },
    { id: 'encamisar_pta_eje_inox_ajuste_sello', label: 'Encamisar pta eje inox ajuste sello' },
    { id: 'rellenar_rect_pta_eje_inox_ajuste_turbina', label: 'Rellenar y rect pta eje inox ajuste turbina' },
    { id: 'encamisar_alojamiento_sello_tapa', label: 'Encamisar alojamiento sello en tapa' },
];


export const suggestedTimes: Record<string, Record<string, number>> = {
  '0.5 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '0.75 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '1 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '1.5 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 4.0, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '2 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 4.0, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
  '3 HP': { 'Desarmado y presupuesto': 0.67, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.58, 'Barnizado': 0.33 },
  '4 HP': { 'Desarmado y presupuesto': 0.67, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.58, 'Barnizado': 0.33 },
  '5.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.0, 'Bobinado': 4.5, 'Armado / ensayos': 2.0, 'Raspado y Armado Bornera': 0.67, 'Pintura': 0.67, 'Barnizado': 0.33 },
  '7.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.0, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '10 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.5, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '13.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.5, 'Bobinado': 5.5, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
  '15 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.0, 'Bobinado': 6.5, 'Armado / ensayos': 3.0, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.5 },
  '20 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.0, 'Bobinado': 6.5, 'Armado / ensayos': 3.0, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.5 },
  '25 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.5, 'Bobinado': 9.0, 'Armado / ensayos': 3.5, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.67 },
  '30 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.5, 'Bobinado': 9.0, 'Armado / ensayos': 3.5, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.67 },
  '40 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 4.5, 'Bobinado': 10.0, 'Armado / ensayos': 4.5, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.67 },
  '50 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 7.0, 'Bobinado': 12.0, 'Armado / ensayos': 4.5, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.83 },
  '60 HP': { 'Desarmado y presupuesto': 2.5, 'Cortado y Aislado': 7.0, 'Bobinado': 12.0, 'Armado / ensayos': 5.0, 'Raspado y Armado Bornera': 1.5, 'Pintura': 1.5, 'Barnizado': 0.83 },
  '75 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 8.0, 'Bobinado': 15.0, 'Armado / ensayos': 6.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
  '100 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 10.0, 'Bobinado': 18.0, 'Armado / ensayos': 8.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
  '125 HP': { 'Desarmado y presupuesto': 3.5, 'Cortado y Aislado': 10.0, 'Bobinado': 18.0, 'Armado / ensayos': 8.0, 'Raspado y Armado Bornera': 2.5, 'Pintura': 2.0, 'Barnizado': 1.5 },
};

export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16h 0min.
2. Motor, Bobinado, 60HP, 1500RPM, 18h 0min.
3. Bomba, Armado / ensayos, 20HP, 3000RPM, 4h 0min.`;
