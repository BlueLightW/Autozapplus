
"use client";

import Image from 'next/image';
import Link from 'next/link';
import type { SignaturePlan } from '@/types';
import { PlanCard } from '@/components/plan-card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, UserCheck, Image as ImageIcon, Zap, ShieldCheck, Captions, Bot, Sparkles, Gift, Download, Loader2, Target, Repeat, HardDrive, Cpu, MemoryStick, Laptop, BrainCircuit, Ban, Check, UserRound, Code, ShieldQuestion, Info, PlayCircle, Youtube, Monitor, CheckSquare, X, Rocket, Volume2, Home, Headset, Mail, Pause } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getPlansAndPricing } from '@/app/actions';

const heroItems = [
    {
      icon: (
        <svg
          className="h-12 w-12 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="8 12.5 11 15.5 16 9.5" />
        </svg>
      ),
      inCircle: false,
      question: "O que o aplicativo é?",
      answer: "É um agente virtual de divulgação que reproduz o seu comportamento no WhatsApp. Ele automatiza o envio ou encaminhamento de textos, imagens, videos, documentos, áudios e figurinhas para grupos e contatos, agindo exatamente como se fosse você.",
      audioSrc: "/audios/landing-1.mp3"
    },
    {
      icon: (
        <svg
          className="h-12 w-12 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      ),
      inCircle: false,
      question: "O que o aplicativo não é?",
      answer: "Não é uma ferramenta de disparo em massa comum. O Autozapplus foi criado para respeitar a essência das conexões humanas. Ele utiliza uma tecnologia que reproduz gestos e ritmos naturais de uso, sendo uma solução viável a longo prazo para quem busca uma navegação segura e eficaz.",
      audioSrc: "/audios/landing-2.mp3"
    },
    {
      icon: <Monitor className="h-12 w-12 text-white" />,
      inCircle: false,
      question: "É para qual dispositivo?",
      answer: 'É um software profissional para computador (Windows 10 ou 11) que faz o trabalho pesado para você com envios sem limites. Para garantir a melhor performance como uma "máquina de resultados", a recomendação é com o uso de 8GB de RAM e resolução de tela a partir de 1280x720 pixels.',
      audioSrc: "/audios/landing-3.mp3"
    },
    {
      icon: <Rocket className="h-12 w-12 text-white" />,
      inCircle: false,
      question: "Por que o Autozapplus é superior?",
      answer: (
        <>
          Porque ele reproduz o comportamento humano ao ocupar o seu lugar no computador, seguindo seus passos com ritmo e cadência naturais. Além de automatizar tanto o WhatsApp Messenger quanto o Business, ele permite gerenciar até 5 contas simultâneas, criando listas de grupos personalizadas para que o algoritmo veja um humano interagindo, e não um robô.
          <span className="font-bold underline decoration-white/30">
            {" "}E, além disso, o aplicativo conta com máxima segurança contra bloqueio, que faz com que o mensageiro identifique que você é quem está enviando ou encaminhando as mensagens.
          </span>
        </>
      ),
      audioSrc: "/audios/landing-4.mp3"
    }
];

const featureInfoBlocks = [
   {
    imageSrc: "https://res.cloudinary.com/depg677hc/image/upload/v1759866893/Escudo_Cadeado_e_Seta_Direcionada_gr6ci9.png",
    imageAlt: "Ilustração de cadeado contra bloqueios",
    title: "Evita Bloqueios",
    description: "Reproduz o seu comportamento com envios ou encaminhamentos de mensagens para diversas contas.",
    icon: <ShieldCheck className="h-6 w-6 text-primary mr-2" />,
    "data-ai-hint": "security shield protection"
  },
  {
    imageSrc: "https://res.cloudinary.com/depg677hc/image/upload/v1759935181/Ilimitado_mfyhi6.png",
    imageAlt: "Ilustração de envio ilimitado de mensagens",
    title: "Envios Ilimitados",
    description: "Não limita as suas postagens, ou seja, você envia ou encaminha quantas mensagens quiser.",
    icon: <Repeat className="h-6 w-6 text-primary mr-2" />,
    "data-ai-hint": "unlimited sending cycle"
  },
   {
    imageSrc: "https://res.cloudinary.com/depg677hc/image/upload/v1759935450/Automatizacao_completa_hcjen3.png",
    imageAlt: "Ilustração de automação de mensagens",
    title: "Envios Segmentados",
    description: "Cria listas de grupos personalizadas para públicos específicos.",
    icon: <Bot className="h-6 w-6 text-primary mr-2" />,
    "data-ai-hint": "automation workflow bot"
  },
   {
    imageSrc: "https://res.cloudinary.com/depg677hc/image/upload/v1759936004/Multiplique_resultados_sskaz5.png",
    imageAlt: "Ilustração de alvo para alcance",
    title: "Multiplique Seus Resultados e Alcance",
    description: "Permite que você use até 5 contas de WhatsApp independentes e simultâneas, com postagens sequenciais.",
    icon: <Target className="h-6 w-6 text-primary mr-2" />,
    "data-ai-hint": "social network"
  }
];


export default function LandingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isTrialProcessing, setIsTrialProcessing] = useState(false);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
        if (audioRef.current) {
            audioRef.current.pause();
        }
    };
  }, []);

  const togglePlay = (index: number, src: string) => {
    if (playingIndex === index) {
        if (audioRef.current) {
            audioRef.current.pause();
        }
        setPlayingIndex(null);
    } else {
        if (audioRef.current) {
            audioRef.current.pause();
        }
        audioRef.current = new Audio(src);
        audioRef.current.play().catch(error => {
          console.error("Audio playback error:", error);
          toast({
            title: "Erro de Áudio",
            description: "Não foi possível reproduzir o arquivo de áudio.",
            variant: "destructive"
          });
          setPlayingIndex(null);
        });
        setPlayingIndex(index);
        audioRef.current.onended = () => {
            setPlayingIndex(null);
        };
    }
  };

  const handleFreeTrial = async () => {
    setIsTrialProcessing(true);
    if (isAuthLoading) {
      toast({ title: "Aguarde", description: "Verificando autenticação..." });
      setIsTrialProcessing(false);
      return;
    }
    if (!currentUser) {
      toast({ title: "Cadastro Necessário", description: "Crie uma conta para iniciar seu teste gratuito." });
      router.push('/login?defaultTab=register&trial=true');
      setIsTrialProcessing(false);
      return;
    }
    router.push('/sign-contract?trial=true');
    setIsTrialProcessing(false);
  };

  return (
    <>
      <div className="w-full bg-white flex items-center justify-center px-4 shadow-md py-6 sm:py-4 h-[165px]">
        <div className="container mx-auto flex items-center justify-center gap-2 sm:gap-4">
          <Image src="/LogotipoSVG.svg" alt="Autozapplus Logo" width={200} height={64} className="h-12 w-auto sm:h-20" unoptimized={true} />
          <h1 className="text-sm sm:text-lg md:text-xl font-semibold text-gray-800 flex flex-col leading-tight text-center sm:text-left">
            <span>Aplicativo de alta performance para</span>
            <span>divulgação em grupos de WhatsApp</span>
          </h1>
        </div>
      </div>
      
      {/* Primary Hero Section (Green) */}
      <section className="bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 py-16 space-y-12">
          {heroItems.slice(0, 3).map((item, index) => {
            return (
              <div 
                key={index} 
                className="max-w-3xl mx-auto text-left p-6 sm:p-0"
              >
                <div className="flex justify-center mb-4">
                    {item.icon}
                </div>
                <h2 className="relative text-xl sm:text-3xl font-bold mb-2 text-center px-8">
                  {item.question}
                  {playingIndex === index ? (
                    <Pause className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 cursor-pointer" onClick={() => togglePlay(index, item.audioSrc)} />
                  ) : (
                    <Volume2 className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 cursor-pointer" onClick={() => togglePlay(index, item.audioSrc)} />
                  )}
                </h2>
                <div className="text-justify text-sm sm:text-lg">
                  {item.answer}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Superior Section (Orange) */}
      <section className="bg-orange-500 text-white">
        <div className="container mx-auto px-4 py-16">
          {heroItems.slice(3, 4).map((item, i) => {
            const index = 3;
            return (
              <div 
                key={index} 
                className="max-w-3xl mx-auto text-left p-6 sm:p-0"
              >
                <div className="flex justify-center mb-4">
                    {item.icon}
                </div>
                <h2 className="relative text-xl sm:text-3xl font-bold mb-2 text-center px-8">
                  {item.question}
                  {playingIndex === index ? (
                    <Pause className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 cursor-pointer" onClick={() => togglePlay(index, item.audioSrc)} />
                  ) : (
                    <Volume2 className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 cursor-pointer" onClick={() => togglePlay(index, item.audioSrc)} />
                  )}
                </h2>
                <div className="text-justify text-sm sm:text-lg">
                  {item.answer}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center mb-8">
            <h2 className="text-3xl font-bold text-primary">
              Veja Como Funciona
            </h2>
        </div>

        <div className="hidden md:flex justify-center container mx-auto px-4">
          <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
            <CardContent className="p-0">
              <div className="aspect-video">
                <iframe
                  className="w-full h-full"
                  src="https://www.youtube.com/embed/lK01etJU8rE"
                  title="YouTube video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:hidden w-full aspect-video">
           <iframe
                className="w-full h-full"
                src="https://www.youtube.com/embed/lK01etJU8rE"
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
        
        <section className="mb-16">
            <Link href="/ajuda" passHref>
              <Card className="bg-secondary/30 border-2 border-primary/30 max-w-2xl mx-auto rounded-lg cursor-pointer transition-colors hover:bg-secondary/40">
                <CardHeader className="flex flex-col items-center text-center gap-2 pt-6">
                  <Youtube className="h-10 w-10 text-primary" />
                  <CardTitle className="text-foreground">Aprenda a Usar o Autozapplus</CardTitle>
                </CardHeader>
                <CardContent className="text-center pb-6">
                  <p className="text-muted-foreground">
                    Há uma seção dedicada em nossa página para explicar todas as funcionalidades do aplicativo. Para isso, selecione a seção <span className="font-bold text-primary">Ajuda</span> no menu.
                  </p>
                </CardContent>
              </Card>
            </Link>
        </section>

        <section className="mb-16">
          <Card className="bg-secondary/30 border-2 border-primary/30 max-w-2xl mx-auto rounded-lg">
            <CardHeader className="flex flex-col items-center text-center gap-2 pt-6">
              <Headset className="h-10 w-10 text-primary" />
              <CardTitle className="text-foreground">Suporte Técnico Dedicado</CardTitle>
            </CardHeader>
            <CardContent className="text-center pb-6">
              <p className="text-muted-foreground">
                Temos suporte técnico para atendimento pela nossa página e também de dentro do próprio aplicativo via WhatsApp.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="mb-16">
          <h2 className="text-3xl font-semibold text-center mb-10 text-foreground">Descubra os Poderes do Autozapplus</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {featureInfoBlocks.map((block, index) => (
              <Card key={index} className="bg-card border border-border rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden flex flex-col">
                <div className="relative w-full aspect-video">
                  <Image
                    src={block.imageSrc}
                    alt={block.imageAlt}
                    fill
                    className="object-cover"
                    data-ai-hint={block["data-ai-hint"]}
                    unoptimized={true}
                  />
                </div>
                <CardHeader className="p-6">
                  <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
                    {block.icon}
                    {block.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0 flex-grow">
                  <CardDescription className="text-base text-muted-foreground">{block.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
        
        <section id="cta" className="mb-16 scroll-m-20">
          <Card className="flex flex-col justify-between transition-shadow duration-300 hover:shadow-lg border-2 border-orange-500 rounded-lg overflow-hidden bg-card h-full w-full max-auto max-w-2xl mx-auto">
              <CardHeader className="bg-orange-500/10 p-6 text-center">
                  <Gift className="h-12 w-12 text-orange-500 mx-auto mb-4" />
                  <CardTitle className="text-3xl font-bold text-orange-500">Comece Agora com 7 Dias de Teste Grátis!</CardTitle>
                  <CardDescription className="text-muted-foreground mt-2 text-lg">
                      Experimente o Autozapplus sem compromisso.
                  </CardDescription>
              </CardHeader>
              <CardContent className="p-6 flex-grow">
                  <div className="mb-6 flex flex-wrap items-baseline justify-center gap-x-1">
                      <div className="flex items-baseline whitespace-nowrap">
                          <span className="text-4xl font-bold text-foreground">R$&nbsp;0</span>
                          <span className="text-xl font-bold text-foreground">,00</span>
                      </div>
                      <span className="text-sm text-muted-foreground">/ 7 dias</span>
                  </div>
                  <ul className="space-y-3 text-center">
                      <li className="flex items-center justify-center text-foreground">
                          <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                          <span>Acesso total por 7 dias</span>
                      </li>
                      <li className="flex items-center justify-center text-foreground">
                          <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                          <span>Envio de mensagens ilimitadas*</span>
                      </li>
                      <li className="flex items-center justify-center text-foreground">
                          <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                          <span>1 máquina e 1 conta WhatsApp</span>
                      </li>
                       <li className="flex items-center justify-center text-foreground">
                          <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                          <span>Sem necessidade de cartão de crédito</span>
                      </li>
                      <li className="flex items-center justify-center text-foreground">
                          <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                          <span>Funcionalidades Básicas</span>
                      </li>
                  </ul>
                  <p className="text-[11px] text-muted-foreground mt-6 text-center leading-tight">
                    * No plano de teste grátis você pode enviar mensagens sem limite. Porém, a cada 15 mensagens enviadas é necessário aguardar um breve intervalo antes de continuar.
                  </p>
              </CardContent>
              <CardFooter className="p-6 border-t border-border bg-secondary/30">
                  <Button
                      onClick={handleFreeTrial}
                      className="w-full h-14 text-xl bg-orange-500 text-white hover:bg-orange-600"
                      disabled={isTrialProcessing || isAuthLoading}
                  >
                      {isAuthLoading ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : isTrialProcessing ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                          <Gift className="mr-2 h-5 w-5" />
                      )}
                      {isAuthLoading ? 'Verificando...' : (isTrialProcessing ? 'Processando...' : 'Ativar Teste Grátis Agora!')}
                  </Button>
              </CardFooter>
          </Card>
           <div className="text-center mt-8">
              <Link href="/plans" className="text-primary hover:underline">
                  Ou veja todos os nossos planos
              </Link>
          </div>
        </section>
      </div>
      <section className="text-center py-16 bg-secondary/30">
        <div className="container mx-auto px-4">
            <h2 className="text-2xl font-semibold text-foreground mb-4">
                Quer saber mais?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
                Visite nossa página oficial para explorar todos os detalhes, funcionalidades e planos que o Autozapplus oferece para transformar sua comunicação.
            </p>
            <Button asChild size="lg">
                <Link href="/">
                    <Home className="mr-2 h-5 w-5" />
                    Ir para a Página Inicial
                </Link>
            </Button>
        </div>
      </section>
    </>
  );
}
