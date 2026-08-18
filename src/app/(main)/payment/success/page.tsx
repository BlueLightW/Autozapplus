
'use client';
import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEffect, useState, Suspense } from 'react';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { handleInternalPlanModification } from '@/app/actions'; 
import type { SignaturePlan, UserPlanData as RTDBUserPlanData, MachineInfo } from '@/types'; 

function SuccessPageContent() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); 
  const [isAuthCheckComplete, setIsAuthCheckComplete] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!auth) {
        console.error("SuccessPage: Firebase Auth instance not available.");
        setIsAuthCheckComplete(true);
        setIsLoading(false);
        return;
    }
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      setIsAuthCheckComplete(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const processSuccess = async () => {
      if (!isAuthCheckComplete) return;

      const internalMod = searchParams.get('internal_mod') === 'true';
      const paymentStatus = searchParams.get('status'); 

      if (!currentUser) {
        toast({
            title: "Usuário não autenticado",
            description: "Faça login para visualizar os detalhes.",
            variant: "warning",
        });
        router.push('/login?redirect=/payment/success?' + searchParams.toString());
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      
      if (internalMod) {
        const basePlanId = searchParams.get('basePlanId');
        // finalDescriptivePlanName is not strictly needed for DB write by internal mod action
        const numMachinesStr = searchParams.get('numMachines');
        const numAccountsStr = searchParams.get('numAccounts');
        const basePlanOriginalPriceStr = searchParams.get('basePlanOriginalPrice');
        const basePlanOriginalName = searchParams.get('basePlanOriginalName');
        const finalMaqsArrayString = searchParams.get('finalMaqsArray');

        if (!basePlanId || !numMachinesStr || !numAccountsStr || !basePlanOriginalPriceStr || !basePlanOriginalName || !finalMaqsArrayString) {
          toast({ title: "Erro", description: "Dados da modificação do plano incompletos para operação interna.", variant: "destructive" });
          setIsLoading(false);
          router.push('/profile');
          return;
        }

        try {
          const numMachines = parseInt(numMachinesStr, 10);
          const numAccounts = parseInt(numAccountsStr, 10);
          const basePlanOriginalPrice = parseFloat(basePlanOriginalPriceStr);
          
          const result = await handleInternalPlanModification(
            currentUser.uid,
            basePlanId,
            numMachines,
            numAccounts,
            basePlanOriginalPrice,
            decodeURIComponent(basePlanOriginalName),
            finalMaqsArrayString
          );

          if (result.success) {
            toast({ title: "Plano Modificado/Ativado!", description: "Sua assinatura foi atualizada com sucesso.", variant: "default" });
          } else {
            throw new Error(result.error || "Falha ao modificar a assinatura internamente.");
          }
        } catch (error: any) {
          console.error("Erro ao processar modificação interna do plano:", error);
          toast({ title: "Erro na Modificação", description: error.message || "Ocorreu um erro ao atualizar sua assinatura.", variant: "destructive" });
        } finally {
          setIsLoading(false);
        }
      } else if (paymentStatus === 'approved') {
        console.log("Success page: Payment approved via Mercado Pago. Webhook will handle RTDB update.");
        toast({
            title: "Pagamento Aprovado!",
            description: "Sua assinatura está sendo ativada. Você será notificado em breve.",
            variant: "default",
        });
        setIsLoading(false);
      } else {
        console.warn("Success page reached with unexpected status or missing internal_mod:", paymentStatus);
        toast({title: "Status Inesperado", description: "Seu pagamento não foi explicitamente aprovado ou a modificaço interna falhou.", variant: "warning"});
        setIsLoading(false);
        router.push('/plans'); 
      }
    };
    
    if (isAuthCheckComplete) { 
        processSuccess();
    }

  }, [currentUser, isAuthCheckComplete, toast, router, searchParams]);

  if (isLoading || !isAuthCheckComplete) {
    return (
        <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-3 text-lg text-muted-foreground">Processando seu pagamento e ativando o plano...</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md text-center bg-card border-border rounded-lg shadow-lg">
        <CardHeader className="items-center">
          <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
          <CardTitle className="text-2xl font-semibold text-foreground">Pagamento Aprovado ou Modificação Concluída!</CardTitle>
          <CardDescription className="text-muted-foreground">
            Sua assinatura foi processada com sucesso. Obrigado!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm mb-6">
            Seu plano está ativo ou sendo ativado/modificado. Você receberá um email de confirmação em breve, se aplicável. Se precisar de ajuda, entre em contato com o suporte.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/profile">Ver Minha Assinatura</Link>
            </Button>
            <Button asChild variant="outline">
                <Link href="/">Voltar para Início</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen flex-col items-center justify-center p-4"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="ml-3 text-lg text-muted-foreground">Carregando...</p></div>}>
      <SuccessPageContent />
    </Suspense>
  );
}
