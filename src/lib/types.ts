// src/lib/types.ts
import type { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

export type Priority = 'Normal' | 'Alto' | 'Urgente';
export type WorkType = 'standard' | 'external_service';

export type UserRole = 'Administrador' | 'Operario' | 'Coordinador' | 'Comprador' | 'Totem';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  ratePerHour?: number;
  avatarUrl?: string;
  visibleEnTotem?: boolean;
}

export interface OTMilestones {
  ingreso?: number;
  cotizacion?: number;
  aprobacion?: number;
  rechazo?: number; // New: Milestone for customer rejection
  reparacion?: number;
  retiro?: number;
}

// --- User Sessions (Flat Collection for fast reporting) ---

export interface UserSession {
  id: string; // Same as original record ID
  userId: string;
  type: 'work' | 'pause' | 'lunch' | 'start_workday' | 'end_workday';
  startTime: number;
  endTime: number | null;
  duration: number | null; // in seconds
  otId?: string | null;
  otCliente?: string | null; // New flat field
  otEquipo?: string | null;  // New flat field
  taskId?: string | null; // uniqueId of the parent task
  taskName?: string | null;
  reason?: string | null; // For pauses
  ratePerHour?: number | null; // NEW: Captured rate at the time of work
  processedAt: number; // Log timestamp
}

// --- Bench Terminal Diagnosis Structure ---

export interface RegistroBancoMediciones {
  umasa?: string;
  vmasa?: string;
  wmasa?: string;
  uv?: string;
  uw?: string;
  vw?: string;
  ux?: string;
  vy?: string;
  wz?: string;
  l1?: string;
  l2?: string;
  l3?: string;
  unidad?: string;
}

export interface RegistroBanco {
  metadata: {
    operarioId: string;
    operarioName: string;
    lastUpdate: number;
    mode: 'motor' | 'bomba' | 'generador' | 'soldadora';
  };
  recepcion: {
    fallaAparente: string;
    trabajoSolicitado: string;
  };
  inspeccion: {
    checklist: Record<string, boolean | { status: 'ok' | 'change' | null, detail?: string }>;
    observaciones: string;
    mediciones: {
      aislacion_fases: RegistroBancoMediciones;
      aislacion_masa: RegistroBancoMediciones;
      consumo: RegistroBancoMediciones;
      resistencia: RegistroBancoMediciones;
      genera?: RegistroBancoMediciones;
    };
  };
  bobinado: {
    requiere: boolean;
    clase: 'F' | 'H' | null;
    aluminio: boolean;
    partes: string[]; // ['campo', 'excitatriz', 'rotor'] or ['primario', 'secundario']
    aislante_cuña: string;
    falla: string;
    reparar_ranura: boolean;
    proteccion: {
      klixon: string;
      ptc: string;
      pt100: string;
      enabled: boolean;
    };
  };
  mecanizado: {
    requiere: boolean;
    items: Record<string, { 
      lm?: boolean; 
      lom?: boolean; 
      notas_lm?: string; 
      notas_lom?: string; 
      checked?: boolean; 
      notas?: string; 
    }>;
    otros: string;
  };
  repuestos: Record<string, { requested: boolean; detail: string }>;
  calidad: {
    checklist: Record<string, boolean>;
    pintura: { enabled: boolean; tipo: string };
    notas: string;
    mediciones: {
      aislacion_fases: RegistroBancoMediciones;
      aislacion_masa: RegistroBancoMediciones;
      consumo: RegistroBancoMediciones;
      resistencia: RegistroBancoMediciones;
      genera?: RegistroBancoMediciones;
    };
  };
}

export interface OT {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tension: string;
  hz: string; // New field
  status: 'Ingresado' | 'En Proceso' | 'En Espera' | 'Finalizado' | 'Sin Reparar'; 
  workType?: WorkType;
  serviceDescription?: string;
  tasks?: string[]; // Now stores unique task IDs
  mecanizadoSubTasks?: string[];
  mecanizadoOtros?: string;
  customRpm?: string;
  cliente?: string;
  marca?: string;
  modelo?: string; // New field
  codCliente?: string; // New field
  observaciones?: string;
  fallaAparente?: string;
  trabajoSolicitado?: string; // New: Requested work field
  prioridad?: Priority;
  deliveryDate?: number; // Timestamp
  history?: {
    adminId: string;
    newStatus: string;
    justification: string;
    timestamp: number;
  }[];
  isOutsourced?: boolean;
  informe?: Partial<DatosInformeTecnico>;
  
