
import { NextRequest, NextResponse } from 'next/server';
import type { UserPlanData, MachineInfo } from '@/services/rtdb';
import { getFirebaseAdminDb } from '@/lib/firebase-admin'; // Import the new utility
import type { Database as AdminDatabaseType } from 'firebase-admin/database';

type PagBankSDK = {
  notifications?: { get: (notificationCode: string, options?: any) => Promise<any>; };
  transactions?: { get: (transactionId: string, options?: any) => Promise<any>; };
  criarCheckout?: (params: any) => Promise<any>; 
};

const devpagbank: PagBankSDK = (globalThis as any).devpagbank || {
  notifications: {
    get: async (notificationCode: string) => {
      console.warn("MOCK devpagbank.notifications.get called for code:", notificationCode);
      const parts = notificationCode.split('_');
      const baseId = parts[3] || 'mensal_plan';
      const userId = parts[2] || 'default_user';
      if (notificationCode.startsWith("TRANS_APPROVED_")) {
        return { data: { id: `sim_trans_${Date.now()}`, status: 'PAID', reference_id: `${userId}|${baseId}|1|1|119.90|Mensal`, amount: { value: 11990 } } };
      }
      return { data: { status: 'UNKNOWN', id: `sim_trans_${Date.now()}`, reference_id: `${userId}|${baseId}|1|1|119.90|Mensal` } };
    }
  },
  transactions: {
     get: async (transactionId: string) => {
      console.warn("MOCK devpagbank.transactions.get called for ID:", transactionId);
      const parts = transactionId.split('_');
      const baseId = parts[3] || 'mensal_plan';
      const userId = parts[2] || 'default_user';
        if (transactionId.startsWith("TRANS_APPROVED_")) {
            return { data: { id: transactionId, status: 'PAID', reference_id: `${userId}|${baseId}|1|1|119.90|Mensal`, amount: { value: 11990 } }};
        }
        return { data: { status: 'UNKNOWN', id: transactionId, reference_id: `${userId}|${baseId}|1|1|119.90|Mensal` } };
     }
  },
  criarCheckout: async (params: any) => { 
    console.warn("MOCK devpagbank.criarCheckout called. Ensure your PagBank SDK is properly integrated.");
    return {
      data: {
        id: `checkout_sim_${Date.now()}`,
        links: [ { rel: "PAY", href: `https://pagseguro.uol.com.br/checkout/payment-simulated.html?code=CH_${Date.now()}` } ],
      }
    };
  }
};

