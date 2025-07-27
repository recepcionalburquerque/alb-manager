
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

// Deprecated - will be removed once all logic is migrated to use idealTimes from Firestore
export let suggestedTimes: Record<string, Record<string, number>> = {
  "0.5 HP": { "Bobinado": 2.5, "Mecanizado y tornería": 1.5, "Armado / ensayos": 2 },
  "0.75 HP": { "Bobinado": 2.75, "Mecanizado y tornería": 1.75, "Armado / ensayos": 2.25 },
  "1 HP": { "Bobinado": 3, "Mecanizado y tornería": 2, "Armado / ensayos": 2.5 },
  "1.5 HP": { "Bobinado": 3.5, "Mecanizado y tornería": 2, "Armado / ensayos": 2.5 },
  "2 HP": { "Bobinado": 4, "Mecanizado y tornería": 2.25, "Armado / ensayos": 2.75 },
  "3 HP": { "Bobinado": 4.5, "Mecanizado y tornería": 2.25, "Armado / ensayos": 2.75 },
  "4 HP": { "Bobinado": 5, "Mecanizado y tornería": 2.5, "Armado / ensayos": 3 },
  "5.5 HP": { "Bobinado": 5.5, "Mecanizado y tornería": 2.5, "Armado / ensayos": 3 },
  "7.5 HP": { "Bobinado": 6, "Mecanizado y tornería": 3, "Armado / ensayos": 3.5 },
  "10 HP": { "Bobinado": 7, "Mecanizado y tornería": 3, "Armado / ensayos": 3.5 },
  "13.5 HP": { "Bobinado": 8, "Mecanizado y tornería": 4, "Armado / ensayos": 4 },
  "15 HP": { "Bobinado": 9, "Mecanizado y tornería": 4, "Armado / ensayos": 4.5 },
  "20 HP": { "Bobinado": 10, "Mecanizado y tornería": 5, "Armado / ensayos": 5 },
  "25 HP": { "Bobinado": 12, "Mecanizado y tornería": 6, "Armado / ensayos": 5.5 },
  "30 HP": { "Bobinado": 14, "Mecanizado y tornería": 7, "Armado / ensayos": 6 },
  "40 HP": { "Bobinado": 16, "Mecanizado y tornería": 8, "Armado / ensayos": 7 },
  "50 HP": { "Bobinado": 18, "Mecanizado y tornería": 9, "Armado / ensayos": 8 },
  "60 HP": { "Bobinado": 20, "Mecanizado y tornería": 10, "Armado / ensayos": 9 },
  "75 HP": { "Bobinado": 22, "Mecanizado y tornería": 11, "Armado / ensayos": 10 },
  "100 HP": { "Bobinado": 24, "Mecanizado y tornería": 12, "Armado / ensayos": 11 },
  "125 HP": { "Bobinado": 28, "Mecanizado y tornería": 14, "Armado / ensayos": 12 }
};

export function clearSuggestedTimes() {
    suggestedTimes = {};
}

export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16h 0min.
2. Motor, Bobinado, 60HP, 1500RPM, 18h 0min.
3. Bomba, Armado / ensayos, 20HP, 3000RPM, 4h 0min.`;