  // Bench Terminal Data
  registroBanco?: RegistroBanco;

  // New Fields for Quotations Module
  readyForQuotation?: boolean;
  observacionesInternas?: string;

  // Phase 1: Administrative Data
  montoCotizado?: number;
  nroCotizacion?: string;
  contactoNombre?: string;
  contactoTel?: string;
  nroRemito?: string; // New: Delivery note from client
  nroOC?: string; // New: Purchase order from client
  entryImageUrls?: string[]; // New: Photos taken at reception
  milestones?: OTMilestones;
  keywords?: string[]; // For hybrid search
  publicToken?: string; // For public report access
  isWarranty?: boolean; // New: Flag for warranty re-entry
  originalOtId?: string; // New: Reference to original OT
  auditCleared?: boolean; // New: Flag to clear/ignore material audit warning
}


export type TaskStatus = 'Pendiente' | 'En Proceso' | 'Pausada' | 'En Almuerzo' | 'Finalizada' | 'Suspendida' | 'Esperando Autorización' | 'Cancelada';
export type CompletedTaskStatus = 'Finalizada' | 'Transferida' | 'Recibida' | 'Colaborador';

export interface OTDetails extends OT {
  task: string;
  clientSpecifications?: Specification[];
};

export interface CurrentTaskInfo {
  otId: string;
  details: OTDetails;
  suggestedTime: number | null; // in hours
  userId: string;
  status: TaskStatus;
  taskName?: string; // Added for internal tasks
  
  // New timestamp-based fields
  startTime: number; // The very first time the task was started
  lastStartTime: number | null; // Timestamp of the last resume action
  accumulatedTime: number; // Total time in seconds accrued during 'En Proceso' states
  accumulatedPauseTime: number; // Total time in seconds accrued during 'Pausada' state
  lastPauseStartTime: number | null; // Timestamp of the last pause action

  uniqueId: string; 
  requestTime?: number; 
  completionStatus?: CompletedTaskStatus;
  transferId?: string;
  transferInfo?: {
    fromUserId?: string;
    toUserId?: string;
    fromTaskId?: string;
  }
  elapsedTime?: number; 
  originalSuggestedTime?: number | null; 
  notas?: string;
  varnishBatchOtIds?: string[];
  collaborationInfo?: {
      isCollaborator?: boolean;
      leaderTaskId?: string;
      status?: 'pending' | 'active' | 'rejected';
      collaborators?: { userId: string; taskId: string; status?: string }[];
  };

  // Sync fields
  lastHeartbeat?: number;
  activeTabId?: string;

  // Tracking active non-work activities
  activePauseId?: string | null;
  activeLunchId?: string | null;

  // Suspension fields
  suspensionReason?: string;
  suspensionCountdown?: number | null; // To store countdown status
  suspensionTimestamp?: number;
  origin?: 'rework' | 'outsourced';
  imageUrls?: string[];
  isRework?: boolean;
}

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
    suspensionReason?: string;
    elapsedTime: number;
}

export interface AuthorizationRecord {
    id: string; // Unique ID for the history record itself
    status: 'Aprobada' | 'Rechazada';
    processedBy: string; // User ID of the coordinator
    processedAt: number; // Timestamp
    // Copied data from the original request:
    uniqueId: string;
    userId: string;
    otId: string;
    taskName: string;
    requestTime: number;
    suspensionReason?: string;
}


export interface CompletedTask extends CurrentTaskInfo {
    actualTime: number; // in seconds
    date: string;
    userId: string;
    taskName: string;
    completionTimestamp: number;
}

export interface TaskWithImages extends CurrentTaskInfo {
  imageUrls?: string[];
}

export interface TaskHistoryDetail {
  id: string;
  type: 'session' | 'pause' | 'lunch';
  startTime: number;
  endTime: number;
  duration: number;
}

export interface Specification {
  tasks: string[];
  description: string;
  autoSelectTask: boolean;
}

