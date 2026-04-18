
export const VARNISH_TASK_ID = 'barnizado';
export const VARNISH_SESSION_TASK_ID = 'BARNIZADO-SESION-LOTE';

export const workSchedule = {
  morning: { start: { hour: 8, minute: 0 }, end: { hour: 12, minute: 30 } },
  afternoon: { start: { hour: 13, minute: 30 }, end: { hour: 18, minute: 0 } },
  lunchDurationMinutes: 60,
};

export const rpmOptions = ['600', '750', '1000', '1500', '3000', 'Otras', 'N/A'];
export const tensionOptions = ['220V', '380V', 'Otras'];

export const equipmentTypes = [
  { id: 'motor', label: 'Motor' },
  { id: 'motor no normalizado', label: 'Motor no normalizado' },
  { id: 'motorreductor', label: 'Motorreductor' },
  { id: 'bomba', label: 'Bomba' },
  { id: 'bomba presurizadora', label: 'Bomba Presurizadora' },
  { id: 'bomba multietapa', label: 'Bomba Multietapa' },
  { id: 'estator', label: 'Estator' },
  { id: 'generador', label: 'Generador' },
  { id: 'maquina de soldar', label: 'Máquina de soldar' },
  { id: 'bobina/s', label: 'Bobina/s' },
  { id: 'reductor', label: 'Reductor' },
  { id: 'transformador', label: 'Transformador' },
  { id: 'rotor', label: 'Rotor' },
  { id: 'tapa/s', label: 'Tapa/s' },
  { id: 'rotor con tapas', label: 'Conjunto Rotor/Tapas' },

];

