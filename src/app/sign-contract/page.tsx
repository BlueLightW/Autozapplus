'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { AlertCircle, FileCheck2, Loader2, ShieldCheck, FileText } from 'lucide-react';
import { signContractForTrial } from './actions';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';

function SignContractContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
    const [userName, setUserName] = useState<string>('');
    const isTrial = searchParams.get('trial') === 'true';

    const [readEntire, setReadEntire] = useState(false);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [isSigning, setIsSigning] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                if (!isTrial) {
                    setError('Esta página é válida apenas para ativação de teste gratuito.');
                    setLoading(false);
                    return;
                }
                setCurrentUser(user);
                setUserName(user.displayName || user.email || 'Usuário');
                setLoading(false);
            } else {
                toast({ title: "Sessão Expirada", description: "Faça login para continuar.", variant: "destructive" });
                router.push('/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
            }
        });
        return () => unsubscribe();
    }, [router, toast, isTrial]);


    const handleSignContract = async () => {
        if (!readEntire || !acceptTerms) {
            toast({
                title: 'Atenção',
                description: 'Você precisa marcar todas as caixas de consentimento para continuar.',
                variant: 'default'
            });
            return;
        }

        if (!currentUser) {
            setError('Usuário não autenticado. Por favor, faça login novamente.');
            return;
        }

        setIsSigning(true);
        try {
            const result = await signContractForTrial(currentUser.uid, { 
                readTerms: readEntire, 
                acceptTerms
            });
            
            if (result.success) {
                toast({
                    title: 'Teste Gratuito Ativado!',
                    description: `Seu acesso foi liberado. Você será redirecionado para a página de download.`,
                    variant: 'default',
                });
                router.push('/download');
            } else {
                throw new Error(result.error || 'Falha ao assinar o contrato.');
            }
        } catch (err: any) {
            setError(err.message);
            toast({
                title: 'Erro ao Ativar o Teste',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsSigning(false);
        }
    };

    const isButtonDisabled = !readEntire || !acceptTerms || isSigning || loading;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Carregando informações do contrato...</p>
            </div>
        );
    }
    
    if (error) {
        return (
            <Card className="w-full max-w-lg bg-destructive/10 border-destructive">
                <CardHeader>
                    <CardTitle className="flex items-center text-destructive">
                        <AlertCircle className="mr-2" />
                        Erro
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p>{error}</p>
                </CardContent>
                <CardFooter>
                     <Button variant="outline" onClick={() => router.push('/plans')}>Voltar aos Planos</Button>
                </CardFooter>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-3xl">
            <CardHeader className="text-center">
                <ShieldCheck className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="text-3xl">Termos de Uso - Teste Gratuito</CardTitle>
                <CardDescription>
                    Olá, <strong>{userName}</strong>. Para iniciar seu teste gratuito, por favor, leia e aceite os termos de uso.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex justify-center">
                    <Button asChild variant="outline">
                        <Link href="/termos-de-uso" target="_blank">
                            <FileText className="mr-2 h-4 w-4" />
                            Visualizar os Termos de Uso em outra aba
                        </Link>
                    </Button>
                </div>

                <Separator />

                <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                        <Checkbox id="readEntire" checked={readEntire} onCheckedChange={(checked) => setReadEntire(!!checked)} disabled={isSigning} />
                        <Label htmlFor="readEntire" className="font-normal text-sm leading-none cursor-pointer">
                            Declaro que li e compreendi integralmente os termos de uso do software apresentados na página de Termos de Uso.
                        </Label>
                    </div>
                    <div className="flex items-start space-x-3">
                        <Checkbox id="acceptTerms" checked={acceptTerms} onCheckedChange={(checked) => setAcceptTerms(!!checked)} disabled={isSigning} />
                        <Label htmlFor="acceptTerms" className="font-normal text-sm leading-none cursor-pointer">
                           Concordo com os Termos de Uso e a Política de Privacidade do Autozapplus.
                        </Label>
                    </div>
                </div>
            </CardContent>
            <CardFooter>
                 <Button onClick={handleSignContract} disabled={isButtonDisabled} className="w-full text-lg h-12">
                    {isSigning ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                        <FileCheck2 className="mr-2 h-5 w-5" />
                    )}
                    {isSigning ? 'Ativando...' : 'Aceitar e Ativar Teste Gratuito'}
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function SignContractPage() {
    return (
        <div className="container mx-auto flex min-h-screen items-center justify-center py-12 px-4">
            <Suspense fallback={
                <div className="flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Carregando...</p>
                </div>
            }>
                <SignContractContent />
            </Suspense>
        </div>
    );
}
