
/**
 * Represents a signature plan available for purchase.
 */
export interface SignaturePlan {
  /**
   * Unique identifier for the plan (e.g., 'mensal_plan', 'trimestral_mock').
   */
  id: string;
  /**
   * The display name of the plan (e.g., 'Mensal', 'Trimestral').
   */
  name: string;
  /**
   * A short description of the plan.
   */
  description: string;
  /**
   * The BASE price of the plan (typically for 1 machine, 1 account).
   */
  price: number;
  /**
   * The currency code (e.g., 'BRL').
   */
  currency: string;
  /**
   * A list of features included in the plan.
   */
  features: string[];
}

/**
 * Represents the dynamic pricing configuration fetched from the database.
 */
export interface PricingConfig {
  costPerAccount: number; // from 'conta'
  costPerMachine: number; // from 'maquina'
  accountDiscountRate: number; // from 'desconto-conta' (e.g., 0.10 for 10%)
  machineDiscountRate: number; // from 'desconto-maquina' (e.g., 0.15 for 15%)
  pageLink: string; // from 'link-pagina'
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
    pagbankTransactionId?: string;
    pagbankPaymentStatus?: string;
}

export interface MachineInfo {
  install: boolean;
  registro: string;
  serial: string;
}
