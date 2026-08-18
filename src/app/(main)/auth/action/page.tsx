'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { applyActionCode, getAuth } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import Link from 'next/link';

function AuthActionHandler() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('Verificando seu código...');

    useEffect(() => {
        const mode = searchParams.get('mode');
        const oobCode = searchParams.get('oobCode');

        if (!mode || !oobCode) {
            setMessage('Parâmetros de verificação inválidos ou ausentes. Por favor, tente novamente a partir do e-mail.');
            setStatus('error');
            return;
        }

        const handleAction = async () => {
            const auth = getAuth();
            try {
                switch (mode) {
                    case 'verifyEmail':
                        await applyActionCode(auth, oobCode);
                        setMessage('Seu e-mail foi verificado com sucesso! Você pode fechar esta aba e retornar à página de login. Redirecionando automaticamente...');
                        setStatus('success');
                        toast({
                            title: 'E-mail Verificado!',
                            description: 'Você será redirecionado para a página de login em 3 segundos.',
                            variant: 'default',
                        });
                        setTimeout(() => router.push('/login'), 3000);
                        break;
                    // Add other modes like 'resetPassword' here if needed in the future
                    default:
                        throw new Error('Ação não suportada.');
                }
            } catch (error: any) {
                let errorMessage = 'Ocorreu um erro. O link pode ter expirado ou já ter sido usado.';
                if (error.code === 'auth/invalid-action-code') {
                    errorMessage = 'Link de verificação inválido. Pode ter expirado ou já ter sido usado. Por favor, solicite um novo.';
                }
                console.error(`Erro ao processar ação de autenticação (${mode}):`, error);
                setMessage(errorMessage);
                setStatus('error');
                toast({
                    title: 'Erro na Verificação',
                    description: errorMessage,
                    variant: 'destructive',
                });
            }
        };

        handleAction();
    }, [searchParams, router, toast]);

    const renderIcon = () => {
        switch (status) {
            case 'loading':
                return <Loader2 className="h-16 w-16 text-primary animate-spin" />;
            case 'success':
                return <CheckCircle className="h-16 w-16 text-green-500" />;
            case 'error':
                return <AlertTriangle className="h-16 w-16 text-destructive" />;
        }
    };
    
     const renderTitle = () => {
        switch (status) {
            case 'loading':
                return 'Processando...';
            case 'success':
                return 'Verificação Concluída!';
            case 'error':
                return 'Falha na Verificação';
        }
    };

    return (
        <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader className="items-center">
                    {renderIcon()}
                    <CardTitle className="text-2xl font-semibold text-foreground mt-4">{renderTitle()}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">{message}</p>
                </CardContent>
                {status !== 'success' && (
                    <CardFooter>
                        <Button asChild className="w-full">
                            <Link href="/login">Ir para Login</Link>
                        </Button>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}


export default function AuthActionPage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto flex min-h-screen items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        }>
            <AuthActionHandler />
        </Suspense>
    );
}
