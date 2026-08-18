
'use client';
import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, CheckCircle, Clock, PowerOff, RefreshCw, Package, PackageCheck, PackageX, Hourglass, ListTree, HelpCircle, Edit3, Download, BadgeAlert, Copy, Loader2, MailCheck, MailWarning, Send, FileText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from '@/components/ui/table';
import { Badge } from "@/components/ui/badge";
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { ref, get, update, remove as removeDb, type DataSnapshot } from 'firebase/database';
import { storage, auth, rtdb } from '@/lib/firebase';
import { ref as storageRef, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import type { UserPlanData as RTDBUserPlanData, MachineInfo } from '@/services/rtdb';
import type { SignaturePlan, PricingConfig } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { updateUserName, generateContractPdf, getPlansAndPricing } from './actions';


interface UserProfile {
  uid: string;
  name: string | null;
  email: string | null;
  emailVerified: boolean;
  photoURL?: string | null;
  acesso_autorizado?: boolean;
}

interface DisplayUserPlan extends RTDBUserPlanData {
    planName: string;
    isTrial?: boolean;
    acesso_autorizado?: boolean;
}


export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentPlan, setCurrentPlan] = useState<DisplayUserPlan | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  const [allSignaturePlans, setAllSignaturePlans] = useState<SignaturePlan[]>([]);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig | null>(null);
  const [loadingAllPlansAndConfig, setLoadingAllPlansAndConfig] = useState(true);
  const [baseSignaturePlanForModification, setBaseSignaturePlanForModification] = useState<SignaturePlan | null>(null);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);


   const MOCK_PLANS_FOR_PROFILE: SignaturePlan[] = [
        { id: "mensal_plan", name: "Mensal", description: "Acesso por 30 dias", price: 97.99, currency: "BRL", features: [] },
        { id: "trimestral_plan", name: "Trimestral", description: "Acesso por 90 dias", price: 247.99, currency: "BRL", features: [] },
        { id: "semestral_plan", name: "Semestral", description: "Acesso por 180 dias", price: 437.99, currency: "BRL", features: [] },
        { id: "anual_plan", name: "Anual", description: "Acesso por 365 dias", price: 697.99, currency: "BRL", features: [] },
    ];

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

  const checkAndUpdatePlanStatus = useCallback(async (userId: string, planData: DisplayUserPlan, planSourcePath: 'users' | 'usersfree') => {
    if (!planData || !rtdb) return false;

    const { status, dtlimite } = planData;
    let planStatusChanged = false;

    if ((status === 'ativo' || status === 'teste') && dtlimite) {
      const expirationDate = new Date(dtlimite);
      expirationDate.setHours(23, 59, 59, 999); // End of day
      const now = new Date();
      
      if (now > expirationDate) {
        console.log(`Plan for user ${userId} at ${planSourcePath}/${userId}/plano has expired. Current status: ${status}, Expiry date: ${dtlimite}`);
        const updates: { [key: string]: any } = {};
        
        if (planSourcePath === 'usersfree' && status === 'teste') {
          updates[`usersfree/${userId}`] = null;
          updates[`users/${userId}/acesso_autorizado`] = false;
          
          const userMainPlanRef = ref(rtdb, `users/${userId}/plano`);
          const userMainPlanSnap = await get(userMainPlanRef);
          if (userMainPlanSnap.exists() && userMainPlanSnap.val().status === 'teste' && userMainPlanSnap.val().dtlimite === dtlimite) {
            updates[`users/${userId}/plano/status`] = 'expirado';
          }
          console.log(`User ${userId} trial plan expired. Removing from usersfree and updating /users node.`);
        } else if (planSourcePath === 'users') {
          updates[`users/${userId}/plano/status`] = 'expirado';
          updates[`users/${userId}/acesso_autorizado`] = false;
          console.log(`User ${userId} plan at users/${userId}/plano expired. Marked as 'expirado', acesso_autorizado set to false.`);
        }

        if (Object.keys(updates).length > 0) {
          try {
            await update(ref(rtdb), updates);
            toast({
              title: "Assinatura Expirada",
              description: "Sua assinatura expirou. Por favor, renove para continuar utilizando os serviços.",
              variant: "warning",
            });
            planStatusChanged = true;
          } catch (err) {
            console.error("Failed to update plan status to expired:", err);
            toast({
              title: "Erro ao Atualizar Plano",
              description: "Não foi possível atualizar o status do seu plan expirado.",
              variant: "destructive",
            });
          }
        }
      }
    }
    return planStatusChanged;
  }, [toast]);

  const fetchProfileAndPlanData = useCallback(async (firebaseUser: FirebaseUser) => {
    setLoadingUser(true);
    setLoadingPlan(true);
    setError(null);

    if (!rtdb) {
      setError("Configuração do Realtime Database não encontrada.");
      setLoadingUser(false);
      setLoadingPlan(false);
      return;
    }

    try {
      // Reload user to get latest emailVerified status
      await firebaseUser.reload(); 
      setFirebaseUser(firebaseUser); // Store the most recent user object

      const userRef = ref(rtdb, `users/${firebaseUser.uid}`);
      const userSnapshot = await get(userRef);
      const userDataFromDb = userSnapshot.val();

      const profile: UserProfile = {
        uid: firebaseUser.uid,
        name: userDataFromDb?.name || firebaseUser.displayName,
        email: userDataFromDb?.email || firebaseUser.email,
        emailVerified: firebaseUser.emailVerified,
        photoURL: userDataFromDb?.photoURL || firebaseUser.photoURL,
        acesso_autorizado: userDataFromDb?.acesso_autorizado === true
      };
      setUser(profile);
      setNewProfileName(profile.name || '');
      setLoadingUser(false);

      let planDataToDisplay: DisplayUserPlan | null = null;
      let planSource: 'users' | 'usersfree' | null = null;
      
      const userPlanRef = ref(rtdb, `users/${firebaseUser.uid}/plano`);
      const paidPlanSnapshot = await get(userPlanRef);

      if (paidPlanSnapshot.exists() && paidPlanSnapshot.val()?.codigo) {
        const planData = paidPlanSnapshot.val() as RTDBUserPlanData;
        if (planData.codigo && planData.qtmaq && planData.contas) { 
          planDataToDisplay = {
            ...planData,
            planName: getPlanNameFromCode(planData.codigo),
            isTrial: planData.codigo.toUpperCase() === 'TESTE',
            acesso_autorizado: profile.acesso_autorizado
          };
          planSource = 'users';
        }
      } 
      
      if (!planDataToDisplay || planDataToDisplay.status === 'expirado') { // If no paid plan or it's expired, check for a free trial
        const freeTrialRef = ref(rtdb, `usersfree/${firebaseUser.uid}`);
        const freeTrialSnapshot = await get(freeTrialRef);
        if (freeTrialSnapshot.exists()) {
          const freeTrialData = freeTrialSnapshot.val();
          if (freeTrialData.plano && freeTrialData.plano.codigo) {
            const trialPlanData = freeTrialData.plano as RTDBUserPlanData;
            planDataToDisplay = {
              ...trialPlanData,
              planName: getPlanNameFromCode(trialPlanData.codigo),
              isTrial: true,
              acesso_autorizado: freeTrialData.acesso_autorizado === true // Get from parent node
            };
            planSource = 'usersfree';
          }
        }
      }
      
      if (planDataToDisplay && planSource) {
        const statusChangedByCheck = await checkAndUpdatePlanStatus(firebaseUser.uid, planDataToDisplay, planSource);
        if (statusChangedByCheck) {
          fetchProfileAndPlanData(firebaseUser);
          return;
        }
        setCurrentPlan(planDataToDisplay);
      } else {
        setCurrentPlan(null);
      }
    } catch (err: any) {
      console.error("Error fetching profile and plan data:", err);
      setError("Não foi possível carregar os dados do perfil ou do plano.");
    } finally {
      setLoadingUser(false);
      setLoadingPlan(false);
    }
  }, [toast, checkAndUpdatePlanStatus]);


  useEffect(() => {
    async function loadAllPlansAndConfig() {
      try {
        const { plans: fetchedPlans, pricingConfig: fetchedPricingConfig } = await getPlansAndPricing();
        if (fetchedPlans.length === 0) {
          console.warn("Profile: No signature plans fetched, using fallback mock data for plan modification links.");
          setAllSignaturePlans(MOCK_PLANS_FOR_PROFILE);
        } else {
          setAllSignaturePlans(fetchedPlans);
        }
        setPricingConfig(fetchedPricingConfig);
      } catch (e) {
        console.error("Profile: Error fetching plans/config, using fallback mock data and default pricing.", e);
        setAllSignaturePlans(MOCK_PLANS_FOR_PROFILE);
        const { pricingConfig: defaultPricing } = await getPlansAndPricing();
        setPricingConfig(defaultPricing);
      } finally {
        setLoadingAllPlansAndConfig(false);
      }
    }
    loadAllPlansAndConfig();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!auth) {
        setError("Serviço de autenticação indisponível.");
        setLoadingUser(false);
        setLoadingPlan(false);
        return;
    }
    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (fbUser) {
        setFirebaseUser(fbUser);
        fetchProfileAndPlanData(fbUser);
      } else {
        setUser(null);
        setFirebaseUser(null);
        setCurrentPlan(null);
        setLoadingUser(false);
        setLoadingPlan(false);
        router.push('/login');
      }
    });

    return () => unsubscribeAuth();
  }, [router, fetchProfileAndPlanData]);


  useEffect(() => {
    if (currentPlan && !currentPlan.isTrial && allSignaturePlans.length > 0) {
        const planCodeMapping: { [key: string]: string } = {
            "PM": "Mensal",
            "PT": "Trimestral",
            "PS": "Semestral",
            "PA": "Anual",
        };
        const currentPlanBaseName = currentPlan.codigo && planCodeMapping[currentPlan.codigo.toUpperCase()];
        const foundBasePlan = allSignaturePlans.find(p => p.name === currentPlanBaseName);

        if (foundBasePlan) {
            setBaseSignaturePlanForModification(foundBasePlan);
        } else {
            const foundInMock = MOCK_PLANS_FOR_PROFILE.find(p => p.name === currentPlanBaseName);
             if (foundInMock) {
                 setBaseSignaturePlanForModification(foundInMock);
                 console.warn(`Base signature plan for code ${currentPlan.codigo} found in MOCK_PLANS after RTDB miss.`);
            } else {
                 console.warn(`Could not find base signature plan for modification: ${currentPlan.codigo}.`);
                 setBaseSignaturePlanForModification(null);
            }
        }
    } else {
        setBaseSignaturePlanForModification(null);
    }
}, [currentPlan, allSignaturePlans, MOCK_PLANS_FOR_PROFILE]);


   const getInitials = (name: string | null | undefined): string => {
     if (!name) return '??';
     const names = name.split(' ').filter(n => n);
     if (names.length === 0) return '??';
     if (names.length === 1) return names[0][0].toUpperCase();
     return (names[0][0] + names[names.length - 1][0]).toUpperCase();
   };

    const getPlanDisplayStatus = (planData: DisplayUserPlan | null ): { text: string; icon: React.ReactNode; variant: "default" | "secondary" | "destructive" | "outline"; textColorClass: string } => {
        const status = planData?.status;
        let textColorClass = 'text-foreground';
        let text = 'Desconhecido';
        let icon = <HelpCircle className="h-4 w-4 mr-1" />;
        let variant: "default" | "secondary" | "destructive" | "outline" = 'outline';

        switch (status?.toLowerCase()) {
            case 'pendente':
                textColorClass = 'text-yellow-600';
                text = 'Pendente';
                icon = <Clock className="h-4 w-4 mr-1" />;
                break;
            case 'cancelado':
                textColorClass = 'text-red-600';
                text = 'Cancelado';
                icon = <PowerOff className="h-4 w-4 mr-1" />;
                break;
            case 'expirado':
                textColorClass = 'text-red-600';
                text = 'Expirado';
                icon = <BadgeAlert className="h-4 w-4 mr-1" />
                break;
            case 'ativo':
                textColorClass = 'text-green-600';
                text = 'Ativo';
                icon = <CheckCircle className="h-4 w-4 mr-1" />;
                break;
            case 'teste':
                textColorClass = 'text-blue-600';
                text = 'Em Teste';
                icon = <PackageCheck className="h-4 w-4 mr-1" />;
                break;
             case 'recusado':
                textColorClass = 'text-red-600';
                text = 'Recusado';
                icon = <BadgeAlert className="h-4 w-4 mr-1" />;
                break;
            default:
                textColorClass = 'text-muted-foreground';
                break;
        }
        return { text, icon, variant, textColorClass };
    };

   const renderStatusBadge = (planData: DisplayUserPlan | null) => {
       const displayStatus = getPlanDisplayStatus(planData);
       const iconProps = { className: `h-4 w-4 mr-1 ${displayStatus.textColorClass}` };
       const clonedIcon = React.cloneElement(displayStatus.icon as React.ReactElement, iconProps);
       return (
           <Badge variant={displayStatus.variant} className={`flex items-center w-fit border ${displayStatus.textColorClass} border-current`}>
               {clonedIcon}
               {displayStatus.text}
           </Badge>
       );
   };

    const copyToClipboard = (text: string | null | undefined) => {
        if (!text) return;
        navigator.clipboard.writeText(text).then(() => {
            toast({
                title: "UID Copiado!",
                description: "O UID do usuário foi copiado para a área de transferência.",
            });
        }).catch(err => {
            console.error('Failed to copy UID: ', err);
            toast({
                title: "Erro ao Copiar",
                description: "Não foi possível copiar o UID.",
                variant: "destructive",
            });
        });
    };

    const handleUpdateName = async () => {
        if (!user || !newProfileName.trim() || newProfileName.trim() === user.name) {
            setIsEditDialogOpen(false);
            return;
        }
        setIsUpdatingName(true);
        try {
            const result = await updateUserName(user.uid, newProfileName.trim());
            if (result.success) {
                toast({
                    title: 'Nome Atualizado',
                    description: 'Seu nome foi atualizado com sucesso.',
                });
                setUser(prev => prev ? { ...prev, name: newProfileName.trim() } : null);
                setIsEditDialogOpen(false);
            } else {
                throw new Error(result.error);
            }
        } catch (err: any) {
            toast({
                title: 'Erro ao Atualizar Nome',
                description: err.message || 'Ocorreu um erro inesperado.',
                variant: 'destructive',
            });
        } finally {
            setIsUpdatingName(false);
        }
    };

    const handleResendVerificationEmail = async () => {
        if (!firebaseUser) {
            toast({ title: 'Erro', description: 'Usuário não encontrado. Faça login novamente.', variant: 'destructive'});
            return;
        }
        setIsResendingEmail(true);
        console.log(`Attempting to resend verification email to ${firebaseUser.email}...`);
        try {
            const { getAuth, sendEmailVerification } = await import("firebase/auth");
            const auth = getAuth();
            if (auth.currentUser) {
                await sendEmailVerification(auth.currentUser);
                console.log(`Profile: Resend verification email requested for ${auth.currentUser.email}`);
                toast({
                    title: 'Email Enviado!',
                    description: 'Um novo email de verificação foi enviado. Verifique sua caixa de entrada e spam.',
                });
            }
        } catch (error: any) {
            console.error("Error resending verification email:", error);
            let description = 'Ocorreu um erro ao reenviar o email.';
            if (error.code === 'auth/too-many-requests') {
                description = 'Muitas tentativas. Tente novamente mais tarde.';
            }
            toast({ title: 'Erro ao Enviar Email', description, variant: 'destructive' });
        } finally {
            setIsResendingEmail(false);
        }
    };

    const handleDownloadContract = async () => {
        if (!user) {
            toast({ title: 'Erro', description: 'Usuário não encontrado.', variant: 'destructive' });
            return;
        }
        setIsGeneratingPdf(true);
        try {
            const result = await generateContractPdf(user.uid);
            if (result.success && result.fileBase64) {
                const byteCharacters = atob(result.fileBase64);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/pdf' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = result.fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                toast({
                    title: 'Download Iniciado',
                    description: 'Seu contrato em formato PDF foi gerado.',
                });
            } else {
                throw new Error(result.error || 'Falha ao gerar o arquivo do contrato.');
            }
        } catch (err: any) {
            toast({
                title: 'Erro ao Gerar Contrato',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsGeneratingPdf(false);
        }
    };

  const handlePlanAction = () => {
    const isExpired = currentPlan?.status === 'expirado' || currentPlan?.status === 'cancelado';
    
    if (isExpired && baseSignaturePlanForModification) {
        router.push(`/sign-contract-renewal`);
    } else if (baseSignaturePlanForModification) {
        const modifyParams = new URLSearchParams({
            id: baseSignaturePlanForModification.id,
            name: encodeURIComponent(baseSignaturePlanForModification.name),
            price: baseSignaturePlanForModification.price.toString(),
            currentMachines: (currentPlan?.qtmaq || 1).toString(),
            currentAccounts: currentPlan?.contas || '1',
            existingMaqsData: encodeURIComponent(JSON.stringify(currentPlan?.maqs || [])),
        });
        router.push(`/payment/prepayment?${modifyParams.toString()}`);
    } else {
      router.push('/plans');
    }
  };
  
  const canDownload = currentPlan && (currentPlan.status === 'ativo' || currentPlan.status === 'teste');

  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h1 className="text-3xl font-bold text-center mb-10 text-primary">
        Meu Perfil e Assinatura
      </h1>

      {error && !loadingUser && !loadingPlan && (
        <div className="mb-6 bg-destructive/10 border border-destructive text-destructive p-4 rounded-md text-center">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1 bg-card border border-border rounded-lg shadow-md">
          <CardHeader className="items-center text-center">
            {loadingUser ? (
              <Skeleton className="h-24 w-24 rounded-full mb-4" />
            ) : user ? (
              <Avatar className="h-24 w-24 mb-4 border-2 border-primary">
                {user.photoURL && user.photoURL !== 'x' ? (
                    <AvatarImage src={user.photoURL} alt={user.name ?? 'User Avatar'} />
                ) : null}
                <AvatarFallback className="text-2xl bg-muted text-muted-foreground">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
            ) : (
                 <Skeleton className="h-24 w-24 rounded-full mb-4" />
            )}
            <CardTitle className="text-xl font-semibold text-foreground">
              {loadingUser ? <Skeleton className="h-6 w-3/4 mx-auto" /> : user?.name ?? 'Carregando...'}
            </CardTitle>
            <CardDescription className="text-muted-foreground break-words">
              {loadingUser ? <Skeleton className="h-4 w-1/2 mx-auto mt-1" /> : user?.email ?? 'Carregando...'}
            </CardDescription>
            {loadingUser ? (
              <Skeleton className="h-4 w-full mx-auto mt-2" />
            ) : user?.uid ? (
              <div className="mt-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">UID:</span>
                <div 
                    className="flex items-center justify-center gap-2 mt-1 font-mono bg-muted p-1 rounded-md cursor-pointer hover:bg-muted/80"
                    onClick={() => copyToClipboard(user.uid)}
                    title="Clique para copiar"
                >
                    <span className="truncate">{user.uid}</span>
                    <Copy className="h-3 w-3 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground/80 mt-2 px-2">
                    UID é a sua identificação, é a informação que o Suporte irá pedir caso você tenha algum problema com o aplicativo.
                </p>
                
                {user.acesso_autorizado && currentPlan && !currentPlan.isTrial && (
                  <>
                    <p className="text-xs text-muted-foreground/80 mt-2 px-2">
                      Você pode baixar uma cópia em PDF dos termos de uso que você aceitou.
                    </p>
                    <button 
                      onClick={handleDownloadContract} 
                      disabled={isGeneratingPdf}
                      className="text-xs text-primary hover:underline mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center w-full"
                    >
                      {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileText className="mr-1 h-3 w-3"/>}
                      {isGeneratingPdf ? 'Gerando Arquivo...' : 'Baixar Contrato (PDF)'}
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="px-6 pb-6 text-sm text-center">
             <Separator className="my-4"/>
              <div className="flex flex-col items-center justify-center gap-2">
                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="default" size="sm" className="w-full" disabled={loadingUser || !user}>
                            <Edit3 className="mr-2 h-4 w-4" /> Editar Perfil
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Editar Nome</DialogTitle>
                            <DialogDescription>
                                Altere seu nome de exibição. Este nome será usado em seu perfil e comunicações.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">
                                    Nome
                                </Label>
                                <Input
                                    id="name"
                                    value={newProfileName}
                                    onChange={(e) => setNewProfileName(e.target.value)}
                                    className="col-span-3"
                                    disabled={isUpdatingName}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isUpdatingName}>
                                Cancelar
                            </Button>
                            <Button onClick={handleUpdateName} disabled={isUpdatingName || !newProfileName.trim() || newProfileName.trim() === user?.name}>
                                {isUpdatingName && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Salvar Alterações
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                
                <Button 
                    asChild
                    variant="default" 
                    size="sm" 
                    className="w-full bg-orange-500 text-white hover:bg-orange-600" 
                    disabled={isDownloading || loadingPlan || !canDownload}
                >
                    <Link href="/download">
                        {isDownloading || loadingPlan ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        {isDownloading ? 'Baixando...' : (loadingPlan ? 'Verificando...' : 'Download do Instalador')}
                    </Link>
                </Button>

              </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-card border border-border rounded-lg shadow-md">
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-foreground">
              Minha Assinatura Atual
            </CardTitle>
            <CardDescription className="text-muted-foreground">
               Detalhes da sua licença Autozapplus.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            {loadingUser ? (
                <div className="space-y-2 mt-4">
                    <Skeleton className="h-5 w-3/4"/>
                    <Skeleton className="h-5 w-1/2"/>
                </div>
            ) : user && (
                <div className="mb-6">
                    {user.emailVerified ? (
                        <div className="flex items-center text-green-600 bg-green-500/10 p-3 rounded-md border border-green-500/20">
                            <MailCheck className="h-5 w-5 mr-3 flex-shrink-0" />
                            <div className="text-sm">
                                <p className="font-semibold">Email verificado</p>
                                <p className="text-xs">Sua conta está protegida.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex items-center text-yellow-600 bg-yellow-500/10 p-3 rounded-md border border-yellow-500/20">
                                <MailWarning className="h-5 w-5 mr-3 flex-shrink-0" />
                                <div className="text-sm flex-grow">
                                    <p className="font-semibold">Email não verificado</p>
                                    <p className="text-xs">Por favor, clique no link enviado para seu e-mail para proteger sua conta e liberar o download.</p>
                                </div>
                                <Button size="sm" variant="outline" onClick={handleResendVerificationEmail} disabled={isResendingEmail} className="ml-4 h-auto py-1 px-2 text-xs">
                                    {isResendingEmail ? <Loader2 className="h-4 w-4 animate-spin"/> : <Send className="h-3 w-3 mr-1"/>}
                                    {isResendingEmail ? '' : 'Reenviar'}
                                </Button>
                            </div>
                            <div className="text-yellow-700 dark:text-yellow-300 bg-yellow-500/10 p-3 rounded-md border border-yellow-500/20 text-xs">
                                <p><strong>Não recebeu o e-mail?</strong> Às vezes, ele pode ser classificado como spam. Por favor, <strong>verifique sua caixa de Spam ou Lixo Eletrônico</strong>.</p>
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            <Separator className="my-6" />

            {loadingPlan ? (
              <div className="space-y-4 mt-4">
                <Skeleton className="h-8 w-1/2 mb-4" />
                <Skeleton className="h-6 w-full mb-2" />
                <Skeleton className="h-6 w-full mb-2" />
                <Skeleton className="h-6 w-3/4 mb-6" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : currentPlan ? (
                <>
                <div className="mb-6 space-y-2">
                    <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Nome do Plano:</span>
                        <span className="font-semibold text-foreground text-right">{currentPlan.planName}</span>
                    </div>
                    <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Status:</span>
                        {renderStatusBadge(currentPlan)}
                    </div>
                     <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Data da Compra:</span>
                        <span className="text-foreground text-right">{currentPlan.dtcompra ? new Date(currentPlan.dtcompra).toLocaleDateString('pt-BR') : 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Data de Expiração:</span>
                        <span className="text-foreground text-right">{currentPlan.dtlimite ? new Date(currentPlan.dtlimite).toLocaleDateString('pt-BR') : 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Máquinas Contratadas:</span>
                        <span className="text-foreground text-right">{currentPlan.qtmaq}</span>
                    </div>
                    <div className="flex justify-between items-center flex-wrap">
                        <span className="font-medium text-muted-foreground mr-2">Contas WhatsApp (por máquina):</span>
                        <span className="text-foreground text-right">{currentPlan.contas}</span>
                    </div>
                </div>

                <Separator className="my-4"/>
                <h4 className="text-md font-semibold text-foreground mb-3 flex items-center"><ListTree className="h-5 w-5 mr-2 text-primary"/>Máquinas Registradas:</h4>
                {currentPlan.maqs && currentPlan.maqs.length > 0 ? (
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Identificador</TableHead>
                            <TableHead>Localização da Máquina</TableHead>
                            <TableHead className="text-center">Instalado?</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {currentPlan.maqs.map((maq, index) => (
                            <TableRow key={index}>
                            <TableCell className="font-mono text-xs">{`maq-${index + 1}`}</TableCell>
                            <TableCell className="font-mono text-xs break-all">{maq.registro === 'x' ? 'Pendente Instalação' : maq.registro}</TableCell>
                            <TableCell className="text-center">
                               <Badge variant={maq.install ? "outline" : "outline"} className={maq.install ? "text-green-600 border-green-600" : "text-yellow-600 border-yellow-600"}>
                                 {React.cloneElement(maq.install ? <CheckCircle className="h-4 w-4 mr-1" /> : <Hourglass className="h-4 w-4 mr-1" />, { className: `h-4 w-4 mr-1 ${maq.install ? 'text-green-600' : 'text-yellow-600'}` })}
                                 {maq.install ? 'Sim' : 'Não'}
                              </Badge>
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                         <TableCaption>Lista de suas máquinas associadas ao plano.</TableCaption>
                    </Table>
                ) : (
                    <p className="text-muted-foreground text-sm">Nenhuma máquina registrada para este plano ainda.</p>
                )}
                 <Separator className="my-6"/>

                 {!loadingAllPlansAndConfig && (
                    <div className="mt-6 p-4 border rounded-md bg-muted/50">
                        <h4 className="text-md font-semibold text-foreground mb-2 flex items-center">
                           <Edit3 className="h-5 w-5 mr-2 text-primary"/>
                           {currentPlan.status === 'expirado' || currentPlan.status === 'cancelado' ? "Renovar / Modificar Assinatura" : currentPlan.isTrial ? "Adquirir Plano Completo" : "Modificar Assinatura"}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-4">
                           {currentPlan.isTrial ? "Seu período de teste está ativo. Adquira um plano completo para continuar após o término." : "Precisa de mais máquinas ou contas WhatsApp? Você pode ajustar sua assinatura."}
                        </p>
                        <Button 
                            variant="default" 
                            size="sm" 
                            className="w-full sm:w-auto bg-primary hover:bg-primary/90"
                            onClick={handlePlanAction}
                            disabled={!currentPlan.isTrial && !baseSignaturePlanForModification}
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            {currentPlan.isTrial ? "Ver Planos" : (currentPlan.status === 'expirado' || currentPlan.status === 'cancelado' ? "Renovar / Modificar Plano" : "Modificar Plano (Máquinas/Contas)")}
                        </Button>
                    </div>
                )}
                </>
            ) : (
              <div className="text-center py-10">
                <PackageX className="h-12 w-12 text-muted-foreground mx-auto mb-3"/>
                <p className="text-muted-foreground">
                  Nenhuma assinatura ativa ou pendente encontrada.
                </p>
                 <Button asChild variant="default" className="mt-4 bg-orange-500 text-white hover:bg-orange-600" onClick={() => router.push('/plans')}>
                    <Link href="/plans">
                       <Package className="mr-2 h-4 w-4"/> Adquirir um Plano
                    </Link>
                 </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
