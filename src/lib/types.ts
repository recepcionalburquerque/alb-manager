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
  deliveryTime?: string | null; // e.g., "7 días", "Inmediato"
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
  ivaType?: IvaType | null;

  motivoRechazo?: {
    razones: string[]; // Changed from 'razon' to 'razones' (array of strings)
    detalle?: string;
  } | null;
  
  // Link to other documents
  otGeneradaId?: string | null;
  requerimientoGeneradoId?: string | null;
}
