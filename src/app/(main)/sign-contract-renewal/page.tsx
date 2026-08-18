
'use client';

import { Suspense, useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth, rtdb } from '@/lib/firebase';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { AlertCircle, FileCheck2, Loader2, ShieldCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

function SignContractRenewalContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
    const [userName, setUserName] = useState<string>('');
    const termsTextRef = useRef<HTMLDivElement>(null);

    const [readEntire, setReadEntire] = useState(false);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [isSigning, setIsSigning] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setCurrentUser(user);
                setUserName(user.displayName || user.email || 'Usuário');
                setLoading(false);
            } else {
                toast({ title: "Sessão Expirada", description: "Faça login para continuar.", variant: "destructive" });
                router.push('/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
            }
        });
        return () => unsubscribe();
    }, [router, toast]);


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

        toast({
            title: 'Termos Aceitos!',
            description: `Você será redirecionado para configurar sua renovação.`,
            variant: 'default',
        });
        
        // Redirect to prepayment page with all the renewal params
        const forwardParams = new URLSearchParams(searchParams.toString());
        forwardParams.set('id', searchParams.get('planId') || '');
        forwardParams.set('name', searchParams.get('planName') || '');
        forwardParams.set('price', searchParams.get('planPrice') || '');
        
        router.push(`/payment/prepayment?${forwardParams.toString()}`);
    };

    const isButtonDisabled = !readEntire || !acceptTerms || isSigning || loading;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Carregando informações...</p>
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
                     <Button variant="outline" onClick={() => router.push('/profile')}>Voltar ao Perfil</Button>
                </CardFooter>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-3xl">
            <CardHeader className="text-center">
                <ShieldCheck className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="text-3xl">Renovação de Contrato</CardTitle>
                <CardDescription>
                    Olá, <strong>{userName}</strong>. Para renovar sua assinatura, por favor, leia e aceite os termos de uso atualizados.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div ref={termsTextRef} className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground p-4 border rounded-md bg-muted/50 max-h-80 overflow-y-auto">
                    <h3 className="text-foreground font-semibold">Termos e Condições de Uso - Autozapplus</h3>
                    <p>Ao renovar sua assinatura do software Autozapplus ("o Software"), você ("o Usuário") reafirma sua concordância e aceitação integral dos seguintes termos e condições:</p>
                    
                    <h4 className="text-foreground font-semibold">1. Natureza da Ferramenta e Riscos Associados</h4>
                    <p>O Usuário declara estar ciente de que o Autozapplus é uma ferramenta de <strong>automatização</strong> que interage com a plataforma WhatsApp. O uso de ferramentas de automação pode ser interpretado como uma violação dos Termos de Serviço do WhatsApp.</p>
                    <p><strong>O principal risco associado ao uso do Software é o BLOQUEIO, TEMPORÁRIO OU PERMANENTE, do(s) número(s) de WhatsApp</strong> utilizado(s) pelo Usuário. Este risco é inerente à natureza do serviço e foge ao controle dos desenvolvedores do Autozapplus.</p>

                    <h4 className="text-foreground font-semibold">2. Isenção de Responsabilidade</h4>
                    <p>O Usuário assume <strong>total e exclusiva responsabilidade</strong> por todos os riscos decorrentes do uso do Software, incluindo, mas não se limitando a: bloqueio ou banimento de contas, perda de dados e quaisquer outras sanções impostas pelo WhatsApp.</p>
                    <p>O Autozapplus, seus desenvolvedores e afiliados não se responsabilizam, sob nenhuma circunstância, por quaisquer danos diretos ou indiretos resultantes do uso do Software.</p>
                    
                    <h4 className="text-foreground font-semibold">3. Confirmação de Leitura e Aceite</h4>
                    <p>Ao marcar as caixas de consentimento e clicar em "Aceitar e Continuar", o Usuário confirma que releu, compreendeu e concorda com todos os pontos deste termo, aceitando novamente todos os riscos e isentando o Autozapplus de qualquer responsabilidade.</p>
                </div>

                <Separator />

                <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                        <Checkbox id="readEntire" checked={readEntire} onCheckedChange={(checked) => setReadEntire(!!checked)} disabled={isSigning} />
                        <Label htmlFor="readEntire" className="font-medium text-sm leading-none cursor-pointer">
                            Declaro que li e compreendi integralmente os termos e os riscos apresentados acima.
                        </Label>
                    </div>
                    <div className="flex items-start space-x-3">
                        <Checkbox id="acceptTerms" checked={acceptTerms} onCheckedChange={(checked) => setAcceptTerms(!!checked)} disabled={isSigning} />
                        <Label htmlFor="acceptTerms" className="font-medium text-sm leading-none cursor-pointer">
                           Concordo com os <a href="/termos-de-uso" target="_blank" className="text-primary underline hover:text-primary/80">Termos de Uso</a> e a Política de Privacidade do Autozapplus.
                        </Label>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="flex-col gap-4">
                 <Button onClick={handleSignContract} disabled={isButtonDisabled} className="w-full text-lg h-12">
                    {isSigning ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                        <FileCheck2 className="mr-2 h-5 w-5" />
                    )}
                    {isSigning ? 'Processando...' : 'Aceitar e Continuar para Renovação'}
                </Button>
                <Button variant="outline" onClick={() => router.push('/profile')} className="w-full">
                    Cancelar e Voltar ao Perfil
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function SignContractRenewalPage() {
    return (
        <div className="container mx-auto flex min-h-screen items-center justify-center py-12 px-4">
            <Suspense fallback={
                <div className="flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Carregando...</p>
                </div>
            }>
                <SignContractRenewalContent />
            </Suspense>
        </div>
    );
}
