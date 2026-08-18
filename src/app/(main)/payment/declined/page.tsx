
'use client';

import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ref, update, get } from 'firebase/database'; // Use update and get
import { auth, rtdb } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PaymentDeclinedPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthCheckComplete, setIsAuthCheckComplete] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth!.onAuthStateChanged(user => {
      setCurrentUser(user);
      setIsAuthCheckComplete(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleDeclinedPayment = async () => {
      if (!currentUser) {
        if(isAuthCheckComplete){
            toast({
                title: "Usuário não autenticado",
                description: "Não foi possível limpar os dados da tentativa de assinatura.",
                variant: "warning",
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
        const userRef = ref(rtdb, `users/${currentUser.uid}`);
        const userSnapshot = await get(userRef);

        if (userSnapshot.exists()) {
            const updates: { [key: string]: any } = {};

            // If a 'plano' node exists from the prepayment attempt, remove it or mark it as canceled/failed
            if (userSnapshot.hasChild('plano')) {
                // Option 1: Remove the plano node entirely
                updates['plano'] = null;
                console.log(`Nó 'plano' em users/${currentUser.uid}/plano removido devido à recusa do pagamento.`);
                toast({
                  title: "Tentativa de Assinatura Cancelada",
                  description: "Os dados da sua tentativa de assinatura foram removidos.",
                });

                // Option 2: Keep the plano node but update its status (e.g., to 'cancelado' or 'falhou')
                // updates['plano/status'] = 'cancelado'; // Or 'falhou'
                // console.log(`Status do plano em users/${currentUser.uid}/plano definido como 'cancelado' devido à recusa.`);
                // toast({
                //   title: "Pagamento Recusado",
                //   description: "O status da sua tentativa de assinatura foi atualizado.",
                // });
            } else {
                 console.log(`Nenhum nó 'plano' encontrado para o usuário ${currentUser.uid}. Nenhuma ação de limpeza necessária.`);
            }

            // Also update the top-level user status if it exists and was set to 'pendente' by this attempt
            if (userSnapshot.hasChild('status') && userSnapshot.val().status === 'pendente') {
                // Revert to a previous status if known, or set to inactive/default
                // This part depends heavily on your application logic for handling user status outside of plans.
                // If status solely depends on plano.status, this might not be needed.
                // For simplicity, let's assume we set it back to 'inativo' or remove it if it only became 'pendente' for this failed attempt.
                 updates['status'] = 'inativo'; // Example: set main status to inactive
                 console.log(`Status principal do usuário ${currentUser.uid} revertido para 'inativo'.`);
            }

            // Apply the updates if there are any
            if (Object.keys(updates).length > 0) {
                await update(userRef, updates);
            }

        } else {
            toast({
                title: "Dados do Usuário Não Encontrados",
                description: "Não foi possível localizar os dados do usuário.",
                variant: "warning",
            });
        }
      } catch (error: any) {
        console.error(`Erro ao processar recusa de pagamento para user ${currentUser.uid}:`, error);
        toast({
          title: "Erro ao Processar Recusa",
          description: "Não foi possível atualizar os dados da sua conta. Contate o suporte se o problema persistir.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthCheckComplete && currentUser) {
        handleDeclinedPayment();
    } else if (isAuthCheckComplete && !currentUser) {
        setIsLoading(false);
    }
  }, [currentUser, isAuthCheckComplete, toast, router]);

  if (isLoading || !isAuthCheckComplete) {
    return (
        <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
             <p className="ml-3 text-lg text-muted-foreground">Processando recusa de pagamento...</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md text-center bg-card border-border rounded-lg shadow-lg">
        <CardHeader className="items-center">
          <XCircle className="h-16 w-16 text-red-500 mb-4" />
          <CardTitle className="text-2xl font-semibold text-foreground">Pagamento Recusado</CardTitle>
          <CardDescription className="text-muted-foreground">
            Infelizmente, seu pagamento não pôde ser processado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm mb-6">
            Verifique os detalhes do seu pagamento ou tente usar um método diferente. Se o problema persistir, entre em contato com seu banco ou conosco.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
             <Button asChild variant="outline">
                 <Link href="/">Voltar para Início</Link>
             </Button>
             <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/plans">Tentar Novamente</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