export interface Contact {
  name: string;
  phone?: string;
  email?: string;
}

export interface Client {
  name: string;
  tradeName: string;
  businessName?: string;
  cuit?: string;
  paymentTerms?: string;
  contacts?: Contact[];
  specifications?: Specification[];
}

export interface ClientWithId extends Client {
  id: string;
}

export interface IdealTime {
    id: string; // Composite key: e.g., "10 HP-bobinado"
    power: string;
    task: string; // The human-readable task label
    time: number | null;
}

export interface IdealTimeV2 {
    id: string; // Composite key: TIPO_POTENCIA_RPM_TAREA (normalized)
    equipmentType: string;
    power: string;
    rpm: string;
    taskId: string;
    taskLabel: string;
    time: number; // in hours
    isFallback: boolean;
    capturedAt: number;
    capturedBy: string;
    sourceOtId?: string;
    version: number;
}

export type OrderStatus = 'Nuevo' | 'Aprobado' | 'En Presupuesto' | 'Presupuestado' | 'Rechazado' | 'Cancelado';
export type OrderType = 'Servicio' | 'Venta';
export type IvaType = '21' | '10.5' | '0';

export interface ItemPedido {
  id: string; // uuid for react keys
  quantity: number;
  description: string;
  unitPrice?: number | null;
  deliveryTime?: number | null; // e.g., 7 (days), 0 (immediate)
  ivaType?: IvaType | null; // IVA per item
}

export interface Gestion {
  userId: string;
  userName: string;
  timestamp: Timestamp;
}

export interface Pedido {
  id: string; // Corresponds to Firestore document ID
  numeroPedido: string; // Human-readable ID like PED-001
  clienteId: string;
  clienteName: string;
  type: OrderType;
  status: OrderStatus;
  priority: Priority;
  
  creadoPor: Gestion;
  ultimaGestion: Gestion;

  fechaCreacion: Timestamp;
  fechaLimiteCotizacion?: Timestamp | null;

  items: ItemPedido[];
  
  condicionesPago?: string | null;

  motivoRechazo?: {
    razones: string[];
    detalle?: string;
  } | null;
  
  // Link to other documents
  otGeneradaId?: string | null;
  requerimientoGeneradoId?: string | null;
}

export interface SparePartItem {
  id: string; // Unique ID for the item row (e.g., 'rodamiento_lm_1')
  solicitado_label: string; // What the item is (technical category, e.g., 'Rodamiento LM')
  solicitado_value: string; // NEW: What the coordinator actually requested (e.g., '6203 2RS C3')
  entregado_value: string; // What the buyer is providing (defaults to solicitado_value)
  entregado_stockId: string | null; // The unique ID of the item in the stock collection
  reservado: boolean; 
  notas?: string;
}


export interface SparePartsVoucher {
  id: string;
  otId: string;
  otCliente: string;
  otEquipo: string;
  requesterId: string;
  requesterName: string;
  createdAt: number;
  completedAt?: number;
  status: 'Pendiente' | 'Parcial' | 'Completo';
  items: SparePartItem[];
}


// --- Almacén (Warehouse/Inventory) Types ---

export interface HistorialMovimientoAlmacen {
  id: string;
  fecha: number; // Timestamp
  itemId: string;
  itemLabel: string;
  categoria: 'rodamiento' | 'reten' | 'alambre' | 'aislante' | 'cable' | 'espagueti' | 'terminal' | 'bornera' | 'condensador' | 'ventilador' | 'sello' | 'impulsor' | 'varios' | 'complemento';
  tipoMovimiento: 'Ingreso por Compra' | 'Salida por Consumo' | 'Ajuste';
  cantidad: number; // Positivo para ingresos, negativo para salidas
  costoUnitario?: number; // Captura histórica del costo al momento del movimiento
  otInfo?: {
    id: string;
    cliente: string;
    equipo: string;
  };
  userId: string;
  userName: string;
  notas?: string;
  operarioInfo?: {
    id: string;
    name: string;
  };
}

export interface StockItem {
  id: string; // Firestore document ID
  cantidad: number;
  costoUnitario: number;
  stockMinimo: number;
  ubicacion?: string;
  ultimaActualizacion: Timestamp;
  [key: string]: any;
}