export const availableTasks = [
  { id: 'desarmado_presupuesto', label: 'Desarmado y presupuesto', allowsCollaboration: false },
  { id: 'cortado_aislado', label: 'Cortado y Aislado', allowsCollaboration: true },
  { id: 'bobinado', label: 'Bobinado', allowsCollaboration: true },
  { id: 'raspado_armado_bornera', label: 'Raspado y Armado Bornera', allowsCollaboration: false },
  { id: VARNISH_TASK_ID, label: 'Barnizado', allowsCollaboration: true },
  { id: 'limpieza_partes', label: 'Limpieza de partes', allowsCollaboration: false },
  { id: 'lavado_estator', label: 'Lavado de estator', allowsCollaboration: false },
  { id: 'mecanizado_torneria', label: 'Mecanizado y tornería', allowsCollaboration: false },
  { id: 'montaje_desmontaje_partes', label: 'Montaje/Desmontaje de partes', allowsCollaboration: true },
  { id: 'cambio_salida_cables', label: 'Cambio de salida de cables', allowsCollaboration: true },
  { id: 'armado_ensayos', label: 'Armado / ensayos', allowsCollaboration: true },
  { id: 'pintura', label: 'Pintura', allowsCollaboration: false },
  { id: 'balanceos_dinamicos', label: 'Balanceos dinámicos', allowsCollaboration: false },
  { id: 'inspeccion_ensayos_informes', label: 'Inspección, Ensayos y armado de informes técnicos', allowsCollaboration: false },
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

export const internalTasks = [
  { id: 'mantenimiento_instalaciones', label: 'Mantenimiento de Instalaciones' },
  { id: 'fabricacion_herramientas', label: 'Fabricación de Herramientas' },
  { id: 'limpieza_organizacion_sector', label: 'Limpieza y Organización de Sector' },
  { id: 'capacitacion', label: 'Capacitación' },
  { id: 'tareas_generales', label: 'Tareas generales (Cambio de brida/tapa, ensayo rápido, etc.)' },
  { id: 'retiro_materiales_equipos', label: 'Retiro de materiales/equipos' },
];


export let suggestedTimes: Record<string, Record<string, number>> = {
  "0.5 HP": { "desarmado_presupuesto": 0.5, "cortado_aislado": 1.5, "bobinado": 3.5, "raspado_armado_bornera": 0.58, "barnizado": 0.25, "limpieza_partes": 0.5, "lavado_estator": 0.5, "mecanizado_torneria": 2, "armado_ensayos": 1, "pintura": 0.5, "inspeccion_ensayos_informes": 1.5, "balanceos_dinamicos": 1 },
  "0.75 HP": { "desarmado_presupuesto": 0.5, "cortado_aislado": 1.5, "bobinado": 3.5, "raspado_armado_bornera": 0.58, "barnizado": 0.25, "limpieza_partes": 0.5, "lavado_estator": 0.5, "mecanizado_torneria": 2, "armado_ensayos": 1, "pintura": 0.5, "inspeccion_ensayos_informes": 1.5, "balanceos_dinamicos": 1 },
  "1 HP": { "desarmado_presupuesto": 0.5, "cortado_aislado": 1.5, "bobinado": 4, "raspado_armado_bornera": 0.58, "barnizado": 0.25, "limpieza_partes": 0.5, "lavado_estator": 0.5, "mecanizado_torneria": 2, "armado_ensayos": 1, "pintura": 0.5, "inspeccion_ensayos_informes": 1.5, "balanceos_dinamicos": 1 },
  "1.5 HP": { "desarmado_presupuesto": 0.75, "cortado_aislado": 2, "bobinado": 4.5, "raspado_armado_bornera": 0.67, "barnizado": 0.33, "limpieza_partes": 0.75, "lavado_estator": 0.5, "mecanizado_torneria": 2.5, "armado_ensayos": 1.5, "pintura": 0.5, "inspeccion_ensayos_informes": 2, "balanceos_dinamicos": 1.5 },
  "2 HP": { "desarmado_presupuesto": 0.75, "cortado_aislado": 2, "bobinado": 5, "raspado_armado_bornera": 0.67, "barnizado": 0.33, "limpieza_partes": 0.75, "lavado_estator": 0.5, "mecanizado_torneria": 2.5, "armado_ensayos": 1.5, "pintura": 0.5, "inspeccion_ensayos_informes": 2, "balanceos_dinamicos": 1.5 },
  "3 HP": { "desarmado_presupuesto": 0.75, "cortado_aislado": 2.5, "bobinado": 5.5, "raspado_armado_bornera": 0.75, "barnizado": 0.42, "limpieza_partes": 1, "lavado_estator": 0.75, "mecanizado_torneria": 3, "armado_ensayos": 2, "pintura": 0.75, "inspeccion_ensayos_informes": 2, "balanceos_dinamicos": 2 },
  "4 HP": { "desarmado_presupuesto": 1, "cortado_aislado": 2.5, "bobinado": 6, "raspado_armado_bornera": 0.75, "barnizado": 0.42, "limpieza_partes": 1, "lavado_estator": 0.75, "mecanizado_torneria": 3.5, "armado_ensayos": 2.5, "pintura": 1, "inspeccion_ensayos_informes": 2.5, "balanceos_dinamicos": 2 },
  "5.5 HP": { "desarmado_presupuesto": 1, "cortado_aislado": 3, "bobinado": 7, "raspado_armado_bornera": 1, "barnizado": 0.5, "limpieza_partes": 1, "lavado_estator": 1, "mecanizado_torneria": 4, "armado_ensayos": 2.5, "pintura": 1, "inspeccion_ensayos_informes": 2.5, "balanceos_dinamicos": 2.5 },
  "7.5 HP": { "desarmado_presupuesto": 1.5, "cortado_aislado": 3.5, "bobinado": 8, "raspado_armado_bornera": 1, "barnizado": 0.5, "limpieza_partes": 1.5, "lavado_estator": 1, "mecanizado_torneria": 4.5, "armado_ensayos": 3, "pintura": 1, "inspeccion_ensayos_informes": 3, "balanceos_dinamicos": 2.5 },
  "10 HP": { "desarmado_presupuesto": 1.5, "cortado_aislado": 4, "bobinado": 10, "raspado_armado_bornera": 1.5, "barnizado": 0.75, "limpieza_partes": 1.5, "lavado_estator": 1, "mecanizado_torneria": 5, "armado_ensayos": 3.5, "pintura": 1, "inspeccion_ensayos_informes": 3, "balanceos_dinamicos": 3 },
  "13.5 HP": { "desarmado_presupuesto": 2, "cortado_aislado": 5, "bobinado": 12, "raspado_armado_bornera": 1.5, "barnizado": 0.75, "limpieza_partes": 2, "lavado_estator": 1.5, "mecanizado_torneria": 6, "armado_ensayos": 4, "pintura": 1.5, "inspeccion_ensayos_informes": 3.5, "balanceos_dinamicos": 3.5 },
  "15 HP": { "desarmado_presupuesto": 2, "cortado_aislado": 5.5, "bobinado": 14, "raspado_armado_bornera": 2, "barnizado": 1, "limpieza_partes": 2, "lavado_estator": 1.5, "mecanizado_torneria": 6.5, "armado_ensayos": 4.5, "pintura": 1.5, "inspeccion_ensayos_informes": 3.5, "balanceos_dinamicos": 3.5 },
  "20 HP": { "desarmado_presupuesto": 2.5, "cortado_aislado": 6, "bobinado": 16, "raspado_armado_bornera": 2, "barnizado": 1, "limpieza_partes": 2.5, "lavado_estator": 2, "mecanizado_torneria": 7, "armado_ensayos": 5, "pintura": 2, "inspeccion_ensayos_informes": 4, "balanceos_dinamicos": 4 },
  "25 HP": { "desarmado_presupuesto": 2.5, "cortado_aislado": 7, "bobinado": 18, "raspado_armado_bornera": 2.5, "barnizado": 1.25, "limpieza_partes": 2.5, "lavado_estator": 2, "mecanizado_torneria": 8, "armado_ensayos": 5.5, "pintura": 2, "inspeccion_ensayos_informes": 4, "balanceos_dinamicos": 4.5 },
  "30 HP": { "desarmado_presupuesto": 3, "cortado_aislado": 8, "bobinado": 20, "raspado_armado_bornera": 2.5, "barnizado": 1.25, "limpieza_partes": 3, "lavado_estator": 2.5, "mecanizado_torneria": 9, "armado_ensayos": 6, "pintura": 2.5, "inspeccion_ensayos_informes": 4.5, "balanceos_dinamicos": 5 },
  "40 HP": { "desarmado_presupuesto": 3, "cortado_aislado": 9, "bobinado": 24, "raspado_armado_bornera": 3, "barnizado": 1.5, "limpieza_partes": 3, "lavado_estator": 2.5, "mecanizado_torneria": 10, "armado_ensayos": 7, "pintura": 2.5, "inspeccion_ensayos_informes": 4.5, "balanceos_dinamicos": 5.5 },
  "50 HP": { "desarmado_presupuesto": 3.5, "cortado_aislado": 11, "bobinado": 28, "raspado_armado_bornera": 3.5, "barnizado": 1.75, "limpieza_partes": 3.5, "lavado_estator": 3, "mecanizado_torneria": 12, "armado_ensayos": 8, "pintura": 3, "inspeccion_ensayos_informes": 5, "balanceos_dinamicos": 6 },
  "60 HP": { "desarmado_presupuesto": 4, "cortado_aislado": 12, "bobinado": 32, "raspado_armado_bornera": 4, "barnizado": 2, "limpieza_partes": 4, "lavado_estator": 3, "mecanizado_torneria": 14, "armado_ensayos": 9, "pintura": 3, "inspeccion_ensayos_informes": 5.5, "balanceos_dinamicos": 6.5 },
  "75 HP": { "desarmado_presupuesto": 4.5, "cortado_aislado": 14, "bobinado": 36, "raspado_armado_bornera": 4.5, "barnizado": 2.25, "limpieza_partes": 4.5, "lavado_estator": 3.5, "mecanizado_torneria": 16, "armado_ensayos": 10, "pintura": 3.5, "inspeccion_ensayos_informes": 6, "balanceos_dinamicos": 7 },
  "100 HP": { "desarmado_presupuesto": 5, "cortado_aislado": 16, "bobinado": 40, "raspado_armado_bornera": 5, "barnizado": 2.5, "limpieza_partes": 5, "lavado_estator": 4, "mecanizado_torneria": 18, "armado_ensayos": 11, "pintura": 4, "inspeccion_ensayos_informes": 6.5, "balanceos_dinamicos": 8 },
  "125 HP": { "desarmado_presupuesto": 6, "cortado_aislado": 18, "bobinado": 48, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "150 HP": { "desarmado_presupuesto": 6.5, "cortado_aislado": 18, "bobinado": 48, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "175 HP": { "desarmado_presupuesto": 6.5, "cortado_aislado": 19, "bobinado": 49, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "200 HP": { "desarmado_presupuesto": 7, "cortado_aislado": 19.5, "bobinado": 50, "raspado_armado_bornera": 6, "barnizado": 3.5, "limpieza_partes": 6.5, "lavado_estator": 5, "mecanizado_torneria": 20, "armado_ensayos": 13, "pintura": 5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "125 HP": { "desarmado_presupuesto": 6, "cortado_aislado": 18, "bobinado": 48, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "150 HP": { "desarmado_presupuesto": 6.5, "cortado_aislado": 18, "bobinado": 48, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "175 HP": { "desarmado_presupuesto": 6.5, "cortado_aislado": 19, "bobinado": 49, "raspado_armado_bornera": 6, "barnizado": 3, "limpieza_partes": 6, "lavado_estator": 4.5, "mecanizado_torneria": 20, "armado_ensayos": 12, "pintura": 4.5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
  "200 HP": { "desarmado_presupuesto": 7, "cortado_aislado": 19.5, "bobinado": 50, "raspado_armado_bornera": 6, "barnizado": 3.5, "limpieza_partes": 6.5, "lavado_estator": 5, "mecanizado_torneria": 20, "armado_ensayos": 13, "pintura": 5, "inspeccion_ensayos_informes": 7, "balanceos_dinamicos": 9 },
};

export function clearSuggestedTimes() {
  suggestedTimes = {};
}

export const historicalDataExample = `1. Motor, Bobinado, 50HP, 1500RPM, 16h 0min.
2. Motor, Bobinado, 60HP, 1500RPM, 18h 0min.
3. Bomba, Armado / ensayos, 20HP, 3000RPM, 4h 0min.`;

