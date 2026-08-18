
'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, sendEmailVerification, type User as FirebaseUser, getAuth } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { MailWarning, Loader2, Send, CheckCircle, ShieldAlert } from 'lucide-react';

function VerifyEmailContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
    const [isResending, setIsResending] = useState(false);
    const [initialEmailSent, setInitialEmailSent] = useState(false);

    // This callback is stable and can be used in useEffect dependencies
    const redirectToFinalPage = useCallback(() => {
        const redirectPath = searchParams.get('redirect');
        if (redirectPath) {
            // Reconstruct any other params that might be needed for the redirect
            const newParams = new URLSearchParams(searchParams.toString());
            newParams.delete('redirect');
            const queryString = newParams.toString();
            router.push(queryString ? `${redirectPath}?${queryString}` : redirectPath);
        } else {
            router.push('/profile'); // Default redirect
        }
    }, [router, searchParams]);

    // Send email on initial load if user is not verified
    useEffect(() => {
        if (currentUser && !currentUser.emailVerified && !initialEmailSent) {
            handleResendVerificationEmail(true); // Call with isInitialSend = true
            setInitialEmailSent(true); // Mark that the initial email has been sent
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser, initialEmailSent]);


    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user);
                // Immediately check if already verified
                if (user.emailVerified) {
                    toast({ title: "Email já verificado!", description: "Redirecionando..." });
                    redirectToFinalPage();
                } else {
                    setLoading(false); // Not verified, show the page
                }
            } else {
                setError("Usuário não encontrado. Por favor, faça login novamente.");
                setLoading(false);
                toast({ title: "Sessão Expirada", description: "Faça login para continuar.", variant: "destructive" });
                router.push('/login');
            }
        });
        return () => unsubscribe();
    }, [router, toast, redirectToFinalPage]);


    useEffect(() => {
        if (!currentUser || currentUser.emailVerified) {
            return; // Don't run the interval if user is not loaded or already verified
        }

        // Poll every 3 seconds to check for verification status change
        const intervalId = setInterval(async () => {
            if (auth.currentUser) {
                await auth.currentUser.reload();
                if (auth.currentUser.emailVerified) {
                    clearInterval(intervalId);
                    toast({
                        title: "Email Verificado com Sucesso!",
                        description: "Redirecionando...",
                        className: "bg-green-100 dark:bg-green-900 border-green-500",
                        duration: 4000,
                    });
                    redirectToFinalPage();
                }
            }
        }, 3000);

        return () => clearInterval(intervalId);
    }, [currentUser, redirectToFinalPage, toast]);

    const handleResendVerificationEmail = async (isInitialSend = false) => {
        if (!currentUser) {
            if (!isInitialSend) { // Only toast on manual click if user is missing
              toast({ title: 'Erro', description: 'Usuário não encontrado. Faça login novamente.', variant: 'destructive'});
            }
            return;
        }
        setIsResending(true);
        try {
            await sendEmailVerification(currentUser);
            if (!isInitialSend) { // Only show toast on manual resend
                toast({
                    title: 'Email Enviado!',
                    description: 'Um novo email de verificação foi enviado. Verifique sua caixa de entrada e spam.',
                });
            }
        } catch (error: any) {
            let description = 'Ocorreu um erro ao reenviar o email.';
            if (error.code === 'auth/too-many-requests') {
                description = 'Muitas tentativas. Por favor, tente novamente mais tarde.';
            }
            if (!isInitialSend) { // Only show error toast on manual resend
                toast({ title: 'Erro ao Enviar Email', description, variant: 'destructive' });
            }
            console.error("Error sending verification email:", error);
        } finally {
            setIsResending(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Verificando seu status de autenticação...</p>
            </div>
        );
    }
    
    if (error) {
        return (
            <Card className="w-full max-w-lg bg-destructive/10 border-destructive">
                <CardHeader>
                    <CardTitle className="flex items-center text-destructive">
                        <ShieldAlert className="mr-2" />
                        Erro de Autenticação
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p>{error}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-lg text-center">
            <CardHeader className="items-center">
                <MailWarning className="h-16 w-16 text-primary mb-4" />
                <CardTitle className="text-2xl font-semibold text-foreground">Verifique seu E-mail</CardTitle>
                <CardDescription className="text-muted-foreground">
                    Para continuar, precisamos garantir que seu e-mail <strong>{currentUser?.email}</strong> é válido.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm mb-6">
                    Enviamos um link de verificação para sua caixa de entrada. Por favor, clique no link para verificar sua conta. Assim que verificar, você será redirecionado automaticamente. <strong>Não feche esta página até que o redirecionamento ocorra.</strong>
                </p>
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md text-xs text-yellow-700 dark:text-yellow-300">
                    <strong>Não recebeu o e-mail?</strong> Verifique sua pasta de spam ou lixo eletrônico.
                </div>
            </CardContent>
            <CardFooter className="flex-col gap-4">
                <Button onClick={() => handleResendVerificationEmail(false)} disabled={isResending} className="w-full">
                    {isResending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    {isResending ? 'Enviando...' : 'Reenviar E-mail de Verificação'}
                </Button>
                <Button variant="outline" onClick={() => router.push('/')} className="w-full">
                    Voltar para o Início
                </Button>
            </CardFooter>
        </Card>
    );
}


export default function VerifyEmailPage() {
    return (
        <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
            <Suspense fallback={
                <div className="flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Carregando...</p>
                </div>
            }>
                <VerifyEmailContent />
            </Suspense>
        </div>
    );
}
