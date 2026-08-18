
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import { getFirebaseAdmin, getFirebaseAdminDb } from '@/lib/firebase-admin';
import type { Database as AdminDatabaseType } from 'firebase-admin/database';
import type { UserPlanData, MachineInfo } from '@/services/rtdb';

const mpClient = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || "", 
  options: { timeout: 10000 }
});
const paymentSdkInstance = new Payment(mpClient);
const WEBHOOK_SECRET = process.env.MERCADOPAGO_WEBHOOK_SECRET;

/**
 * Função principal para processar a notificação de pagamento e atualizar o DB.
 * Esta função é chamada de forma assíncrona (fire-and-forget) pela rota POST.
 */
async function processPaymentNotification(paymentId: string, currentAdminDb: AdminDatabaseType) {
    const startedAt = new Date().toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" });
    console.log(`Mercado Pago Webhook: Processing payment notification for ID: ${paymentId}. Started at: ${startedAt}`);

    try {
        const paymentDetails = await paymentSdkInstance.get({ id: Number(paymentId) });
        console.log(`Mercado Pago Webhook: Payment Details from MP API for ID ${paymentId}:`, JSON.stringify(paymentDetails, null, 2));

        if (!paymentDetails || !paymentDetails.external_reference) {
          console.error('Mercado Pago Webhook: Payment details or external_reference missing from Mercado Pago response for payment ID:', paymentId);
          return;
        }

        if (!paymentDetails.metadata) {
            console.error(`Mercado Pago Webhook: CRITICAL - metadata is missing for payment ID: ${paymentId}. Cannot process this notification further.`);
            return;
        }
        
        const externalRefParts = String(paymentDetails.external_reference).split('|');
        if (externalRefParts.length < 6) {
          console.error('Mercado Pago Webhook: Invalid external_reference format in MP payment:', paymentDetails.external_reference, 'for payment ID:', paymentId);
          return;
        }

        const [
          userId,
          basePlanId,
          numMachinesStr,
          numAccountsStr,
          basePlanOriginalPriceStr,
          basePlanOriginalNameEncoded
        ] = externalRefParts;

        if (!userId) {
          console.error(`Mercado Pago Webhook: Parsed userId is empty or undefined from external_reference: '${paymentDetails.external_reference}' for payment ID: ${paymentId}`);
          return;
        }

        const numMachines = parseInt(numMachinesStr, 10);
        const numAccounts = parseInt(numAccountsStr, 10);
        const basePlanOriginalPrice = parseFloat(basePlanOriginalPriceStr);
        const basePlanOriginalName = decodeURIComponent(basePlanOriginalNameEncoded);
        
        let finalMaqsArray: MachineInfo[];
        const finalMaqsArrayString = paymentDetails.metadata?.final_maqs_array;

        if (finalMaqsArrayString && typeof finalMaqsArrayString === 'string') {
            try {
                finalMaqsArray = JSON.parse(finalMaqsArrayString);
                if (!Array.isArray(finalMaqsArray)) {
                    console.warn(`Webhook: final_maqs_array metadata for user ${userId}, payment ${paymentId} is not an array. Falling back to default.`);
                    finalMaqsArray = Array.from({ length: numMachines }, (_, i) => ({ install: false, registro: `maq${i + 1}`, serial: "x" }));
                }
            } catch (e: any) {
                console.error(`Webhook: Error parsing final_maqs_array metadata for user ${userId}, payment ${paymentId}. Falling back. Error:`, e.message);
                finalMaqsArray = Array.from({ length: numMachines }, (_, i) => ({ install: false, registro: `maq${i + 1}`, serial: "x" }));
            }
        } else {
            console.log(`Webhook: No final_maqs_array in metadata for user ${userId}, payment ${paymentId}. Generating default maqs array.`);
            finalMaqsArray = Array.from({ length: numMachines }, (_, i) => ({ install: false, registro: `maq${i + 1}`, serial: "x" }));
        }
        
        console.log(`Mercado Pago Webhook Parsed Details: UserID: ${userId}, BasePlanID: ${basePlanId}, Machines: ${numMachines}, Accounts: ${numAccounts}, OriginalBasePrice: ${basePlanOriginalPrice}, OriginalBaseName: ${basePlanOriginalName}, MP Payment Status: ${paymentDetails.status}, Payment ID: ${paymentId}`);
        
        const userPlanRef = currentAdminDb.ref(`users/${userId}/plano`);
        const currentPlanSnapshot = await userPlanRef.once('value');
        const currentDbPlan = currentPlanSnapshot.val() as UserPlanData | null;

        const today = new Date();
        const purchaseDate = today.toISOString().split('T')[0]; 
        
        const planCode = basePlanId.includes('mensal') ? 'PM' :
                      basePlanId.includes('trimestral') ? 'PT' :
                      basePlanId.includes('semestral') ? 'PS' :
                      basePlanId.includes('anual') ? 'PA' :
                      basePlanId; 

        let effectivePurchaseDate = purchaseDate;
        let expirationDate = new Date(today); 
        
        const isSamePlanTypeModification = 
          currentDbPlan &&
          currentDbPlan.codigo === planCode &&
          (currentDbPlan.status === 'ativo' || currentDbPlan.status === 'pendente');

        if (isSamePlanTypeModification && currentDbPlan.dtcompra && currentDbPlan.dtlimite) {
            effectivePurchaseDate = currentDbPlan.dtcompra; 
            expirationDate = new Date(currentDbPlan.dtlimite); 
            console.log(`Mercado Pago Webhook: Modifying existing ${currentDbPlan.status} plan of same type. Preserving dtcompra: ${effectivePurchaseDate}, dtlimite: ${expirationDate.toISOString().split('T')[0]}`);
        } else {
            if (basePlanId.includes('mensal')) expirationDate.setMonth(expirationDate.getMonth() + 1);
            else if (basePlanId.includes('trimestral')) expirationDate.setMonth(expirationDate.getMonth() + 3);
            else if (basePlanId.includes('semestral')) expirationDate.setMonth(expirationDate.getMonth() + 6);
            else if (basePlanId.includes('anual')) expirationDate.setFullYear(expirationDate.getFullYear() + 1);
            else expirationDate.setMonth(expirationDate.getMonth() + 1); 
            console.log(`Mercado Pago Webhook: New plan or type change. Purchase: ${effectivePurchaseDate}, New Expiry: ${expirationDate.toISOString().split('T')[0]}`);
        }
        
        const formattedExpirationDate = expirationDate.toISOString().split('T')[0];
        const updates: { [key: string]: any } = {};
        
        const paymentStatus = paymentDetails.status || 'unknown';

        if (paymentStatus === 'approved') {
          const planDataForDB: UserPlanData = {
              codigo: planCode,
              contas: numAccounts.toString(),
              dtcompra: effectivePurchaseDate, 
              dtlimite: formattedExpirationDate,
              maqs: finalMaqsArray,
              qtmaq: numMachines,
              status: 'ativo', 
              originalPrice: basePlanOriginalPrice,
              originalPlanName: basePlanOriginalName,
              mercadoPagoPaymentId: paymentId,
              mercadoPagoPaymentStatus: 'approved',
              'data-ativacao': isSamePlanTypeModification ? (currentDbPlan?.['data-ativacao'] || purchaseDate) : purchaseDate,
          };
          updates[`users/${userId}/plano`] = planDataForDB;
          updates[`users/${userId}/acesso_autorizado`] = true;
          updates[`usersfree/${userId}`] = null;
          
          const { metadata } = paymentDetails;
          if (metadata && metadata.user_cpf) {
              updates[`users/${userId}/cpf`] = metadata.user_cpf;
          }

          if (metadata && metadata.contract_hash && metadata.contract_version && metadata.contract_ip) {
              const contractsRef = currentAdminDb.ref(`contratos/${userId}`);
              const contractsSnapshot = await contractsRef.orderByChild('hash-termos').equalTo(metadata.contract_hash).once('value');
              
              if (contractsSnapshot.exists()) {
                  console.log(`Mercado Pago Webhook: Contract with hash ${metadata.contract_hash} already exists for user ${userId}. Skipping contract creation.`);
              } else {
                    const allContractsSnapshot = await currentAdminDb.ref(`contratos/${userId}`).once('value');
                    const existingContractsCount = allContractsSnapshot.exists() ? allContractsSnapshot.numChildren() : 0;
                    const newContractId = `hash-${existingContractsCount + 1}`;
                    
                    const contractObjectForDb = {
                        'versao-termos': metadata.contract_version,
                        'data-hora-aceite': new Date().toLocaleString("pt-BR", { timeZone: 'America/Sao_Paulo' }),
                        'ip': metadata.contract_ip,
                        'codigo-plano': planCode,
                        'email': metadata.user_email || paymentDetails.payer?.email || 'Não informado',
                        'nome': metadata.user_name || paymentDetails.payer?.first_name || 'Não informado',
                        'cpf': metadata.user_cpf || 'Não informado',
                        'hash-termos': metadata.contract_hash,
                        'periodo-plano': basePlanId.includes('anual') ? '365 dias' : (basePlanId.includes('semestral') ? '180 dias' : (basePlanId.includes('trimestral') ? '90 dias' : '30 dias'))
                    };
                    updates[`contratos/${userId}/${newContractId}`] = contractObjectForDb;
                    console.log(`Mercado Pago Webhook: Contract node prepared for user ${userId}, contract ID: ${newContractId}.`);
              }
          } else {
              console.warn(`Mercado Pago Webhook: Could not create contract node for user ${userId}. Metadata missing contract info.`);
          }

          console.log("Mercado Pago Webhook: Preparing to write 'approved' atomic updates for paymentId " + paymentId + ":", JSON.stringify(updates, null, 2));
          await currentAdminDb.ref().update(updates);
          console.log(`Mercado Pago Webhook: User ${userId} plan ACTIVATED. Payment ID: ${paymentId}. acesso_autorizado: true. Free trial node removed.`);

        } else if (['rejected', 'cancelled', 'refunded', 'charged_back'].includes(paymentStatus)) {
            if (currentDbPlan && currentDbPlan.mercadoPagoPaymentId === paymentId) {
                const planDataForDB: UserPlanData = {
                    ...(currentDbPlan as UserPlanData),
                    status: 'recusado', 
                    mercadoPagoPaymentStatus: paymentStatus,
                };
                updates[`users/${userId}/plano`] = planDataForDB;
                updates[`users/${userId}/acesso_autorizado`] = false;
                console.log("Mercado Pago Webhook: Preparing to write 'rejected/cancelled' updates for paymentId " + paymentId + ":", JSON.stringify(updates, null, 2));
                await currentAdminDb.ref().update(updates);
                console.log(`Mercado Pago Webhook: User ${userId} MP payment ${paymentStatus}. Plan status 'recusado'. acesso_autorizado: false. Payment ID: ${paymentId}.`);
            } else {
                console.log(`Mercado Pago Webhook: Received rejection for payment ID ${paymentId}, but current DB plan does not match. No DB update made for this event.`);
            }

        } else if (['pending', 'in_process', 'in_mediation'].includes(paymentStatus)) {
            if (currentDbPlan &&
                currentDbPlan.mercadoPagoPaymentId === paymentId && 
                (currentDbPlan.status === 'ativo' || currentDbPlan.mercadoPagoPaymentStatus === 'approved')
               ) {
                console.log(`Mercado Pago Webhook: Payment ID ${paymentId} already has a final or approved MP status ('${currentDbPlan.status}', MP: '${currentDbPlan.mercadoPagoPaymentStatus}') in DB. Ignoring incoming '${paymentStatus}' status.`);
            } else {
                const planDataForDB: UserPlanData = {
                    codigo: planCode,
                    contas: numAccounts.toString(),
                    dtcompra: currentDbPlan?.dtcompra || effectivePurchaseDate,
                    dtlimite: currentDbPlan?.dtlimite || formattedExpirationDate,
                    maqs: finalMaqsArray, 
                    qtmaq: numMachines,
                    status: 'pendente', 
                    originalPrice: basePlanOriginalPrice,
                    originalPlanName: basePlanOriginalName,
                    mercadoPagoPaymentId: paymentId,
                    mercadoPagoPaymentStatus: paymentStatus, 
                    'data-ativacao': currentDbPlan?.['data-ativacao'],
                };
                updates[`users/${userId}/plano`] = planDataForDB;
                updates[`users/${userId}/acesso_autorizado`] = false; 
                console.log("Mercado Pago Webhook: Preparing to write 'pending' updates for paymentId " + paymentId + ":", JSON.stringify(updates, null, 2));
                await currentAdminDb.ref().update(updates);
                console.log(`Mercado Pago Webhook: User ${userId} MP payment is ${paymentStatus}. Plan status 'pendente'. acesso_autorizado: false. Payment ID: ${paymentId}.`);
            }
        
        } else { 
            if (currentDbPlan && currentDbPlan.mercadoPagoPaymentId === paymentId && currentDbPlan.status === 'ativo') {
                console.warn(`Mercado Pago Webhook: Received unhandled status '${paymentStatus}' for payment ID ${paymentId}, but DB plan is already 'ativo'. No status change made.`);
            } else {
                const planDataForDB: Partial<UserPlanData> = {
                    ...(currentDbPlan || {}),
                    codigo: planCode,
                    contas: numAccounts.toString(),
                    dtcompra: currentDbPlan?.dtcompra || effectivePurchaseDate,
                    dtlimite: currentDbPlan?.dtlimite || formattedExpirationDate,
                    maqs: finalMaqsArray, 
                    qtmaq: numMachines,
                    status: paymentStatus === 'cancelled' ? 'recusado' : paymentStatus,
                    originalPrice: basePlanOriginalPrice,
                    originalPlanName: basePlanOriginalName,
                    mercadoPagoPaymentId: paymentId,
                    mercadoPagoPaymentStatus: paymentStatus, 
                    'data-ativacao': currentDbPlan?.['data-ativacao'],
                };
                updates[`users/${userId}/plano`] = planDataForDB;
                if (currentDbPlan?.status !== 'ativo' && paymentStatus !== 'approved') {
                   updates[`users/${userId}/acesso_autorizado`] = false; 
                }
                console.warn("Mercado Pago Webhook: Preparing to write unhandled MP payment status for paymentId " + paymentId + ":", paymentStatus, JSON.stringify(updates, null, 2));
                await currentAdminDb.ref().update(updates);
                console.warn(`Mercado Pago Webhook: Unhandled MP payment status: ${paymentStatus} for payment ID ${paymentId}. Plan updated.`);
            }
        }

        const finishedAt = new Date().toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" });
        const paymentProcessedRef = currentAdminDb.ref(`pagamentos_processados/${paymentId}`);
        const paymentProcessedData = {
            mpPaymentId: paymentId,
            status: paymentStatus, 
            startedAt: startedAt,
            finishedAt: finishedAt,
            finalPlanCode: planCode, 
            contractHash: paymentDetails.metadata?.contract_hash || null,
        };

        await paymentProcessedRef.set(paymentProcessedData);
        console.log(`Mercado Pago Webhook: Registered payment ${paymentId} in 'pagamentos_processados'. Final Status: ${paymentStatus}`);
        
        return;

    } catch (error: any) {
        console.error(`Mercado Pago Webhook: CRITICAL ASYNC PROCESSING ERROR for payment ID ${paymentId}:`, error.message, error.stack);
        return;
    }
}


