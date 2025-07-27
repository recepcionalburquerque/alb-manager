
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

// Re-structured to use task IDs for consistency
export let suggestedTimes: Record<string, Record<string, number>> = {
  "0.5 HP": { "bobinado": 2.5, "mecanizado_torneria": 1.5, "armado_ensayos": 2 },
  "0.75 HP": { "bobinado": 2.75, "mecanizado_torneria": 1.75, "armado_ensayos": 2.25 },
  "1 HP": { "bobinado": 3, "mecanizado_torneria": 2, "armado_ensayos": 2.5 },
  "1.5 HP": { "bobinado": 3.5, "mecanizado_torneria": 2, "armado_ensayos": 2.5 },
  "2 HP": { "bobinado": 4, "mecanizado_torneria": 2.25, "armado_ensayos": 2.75 },
  "3 HP": { "bobinado": 4.5, "mecanizado_torneria": 2.25, "armado_ensayos": 2.75 },
  "4 HP": { "bobinado": 5, "mecanizado_torneria": 2.5, "armado_ensayos": 3 },
  "5.5 HP": { "bobinado": 5.5, "mecanizado_torneria": 2.5, "armado_ensayos": 3 },
  "7.5 HP": { "bobinado": 6, "mecanizado_torneria": 3, "armado_ensayos": 3.5 },
  "10 HP": { "bobinado": 7, "mecanizado_torneria": 3, "armado_ensayos": 3.5 },
  "13.5 HP": { "bobinado": 8, "mecanizado_torneria": 4, "armado_ensayos": 4 },
  "15 HP": { "bobinado": 9, "mecanizado_torneria": 4, "armado_ensayos": 4.5 },
  "20 HP": { "bobinado": 10, "mecanizado_torneria": 5, "armado_ensayos": 5 },
  "25 HP": { "bobinado": 12, "mecanizado_torneria": 6, "armado_ensayos": 5.5 },
  "30 HP": { "bobinado": 14, "mecanizado_torneria": 7, "armado_ensayos": 6 },
  "40 HP": { "bobinado": 16, "mecanizado_torneria": 8, "armado_ensayos": 7 },
  "50 HP": { "bobinado": 18, "mecanizado_torneria": 9, "armado_ensayos": 8 },
  "60 HP": { "bobinado": 20, "mecanizado_torneria": 10, "armado_ensayos": 9 },
  "75 HP": { "bobinado": 22, "mecanizado_torneria": 11, "armado_ensayos": 10 },
  "100 HP": { "bobinado": 24, "mecanizado_torneria": 12, "armado_ensayos": 11 },
  "125 HP": { "bobinado": 28, "mecanizado_torneria": 14, "armado_ensayos": 12 }
};

export function clearSuggestedTimes() {
    suggestedTimes = {};
}

export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16h 0min.
2. Motor, Bobinado, 60HP, 1500RPM, 18h 0min.
3. Bomba, Armado / ensayos, 20HP, 3000RPM, 4h 0min.`;