export async function POST(req: NextRequest) {
  console.log("PagBank Webhook received a POST request.");
  const currentAdminDb = await getFirebaseAdminDb();
  
  if (!currentAdminDb) {
    console.error(`PagBank Webhook: Firebase Admin DB not available. Critical error.`);
    return NextResponse.json({ error: "Webhook internal configuration error. Admin DB not available." }, { status: 503 });
  }

  try {
    const notification = await req.json();
    console.log("PagBank Webhook Notification Body:", JSON.stringify(notification, null, 2));
    
    let transactionIdToFetch;
    let notificationType;

    if (notification.notificationCode && notification.notificationType) {
        transactionIdToFetch = notification.notificationCode;
        notificationType = notification.notificationType;
        console.log(`PagBank Notification Type: ${notificationType}, Code: ${transactionIdToFetch}`);
    } else if (notification.id && notification.type === 'transaction') { // PagBank v1/v2 may send this
        transactionIdToFetch = notification.id;
        console.log(`PagBank Transaction ID from body: ${transactionIdToFetch}`);
    } else if (notification.charges && notification.charges[0] && notification.charges[0].id) { // PagBank v2 order style
        transactionIdToFetch = notification.charges[0].id; 
        console.log(`PagBank Charge ID from body (v2 style): ${transactionIdToFetch}`);
    } else {
        console.warn('PagBank webhook did not contain a recognizable transaction/notification/charge identifier.');
        return NextResponse.json({ error: 'Invalid notification format' }, { status: 400 });
    }

    if (!devpagbank.notifications?.get && !devpagbank.transactions?.get) {
        console.error("PagBank SDK methods for fetching notification/transaction details are not available.");
        return NextResponse.json({ error: 'PagBank SDK misconfigured' }, { status: 500 });
    }

    let paymentDetailsResponse;
    try {
      // PagBank SDK might require auth to be configured globally or passed per request
      const sdkAuthOptions = { Authorization: `Bearer ${process.env.PAGBANK_BEARER_TOKEN}` }; // Assuming this is how your SDK takes it
      if (notificationType === 'transaction' && devpagbank.notifications?.get && notification.notificationCode) {
        // This path seems to be for the older `notificationCode` style
        paymentDetailsResponse = await devpagbank.notifications.get(notification.notificationCode, sdkAuthOptions);
      } else if (devpagbank.transactions?.get && transactionIdToFetch) { // More general, covers direct transaction IDs and charge IDs
        paymentDetailsResponse = await devpagbank.transactions.get(transactionIdToFetch, sdkAuthOptions);
      } else {
         throw new Error("No suitable PagBank SDK method to fetch payment details based on received notification.");
      }
    } catch (sdkError: any) {
        console.error("Error fetching details from PagBank API:", sdkError.response?.data || sdkError.message);
        return NextResponse.json({ error: 'Failed to fetch payment details from PagBank' }, { status: 500 });
    }
    
    const paymentData = paymentDetailsResponse.data || paymentDetailsResponse.body; // SDKs vary
    console.log("Payment Details from PagBank API:", JSON.stringify(paymentData, null, 2));

    if (!paymentData || !paymentData.reference_id) {
      console.error('Payment details or reference_id missing from PagBank API response.');
      return NextResponse.json({ error: 'Invalid payment details from PagBank API' }, { status: 400 });
    }

    const externalRefParts = paymentData.reference_id.split('|');
    if (externalRefParts.length < 6) { 
      console.error('Invalid external_reference (reference_id) format:', paymentData.reference_id);
      return NextResponse.json({ error: 'Invalid external_reference_id' }, { status: 400 });
    }
    const [userId, basePlanId, numMachinesStr, numAccountsStr, basePriceStr, baseNameEncoded] = externalRefParts;
    const numMachines = parseInt(numMachinesStr, 10);
    const numAccounts = parseInt(numAccountsStr, 10);
    const basePlanOriginalPrice = parseFloat(basePriceStr);
    const basePlanOriginalName = decodeURIComponent(baseNameEncoded);
    const pagbankTransactionId = paymentData.id; // This is the actual PagBank transaction ID

    console.log(`Webhook details: UserID: ${userId}, BasePlanID: ${basePlanId}, Machines: ${numMachines}, Accounts: ${numAccounts}, PagBank Status: ${paymentData.status}`);

    const userRef = currentAdminDb.ref(`users/${userId}`);
    const userPlanRef = currentAdminDb.ref(`users/${userId}/plano`);
    const userAccessRef = currentAdminDb.ref(`users/${userId}/acesso_autorizado`);


    const today = new Date();
    const purchaseDate = today.toISOString().split('T')[0]; 
    let expirationDate = new Date(today);
    const currentPlanSnapshot = await userPlanRef.get();
    const currentDbPlan = currentPlanSnapshot.val() as UserPlanData | null;
    let effectivePurchaseDate = purchaseDate;

    const planCode = basePlanId.includes('mensal') ? 'PM' :
                     basePlanId.includes('trimestral') ? 'PT' :
                     basePlanId.includes('semestral') ? 'PS' :
                     basePlanId.includes('anual') ? 'PA' :
                     basePlanId; // Fallback to raw ID if not matched

    // Determine if this is a modification of an existing active/pending plan of the same type
    const isSamePlanTypeModification = 
      currentDbPlan &&
      currentDbPlan.codigo === planCode &&
      (currentDbPlan.status === 'ativo' || currentDbPlan.status === 'pendente');

    if (isSamePlanTypeModification && currentDbPlan.dtcompra && currentDbPlan.dtlimite) {
        effectivePurchaseDate = currentDbPlan.dtcompra; // Preserve original purchase date
        expirationDate = new Date(currentDbPlan.dtlimite); // Preserve original expiration cycle
        console.log(`PagBank Webhook: Modifying existing ${currentDbPlan.status} plan of same type. Preserving dtcompra: ${effectivePurchaseDate}, dtlimite: ${expirationDate.toISOString().split('T')[0]}`);
    } else {
        // New plan or changing plan type (e.g., from Mensal to Trimestral, or from expired to new)
        if (basePlanId.includes('mensal')) expirationDate.setMonth(expirationDate.getMonth() + 1);
        else if (basePlanId.includes('trimestral')) expirationDate.setMonth(expirationDate.getMonth() + 3);
        else if (basePlanId.includes('semestral')) expirationDate.setMonth(expirationDate.getMonth() + 6);
        else if (basePlanId.includes('anual')) expirationDate.setFullYear(expirationDate.getFullYear() + 1);
        else expirationDate.setMonth(expirationDate.getMonth() + 1); // Default to 1 month for unknown basePlanId
        console.log(`PagBank Webhook: New plan or type change. Purchase: ${effectivePurchaseDate}, New Expiry: ${expirationDate.toISOString().split('T')[0]}`);
    }
    
    const formattedExpirationDate = expirationDate.toISOString().split('T')[0];

    const maqs = Array.from({ length: numMachines }, (_, i) => ({
      install: false, // Default install status
      registro: `maq${i + 1}`, // Default machine identifier
      serial: "x", // Default serial
    }));

    let planDataForDB: Partial<UserPlanData> = { // Use Partial for flexibility
      codigo: planCode,
      contas: numAccounts.toString(),
      dtcompra: effectivePurchaseDate,
      dtlimite: formattedExpirationDate,
      maqs: maqs,
      qtmaq: numMachines,
      originalPrice: basePlanOriginalPrice,
      originalPlanName: basePlanOriginalName,
      // mercadoPagoPaymentId should not be set here, this is PagBank
    };

    const updates: { [key: string]: any } = {};
    
    if (paymentData.status === 'PAID' || paymentData.status === 'AUTHORIZED') { // Common PagBank success statuses
      planDataForDB.status = 'ativo';
      planDataForDB['data-ativacao'] = isSamePlanTypeModification ? (currentDbPlan?.['data-ativacao'] || purchaseDate) : purchaseDate;
      planDataForDB.pagbankTransactionId = pagbankTransactionId;
      planDataForDB.pagbankPaymentStatus = paymentData.status;
      
      updates[`users/${userId}/plano`] = planDataForDB;
      updates[`users/${userId}/acesso_autorizado`] = true;
      updates[`usersfree/${userId}`] = null; // ATOMIC UPDATE

      await currentAdminDb.ref().update(updates);
      console.log(`PagBank Webhook: User ${userId} plan ACTIVATED. Payment ID: ${pagbankTransactionId}. DB updates:`, JSON.stringify(updates, null, 2));
    } else if (paymentData.status === 'DECLINED' || paymentData.status === 'CANCELLED') {
      planDataForDB.status = 'recusado';
      planDataForDB.pagbankTransactionId = pagbankTransactionId;
      planDataForDB.pagbankPaymentStatus = paymentData.status;
      planDataForDB['data-ativacao'] = currentDbPlan?.['data-ativacao']; // Preserve original activation if modifying
      updates[`users/${userId}/plano`] = planDataForDB;
      updates[`users/${userId}/acesso_autorizado`] = false;
      await currentAdminDb.ref().update(updates);
      console.log(`PagBank Webhook: User ${userId} PagBank payment ${paymentData.status}. Plan status 'recusado'. Payment ID: ${pagbankTransactionId}. DB updates:`, JSON.stringify(updates, null, 2));
    } else if (paymentData.status === 'WAITING' || paymentData.status === 'ANALYSING') {
       // Check if this payment is already marked as PAID in our DB. If so, don't revert.
       if (currentDbPlan && currentDbPlan.pagbankTransactionId === pagbankTransactionId && currentDbPlan.status === 'ativo' && currentDbPlan.pagbankPaymentStatus === 'PAID') {
         console.log(`PagBank Webhook: Payment ID ${pagbankTransactionId} is already 'PAID' (status 'ativo') in DB. Ignoring incoming '${paymentData.status}' status.`);
         return NextResponse.json({ received: true, message: "Skipped redundant pending update for already approved payment." }, { status: 200 });
       }
      planDataForDB.status = 'pendente';
      planDataForDB.pagbankTransactionId = pagbankTransactionId;
      planDataForDB.pagbankPaymentStatus = paymentData.status;
      planDataForDB['data-ativacao'] = currentDbPlan?.['data-ativacao']; // Preserve original activation
      updates[`users/${userId}/plano`] = planDataForDB;
      updates[`users/${userId}/acesso_autorizado`] = false; // Access remains false while pending
      await currentAdminDb.ref().update(updates);
      console.log(`PagBank Webhook: User ${userId} PagBank payment is ${paymentData.status}. Plan status 'pendente'. Payment ID: ${pagbankTransactionId}. DB updates:`, JSON.stringify(updates, null, 2));
    } else {
      // Handle other statuses or log them
      console.warn(`PagBank Webhook: Unhandled PagBank payment status: ${paymentData.status} for transaction ID ${pagbankTransactionId}`);
      planDataForDB.status = paymentData.status || 'desconhecido'; // Store the raw status
      planDataForDB.pagbankTransactionId = pagbankTransactionId;
      planDataForDB.pagbankPaymentStatus = paymentData.status || 'desconhecido';
      planDataForDB['data-ativacao'] = currentDbPlan?.['data-ativacao'];
      updates[`users/${userId}/plano`] = planDataForDB;
      
      // Decide on acesso_autorizado based on whether the current plan was active
      const userAccessSnapshot = await userAccessRef.get();
      if (userAccessSnapshot.val() !== false) { // Only change to false if not already false, to avoid redundant writes
         updates[`users/${userId}/acesso_autorizado`] = false;
         console.log(`PagBank Webhook: User ${userId} PagBank payment status ${paymentData.status} (unhandled). acesso_autorizado set/kept as false. DB updates:`, JSON.stringify(updates, null, 2));
      }
      await currentAdminDb.ref().update(updates);
    }

    return NextResponse.json({ received: true, processedPaymentId: pagbankTransactionId }, { status: 200 });

  } catch (error: any) {
    console.error(`PagBank Webhook: Error processing webhook:`, error.message, error.stack);
    return NextResponse.json({ error: 'PagBank webhook processing error', details: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  console.log("PagBank Webhook received a GET request.");
  const notificationCode = req.nextUrl.searchParams.get('notificationCode');
  const notificationType = req.nextUrl.searchParams.get('notificationType');

  if (notificationCode && notificationType) {
    // This is likely PagBank's way of testing the endpoint or a direct redirect
    console.log(`PagBank GET webhook: Type: ${notificationType}, Code: ${notificationCode}.`);
    // You might want to fetch details here too if your flow requires GET to process,
    // but typically webhooks are POST.
    return NextResponse.json({ message: "PagBank GET Webhook received.", notificationCode, notificationType }, { status: 200 });
  }
  return NextResponse.json({ message: "PagBank Webhook endpoint is active." }, { status: 200 });
}

    