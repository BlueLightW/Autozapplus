
'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth';
import { app as firebaseApp, rtdb } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle, Minus, Plus, Info, Lock, CheckSquare, PackageCheck, Hourglass, HelpCircle, FileText, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { handlePayment, getPlansAndPricing } from '@/app/actions';
import type { UserPlanData as RTDBUserPlanData, MachineInfo } from '@/services/rtdb';
import type { SignaturePlan, PricingConfig } from '@/types';
import { ref, get } from 'firebase/database';
import Link from 'next/link';
import { isValidCPF, formatCPF } from '@/lib/utils';

const MACHINE_DISCOUNT_THRESHOLD = 3;
const ACCOUNT_DISCOUNT_THRESHOLD = 2;
const MAX_ACCOUNTS_PER_MACHINE = 5;

interface PrepaymentPlanInfo {
  id: string;
  name: string;
  price: number;
  currency: string;
}

interface CalculatedPriceDetails {
  basePlanDisplayPrice: number;
  additionalMachineCost: number;
  additionalAccountCost: number;
  machineDiscount: number;
  accountDiscount: number;
  finalTotalPriceForNewConfig: number;
}

const getPlanNameFromCode = (code: string | undefined): string => {
    if (!code) return "Plano Desconhecido";
    switch (code.toUpperCase()) {
      case "PM": return "Mensal";
      case "PT": return "Trimestral";
      case "PS": return "Semestral";
      case "PA": return "Anual";
      case "TESTE": return "Plano de Teste Gratuito";
      default: return "Plano Personalizado (" + code + ")";
    }
};