export async function POST(req: NextRequest) {
  console.log("Mercado Pago Webhook received a POST request.");
  
  let currentAdminDb: AdminDatabaseType;
  try {
      const admin = await getFirebaseAdmin();
      currentAdminDb = admin.db;
  } catch(initError: any) {
      const errorMsg = "Mercado Pago Webhook: Firebase Admin DB not available. Critical error.";
      console.error(errorMsg, initError.message);
      return NextResponse.json({ error: "Webhook internal configuration error." }, { status: 503 });
  }

  try {
    const rawBody = await req.text(); 
    let notification;
    try {
        notification = JSON.parse(rawBody);
    } catch (parseError: any) {
        console.error("Mercado Pago Webhook: Failed to parse request body as JSON:", parseError.message, "Raw body:", rawBody);
        return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    console.log("Mercado Pago Webhook Full Notification Body:", JSON.stringify(notification, null, 2));

    const signatureHeader = req.headers.get('x-signature');
    if (!WEBHOOK_SECRET) {
        console.warn('Mercado Pago Webhook: WEBHOOK_SECRET is not configured. Skipping signature verification. THIS IS INSECURE FOR PRODUCTION.');
    } else if (signatureHeader && WEBHOOK_SECRET) {
        console.log("Mercado Pago Webhook: x-signature header present. Signature verification would be implemented here.");
    } else if (WEBHOOK_SECRET) {
        console.warn('Mercado Pago Webhook: x-signature header missing, but WEBHOOK_SECRET is configured. In a production environment, this might be rejected.');
    }


    let paymentIdToProcess: string | null = null;

    if (notification.type === 'payment' && notification.data && notification.data.id) {
      paymentIdToProcess = String(notification.data.id);
      console.log(`Mercado Pago Webhook: Extracted paymentId '${paymentIdToProcess}' from notification.type='payment' and data.id`);
    } else if (notification.topic === 'payment' && notification.resource) {
        if (typeof notification.resource === 'string' && /^\d+$/.test(notification.resource)) {
            paymentIdToProcess = notification.resource; 
            console.log(`Mercado Pago Webhook: Extracted paymentId '${paymentIdToProcess}' from notification.topic='payment' and resource (direct ID)`);
        } else if (typeof notification.resource === 'string' && notification.resource.includes('/v1/payments/')) {
            const parts = notification.resource.split('/');
            const potentialId = parts[parts.length -1];
            if (/^\d+$/.test(potentialId)) {
                paymentIdToProcess = potentialId;
                console.log(`Mercado Pago Webhook: Extracted paymentId '${paymentIdToProcess}' from notification.topic='payment' and resource (URL)`);
            }
        }
    } else if (notification.type === 'merchant_order') {
      console.log("Mercado Pago Webhook: Received 'merchant_order' notification. Awaiting payment update. Resource:", JSON.stringify(notification.resource));
      return NextResponse.json({ received: true, message: "Merchant order notification acknowledged, awaiting payment update." }, { status: 200 });
    }
    

    if (paymentIdToProcess) {
        processPaymentNotification(paymentIdToProcess, currentAdminDb)
            .catch(err => {
                console.error(`ERROR PROCESSING PAYMENT ${paymentIdToProcess} ASYNC:`, err.message);
            });

        return NextResponse.json({ received: true, message: "Processing started asynchronously." }, { status: 200 });
    } else {
      console.log("Mercado Pago Webhook received, but not a recognized payment update format for ID extraction. Type:", notification.type, "Topic:", notification.topic, "Data/Resource:", JSON.stringify(notification.data || notification.resource));
      return NextResponse.json({ error: "Unrecognized notification format or missing payment ID" }, { status: 400 });
    }

  } catch (error: any) {
    console.error(`Mercado Pago Webhook: Error processing webhook:`, error.message, error.stack);
    return NextResponse.json({ error: 'Webhook processing error', details: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  console.log("Mercado Pago Webhook received a GET request (usually for verification).");
  return NextResponse.json({ message: "Mercado Pago webhook is active." });
}
