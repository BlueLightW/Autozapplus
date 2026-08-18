
import { rtdb } from "@/lib/firebase";
import type { SignaturePlan, PricingConfig } from "@/types";

// Exporting UserPlanData for use in other modules like actions.ts
export interface MachineInfo {
  install: boolean;
  registro: string;
  serial: string;
}

export interface UserPlanData {
  codigo: string;
  contas: string;
  dtcompra?: string;
  dtlimite?: string;
  maqs: MachineInfo[];
  qtmaq: number; 
  status?: 'ativo' | 'pendente' | 'expirado' | 'cancelado' | 'teste' | string;
  'data-ativacao'?: string;
  originalPrice?: number;
  originalPlanName?: string;
  mercadoPagoPaymentId?: string;
  mercadoPagoPaymentStatus?: string;
  pagbankTransactionId?: string; // Added for PagBank
  pagbankPaymentStatus?: string; // Added for PagBank
}
