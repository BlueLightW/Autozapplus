
'use client';

import { Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useEffect, useState, Suspense } from 'react'; // Added Suspense
import { ref, update, get } from 'firebase/database';
import Link from 'next/link';
import { auth, rtdb } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { UserPlanData as RTDBUserPlanData } from '@/services/rtdb';

function PaymentPendingPageContent() { // Renamed component
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthCheckComplete, setIsAuthCheckComplete] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!auth) {
        console.error("PendingPage: Firebase Auth instance not available.");
        setIsAuthCheckComplete(true);
        setIsLoading(false); // Stop loading if auth is not available
        return;
    }
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      setIsAuthCheckComplete(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const updatePlanToPending = async () => {
      if (!currentUser) {
         if (isAuthCheckComplete) { // Only act if auth check is done
            toast({
                title: "Usuário não autenticado",
                description: "Não foi possível atualizar o status do plano. Faça login e tente novamente.",
                variant: "destructive", // Changed to destructive for clarity
            });
            router.push('/login');
         }
        setIsLoading(false);
        return;
      }

      if (!rtdb) {
         toast({
            title: "Erro de Conexão",
            description: "Não foi possível conectar ao banco de dados.",
            variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const userPlanRef = ref(rtdb, `users/${currentUser.uid}/plano`);
        const snapshot = await get(userPlanRef);

        if (snapshot.exists()) {
          const currentDbPlan = snapshot.val() as RTDBUserPlanData;
          
          // CORE CHANGE: Only update to 'pendente' if not already in a final or MP-approved state
          if (currentDbPlan.status !== 'ativo' && 
              currentDbPlan.status !== 'recusado' && 
              currentDbPlan.mercadoPagoPaymentStatus !== 'approved') {
            
            const updates: { [key: string]: any } = {};
            updates['status'] = 'pendente';
            
            // Optionally, set a specific mercadoPagoPaymentStatus if it's truly just pending from this page load
            // and not from a webhook. This helps differentiate.
            if (!currentDbPlan.mercadoPagoPaymentStatus || 
                (currentDbPlan.mercadoPagoPaymentStatus !== 'approved' && 
                 currentDbPlan.mercadoPagoPaymentStatus !== 'rejected' &&
                 currentDbPlan.mercadoPagoPaymentStatus !== 'cancelled' && // Add other final MP statuses
                 currentDbPlan.mercadoPagoPaymentStatus !== 'refunded' &&
                 currentDbPlan.mercadoPagoPaymentStatus !== 'charged_back'
                )
            ) {
                 updates['mercadoPagoPaymentStatus'] = 'pending_ui_redirect';
            }
            
            await update(userPlanRef, updates);
            toast({
              title: "Pagamento em Processamento",
              description: "O status da sua assinatura foi marcado como pendente.",
            });
          } else {
            console.log(`User ${currentUser.uid} landed on pending page, but plan status in DB is '${currentDbPlan.status}' and MP status is '${currentDbPlan.mercadoPagoPaymentStatus}'. No update made by pending page.`);
            toast({
              title: "Status do Pagamento",
              description: `Seu plano já está ${currentDbPlan.status} (Pagamento: ${currentDbPlan.mercadoPagoPaymentStatus || 'N/A'}).`,
            });
            // If already approved or active, consider redirecting
            if (currentDbPlan.status === 'ativo' || currentDbPlan.mercadoPagoPaymentStatus === 'approved') {
              router.push('/profile'); 
            }
          }
        } else {
          console.warn(`Nó 'plano' não encontrado para o usuário ${currentUser.uid} na página pendente. Nenhuma atualização de status feita por esta página.`);
           toast({
             title: "Aguardando Processamento",
             description: "Seu pagamento está sendo processado. O status será atualizado em breve pela notificação do provedor.",
             variant: "default",
           });
        }
      } catch (error: any) {
        console.error("Erro ao atualizar dados do plano para pendente na página /payment/pending:", error);
        toast({
          title: "Erro ao Atualizar Status",
          description: error.message || "Ocorreu um erro ao tentar atualizar o status do seu plano na página pendente.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthCheckComplete && currentUser) { // Ensure currentUser is available before trying to update
        updatePlanToPending();
    } else if (isAuthCheckComplete && !currentUser) { // Auth check done, no user
        setIsLoading(false); // Stop loading if no user, message already shown by other effect
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, isAuthCheckComplete, toast, router]);

  if (isLoading || !isAuthCheckComplete) {
    return (
        <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-3 text-lg text-muted-foreground">Atualizando status do pagamento...</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md text-center bg-card border-border rounded-lg shadow-lg">
        <CardHeader className="items-center">
          <Clock className="h-16 w-16 text-yellow-500 mb-4" />
          <CardTitle className="text-2xl font-semibold text-foreground">Pagamento Pendente</CardTitle>
          <CardDescription className="text-muted-foreground">
            Seu pagamento está sendo processado ou aguardando confirmação.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm mb-6">
            Normalmente, isso leva apenas alguns instantes. Você será notificado assim que o status for atualizado. Verifique seu email ou visite seu perfil mais tarde para conferir o status.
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

export default function PaymentPendingPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-3 text-lg text-muted-foreground">Carregando...</p>
      </div>
    }>
      <PaymentPendingPageContent />
    </Suspense>
  );
}
