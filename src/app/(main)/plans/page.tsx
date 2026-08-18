"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { SignaturePlan } from '@/types';
import { PlanCard } from '@/components/plan-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, rtdb } from '@/lib/firebase';
import { ref, get } from 'firebase/database';
import { Loader2, Gift, Check, Info, User } from 'lucide-react';
import { getPlansAndPricing } from '@/app/actions';

export default function PlansPage() {
  const [plans, setPlans] = useState<SignaturePlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isTrialProcessing, setIsTrialProcessing] = useState(false);
  const [isEligibleForTrial, setIsEligibleForTrial] = useState(true);
  const [hasActivePlan, setHasActivePlan] = useState(false);
  const [isEligibilityCheckLoading, setIsLoadingEligibilityCheckLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

   useEffect(() => {
    async function fetchPlans() {
      try {
        const { plans: fetchedPlans } = await getPlansAndPricing();
        setPlans(fetchedPlans);
      } catch (error) {
        console.error("Failed to fetch plans:", error);
      } finally {
        setIsLoadingPlans(false);
      }
    }
    fetchPlans();
  }, []);

   useEffect(() => {
    if (!auth) {
      console.warn("Firebase Auth instance not available.");
      setIsAuthLoading(false);
      setIsLoadingEligibilityCheckLoading(false);
      setIsEligibleForTrial(true); 
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const checkEligibility = async () => {
      if (isAuthLoading) return;
      setIsLoadingEligibilityCheckLoading(true);

      if (!currentUser) {
        setIsEligibleForTrial(true);
        setHasActivePlan(false);
        setIsLoadingEligibilityCheckLoading(false);
        return;
      }
      
      if (!rtdb) {
        setIsEligibleForTrial(false);
        setHasActivePlan(false); 
        setIsLoadingEligibilityCheckLoading(false);
        return;
      }

      try {
        const userPaidPlanRef = ref(rtdb, `users/${currentUser.uid}/plano`);
        const paidSnapshot = await get(userPaidPlanRef);
        if (paidSnapshot.exists()) {
          const planData = paidSnapshot.val();
          if((planData.status === 'ativo' || planData.status === 'pendente') && planData.codigo !== 'TESTE') {
            setHasActivePlan(true);
          } else {
            setHasActivePlan(false);
          }
          setIsEligibleForTrial(false);
          setIsLoadingEligibilityCheckLoading(false);
          return;
        }

        const userFreeTrialRef = ref(rtdb, `usersfree/${currentUser.uid}`);
        const freeTrialSnapshot = await get(userFreeTrialRef);
        if (freeTrialSnapshot.exists()) {
           const trialData = freeTrialSnapshot.val();
           const trialIsActive = trialData.plano?.status === 'teste' || trialData.plano?.status === 'ativo';
           setHasActivePlan(!trialIsActive); 
           setIsEligibleForTrial(false);
           setIsLoadingEligibilityCheckLoading(false);
           return;
        }

        setIsEligibleForTrial(true);
        setHasActivePlan(false);
      } catch (error) {
        console.error("Error checking trial eligibility:", error);
        setIsEligibleForTrial(false);
        setHasActivePlan(false);
      } finally {
        setIsLoadingEligibilityCheckLoading(false);
      }
    };

    checkEligibility();
  }, [currentUser, isAuthLoading]);


  const handleFreeTrial = async () => {
    setIsTrialProcessing(true);

    if (isAuthLoading) {
      toast({ title: "Aguarde", description: "Verificando autenticação..." });
      setIsTrialProcessing(false);
      return;
    }

    if (!currentUser) {
      toast({ title: "Cadastro Necessário", description: "Crie uma conta para iniciar seu teste gratuito." });
      router.push('/login?defaultTab=register&trial=true'); 
      setIsTrialProcessing(false);
      return;
    }

     if (!currentUser.emailVerified) {
      toast({
        title: 'Verificação de E-mail Necessária',
        description: 'Por favor, verifique seu e-mail para ativar o teste gratuito.',
      });
      router.push('/verify-email?redirect=/plans');
      setIsTrialProcessing(false);
      return;
    }

    if (!rtdb) {
      toast({ title: "Erro de Conexão", description: "Não foi possível conectar ao banco de dados.", variant: "destructive" });
      setIsTrialProcessing(false);
      return;
    }

    try {
      const userPaidPlanRef = ref(rtdb, `users/${currentUser.uid}/plano`);
      const paidSnapshot = await get(userPaidPlanRef);
      const userFreeTrialRef = ref(rtdb, `usersfree/${currentUser.uid}`);
      const freeTrialSnapshot = await get(userFreeTrialRef);

      if (paidSnapshot.exists() || freeTrialSnapshot.exists()) {
        toast({
          title: "Não Elegível",
          description: "Você já possui um plano ou já utilizou o período de teste.",
          variant: "default",
        });
        setIsEligibleForTrial(false);
        setIsTrialProcessing(false);
        router.push('/profile');
        return;
      }

      router.push('/sign-contract?trial=true');
      
    } catch (error: any) {
      console.error("Erro ao iniciar teste gratuito:", error);
      toast({
        title: "Erro no Teste Gratuito",
        description: error.message || "Não foi possível iniciar seu teste. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsTrialProcessing(false);
    }
  };


  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h2 id="plans" className="text-4xl font-bold text-center mb-4 text-primary scroll-m-20">Escolha Seu Plano</h2>
      <p className="text-center text-muted-foreground mb-10">
        Selecione o plano de assinatura perfeito para automatizar seu WhatsApp.
      </p>

      {isEligibilityCheckLoading ? (
         <div className="flex justify-center items-center h-40">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
         </div>
      ) : hasActivePlan ? (
        <Card className="max-w-2xl mx-auto bg-primary/10 border-primary/30 mb-10">
            <CardHeader className="text-center items-center">
                <Info className="h-10 w-10 text-primary mb-2" />
                <CardTitle className="text-2xl font-semibold text-primary">Você já Possui uma Assinatura</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
                <p className="text-muted-foreground mb-4">
                    Sua conta já tem um plano ativo ou pendente. Você não pode adquirir um novo plano no momento.
                </p>
                <p className="text-muted-foreground">
                    Para gerenciar sua assinatura, renovar ou modificar o número de máquinas e contas, por favor, acesse seu perfil.
                </p>
            </CardContent>
            <CardFooter className="justify-center">
                <Button asChild>
                    <Link href="/profile">
                        <User className="mr-2 h-4 w-4" />
                        Ir para o Perfil
                    </Link>
                </Button>
            </CardFooter>
        </Card>
      ) : null}
      
      {isLoadingPlans ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {plans.map(plan => (
            <PlanCard key={plan.id} plan={plan} hasActivePlan={hasActivePlan || isEligibilityCheckLoading} />
          ))}
        </div>
      )}
      
        {!isEligibilityCheckLoading && isEligibleForTrial && (
          <div className="mt-10 flex justify-center">
              <Card className="flex flex-col justify-between transition-shadow duration-300 hover:shadow-lg border-2 border-orange-500 rounded-lg overflow-hidden bg-card h-full w-full max-w-sm max-sm:px-4">
                  <CardHeader className="bg-orange-500/10 p-6 text-center">
                      <Gift className="h-12 w-12 text-orange-500 mx-auto mb-4" />
                      <CardTitle className="text-2xl font-semibold text-orange-500">Teste Grátis</CardTitle>
                      <CardDescription className="text-muted-foreground mt-1">Experimente o Autozapplus por 7 dias.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 flex-grow">
                      <div className="mb-6 flex flex-wrap items-baseline justify-center gap-x-1">
                          <div className="flex items-baseline whitespace-nowrap">
                              <span className="text-4xl font-bold text-foreground">R$&nbsp;0</span>
                              <span className="text-xl font-bold text-foreground">,00</span>
                          </div>
                          <span className="text-sm text-muted-foreground">/ 7 dias</span>
                      </div>
                      <ul className="space-y-3">
                          <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Acesso por 7 dias</span>
                          </li>
                            <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Mensagens ilimitadas*</span>
                          </li>
                          <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Geração de Relatório</span>
                          </li>
                          <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Funcionalidades Básicas</span>
                          </li>
                          <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Limitado a 1 máquina</span>
                          </li>
                            <li className="flex items-center text-foreground">
                              <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                              <span>Limitado a 1 conta</span>
                          </li>
                      </ul>
                      <p className="text-[11px] text-muted-foreground mt-6 text-center leading-tight">
                        * No plano de teste grátis você pode enviar mensagens sem limite. Porém, a cada 15 mensagens enviadas é necessário aguardar um breve intervalo antes de continuar.
                      </p>
                  </CardContent>
                  <CardFooter className="p-6 border-t border-border bg-secondary/30">
                      <Button 
                          onClick={handleFreeTrial} 
                          className="w-full bg-orange-500 text-white hover:bg-orange-600"
                          disabled={isTrialProcessing || isAuthLoading || hasActivePlan}
                      >
                          {isAuthLoading ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : isTrialProcessing ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                              <Gift className="mr-2 h-4 w-4" />
                          )}
                          {isAuthLoading ? 'Verificando...' : (isTrialProcessing ? 'Processando...' : 'Ativar Teste Grátis')}
                      </Button>
                  </CardFooter>
              </Card>
          </div>
        )}
    </div>
  );
}
