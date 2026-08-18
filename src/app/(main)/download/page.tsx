
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Download, Lightbulb, ArrowDown, ShieldAlert, Loader2, FileCheck2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { auth, rtdb } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { getVerifiedDownloadUrl } from './actions';

declare const grecaptcha: any;

export default function DownloadPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [hasSignedContract, setHasSignedContract] = useState(false);
  const [isEligibleForTrialContract, setIsEligibleForTrialContract] = useState(false);
  const [hasActivePaidPlan, setHasActivePaidPlan] = useState(false);

  useEffect(() => {
    const checkUserStatus = async (user: User) => {
      if (!rtdb) {
        toast({ title: "Erro de Conexão", description: "Não foi possível verificar o status do seu plano.", variant: "destructive" });
        setIsLoading(false);
        return;
      }

      try {
        const contractRef = ref(rtdb, `contratos/${user.uid}`);
        const userPlanRef = ref(rtdb, `users/${user.uid}/plano`);
        const freePlanRef = ref(rtdb, `usersfree/${user.uid}`);

        const [contractSnap, userPlanSnap, freePlanSnap] = await Promise.all([
          get(contractRef),
          get(userPlanRef),
          get(freePlanRef),
        ]);

        if (contractSnap.exists()) {
          setHasSignedContract(true);
        } else {
          setHasSignedContract(false);
          // Check if eligible for trial contract (has free plan but no paid one and no contract)
          if (freePlanSnap.exists() && !userPlanSnap.exists()) {
             const freePlanData = freePlanSnap.val()?.plano;
             if (freePlanData) {
                 const expirationDate = new Date(freePlanData.dtlimite || 0);
                 expirationDate.setHours(23, 59, 59, 999);
                 if (freePlanData.status === 'teste' && expirationDate > new Date()) {
                    setIsEligibleForTrialContract(true);
                 }
             }
          }
        }
        
        if (userPlanSnap.exists() && (userPlanSnap.val().status === 'ativo')) {
            setHasActivePaidPlan(true);
        }

      } catch (error) {
        console.error("Error checking user status on download page:", error);
        toast({ title: "Erro", description: "Não foi possível verificar seu status.", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setIsLoading(true);
      if (user) {
        setCurrentUser(user);
        checkUserStatus(user);
      } else {
        toast({ title: "Login Necessário", description: "Faça login para acessar a página de download." });
        router.push('/login?redirect=/download');
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, toast]);
  
  const handleDownload = async () => {
    setIsDownloading(true);

    if (typeof grecaptcha === 'undefined') {
        toast({
            title: 'Erro de reCAPTCHA',
            description: 'O reCAPTCHA não foi carregado. Por favor, tente recarregar a página.',
            variant: 'destructive',
        });
        setIsDownloading(false);
        return;
    }

    grecaptcha.enterprise.ready(async () => {
        try {
            const token = await grecaptcha.enterprise.execute('6LdzxMIsAAAAACgdOUs-z0juyYeEUB0J1A3XxTRE', { action: 'DOWNLOAD' });
            
            const result = await getVerifiedDownloadUrl(token);

            if (!result.success || !result.url) {
                throw new Error(result.error || 'A verificação de download falhou.');
            }

            const url = result.url;
            const userFriendlyFileName = 'Autozapplus_Instalador.zip';

            toast({ title: 'Iniciando Download', description: 'Verificação de segurança concluída. Baixando o instalador...' });
            
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', userFriendlyFileName);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast({ title: 'Download Iniciado!', description: 'Verifique sua pasta de downloads.', variant: 'default' });
        } catch (error: any) {
            console.error('Erro ao baixar arquivo ou verificar reCAPTCHA:', error);
            const errorMessage = error.message || 'Ocorreu um erro durante a verificação ou download. Tente novamente.';
            toast({ title: 'Erro no Download', description: errorMessage, variant: 'destructive' });
        } finally {
            setIsDownloading(false);
        }
    });
  };


  const renderContent = () => {
    if (isLoading) {
      return (
          <div className="flex flex-col items-center justify-center p-8">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Verificando status...</p>
          </div>
      );
    }
    
    // User has a contract, show download button and instructions
    if (hasSignedContract) {
       return (
        <>
            <CardContent className="space-y-4 text-center">
                <div className="p-4 bg-muted/50 rounded-md text-sm text-left">
                  <p className="font-bold flex items-center mb-2 text-foreground"><Lightbulb className="h-4 w-4 mr-2 text-primary"/>Dica Importante!</p>
                  <p className="text-muted-foreground mb-4">Ao executar o instalador, o Windows Defender pode mostrar um aviso de segurança. Por que isso acontece: porque é uma proteção normal para novos aplicativos. Siga os passos abaixo para continuar:</p>
                  
                  <div className='space-y-4'>
                      <div>
                          <p className="font-semibold mb-2">1. Clique em "Mais informações"</p>
                          <img src="https://res.cloudinary.com/depg677hc/image/upload/v1760631452/1-NaoExecutar_csjv8h.png" alt="Passo 1: Clique em Mais informações" width={400} height={300} className="rounded-md border shadow-sm mx-auto" />
                      </div>
                      
                      <div className="flex justify-center">
                          <ArrowDown className="h-6 w-6 text-muted-foreground" />
                      </div>

                      <div>
                          <p className="font-semibold mb-2">2. Clique em "Executar mesmo assim"</p>
                          <img src="https://res.cloudinary.com/depg677hc/image/upload/v1760631415/2-Executar_Mesmo_assim_elavor.png" alt="Passo 2: Clique em Executar mesmo assim" width={400} height={300} className="rounded-md border shadow-sm mx-auto" />
                      </div>
                  </div>
                </div>
            </CardContent>
            <CardFooter className="text-center flex-col gap-4">
                <Button 
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                >
                    {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                    {isDownloading ? 'Baixando...' : 'Baixar Instalador Agora'}
                </Button>
                <p className="text-xs text-muted-foreground pt-2">
                    Este download é protegido pelo Google reCAPTCHA.
                </p>
            </CardFooter>
        </>
       );
    }
    
    // User has a free trial but hasn't signed the contract
    if (isEligibleForTrialContract) {
       return (
         <CardContent className="space-y-4 text-center">
            <div className="bg-primary/10 border border-primary/20 text-primary dark:text-primary-foreground p-4 rounded-md text-sm flex flex-col items-center justify-center gap-4">
              <FileCheck2 className="h-8 w-8" />
              <p className="font-semibold">Ação necessária para iniciar seu teste!</p>
              <p>Para ativar seu período de teste gratuito e liberar o download, você precisa aceitar os termos de uso a seguir.</p>
              <Button asChild>
                <Link href="/sign-contract?trial=true">Continuar</Link>
              </Button>
            </div>
         </CardContent>
       );
    }
    
    // User has an active paid plan but came here
    if (hasActivePaidPlan) {
        return (
             <CardContent className="space-y-4 text-center">
                <div className="bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 p-4 rounded-md text-sm flex flex-col items-center justify-center gap-4">
                    <ShieldAlert className="h-8 w-8" />
                    <p className="font-semibold">Você já tem um plano ativo!</p>
                    <p>Para baixar o instalador, vá para a sua página de Perfil.</p>
                    <Button asChild variant="outline">
                       <Link href="/profile">Ir para o Perfil</Link>
                    </Button>
                </div>
            </CardContent>
        );
    }

    // User has no plan and no contract
    return (
        <CardContent className="space-y-4 text-center">
             <div className="bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 p-3 rounded-md text-sm flex flex-col items-center justify-center gap-4">
                <ShieldAlert className="h-8 w-8" />
                <p className="font-semibold">Nenhum plano ativo encontrado.</p>
                <p>Para baixar o instalador, você precisa ter um plano de assinatura ativo ou um período de teste.</p>
                <Button asChild variant="outline">
                   <Link href="/plans">Ver Planos</Link>
                </Button>
            </div>
        </CardContent>
    );
  };
  
  return (
    <div className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-var(--header-height)-var(--footer-height))]">
      <Card className="w-full max-w-lg bg-card border border-border rounded-lg shadow-xl">
        <CardHeader className="text-center">
          <Download className="mx-auto h-16 w-16 text-primary mb-4" />
          <CardTitle className="text-3xl font-bold text-foreground">Download e Instalação</CardTitle>
          <CardDescription className="text-muted-foreground text-lg pt-2">
            Siga os passos para usar o Autozapplus no Windows
          </CardDescription>
        </CardHeader>
        {renderContent()}
      </Card>
    </div>
  );
}

    
