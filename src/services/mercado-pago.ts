
// This file is intended to be used on the SERVER-SIDE ONLY (e.g., Next.js API Routes or Server Actions)
// as it handles sensitive credentials like the Mercado Pago Access Token.

import { MercadoPagoConfig, Preference } from 'mercadopago';

// --- Lazy Initialization for Mercado Pago Client ---
let preferenceClient: Preference | null = null;

function getMercadoPagoPreferenceClient(): Preference {
  if (preferenceClient) {
    return preferenceClient;
  }
  
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("Mercado Pago Access Token is not configured. Please set MERCADOPAGO_ACCESS_TOKEN environment variable.");
  }
  
  const client = new MercadoPagoConfig({
    accessToken: accessToken,
    options: { timeout: 10000 }
  });

  preferenceClient = new Preference(client);
  return preferenceClient;
}
// --- End Lazy Initialization ---


export interface PaymentResult {
  paymentId: string; // Preference ID
  status: string;    // Initial status, typically 'pending' for preference
  paymentUrl?: string; // init_point
}

export interface CreateMercadoPagoPreferenceParams {
  userId: string;
  basePlanId: string;             // e.g., 'mensal_plan' (the ID of the base plan type)
  planName: string;               // Descriptive name like 'Plano Mensal Autozapplus - 1 Maq, 1 Conta'
  totalPrice: number;             // Final price to charge for this specific configuration
  numMachines: number;
  numAccounts: number;
  userEmail?: string | null;
  userName?: string | null;
  userCpf: string;                // Brazilian tax identification number
  basePlanOriginalPrice: number;  // Original price of the base plan type (e.g., Mensal for 1 machine/1 account)
  basePlanOriginalName: string;   // Original name of the base plan type (e.g., "Mensal")
  finalMaqsArrayString: string;   // JSON string of the final maqs array structure
  contractInfo: {                // Contract details to be stored in metadata
    version: string;
    hash: string;
    ip: string;
  };
}

export async function createMercadoPagoPreference({
  userId,
  basePlanId, 
  planName,   
  totalPrice, 
  numMachines,
  numAccounts,
  userEmail,
  userName,
  userCpf,
  basePlanOriginalPrice,
  basePlanOriginalName,
  finalMaqsArrayString,
  contractInfo,
}: CreateMercadoPagoPreferenceParams): Promise<PaymentResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
  const normalizedAppUrl = appUrl.endsWith('/') ? appUrl.slice(0, -1) : appUrl;

  const externalReference = `${userId}|${basePlanId}|${numMachines}|${numAccounts}|${basePlanOriginalPrice}|${encodeURIComponent(basePlanOriginalName)}`;

  if (externalReference.length > 256) {
    console.warn("External reference might be too long for Mercado Pago:", externalReference);
  }

  const preferenceBody: any = { // Use 'any' for preferenceBody if specific MP type is complex
    items: [
      {
        id: `${basePlanId}_${numMachines}maq_${numAccounts}acc`,
        title: planName, 
        description: `Assinatura Autozapplus: ${planName}`,
        quantity: 1,
        unit_price: totalPrice, 
        currency_id: 'BRL',
      },
    ],
    payer: {
      identification: {
        type: 'CPF',
        number: userCpf.replace(/\D/g, ''), // Ensure only numbers are sent
      }
    },
    back_urls: {
      success: `${normalizedAppUrl}/payment/success`,
      failure: `${normalizedAppUrl}/payment/declined`,
      pending: `${normalizedAppUrl}/payment/pending`,
    },
    auto_return: 'approved' as 'approved',
    external_reference: externalReference,
    notification_url: `${normalizedAppUrl}/api/mercadopago/webhook`,
    metadata: {
        final_maqs_array: finalMaqsArrayString,
        contract_hash: contractInfo.hash,
        contract_version: contractInfo.version,
        contract_ip: contractInfo.ip,
        user_id: userId,
        user_name: userName,
        user_email: userEmail,
        user_cpf: userCpf,
    }
  };

  if (userName) preferenceBody.payer.name = userName;
  if (userEmail) preferenceBody.payer.email = userEmail;


  try {
    const mpPreferenceClient = getMercadoPagoPreferenceClient();
    console.log("Creating Mercado Pago preference with body:", JSON.stringify(preferenceBody, null, 2));
    const result = await mpPreferenceClient.create({ body: preferenceBody });

    if (result.id && result.init_point) {
      console.log(`Mercado Pago preference created: ID ${result.id}, Init Point: ${result.init_point}`);
      return {
        paymentId: result.id, 
        status: 'pending',    
        paymentUrl: result.init_point,
      };
    } else {
      console.error("Mercado Pago preference creation response missing id or init_point:", result);
      throw new Error("Failed to create Mercado Pago payment preference: Invalid response from Mercado Pago.");
    }
  } catch (error: any) {
    console.error("Error creating Mercado Pago preference:", error.cause || error.message || error);
    if (error.cause && typeof error.cause === 'string') {
      try {
        const errorDetails = JSON.parse(error.cause);
        console.error("Mercado Pago API error details:", errorDetails);
      } catch (parseError) { /* no-op */ }
    }
    throw new Error(error.message || "Failed to create Mercado Pago payment preference.");
  }
}