export interface Rodamiento extends StockItem {
  numeracion: string;
  marca: string;
}

export interface Reten extends StockItem {
  medidas: string; // Formato "25-35-7" o "V-25"
  tipo: 'Retén' | 'V-Ring';
  diametroInterior: number;
  diametroExterior: number;
  espesor: number;
}

export interface Alambre extends StockItem {
  diametro: number; // en mm
  proveedor: string;
  calidad: 'APR' | 'EDFLEX';
  // la cantidad en StockItem ya representa el peso en Kg
}

export interface Condensador extends StockItem {
    capacidad: string;
    voltaje: string;
    marca: string;
    aplicacion: 'Arranque' | 'Trabajo';
}

export interface Aislante extends StockItem {
  tipo: 'NPN' | 'DMD' | 'NOMEX' | 'AMA';
  espesor: number; // en mm
  proveedor: string;
  // la cantidad en StockItem ya representa el peso en Kg
}

export interface Espagueti extends StockItem {
  diametro: number; // en mm
  clase: 'F' | 'H'; // Clase térmica
  // la cantidad en StockItem ya representa las unidades
}

export interface Terminal extends StockItem {
  tipo: 'Ojal' | 'Pala' | 'Tubo de Empalme';
  seccion: string; // ej: "4mm²"
  diametroOjal?: string; // ej: "5/32", solo para Ojal
  subtipo?: 'Macho' | 'Hembra'; // solo para Pala
  ancho?: number; // solo para Pala
}

export interface Bornera extends StockItem {
  modelo: string;
  marca: 'WEG' | 'Genérica';
  alto: number;
  largo: number;
  ancho: number;
  distanciaAnclaje: number;
}

export interface Sello extends StockItem {
  diametroEje: number;
  tipo: 'AF' | 'Cónico';
  proveedorMarca?: string;
}

export interface Ventilador extends StockItem {
  diametroEje: number;
  diametroExterior: number;
  marca: 'WEG' | 'Genérica';
}


export interface Cable extends StockItem {
  seccion: string;
  aplicacion?: 'Bobinados' | 'Soldadura' | 'Otra';
  // la cantidad en StockItem ya representa metros
}

export interface Impulsor extends StockItem {
  codigoInterno: string;
  modelosCompatibles?: string;
  diametroExterior: number;
  material: 'Noryl' | 'Bronce';
  marca?: string;
}

export interface ArticuloVario extends StockItem {
  nombre: string;
  categoria?: string;
  descripcion?: string;
}

export interface Complemento extends StockItem {
  nombre: string;
  categoria?: string;
  descripcion?: string;
}

// --- Consumption and Entry Data Transfer Objects ---

interface MovimientoBase {
    fecha: number;
    notas?: string;
}

export interface ImpulsorConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    impulsorId: string;
    consumoUnidades: number;
}

export interface ImpulsorIngresoData extends MovimientoBase {
    impulsorId: string;
    cantidad: number;
    costoUnitario?: number;
    marca?: string;
}

export interface AlambreConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    alambreId: string;
    consumoKg: number;
}

export interface AlambreIngresoData extends MovimientoBase {
    alambreId: string;
    cantidad: number;
    costoUnitario?: number;
    proveedor?: string;
}

export interface AislanteConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    aislanteId: string;
    consumoKg: number;
}

export interface AislanteIngresoData extends MovimientoBase {
    aislanteId: string;
    cantidad: number;
    costoUnitario?: number;
    proveedor?: string;
}

export interface CableConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    cableId: string;
    consumoMetros: number;
}

export interface EspaguetiConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    espaguetiId: string;
    consumoUnidades: number;
}

export interface EspaguetiIngresoData extends MovimientoBase {
    espaguetiId: string;
    cantidad: number;
    costoUnitario?: number;
}

export interface TerminalConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    terminalId: string;
    consumoUnidades: number;
}

export interface BorneraConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    borneraId: string;
    consumoUnidades: number;
}

export interface CondensadorConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    condensadorId: string;
    consumoUnidades: number;
}

export interface VentiladorConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    ventiladorId: string;
    consumoUnidades: number;
}

