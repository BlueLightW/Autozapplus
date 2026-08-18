
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '@/hooks/useAdmin';
import { Loader2, UserPlus, PlusCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createTestUser } from './actions';

export default function AdminDashboardPage() {
    const { isAdmin, isLoading: isAdminLoading, idToken } = useAdmin();
    const router = useRouter();
    const { toast } = useToast();

    const [newUserName, setNewUserName] = useState('');
    const [newUserEmail, setNewUserEmail] = useState('');
    const [testDurationDays, setTestDurationDays] = useState(7);
    const [numMachines, setNumMachines] = useState(1);
    const [numAccounts, setNumAccounts] = useState(1);
    const [isCreatingUser, setIsCreatingUser] = useState(false);

    useEffect(() => {
        if (!isAdminLoading && !isAdmin) {
            toast({
                title: 'Acesso Negado',
                description: 'Você não tem permissão para acessar esta página.',
                variant: 'destructive'
            });
            router.push('/');
        }
    }, [isAdmin, isAdminLoading, router, toast]);

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!idToken) {
            toast({ title: 'Erro de Autenticação', description: 'Token inválido. Faça login novamente.', variant: 'destructive' });
            return;
        }
        
        const duration = parseInt(testDurationDays.toString());
        const machines = parseInt(numMachines.toString());
        const accounts = parseInt(numAccounts.toString());

        if (!newUserName || !newUserEmail || duration <= 0 || isNaN(duration) || machines <= 0 || isNaN(machines) || accounts <= 0 || isNaN(accounts)) {
            toast({ 
                title: 'Campos Inválidos', 
                description: 'Por favor, preencha todos os campos e defina valores positivos (> 0) para Duração, Máquinas e Contas.', 
                variant: 'default' 
            });
            return;
        }
        
        setIsCreatingUser(true);
        try {
            const result = await createTestUser(idToken, { 
                name: newUserName, 
                email: newUserEmail,
                durationDays: duration, 
                numMachines: machines,
                numAccounts: accounts
            });

            if (!result.success) throw new Error(result.error);

            toast({ 
                title: 'Usuário de Teste Criado', 
                description: `Usuário ${newUserName} criado com ${machines} máquina(s) e ${accounts} conta(s) para ${duration} dia(s).` 
            });
            
            setNewUserName('');
            setNewUserEmail('');
            setTestDurationDays(7); 
            setNumMachines(1);
            setNumAccounts(1);
            
        } catch (err: any) {
            toast({ title: 'Erro ao Criar Usuário', description: err.message, variant: 'destructive' });
        } finally {
            setIsCreatingUser(false);
        }
    };

    if (isAdminLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="ml-4 text-lg">Verificando permissões de administrador...</p>
            </div>
        );
    }

    if (!isAdmin) {
        return null; 
    }
    
    return (
        <div className="container mx-auto px-4 py-12 min-h-screen">
            
            <Card className="rounded-xl border shadow-xl max-w-4xl mx-auto">
                <CardHeader className="bg-primary/5 border-b rounded-t-xl">
                    <CardTitle className="text-3xl font-bold text-primary flex items-center">
                        <UserPlus className="mr-3 h-7 w-7" />
                        Gerenciamento de Usuários de Teste
                    </CardTitle>
                    <CardDescription className="text-base">
                        Crie um novo usuário com um plano de teste de validade e recursos customizados.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    <form onSubmit={handleCreateUser} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="new-user-name">Nome do Usuário</Label>
                                <Input
                                    id="new-user-name"
                                    value={newUserName}
                                    onChange={(e) => setNewUserName(e.target.value)}
                                    placeholder="Nome Completo"
                                    disabled={isCreatingUser}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="new-user-email">Email (Login)</Label>
                                <Input
                                    id="new-user-email"
                                    type="email"
                                    value={newUserEmail}
                                    onChange={(e) => setNewUserEmail(e.target.value)}
                                    placeholder="email@teste.com"
                                    disabled={isCreatingUser}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                             <div className="space-y-2">
                                <Label htmlFor="test-duration">Duração do Teste (Dias)</Label>
                                <Input
                                    id="test-duration"
                                    type="number"
                                    min="1"
                                    value={testDurationDays}
                                    onChange={(e) => setTestDurationDays(parseInt(e.target.value) || 0)}
                                    placeholder="7"
                                    disabled={isCreatingUser}
                                />
                                <p className="text-xs text-muted-foreground pt-1">Mínimo 1 dia.</p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="num-accounts">Número de Contas</Label>
                                <Input
                                    id="num-accounts"
                                    type="number"
                                    min="1"
                                    value={numAccounts}
                                    onChange={(e) => setNumAccounts(parseInt(e.target.value) || 0)}
                                    placeholder="1"
                                    disabled={isCreatingUser}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="num-machines">Número de Máquinas</Label>
                                <Input
                                    id="num-machines"
                                    type="number"
                                    min="1"
                                    value={numMachines}
                                    onChange={(e) => setNumMachines(parseInt(e.target.value) || 0)}
                                    placeholder="1"
                                    disabled={isCreatingUser}
                                />
                            </div>
                        </div>
                       
                        <Button type="submit" disabled={isCreatingUser} className="w-full h-12 text-lg mt-6">
                            {isCreatingUser ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <PlusCircle className="mr-2 h-5 w-5" />}
                            {isCreatingUser ? 'Criando Usuário de Teste...' : 'Criar Usuário de Teste'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
