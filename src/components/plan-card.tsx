
"use client";

import type { SignaturePlan } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { auth, rtdb } from '@/lib/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ref, get } from 'firebase/database';

interface PlanCardProps {
  plan: SignaturePlan;
  hasActivePlan: boolean;
}

export function PlanCard({ plan, hasActivePlan }: PlanCardProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false); // For this card's action
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    setIsAuthLoading(true);
    if (!auth) {
        console.warn("PlanCard: Firebase Auth instance not available.");
        setIsAuthLoading(false);
        return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await user.reload(); // Ensure we have the latest user data, including emailVerified
      }
      setCurrentUser(user);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSelectPlan = async () => {
    setIsLoading(true);

    if (isAuthLoading) {
        toast({
            title: "Aguarde",
            description: "Verificando autenticação...",
            variant: "default",
        });
        setIsLoading(false);
        return;
    }

    const prepaymentParams = new URLSearchParams({
      id: plan.id,
      name: plan.name,
      price: plan.price.toString(),
    });

    if (!currentUser) {
      toast({
        title: "Login Necessário",
        description: "Por favor, faça login para selecionar um plano.",
        variant: "default",
      });
      
      const loginRedirect = new URLSearchParams();
      loginRedirect.append('redirect', `/payment/prepayment?${prepaymentParams.toString()}`);
      router.push(`/login?${loginRedirect.toString()}`);

      setIsLoading(false);
      return;
    }

    // New Step: Check for email verification
    if (!currentUser.emailVerified) {
        toast({
            title: "Verificação de E-mail Necessária",
            description: "Por favor, verifique seu e-mail para continuar com a compra.",
            variant: "default",
        });

        const verificationParams = new URLSearchParams(prepaymentParams);
        verificationParams.append('redirect', '/payment/prepayment');
        
        router.push(`/verify-email?${verificationParams.toString()}`);
        setIsLoading(false);
        return;
    }
    
    router.push(`/payment/prepayment?${prepaymentParams.toString()}`);
    // setIsLoading(false); // No need, as navigation will occur
  };

  const priceParts = useMemo(() => {
    const priceStr = plan.price.toFixed(2);
    const [integer, decimal] = priceStr.split('.');
    return { integer, decimal };
  }, [plan.price]);

  const getPlanFrequencyText = (planId: string) => {
    if (planId.includes('mensal')) return 'mês';
    if (planId.includes('trimestral')) return 'trimestre';
    if (planId.includes('semestral')) return 'semestre';
    if (planId.includes('anual')) return 'ano';
    return 'período';
  }

  const isButtonDisabled = isLoading || isAuthLoading || hasActivePlan;

  return (
    <Card className="flex flex-col justify-between transition-shadow duration-300 hover:shadow-lg border border-border rounded-lg overflow-hidden bg-card h-full">
      <CardHeader className="bg-secondary/30 p-6">
        <CardTitle className="text-2xl font-semibold text-accent">{plan.name}</CardTitle>
        <CardDescription className="text-muted-foreground mt-1">{plan.description}</CardDescription>
      </CardHeader>
      <CardContent className="p-6 flex-grow">
        <div className="mb-6 flex flex-wrap items-baseline gap-x-1">
          <div className="flex items-baseline whitespace-nowrap">
            <span className="text-4xl font-bold text-foreground">R$&nbsp;{priceParts.integer}</span>
            <span className="text-xl font-bold text-foreground">,{priceParts.decimal}</span>
          </div>
          <span className="text-sm text-muted-foreground">/ {getPlanFrequencyText(plan.id)}</span>
        </div>
        <ul className="space-y-3">
          {plan.features.map((feature, index) => (
            <li key={index} className="flex items-center text-foreground">
              <CheckCircle2 className="h-5 w-5 text-accent mr-2 flex-shrink-0" />
              <span>{feature === 'Funcionalidades Básicas' ? 'Recursos Premium' : feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="p-6 border-t border-border bg-secondary/30">
        <Button
          onClick={handleSelectPlan}
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90 transition-colors duration-200"
          disabled={isButtonDisabled}
        >
          {isAuthLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          {isAuthLoading ? 'Verificando...' : (isLoading ? 'Processando...' : 'Selecionar Plano')}
        </Button>
      </CardFooter>
    </Card>
  );
}