export interface ComplementoConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    complementoId: string;
    consumoUnidades: number;
}

export interface RodamientoIngresoData extends MovimientoBase {
    rodamientoId: string;
    cantidad: number;
    costoUnitario?: number;
    marca?: string;
}

export interface RetenIngresoData extends MovimientoBase {
    retenId: string;
    cantidad: number;
    costoUnitario?: number;
}

export interface ArticuloVarioConsumptionData extends MovimientoBase {
    articuloVarioId: string;
    consumoUnidades: number;
    operarioInfo?: { id: string; name: string; };
}

export interface ArticuloVarioIngresoData extends MovimientoBase {
    articuloVarioId: string;
    cantidad: number;
    costoUnitario?: number;
    categoria?: string;
}

export interface ComplementoIngresoData extends MovimientoBase {
    complementoId: string;
    cantidad: number;
    costoUnitario?: number;
}

export interface TerminalIngresoData extends MovimientoBase {
    terminalId: string;
    cantidad: number;
    costoUnitario?: number;
}

export interface BorneraIngresoData extends MovimientoBase {
    borneraId: string;
    cantidad: number;
    costoUnitario?: number;
    marca?: 'WEG' | 'Genérica';
}

export interface CondensadorIngresoData extends MovimientoBase {
    condensadorId: string;
    cantidad: number;
    costoUnitario?: number;
    marca?: string;
}

export interface VentiladorIngresoData extends MovimientoBase {
    ventiladorId: string;
    cantidad: number;
    costoUnitario?: number;
    marca?: 'WEG' | 'Genérica';
}

export interface SelloConsumptionData extends MovimientoBase {
    otInfo: { id: string; cliente: string; equipo: string; };
    selloId: string;
    consumoUnidades: number;
}

export interface SelloIngresoData extends MovimientoBase {
    selloId: string;
    cantidad: number;
    costoUnitario?: number;
    proveedorMarca?: string;
}


// --- ---

export interface AppSettings {
  horaDeSuspensionAutomatica: string;
  costoRevision?: number; // Nuevo
  costoArmado?: number;   // Nuevo
}

export interface TaskAverage {
    id: string; // Same as IdealTime ID: `${power}-${taskId}`
    averageTime: number; // in seconds
    taskCount: number;
    totalTime: number; // Sum of all actual times for this task type
}

export type EventType = 'Reunion' | 'Material/Equipos' | 'Mantenimiento' | 'Destacado';

export interface CalendarEvent {
    id: string;
    title: string;
    description: string;
    eventDate: number;
    startTime?: string;
    endTime?: string;
    type: EventType;
    createdBy: string;
    createdAt: number;
}

// --- Timeline Event for Manual Editing ---
export interface TimelineEvent {
    id: string;
    type: 'task' | 'pause' | 'lunch' | 'suspension';
    startTime: number;
    endTime: number | null;
    duration: number | null; // in seconds
    reason?: string;
    // Task-specific
    otId?: string;
    otCliente?: string; // New flat field
    otEquipo?: string;  // New flat field
    taskName?: string;
    taskId?: string; // uniqueId of the parent task
    details?: OTDetails;
}

// --- Performance and Audit Trail ---

export interface DailyBreakdownEntry {
    date: string; // YYYY-MM-DD
    operativeHours: number;
    internalHours: number; // New: Step 1 Separation
    pausedHours: number; // New: For Operative Calculation
    deadHours: number;
    performance: "Eficiente" | "Normal" | "Lento" | "N/A";
}

export interface AggregatedActivity {
    totalTasks: number;
    operativeTimeHours: number;
    internalTimeHours: number; // New: Step 1 Separation
    pausedTimeHours: number;
    lunchTimeHours: number;
    deadTimeHours: number;
    avgPerformance: "Eficiente" | "Normal" | "Lento" | "N/A";
    pausesByReason: Record<string, number>;
    dailyBreakdown: DailyBreakdownEntry[];
}

// --- Cost Management Types ---

export interface OtCostDetails {
  ot: OT;
  materiales: HistorialMovimientoAlmacen[];
  manoDeObra: {
    sessionId: string;
    taskName: string;
    userName: string;
    startTime: number;
    endTime: number;
    duration: number; // in seconds
    ratePerHour: number;
    subtotal: number;
  }[];
  totales: {
    materiales: number;
    manoDeObra: number;
    total: number;
  };
}

