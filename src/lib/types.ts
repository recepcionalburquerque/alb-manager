// src/lib/types.ts
import type { Timestamp } from 'firebase/firestore';
import type { Priority } from '@/app/dashboard/ots/page';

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
  items: {
      id: string; // e.g., 'rodamiento_lm'
      label: string; // e.g., 'Rodamiento LM'
      value: string; // e.g., '6203 2RS C3'
      completed: boolean;
      notes?: string;
  }[];
}


// --- Almacén (Warehouse/Inventory) Types ---

export interface HistorialMovimiento {
  id: string;
  fecha: Timestamp;
  tipo: 'Ingreso' | 'Salida' | 'Ajuste';
  cantidad: number; // Positivo para ingresos, negativo para salidas/ajustes negativos
  costoUnitario?: number;
  otId?: string; // Para salidas
  proveedor?: string; // Para ingresos
  notas?: string;
}

export interface StockItem {
  id: string; // Firestore document ID
  cantidad: number;
  costoUnitario: number;
  stockMinimo: number;
  ubicacion?: string;
  ultimaActualizacion: Timestamp;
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
  // la cantidad en StockItem ya representa el peso en Kg
}