export default function PrepaymentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const [allPlans, setAllPlans] = useState<SignaturePlan[]>([]);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig | null>(null);
  const [basePlanInfo, setBasePlanInfo] = useState<PrepaymentPlanInfo | null>(null);
  const [numMachines, setNumMachines] = useState(1);
  const [numAccounts, setNumAccounts] = useState(1);
  const [userCpf, setUserCpf] = useState('');
  
  const [readTerms, setReadTerms] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [isModification, setIsModification] = useState(false);
  const [currentDbPlanData, setCurrentDbPlanData] = useState<RTDBUserPlanData | null>(null);
  const [initialMaqs, setInitialMaqs] = useState<MachineInfo[]>([]);
  const [machinesToKeepRegistro, setMachinesToKeepRegistro] = useState<string[]>([]);

  useEffect(() => {
    if (!firebaseApp) {
      setPageError("Firebase app não inicializado. Por favor, atualize a página.");
      setAuthChecked(true);
      setPageLoading(false);
      return;
    }
    const authInstance = getAuth(firebaseApp);
    const unsubscribe = onAuthStateChanged(authInstance, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthChecked(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchPlansAndPricingConfig() {
      try {
        const { plans, pricingConfig: fetchedConfig } = await getPlansAndPricing();
        if (plans.length === 0) {
          console.warn("Prepayment: Nenhum plano de assinatura encontrado.");
        }
        setAllPlans(plans);
        setPricingConfig(fetchedConfig);

        if (!fetchedConfig) {
            console.warn("Prepayment: Pricing config not fetched, using defaults.");
        }
      } catch (e: any) {
        console.error("Prepayment: Erro ao buscar planos/configuração:", e);
        setPageError(e.message || "Erro ao carregar configurações de planos.");
        setAllPlans([]);
        const { pricingConfig: defaultPricing } = await getPlansAndPricing();
        setPricingConfig(defaultPricing);
      }
    }
    fetchPlansAndPricingConfig();
  }, []);

  useEffect(() => {
    async function setupPageData() {
      const planIdParam = searchParams.get('id');
      const planNameParam = searchParams.get('name');
      const planPriceStrParam = searchParams.get('price');
      const currentMachinesParamVal = searchParams.get('currentMachines');
      const currentAccountsParamVal = searchParams.get('currentAccounts');
      const existingMaqsDataString = searchParams.get('existingMaqsData');

      if (!authChecked || ((allPlans.length === 0 || !pricingConfig) && !(planIdParam && planNameParam && planPriceStrParam) && !pageError)) {
        setPageLoading(true);
        return;
      }
      
      setPageLoading(true);

      if (!user) {
        toast({ title: "Login Necessário", description: "Faça login para configurar seu plano.", variant: "default" });
        const queryString = searchParams.toString();
        router.push(`/login?redirect=/payment/prepayment%3F${encodeURIComponent(queryString)}`);
        return;
      }
      
      if (user && rtdb) {
        const planRef = ref(rtdb, `users/${user.uid}/plano`);
        const planSnapshot = await get(planRef);
        if (planSnapshot.exists() && planSnapshot.val().status === 'pendente') {
            setPageError("Seu plano atual está com pagamento pendente. Por favor, aguarde a confirmação ou entre em contato com o suporte antes de fazer uma nova compra ou modificação.");
            setPageLoading(false);
            return;
        }
      }

      let resolvedBasePlanInfo: PrepaymentPlanInfo | null = null;

      if (planIdParam && planNameParam && planPriceStrParam) {
        const basePrice = parseFloat(planPriceStrParam);
        if (isNaN(basePrice)) {
          setPageError("Preço do plano base inválido. Selecione um plano novamente.");
          if (!pageError) router.push('/#plans');
          setPageLoading(false);
          return;
        }
        resolvedBasePlanInfo = { id: planIdParam, name: planNameParam, price: basePrice, currency: 'BRL' };
      } else if (planIdParam && allPlans.length > 0) {
        const foundPlan = allPlans.find(p => p.id === planIdParam);
        if (foundPlan) {
          resolvedBasePlanInfo = { id: foundPlan.id, name: foundPlan.name, price: foundPlan.price, currency: foundPlan.currency || 'BRL' };
        }
      }
      
      if (!resolvedBasePlanInfo) {
         if ((allPlans.length > 0 || pageError) || (!planIdParam && !planNameParam && !planPriceStrParam)) {
          setPageError("Informações do plano base incompletas ou plano não encontrado. Por favor, selecione um plano novamente.");
          if (!pageError) router.push('/#plans');
        }
        setPageLoading(false); 
        return;
      }
      setBasePlanInfo(resolvedBasePlanInfo);

      if (rtdb && user) {
        const userPlanRef = ref(rtdb, `users/${user.uid}/plano`);
        const paidSnapshot = await get(userPlanRef);

        if (paidSnapshot.exists()) {
          const dbPlanData = paidSnapshot.val() as RTDBUserPlanData;
          setCurrentDbPlanData(dbPlanData);
          const maqsDataFromParamOrDb = existingMaqsDataString ? JSON.parse(decodeURIComponent(existingMaqsDataString)) : (dbPlanData.maqs || []);
          setInitialMaqs(maqsDataFromParamOrDb);
          
          const currentMachinesFromDB = dbPlanData.qtmaq || 1;
          const currentMachines = parseInt(currentMachinesParamVal || '', 10) || currentMachinesFromDB;

          if (currentMachines < maqsDataFromParamOrDb.length) {
             setMachinesToKeepRegistro(maqsDataFromParamOrDb.slice(0, currentMachines).map((m: MachineInfo) => m.registro));
          } else {
             setMachinesToKeepRegistro(maqsDataFromParamOrDb.map((m: MachineInfo) => m.registro));
          }
          
        } else if (!currentMachinesParamVal) { 
            const userFreeTrialRef = ref(rtdb, `usersfree/${user.uid}/plano`);
            const freeTrialSnapshot = await get(userFreeTrialRef);
            if (freeTrialSnapshot.exists()) {
                const trialData = freeTrialSnapshot.val() as RTDBUserPlanData;
                const trialStatus = trialData.status?.toLowerCase();
                const trialExpiry = new Date(trialData.dtlimite || 0);
                if (trialStatus === 'teste' && trialExpiry > new Date()) {
                    toast({
                        title: "Teste Gratuito Ativo",
                        description: "Você possui um teste gratuito ativo. Comprar um plano irá substituí-lo.",
                        variant: "default",
                        duration: 7000,
                    });
                }
            }
        }
      }
      
      if (currentMachinesParamVal && currentAccountsParamVal) {
        setIsModification(true);
        const machines = parseInt(currentMachinesParamVal, 10) || 1;
        const accounts = parseInt(currentAccountsParamVal, 10) || 1;
        setNumMachines(machines);
        setNumAccounts(accounts);
      } else {
        setIsModification(false);
        setNumMachines(1);
        setNumAccounts(1);
        setInitialMaqs([]); 
      }

      setPageLoading(false);
    }

     if (authChecked && (allPlans.length > 0 || pageError || (searchParams.get('id') && searchParams.get('name') && searchParams.get('price'))) && pricingConfig) {
      setupPageData();
    }

  }, [authChecked, user, searchParams, router, toast, allPlans, pageError, pricingConfig]);

  const minMachinesForCurrentPlan = useMemo(() => {
    if (isModification && currentDbPlanData && (currentDbPlanData.status === 'ativo' || currentDbPlanData.status === 'pendente')) {
      return Number(currentDbPlanData.qtmaq) || 1;
    }
    return 1;
  }, [isModification, currentDbPlanData]);

  const minAccountsForCurrentPlan = useMemo(() => {
    if (isModification && currentDbPlanData && (currentDbPlanData.status === 'ativo' || currentDbPlanData.status === 'pendente')) {
      return parseInt(currentDbPlanData.contas, 10) || 1;
    }
    return 1;
  }, [isModification, currentDbPlanData]);

  useEffect(() => {
    if (numMachines < minMachinesForCurrentPlan) {
      setNumMachines(minMachinesForCurrentPlan);
    }
  }, [numMachines, minMachinesForCurrentPlan]);
  
  useEffect(() => {
    if (numAccounts < minAccountsForCurrentPlan) {
      setNumAccounts(minAccountsForCurrentPlan);
    }
  }, [numAccounts, minAccountsForCurrentPlan]);

  const handleNumMachinesChange = (value: number) => {
    const newNumMachines = Math.max(minMachinesForCurrentPlan, value || minMachinesForCurrentPlan);
    setNumMachines(newNumMachines);
    
    if (newNumMachines < initialMaqs.length) {
      if (machinesToKeepRegistro.length > newNumMachines) {
        setMachinesToKeepRegistro(prev => prev.slice(0, newNumMachines));
      }
    } else {
         setMachinesToKeepRegistro(initialMaqs.map(m => m.registro));
    }
  };

  const handleNumAccountsChange = (value: number) => {
    const newNumAccounts = Math.max(minAccountsForCurrentPlan, Math.min(value, MAX_ACCOUNTS_PER_MACHINE) || minAccountsForCurrentPlan);
    setNumAccounts(newNumAccounts);
  };

  const handleMachineToKeepChange = (registro: string, checked: boolean) => {
    setMachinesToKeepRegistro(prev => {
      let newSelection;
      if (checked) {
        newSelection = [...prev, registro];
      } else {
        newSelection = prev.filter(r => r !== registro);
      }
      
      if (newSelection.length > numMachines && checked) {
        toast({title: "Seleção de Máquinas", description: `Você só pode manter ${numMachines} máquina(s).`, variant: "warning"});
        return prev; 
      }
      return newSelection;
    });
  };

  const calculateWithSpecificConfig = (
    basePlanPrice: number,
    machines: number,
    accountsPerMachine: number,
    config: PricingConfig
  ): CalculatedPriceDetails => {
    let additionalMachineCost = 0;
    if (machines > 1) {
      additionalMachineCost = (machines - 1) * config.costPerMachine;
    }

    let additionalAccountCostTotal = 0;
    if (accountsPerMachine > 1) {
      additionalAccountCostTotal = (accountsPerMachine - 1) * machines * config.costPerAccount;
    }

    let machineDiscount = 0;
    if (machines >= MACHINE_DISCOUNT_THRESHOLD) {
      const discountableMachineCost = (machines > 1) ? (machines - 1) * config.costPerMachine : 0;
      machineDiscount = discountableMachineCost * config.machineDiscountRate;
    }

    let accountDiscount = 0;
    if (accountsPerMachine >= ACCOUNT_DISCOUNT_THRESHOLD) {
      const discountableAccountCost = (accountsPerMachine > 1) ? (accountsPerMachine - 1) * machines * config.costPerAccount : 0;
      accountDiscount = discountableAccountCost * config.accountDiscountRate;
    }

    const finalTotalPrice = basePlanPrice +
                            (additionalMachineCost - machineDiscount) +
                            (additionalAccountCostTotal - accountDiscount);
    return {
      basePlanDisplayPrice: basePlanPrice,
      additionalMachineCost,
      additionalAccountCost: additionalAccountCostTotal,
      machineDiscount,
      accountDiscount,
      finalTotalPriceForNewConfig: Math.max(0, finalTotalPrice),
    };
  };
  
    const isChangingPlanType = useMemo(() => {
        if (!isModification || !currentDbPlanData || !basePlanInfo) {
            return false;
        }
        const currentPlanBaseName = getPlanNameFromCode(currentDbPlanData.codigo);
        return currentPlanBaseName !== basePlanInfo.name;
    }, [isModification, currentDbPlanData, basePlanInfo]);


  const newConfigPriceDetails = useMemo((): CalculatedPriceDetails => {
    if (!basePlanInfo || !pricingConfig) return { basePlanDisplayPrice: 0, additionalMachineCost: 0, additionalAccountCost: 0, machineDiscount: 0, accountDiscount: 0, finalTotalPriceForNewConfig: 0 };
    return calculateWithSpecificConfig(basePlanInfo.price, numMachines, numAccounts, pricingConfig);
  }, [basePlanInfo, numMachines, numAccounts, pricingConfig]);

  const currentConfigPriceDetails = useMemo((): CalculatedPriceDetails | null => {
    if (!isModification || !currentDbPlanData || !pricingConfig || !allPlans.length) return null;

    const currentPlanBaseInfo = allPlans.find(p => p.name === getPlanNameFromCode(currentDbPlanData.codigo));
    if (!currentPlanBaseInfo) return null;

    const currentMachines = Number(currentDbPlanData.qtmaq);
    const currentAccounts = parseInt(currentDbPlanData.contas, 10);

    return calculateWithSpecificConfig(currentPlanBaseInfo.price, currentMachines, currentAccounts, pricingConfig);
  }, [isModification, currentDbPlanData, allPlans, pricingConfig]);


  const finalPriceToCharge = useMemo(() => {
    if (!basePlanInfo || !pricingConfig || !newConfigPriceDetails) return 0;
    
    const currentPlanStatus = currentDbPlanData?.status?.toLowerCase();
    
    // Logic for an active plan modification
    if (isModification && currentPlanStatus === 'ativo') {
        // If changing plan type (e.g., Monthly -> Yearly), charge the full price of the new plan
        if (isChangingPlanType) {
            return newConfigPriceDetails.finalTotalPriceForNewConfig;
        }

        // If staying on the same plan type, charge only for additions
        if (currentConfigPriceDetails) {
            const addedMachines = Math.max(0, numMachines - (currentDbPlanData?.qtmaq || 0));
            const addedAccountsPerMachine = Math.max(0, numAccounts - (parseInt(currentDbPlanData?.contas || '0', 10)));
            
            // Simplified: Charge full price for any added resource, no proration.
            // A more complex proration could be done if needed.
            const costOfAddedMachines = addedMachines * pricingConfig.costPerMachine;
            // This charges for new accounts on *all* machines, which is typical
            const costOfAddedAccounts = addedAccountsPerMachine * numMachines * pricingConfig.costPerAccount;

            return costOfAddedMachines + costOfAddedAccounts;
        }
    }
    
    // Default case: new purchase or modification from expired/cancelled state
    return newConfigPriceDetails.finalTotalPriceForNewConfig;
    
  }, [basePlanInfo, newConfigPriceDetails, isModification, currentDbPlanData, pricingConfig, currentConfigPriceDetails, isChangingPlanType, numMachines, numAccounts]);


  const handleProceedToPaymentOrModification = async () => {
    if (!user || !basePlanInfo || !pricingConfig) {
      toast({ title: "Erro", description: "Dados do usuário, plano ou configuração de preço ausentes.", variant: "destructive" });
      return;
    }

    if (!userCpf || !isValidCPF(userCpf)) {
        toast({ title: "CPF Inválido", description: "Por favor, insira um CPF válido.", variant: "warning" });
        return;
    }
    
    if (numMachines < minMachinesForCurrentPlan || numAccounts < minAccountsForCurrentPlan) {
      toast({ title: "Modificação Inválida", description: "Não é possível reduzir o número de máquinas ou contas em um plano ativo ou pendente.", variant: "destructive" });
      return;
    }

    if (numMachines < initialMaqs.length && machinesToKeepRegistro.length !== numMachines) {
        toast({ title: "Seleção Incompleta", description: `Por favor, selecione exatamente ${numMachines} máquina(s) para manter.`, variant: "warning" });
        return;
    }

    setActionLoading(true);
    const finalDescriptivePlanName = `${basePlanInfo.name} - ${numMachines} Máquina(s), ${numAccounts} Conta(s)/Máq.`;
    let finalMaqsArray: MachineInfo[] = [];

    if (isModification && initialMaqs.length > 0) {
        if (numMachines < initialMaqs.length) {
            finalMaqsArray = initialMaqs.filter(maq => machinesToKeepRegistro.includes(maq.registro));
            if (finalMaqsArray.length > numMachines) {
                finalMaqsArray = finalMaqsArray.slice(0, numMachines);
            } else if (finalMaqsArray.length < numMachines) {
                 const existingKeptReg = new Set(finalMaqsArray.map(m => m.registro));
                 const availableToCarryOver = initialMaqs.filter(m => !existingKeptReg.has(m.registro));
                 let needToAdd = numMachines - finalMaqsArray.length;
                 for (const maq of availableToCarryOver) {
                     if (needToAdd <= 0) break;
                     finalMaqsArray.push(maq);
                     existingKeptReg.add(maq.registro); 
                     needToAdd--;
                 }
                 for (let e=finalMaqsArray.length; e<numMachines; e++){
                    let t="maq".concat((e+1).toString()),a=e+1;for(;finalMaqsArray.find(e=>e.registro===t)||initialMaqs.find(e=>e.registro===t&&!machinesToKeepRegistro.includes(t));)a++,t="maq".concat(a.toString());finalMaqsArray.push({install:false,registro:t,serial:"x"})
                }
            }
        } else if (numMachines === initialMaqs.length) { 
            finalMaqsArray = [...initialMaqs];
        } else { 
            finalMaqsArray = [...initialMaqs];
            for (let e = initialMaqs.length; e < numMachines; e++) {
                let newReg = `maq${e + 1}`;
                let regCounter = e + 1;
                while(finalMaqsArray.find(m => m.registro === newReg) || initialMaqs.find(m => m.registro === newReg)) {
                    regCounter++;
                    newReg = `maq${regCounter}`;
                }
                finalMaqsArray.push({ install: false, registro: newReg, serial: "x" });
            }
        }
    } else { 
      finalMaqsArray = Array.from({ length: numMachines }, (_, i) => ({
        install: false,
        registro: `maq${i + 1}`, 
        serial: "x",
      }));
    }
    const finalMaqsArrayString = JSON.stringify(finalMaqsArray);

    if (finalPriceToCharge <= 0 && isModification) {
      const params = new URLSearchParams({
        internal_mod: 'true',
        status: 'approved',
        basePlanId: basePlanInfo.id,
        planName: encodeURIComponent(finalDescriptivePlanName), 
        numMachines: numMachines.toString(),
        numAccounts: numAccounts.toString(),
        basePlanOriginalPrice: basePlanInfo.price.toString(), 
        basePlanOriginalName: encodeURIComponent(basePlanInfo.name), 
        finalMaqsArray: finalMaqsArrayString,
      });
      router.push(`/payment/success?${params.toString()}`);
      setActionLoading(false);
      return;
    }

    try {
      const result = await handlePayment(
        user.uid,
        basePlanInfo.id, 
        finalDescriptivePlanName, 
        finalPriceToCharge,
        numMachines, 
        numAccounts, 
        basePlanInfo.price, 
        basePlanInfo.name,
        finalMaqsArrayString,
        userCpf,
        user.email,
        user.displayName
      );

      if (result.success && result.paymentUrl) {
        window.location.href = result.paymentUrl;
      } else {
        setPageError(result.error || "Falha ao iniciar o pagamento.");
        toast({ title: "Erro no Pagamento", description: result.error || "Falha ao iniciar o pagamento.", variant: "destructive" });
      }
    } catch (error: any) {
      console.error('Error during payment process:', error);
      setPageError(error.message || "Ocorreu um erro inesperado.");
      toast({ title: "Erro Inesperado", description: error.message || "Ocorreu um erro inesperado.", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const summaryText = useMemo(() => {
    if (!basePlanInfo || !pricingConfig || !newConfigPriceDetails) return "";
    const formattedCharge = finalPriceToCharge.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const newConfigDesc = `${basePlanInfo.name} com ${numMachines} máquina(s) e ${numAccounts} conta(s) por máquina`;

    if (isModification && currentDbPlanData) {
        const currentPlanStatus = currentDbPlanData.status?.toLowerCase();
        
        if (currentPlanStatus === 'ativo') {
          if (isChangingPlanType) {
            return `Você será cobrado ${formattedCharge} para mudar sua assinatura para ${newConfigDesc}. Um novo ciclo de faturamento começará hoje.`;
          } else {
             if (finalPriceToCharge > 0) {
                return `Você será cobrado ${formattedCharge} pelos recursos adicionais. Sua data de renovação não será alterada.`;
             } else {
                return `Sua assinatura será atualizada para ${newConfigDesc}. Não há custo adicional para esta modificação e sua data de renovação não será alterada.`;
             }
          }
        }
    }
    
    return `Você será cobrado ${formattedCharge} pela sua nova assinatura ${newConfigDesc}, iniciando um novo período.`;

  }, [isModification, currentDbPlanData, basePlanInfo, numMachines, numAccounts, finalPriceToCharge, pricingConfig, isChangingPlanType]);


  if (pageLoading || !authChecked || ((!basePlanInfo || !pricingConfig) && allPlans.length === 0 && !pageError) ) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (pageError) {
    return (
        <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-var(--header-height)-var(--footer-height))]">
            <Card className="w-full max-w-md">
                <CardHeader className="items-center">
                    <AlertTriangle className="h-12 w-12 text-destructive mb-3" />
                    <CardTitle className="text-2xl text-center">Erro</CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                    <p className="text-muted-foreground mb-6">{pageError}</p>
                    <Button onClick={() => router.push(isModification ? '/profile' : '/#plans')}>
                      {isModification ? 'Voltar ao Perfil' : 'Voltar aos Planos'}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
  }

  if (!basePlanInfo || !pricingConfig) { 
    return (
         <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-var(--header-height)-var(--footer-height))]">
            <p className="text-muted-foreground">Aguarde, carregando informações do plano e preços...</p>
            <Loader2 className="h-8 w-8 animate-spin text-primary mt-2" />
        </div>
    );
  }

  const descriptivePlanNameForSummary = `${basePlanInfo.name} - ${numMachines} Máquina(s), ${numAccounts} Conta(s)/Máq.`;
  const canDowngradeMachinesUI = !(isModification && currentDbPlanData && (currentDbPlanData.status === 'ativo' || currentDbPlanData.status === 'pendente'));
  const canDowngradeAccountsUI = !(isModification && currentDbPlanData && (currentDbPlanData.status === 'ativo' || currentDbPlanData.status === 'pendente'));
  const isButtonDisabled = actionLoading || pageLoading || !basePlanInfo || !pricingConfig || pageError !== null || !readTerms || !acceptTerms;


  return (
    <div className="container mx-auto px-4 py-12 flex flex-col items-center min-h-[calc(100vh-var(--header-height)-var(--footer-height))]">
      <Card className="w-full max-w-2xl bg-card border-border rounded-lg shadow-xl">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-3xl font-bold text-primary">
            {isModification ? "Modificar Assinatura" : "Configurar Plano"}
          </CardTitle>
           <CardDescription className="text-muted-foreground text-lg pt-2">
             {isModification && currentDbPlanData
                ? `Você está modificando sua assinatura atual: ${currentDbPlanData.originalPlanName || getPlanNameFromCode(currentDbPlanData.codigo)}. Ajuste as quantidades abaixo.`
                : `Você selecionou o plano ${basePlanInfo?.name}. Ajuste as quantidades abaixo.`
             }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 px-6 md:px-8">
          <div>
             <h3 className="text-xl font-semibold text-foreground mb-2">
                {isModification && currentDbPlanData ? `Tipo de Plano Sendo Modificado: ${getPlanNameFromCode(currentDbPlanData.codigo)}` : `Plano Base Selecionado: ${basePlanInfo.name}`}
            </h3>
            <p className="text-muted-foreground">Preço base: {basePlanInfo.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} (para 1 máquina, 1 conta/máq.)</p>
            {isModification && currentDbPlanData && (
                <p className="text-xs text-muted-foreground mt-1">
                    Sua configuração atual: {currentDbPlanData.originalPlanName || getPlanNameFromCode(currentDbPlanData.codigo)} - {currentDbPlanData.qtmaq} Máq., {currentDbPlanData.contas} Contas/Máq.
                </p>
            )}
          </div>

          <Separator />

          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="userCpf" className="text-base font-medium text-foreground flex items-center">
                <UserCircle size={16} className="mr-2 text-primary" /> CPF do Titular (Obrigatório)
              </Label>
              <Input
                id="userCpf"
                placeholder="000.000.000-00"
                value={userCpf}
                onChange={(e) => setUserCpf(formatCPF(e.target.value))}
                maxLength={14}
                className="max-w-xs"
                disabled={actionLoading}
              />
              <p className="text-xs text-muted-foreground">Utilizado para identificação do pagamento de acordo com as exigências do Mercado Pago.</p>
            </div>

            <Separator />

            <div>
              <Label htmlFor="numMachines" className="text-base font-medium text-foreground flex items-center">
                <Info size={16} className="mr-2 text-primary" /> Número Total de Máquinas (R$ {pricingConfig.costPerMachine.toFixed(2).replace('.',',')}/máq. adicional)
              </Label>
              <div className="flex items-center gap-2 mt-1">
                <Button variant="outline" size="icon" onClick={() => handleNumMachinesChange(numMachines - 1)} disabled={actionLoading || numMachines <= minMachinesForCurrentPlan}> <Minus size={16}/> </Button>
                <Input id="numMachines" type="number" value={numMachines} onChange={(e) => handleNumMachinesChange(parseInt(e.target.value,10))} className="w-20 text-center" disabled={actionLoading} min={minMachinesForCurrentPlan} />
                <Button variant="outline" size="icon" onClick={() => handleNumMachinesChange(numMachines + 1)} disabled={actionLoading}> <Plus size={16}/> </Button>
              </div>
              {!canDowngradeMachinesUI && numMachines === minMachinesForCurrentPlan && (
                <p className="text-xs text-orange-600 mt-1 flex items-center">
                  <Lock size={12} className="mr-1" /> Não é possível reduzir máquinas em planos ativos/pendentes.
                </p>
              )}
               {numMachines >= MACHINE_DISCOUNT_THRESHOLD && (
                <p className="text-xs text-green-600 mt-1">Desconto de {pricingConfig.machineDiscountRate * 100}% applied para {MACHINE_DISCOUNT_THRESHOLD} máquinas ou mais!</p>
              )}
            </div>
            
             {isModification && initialMaqs.length > 0 && numMachines < initialMaqs.length && canDowngradeMachinesUI && (
              <div className="space-y-2 p-3 border rounded-md bg-muted/50">
                <Label className="text-base font-medium text-foreground flex items-center">
                   <CheckSquare size={16} className="mr-2 text-primary" />Selecione quais máquinas manter ({machinesToKeepRegistro.length}/{numMachines}):
                </Label>
                <p className="text-xs text-muted-foreground">Você está reduzindo o número de máquinas. Selecione as máquinas que deseja manter em sua assinatura.</p>
                {initialMaqs.map((maq, index) => (
                  <div key={maq.registro || `initial-maq-${index}`} className="flex items-center space-x-2">
                    <Checkbox
                      id={`maq-keep-${maq.registro}`}
                      checked={machinesToKeepRegistro.includes(maq.registro)}
                      onCheckedChange={(checked) => handleMachineToKeepChange(maq.registro, !!checked)}
                      disabled={actionLoading || (machinesToKeepRegistro.length >= numMachines && !machinesToKeepRegistro.includes(maq.registro))}
                    />
                    <Label htmlFor={`maq-keep-${maq.registro}`} className="text-sm font-normal cursor-pointer">
                      Máquina {index + 1} (ID: {maq.registro}{maq.serial && maq.serial !== 'x' ? `, Serial: ${maq.serial.substring(0,15)}...` : ''})
                    </Label>
                  </div>
                ))}
                {machinesToKeepRegistro.length !== numMachines && (
                    <p className="text-xs text-destructive pt-1">Por favor, selecione exatamente {numMachines} máquina(s).</p>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="numAccounts" className="text-base font-medium text-foreground flex items-center">
                 <Info size={16} className="mr-2 text-primary" /> Contas WhatsApp por Máquina (R$ {pricingConfig.costPerAccount.toFixed(2).replace('.',',')}/conta adicional por máq.)
              </Label>
              <div className="flex items-center gap-2 mt-1">
                <Button variant="outline" size="icon" onClick={() => handleNumAccountsChange(numAccounts - 1)} disabled={actionLoading || numAccounts <= minAccountsForCurrentPlan}> <Minus size={16}/> </Button>
                <Input id="numAccounts" type="number" value={numAccounts} onChange={(e) => handleNumAccountsChange(parseInt(e.target.value,10) || 1)} className="w-20 text-center" disabled={actionLoading} min={minAccountsForCurrentPlan} max={MAX_ACCOUNTS_PER_MACHINE}/>
                <Button variant="outline" size="icon" onClick={() => handleNumAccountsChange(numAccounts + 1)} disabled={actionLoading || numAccounts >= MAX_ACCOUNTS_PER_MACHINE}> <Plus size={16}/> </Button>
              </div>
              {!canDowngradeAccountsUI && numAccounts === minAccountsForCurrentPlan && (
                <p className="text-xs text-orange-600 mt-1 flex items-center">
                  <Lock size={12} className="mr-1" /> Não é possível reduzir contas em planos ativos/pendentes.
                </p>
              )}
              {numAccounts >= ACCOUNT_DISCOUNT_THRESHOLD && (
                <p className="text-xs text-green-600 mt-1">Desconto de {pricingConfig.accountDiscountRate * 100}% applied para {ACCOUNT_DISCOUNT_THRESHOLD} contas/máquina ou mais!</p>
              )}
            </div>
          </div>

          <Separator />

          <div className="space-y-3 text-sm">
             <h4 className="text-lg font-semibold text-foreground">Resumo do Custo para: <span className="text-primary">{descriptivePlanNameForSummary}</span></h4>
            <div className="flex justify-between">
                <span className="text-muted-foreground">Plano Base ({basePlanInfo.name}):</span>
                <span className="text-foreground font-medium">{newConfigPriceDetails.basePlanDisplayPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
            </div>
             {numMachines > 1 && (
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Custo Adicional de Máquinas ({numMachines - 1} x R$ {pricingConfig.costPerMachine.toFixed(2).replace('.',',')}):</span>
                    <span className="text-foreground font-medium">{newConfigPriceDetails.additionalMachineCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
            )}
            {newConfigPriceDetails.machineDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                    <span className="text-muted-foreground">Desconto por Volume (Máquinas):</span>
                    <span className="font-medium">- {newConfigPriceDetails.machineDiscount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
            )}
             {numAccounts > 1 && (
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Custo Adicional de Contas ({numAccounts - 1} x {numMachines} máq. x R$ {pricingConfig.costPerAccount.toFixed(2).replace('.',',')}):</span>
                    <span className="text-foreground font-medium">{newConfigPriceDetails.additionalAccountCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
            )}
            {newConfigPriceDetails.accountDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                    <span className="text-muted-foreground">Desconto por Volume (Contas):</span>
                    <span className="font-medium">- {newConfigPriceDetails.accountDiscount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
            )}
             <div className="flex justify-between text-base font-medium text-foreground border-t pt-2 mt-2">
                <span>Subtotal da Nova Configuração:</span>
                <span>{newConfigPriceDetails.finalTotalPriceForNewConfig.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
            </div>

            <Separator />
            <div className="flex justify-between text-xl font-bold text-primary pt-2">
                <span>Total a Pagar Agora:</span>
                <span>{finalPriceToCharge.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
            </div>
             {summaryText && (
                <p className={`text-xs pt-1 text-center ${finalPriceToCharge > 0 && isModification ? 'text-muted-foreground' : (finalPriceToCharge <= 0 && isModification ? 'text-green-600' : 'text-muted-foreground')}`}>
                    {summaryText}
                </p>
            )}
          </div>
          
        </CardContent>
        <CardFooter className="flex flex-col gap-6 px-6 md:px-8 pb-6 border-t pt-6">
          <div className="w-full space-y-4">
                <Button asChild variant="outline" className="w-full">
                    <Link href="/termos-de-uso" target="_blank">
                        <FileText className="mr-2 h-4 w-4" />
                        Visualizar os Termos de Uso
                    </Link>
                </Button>
                <div className="flex items-start space-x-3">
                    <Checkbox id="readTerms" checked={readTerms} onCheckedChange={(checked) => setReadTerms(!!checked)} disabled={actionLoading} />
                    <Label htmlFor="readTerms" className="font-normal text-sm leading-none cursor-pointer">
                        Declaro que li e compreendi integralmente os termos de uso apresentados.
                    </Label>
                </div>
                <div className="flex items-start space-x-3">
                    <Checkbox id="acceptTerms" checked={acceptTerms} onCheckedChange={(checked) => setAcceptTerms(!!checked)} disabled={actionLoading} />
                    <Label htmlFor="acceptTerms" className="font-normal text-sm leading-none cursor-pointer">
                       Concordo com os Termos de Uso e a Política de Privacidade do Autozapplus.
                    </Label>
                </div>
                 <p className="text-xs text-muted-foreground text-center pt-2">
                    * Após a aceitação dos termos, uma cópia estará disponível em PDF para download imediato no seu Perfil, com o código da criptografia registrada no nosso banco de dados.
                </p>
            </div>
          <Button onClick={handleProceedToPaymentOrModification} className="w-full text-lg py-6 bg-primary text-primary-foreground hover:bg-primary/90" disabled={isButtonDisabled}>
            {actionLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
            {actionLoading ? 'Processando...' : (finalPriceToCharge <=0 && isModification ? 'Confirmar Modificação' : 'Confirmar e Pagar com Mercado Pago')}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
