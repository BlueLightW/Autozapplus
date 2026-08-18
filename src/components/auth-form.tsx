'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  AuthErrorCodes,
  fetchSignInMethodsForEmail,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Loader2 } from 'lucide-react';
import { registerUserAndCreateContract } from '@/app/(main)/login/actions';

declare const grecaptcha: any;

// --- Zod Schemas ---
const loginSchema = z.object({
  email: z.string().email({ message: 'Endereço de e-mail inválido.' }),
  password: z.string().min(1, { message: 'Senha é obrigatória.' }),
});

const registerSchema = z.object({
  name: z.string().min(1, { message: 'Nome é obrigatório.' }),
  email: z.string().email({ message: 'Endereço de e-mail inválido.' }),
  password: z.string()
    .min(8, { message: 'A senha deve ter pelo menos 8 caracteres.' })
    .regex(/[a-z]/, { message: 'A senha deve conter pelo menos uma letra minúscula.' })
    .regex(/[A-Z]/, { message: 'A senha deve conter pelo menos uma letra maiúscula.' })
    .regex(/[0-9]/, { message: 'A senha deve conter pelo menos um número.' }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ['confirmPassword'],
});

const resetPasswordSchema = z.object({
  email: z.string().email({ message: 'Endereço de e-mail inválido.' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;
type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;


export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get('defaultTab') === 'register' ? 'register' : 'login';
  const initialTrialFlag = searchParams.get('trial') === 'true';
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset'>(defaultTab);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [shouldCreateTrial, setShouldCreateTrial] = useState(initialTrialFlag);

  useEffect(() => {
    const newDefaultTab = searchParams.get('defaultTab');
    if (newDefaultTab === 'register' || newDefaultTab === 'login') {
      setActiveTab(newDefaultTab);
    }
     setShouldCreateTrial(searchParams.get('trial') === 'true');
  }, [searchParams]);

  const pageTitles = {
    login: 'Bem-vindo de Volta!',
    register: 'Criar Conta',
    reset: 'Redefinir Senha',
  };
  const pageDescriptions = {
    login: 'Faça login para continuar no Autozapplus.',
    register: 'Insira seus dados para começar.',
    reset: 'Insira seu e-mail para receber um link de redefinição de senha.',
  };

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const resetPasswordForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const handleAuthError = (error: any, action: 'login' | 'register') => {
    console.error(`Erro de ${action}:`, error);
    let title = `Erro de ${action === 'login' ? 'Login' : 'Registro'}`;
    let description = 'Ocorreu um erro inesperado. Tente novamente.';
    const errorCode = error?.code;

    switch (errorCode) {
      case AuthErrorCodes.INVALID_EMAIL:
      case AuthErrorCodes.USER_DELETED:
        description = 'Email ou senha inválidos.';
        break;
      case AuthErrorCodes.INVALID_PASSWORD: 
        description = 'Email ou senha inválidos.';
        break;
      case AuthErrorCodes.EMAIL_EXISTS:
        description = 'Este email já está em uso. Tente fazer login.';
        break;
      case AuthErrorCodes.WEAK_PASSWORD:
        description = 'A senha é muito fraca. Use pelo menos 8 caracteres.';
        break;
      case AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER:
        description = 'Muitas tentativas de login falhadas. Tente novamente mais tarde.';
        break;
      case 'auth/invalid-credential':
         description = 'Email ou senha inválidos.';
         break;
      default:
        console.warn("Unknown Firebase Auth Error Code:", errorCode);
        description = 'Ocorreu um erro inesperado. Verifique suas credenciais e tente novamente.';
        break;
    }

    toast({
      title: title,
      description: description,
      variant: 'destructive',
    });
  };

  const onLoginSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    if (typeof grecaptcha === 'undefined') {
      toast({
        title: 'Erro de reCAPTCHA',
        description: 'O reCAPTCHA não foi carregado. Por favor, tente recarregar a página.',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    grecaptcha.enterprise.ready(async () => {
      try {
        const token = await grecaptcha.enterprise.execute('6LdzxMIsAAAAACgdOUs-z0juyYeEUB0J1A3XxTRE', { action: 'LOGIN' });
        // In production, this token should be verified on the backend.

        if (!auth) {
          console.error("Firebase Auth instance is not available.");
          toast({
            title: 'Erro de Configuração',
            description: 'Não foi possível conectar ao serviço de autenticação. Tente recarregar a página.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }

        await signInWithEmailAndPassword(auth, data.email, data.password);
        toast({
          title: 'Login Bem-sucedido!',
          description: 'Redirecionando...',
        });
        const redirectUrl = searchParams.get('redirect');
        router.push(redirectUrl || '/profile');
      } catch (error: any) {
        handleAuthError(error, 'login');
      } finally {
        setIsLoading(false);
      }
    });
  };

  const onRegisterSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    if (typeof grecaptcha === 'undefined') {
      toast({
        title: 'Erro de reCAPTCHA',
        description: 'O reCAPTCHA não foi carregado. Por favor, tente recarregar a página.',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    grecaptcha.enterprise.ready(async () => {
      try {
        const token = await grecaptcha.enterprise.execute('6LdzxMIsAAAAACgdOUs-z0juyYeEUB0J1A3XxTRE', { action: 'REGISTER' });

        if (!auth) {
          console.error("Firebase Auth instance is not available.");
          toast({ title: 'Erro de Configuração', description: 'Serviço de autenticação indisponível.', variant: 'destructive' });
          setIsLoading(false);
          return;
        }

        const methods = await fetchSignInMethodsForEmail(auth, data.email);
        if (methods.length > 0) {
          handleAuthError({ code: AuthErrorCodes.EMAIL_EXISTS }, 'register');
          setIsLoading(false); // Manually set loading to false here as we are returning early.
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const user = userCredential.user;
        await updateProfile(user, { displayName: data.name });

        const registrationResult = await registerUserAndCreateContract(
          user.uid,
          data.name,
          data.email,
          shouldCreateTrial,
          shouldCreateTrial ? 'Trial' : 'Paid',
          token
        );

        if (!registrationResult.success) {
          throw new Error(registrationResult.error || "Não foi possível registrar os dados do usuário no banco de dados.");
        }

        await sendEmailVerification(user);

        toast({
          title: "Conta Criada com Sucesso!",
          description: "Enviamos um e-mail de verificação. Por favor, verifique sua caixa de entrada.",
        });

        const verificationParams = new URLSearchParams();
        // Redirect to profile page instead of plans page after email verification
        const redirectPathAfterVerification = shouldCreateTrial ? '/download' : '/profile';
        verificationParams.append('redirect', redirectPathAfterVerification);

        router.push(`/verify-email?${verificationParams.toString()}`);
      } catch (error: any) {
        handleAuthError(error, 'register');
      } finally {
        setIsLoading(false);
      }
    });
  };

  const onResetPasswordSubmit = async (data: ResetPasswordFormValues) => {
    setIsLoading(true);
    if (typeof grecaptcha === 'undefined') {
      toast({
        title: 'Erro de reCAPTCHA',
        description: 'O reCAPTCHA não foi carregado. Por favor, tente recarregar a página.',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    grecaptcha.enterprise.ready(async () => {
      try {
        const token = await grecaptcha.enterprise.execute('6LdzxMIsAAAAACgdOUs-z0juyYeEUB0J1A3XxTRE', { action: 'RESET_PASSWORD' });
        // In production, this token should be verified on the backend.
        
        if (!auth) {
          console.error("Firebase Auth instance is not available.");
          toast({
            title: 'Erro de Configuração',
            description: 'Serviço de autenticação indisponível.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }
        await sendPasswordResetEmail(auth, data.email);
        toast({
          title: 'Verifique seu E-mail',
          description: 'Se uma conta com este e-mail existir, um link para redefinição de senha foi enviado. Verifique sua caixa de spam.',
        });
        setActiveTab('login');
        resetPasswordForm.reset();
      } catch (error: any) {
        console.error('Erro ao enviar link de redefinição:', error);
        let description = 'Ocorreu um erro ao tentar enviar o link. Tente novamente.';
        if (error.code === 'auth/invalid-email') {
          description = 'O formato do e-mail é inválido.';
        } else if (error.code === 'auth/too-many-requests') {
          description = 'Muitas tentativas. Tente novamente mais tarde.';
        }
        toast({
          title: 'Erro ao Enviar Link',
          description: description,
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    });
  };


  return (
    <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'login' | 'register' | 'reset')} className="w-full max-w-md">
        
       <Card className="bg-card border border-border rounded-lg shadow-lg overflow-hidden">
           <CardHeader className="text-center">
             <CardTitle className="text-2xl font-semibold text-foreground">
                 {pageTitles[activeTab]}
             </CardTitle>
             <CardDescription className="text-muted-foreground">
                 {pageDescriptions[activeTab]}
             </CardDescription>
           </CardHeader>
            {activeTab !== 'reset' && (
                <TabsList className="grid w-full grid-cols-2 mb-4 bg-muted">
                    <TabsTrigger value="login" disabled={isLoading} className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">Login</TabsTrigger>
                    <TabsTrigger value="register" disabled={isLoading} className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">Registrar</TabsTrigger>
                </TabsList>
            )}
         <TabsContent value="login">
            <Form {...loginForm}>
              <form onSubmit={loginForm.handleSubmit(onLoginSubmit)}>
                  <CardContent className="space-y-4 p-6">
                     <FormField
                       control={loginForm.control}
                       name="email"
                       render={({ field }) => (
                         <FormItem>
                           <FormLabel>Email</FormLabel>
                           <FormControl>
                             <Input placeholder="voce@exemplo.com" {...field} disabled={isLoading} />
                           </FormControl>
                           <FormMessage />
                         </FormItem>
                       )}
                     />
                     <FormField
                       control={loginForm.control}
                       name="password"
                       render={({ field }) => (
                         <FormItem>
                           <FormLabel>Senha</FormLabel>
                           <FormControl>
                             <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} />
                           </FormControl>
                           <FormMessage />
                         </FormItem>
                       )}
                     />
                     <div className="text-sm text-right">
                        <Button
                            variant="link"
                            type="button"
                            onClick={() => setActiveTab('reset')}
                            className="px-0 font-normal h-auto text-primary hover:underline"
                            disabled={isLoading}
                        >
                            Esqueceu a senha?
                        </Button>
                    </div>
                  </CardContent>
                 <CardFooter className="p-6 pt-0">
                   <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={isLoading}>
                     {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                     {isLoading ? 'Entrando...' : 'Login'}
                   </Button>
                 </CardFooter>
               </form>
             </Form>
         </TabsContent>
         <TabsContent value="register">
           <Form {...registerForm}>
               <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)}>
                 <CardContent className="space-y-4 p-6">
                     <FormField
                        control={registerForm.control}
                        name="name"
                        render={({ field }) => (
                        <FormItem>
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl>
                        <Input placeholder="Seu nome completo" {...field} disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                       )}
                     />
                    <FormField
                       control={registerForm.control}
                       name="email"
                       render={({ field }) => (
                         <FormItem>
                           <FormLabel>Email</FormLabel>
                           <FormControl>
                             <Input placeholder="voce@exemplo.com" {...field} disabled={isLoading} />
                           </FormControl>
                           <FormMessage />
                         </FormItem>
                       )}
                     />
                     <FormField
                       control={registerForm.control}
                       name="password"
                       render={({ field }) => (
                         <FormItem>
                           <FormLabel>Senha</FormLabel>
                           <FormControl>
                             <Input type="password" placeholder="••••••••" {...field} disabled={isLoading}/>
                           </FormControl>
                           <FormDescription>Pelo menos 8 caracteres com letras maiúsculas, minúsculas e números.</FormDescription>
                           <FormMessage />
                         </FormItem>
                       )}
                     />
                     <FormField
                       control={registerForm.control}
                       name="confirmPassword"
                       render={({ field }) => (
                         <FormItem>
                           <FormLabel>Confirmar Senha</FormLabel>
                           <FormControl>
                             <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} />
                           </FormControl>
                           <FormMessage />
                         </FormItem>
                       )}
                     />
                 </CardContent>
                 <CardFooter className="p-6 pt-0 flex-col gap-2">
                    <Button 
                        type="submit" 
                        className="w-full bg-orange-500 text-white hover:bg-orange-600" 
                        disabled={isLoading}
                        onClick={() => setShouldCreateTrial(true)}
                    >
                      {isLoading && shouldCreateTrial ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                      {isLoading && shouldCreateTrial ? 'Registrando...' : 'Quero Fazer um Teste Grátis'}
                   </Button>
                   <Button 
                        type="submit" 
                        className="w-full bg-primary text-primary-foreground hover:bg-primary/90" 
                        disabled={isLoading}
                        onClick={() => setShouldCreateTrial(false)}
                    >
                      {isLoading && !shouldCreateTrial ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      {isLoading && !shouldCreateTrial ? 'Registrando...' : 'Quero Comprar um Plano'}
                   </Button>
                 </CardFooter>
               </form>
           </Form>
         </TabsContent>
         <TabsContent value="reset">
            <Form {...resetPasswordForm}>
              <form onSubmit={resetPasswordForm.handleSubmit(onResetPasswordSubmit)}>
                <CardContent className="space-y-4 p-6">
                 <FormField
                    control={resetPasswordForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="voce@exemplo.com" {...field} disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex flex-col gap-3 p-6 pt-0">
                  <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {isLoading ? 'Enviando...' : 'Enviar Link de Redefinição'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                        setActiveTab('login');
                        resetPasswordForm.reset();
                    }}
                    disabled={isLoading}
                  >
                    Voltar para Login
                  </Button>
                </CardFooter>
              </form>
            </Form>
         </TabsContent>
       </Card>
    </Tabs>
  );
}