// --- Form and other specific types ---

export interface RequirementFormData {
    type: 'Adquisición' | 'Cotización';
    description: string;
    otId?: string | null;
    priority: Priority;
    status?: Requirement['status'];
    purchaseProvider?: string;
    purchaseCost?: number;
    purchaseNotas?: string;
    imageUrls?: string[];
}

export interface Requirement extends Omit<RequirementFormData, 'otId' | 'imageUrls'> {
  id: string;
  status: 'Solicitado' | 'En Cotización' | 'Cotizado' | 'Pedido' | 'Recibido';
  requesterId: string;
  requesterName: string;
  createdAt: number;
  receivedAt?: number;
  otId: string | null;
  otCliente: string | null;
  otDeliveryDate: number | null;
  imageUrls?: string[];
}

export interface NuevoPedidoData {
  clienteId?: string;
  clienteName: string;
  type: OrderType;
  priority: Priority;
  fechaLimiteCotizacion?: Date | null;
  items: ItemPedido[];
}

export interface EditarPedidoData {
  status: OrderStatus;
  items: ItemPedido[];
  condicionesPago?: string | null;
  motivoRechazo?: {
    razones: string[];
    detalle?: string;
  } | null;
}


// --- Report Generation Types ---

export interface EnsayoData {
    aislacion: { u: string; v: string; w: string; unidad: string; };
    aislacion60: { u: string; v: string; w: string; unidad: string; };
    resistencia: { uv: string; vw: string; wu: string; unidad: string; };
    entreFases: { uv: string; uw: string; vw: string; unidad: string; };
    entreFases60: { uv: string; uw: string; vw: string; unidad: string; };
    termica: string;
    vacio: {
        tension: { u: string; v: string; w: string; };
        corriente: { u: string; v: string; w: string; };
    }
}

export interface RepuestoInforme {
    id: string;
    label: string;
    estado: string;
}

export interface ImagenInforme {
    src: string;
    type: 'recepcion' | 'antes' | 'despues';
    croppedSrc?: string; // Versión recortada 4:3 para el informe
}

export interface EquipoDataInforme {
    cliente: string;
    codInterno?: string;
    equipo: string;
    modelo?: string;
    potenciaRpm: string;
    tension?: string;
    frecuencia?: string;
}

export interface DatosInformeTecnico {
    equipoData?: EquipoDataInforme;
    descripcionTrabajo: string;
    ensayos: EnsayoData;
    ensayosEntrada?: EnsayoData;
    tareasSeleccionadas: string[];
    subTareasMecanizadoSeleccionadas: string[];
    repuestosSeleccionados: RepuestoInforme[];
    imagenesSeleccionadas: ImagenInforme[];
    imagenesEnsayos: {
        [key: string]: string[]; // e.g., { aislacion: ['url1', 'url2'], ohmica: ['url3'] }
    };
}


export interface OtForReport extends OT {
    tasksData: TaskWithImages[];
    voucherData: SparePartsVoucher | null;
    complementosData?: HistorialMovimientoAlmacen[];
    informe?: Partial<DatosInformeTecnico>;
}


// --- Collaboration ---
export interface CollaborationRequest {
    uniqueId: string;
    leaderTaskId: string;
    leaderUserId: string;
    collaboratorUserId: string;
    otId: string;
    taskName: string;
    taskDetailsId: string;
    cliente: string;
    equipo: string;
    requestTime: number;
}

export interface CollaborationRecord extends CollaborationRequest {
    id: string;
    status: 'Aprobada' | 'Rechazada';
    processedBy: string;
    processedAt: number;
}

// --- Daily Activity & Aggregation ---

export interface DailyActivity {
    id: string;
    userId: string;
    date: string; // YYYY-MM-DD
    type: 'start_workday' | 'end_workday' | 'pause' | 'lunch';
    startTime: number; // Timestamp
    endTime?: number; // Timestamp
    duration?: number; // in seconds
    status: 'active' | 'completed';
    reason?: string; // For pauses
}
