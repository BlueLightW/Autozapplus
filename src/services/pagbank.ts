// This file is intended to be used on the SERVER-SIDE ONLY

// Assuming 'devpagbank' is your SDK instance.
// If it's a specific import, adjust accordingly e.g., import devpagbank from '@api/devpagbank';
// Make sure this SDK is properly configured with necessary credentials if not passed directly in calls.
// For this example, we'll pass the Authorization token directly as per your snippet.
// import devpagbank from '@api/devpagbank'; // Uncomment or replace if needed

// Placeholder for the PagBank SDK type. Replace with actual types from your SDK.
type PagBankSDK = {
  criarCheckout: (params: any) => Promise<any>;
  // Add other necessary methods like:
  // notifications?: { get: (notificationCode: string) => Promise<any>; };
  // transactions?: { get: (transactionId: string) => Promise<any>; };
};

// Mocking the devpagbank object if not available globally or via import.
// In a real scenario, ensure this is correctly imported/initialized.
const devpagbank: PagBankSDK = (globalThis as any).devpagbank || {
  criarCheckout: async (params: any) => {
    console.warn("Mock devpagbank.criarCheckout called. Ensure your PagBank SDK is properly integrated.");
    // Simulate a successful response for prototyping
    return {
      data: {
        id: `checkout_sim_${Date.now()}`,
        //https://sandbox.api.pagseguro.com/checkout/payment.html?code=CH_${Date.now()}
        links: [
          { rel: "PAY", href: ` https://pagamento.pagseguro.uol.com.br/pagamento?code=CH_${Date.now()}` },
          { rel: "SELF", href: `https://sandbox.api.pagseguro.com/checkouts/chk_sim_${Date.now()}` }
        ],
        // ... other potential fields
      }
    };
  },
  // Example: transactions.get: async (transactionId: string) => { ... }
};


const PAGBANK_BEARER_TOKEN = process.env.PAGBANK_BEARER_TOKEN;

export interface PagBankPaymentResult {
  checkoutId: string;
  paymentUrl?: string;
}

// Matches the params from your actions.ts for consistency
export interface CreatePagBankCheckoutParams {
  userId: string;
  basePlanId: string;
  planName: string;
  totalPrice: number;
  numMachines: number;
  numAccounts: number;
  userEmail?: string | null;
  userName?: string | null;
}

export async function createPagbankCheckout({
  userId,
  basePlanId,
  planName,
  totalPrice,
  numMachines,
  numAccounts,
  userEmail,
  userName,
}: CreatePagBankCheckoutParams): Promise<PagBankPaymentResult> {
  if (!PAGBANK_BEARER_TOKEN) {
    throw new Error("PagBank Bearer Token is not configured.");
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
  const normalizedAppUrl = appUrl.endsWith('/') ? appUrl.slice(0, -1) : appUrl;

  // PagBank usually requires amounts in cents
  const totalPriceInCents = Math.round(totalPrice * 100);

  // This reference ID will be used to link the payment back to your system
  const externalReference = `${userId}|${basePlanId}|${numMachines}|${numAccounts}`;
  if (externalReference.length > 200) { // PagBank reference_id typically has a limit (e.g., 200 chars)
    console.warn("PagBank external reference (reference_id) might be too long:", externalReference);
    // Consider shortening or hashing if necessary
  }

  const checkoutPayload = {
    // This structure is an assumption based on common PagBank API patterns.
    // You MUST verify this against your specific PagBank SDK/API documentation.
    reference_id: externalReference.substring(0, 200), // Ensure it doesn't exceed limits
    customer: {
      name: userName || `Usuário ${userId.substring(0,5)}`, // PagBank usually requires name
      email: userEmail || `user-${userId}@example.com`, // And email
      // tax_id: "00000000000", // CPF/CNPJ - Often required for BRL transactions. Add a placeholder or collect it.
    },
    items: [
      {
        reference_id: basePlanId,
        name: planName.substring(0, 128), // Max length for item name
        quantity: 1,
        unit_amount: totalPriceInCents,
      },
    ],
    // PagBank often uses an array for notification URLs
    notification_urls: [`${normalizedAppUrl}/api/pagbank/webhook`],
    // Redirect URL after payment (PagBank might handle success/failure/pending via query params on this URL)
    redirect_url: `${normalizedAppUrl}/payment/success`, // Or a generic "thank you" page
    // You might need to configure payment methods, installments, etc.
    // payment_methods: { ... }
  };

  try {
    console.log("Creating PagBank checkout with payload:", JSON.stringify(checkoutPayload, null, 2));

    // The user's example `devpagbank.criarCheckout({accept: '/', Authorization: '...' })`
    // suggests headers might be passed within the options object. This is unusual.
    // A more common SDK pattern would be to configure the client with the token
    // or have a dedicated way to pass headers.
    // I'll follow the user's snippet style but this might need adjustment.
    const pagbankRequestOptions = {
      ...checkoutPayload, // The actual body
      // Headers, if your SDK takes them this way:
      // headers: {
      //   'Authorization': `Bearer ${PAGBANK_BEARER_TOKEN}`,
      //   'Content-Type': 'application/json',
      //   // Other PagBank specific headers like idempotency keys might be needed
      // }
      // Or if it's a direct part of the first argument as in the snippet:
      Authorization: `Bearer ${PAGBANK_BEARER_TOKEN}`, // As per user's snippet
      accept: '*/*', // As per user's snippet, though usually Content-Type is for request
    };


    const response = await devpagbank.criarCheckout(pagbankRequestOptions);
    const responseData = response.data || response.body; // SDKs vary

    console.log("PagBank checkout creation response:", JSON.stringify(responseData, null, 2));

    if (responseData && responseData.id && responseData.links) {
      const paymentLink = responseData.links.find((link: any) => link.rel === 'PAY' || link.media === 'text/html');
      if (paymentLink && paymentLink.href) {
        return {
          checkoutId: responseData.id,
          paymentUrl: paymentLink.href,
        };
      }
      throw new Error("Payment URL not found in PagBank response links.");
    } else {
      throw new Error("Failed to create PagBank checkout: Invalid response structure from PagBank.");
    }
  } catch (error: any) {
    console.error("Error creating PagBank checkout:", error.response?.data || error.message || error);
    // Log more detailed error if available from PagBank SDK
    if (error.response && error.response.data && error.response.data.error_messages) {
        console.error("PagBank API error messages:", error.response.data.error_messages);
        const firstError = error.response.data.error_messages[0];
        throw new Error(`PagBank Error: ${firstError.description} (Code: ${firstError.code})`);
    }
    throw new Error(error.message || "Failed to create PagBank checkout preference.");
  }
}
