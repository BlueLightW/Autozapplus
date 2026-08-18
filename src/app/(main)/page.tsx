"use client"; 

import Image from 'next/image';
import Link from 'next/link';
import type { SignaturePlan } from '@/types';
import { PlanCard } from '@/components/plan-card';
import { Target, Repeat, Bot, ShieldCheck, HelpCircle, Info, Youtube, Laptop, HardDrive, Cpu, MemoryStick, Monitor, Loader2, Share2, Gift, Check } from 'lucide-react'; 
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import Autoplay from "embla-carousel-autoplay"; 
import React, { useState, useEffect, useRef } from 'react'; 
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from '@/components/ui/button';
import { getPlansAndPricing } from '@/app/actions';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, rtdb } from '@/lib/firebase';
import { ref, get } from 'firebase/database';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';


const carouselImages = [
  { src: "https://res.cloudinary.com/depg677hc/image/upload/v1778956104/ImagemInicial2_fbsjg6.png", alt: "Autozapplus Inicial", "data-ai-hint": "initial screen" },
  { src: "https://res.cloudinary.com/depg677hc/image/upload/v1769956808/Background1_fcks5h.webp", alt: "Abertura do Aplicativo", "data-ai-hint": "Application opening screen" }, 
  { src: "https://res.cloudinary.com/depg677hc/image/upload/v1769956807/Background2_mahdnp.webp", alt: "Encaminhamento de Mensagens", "data-ai-hint": "message forwarding" }, 
  { src: "https://res.cloudinary.com/depg677hc/image/upload/v1769956807/Background3_forbpg.webp", alt: "Envio de Mensagens", "data-ai-hint": "Integrated AI" }, 
];

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
        <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
        <g id="SVGRepo_iconCarrier">
            <path fillRule="evenodd" clipRule="evenodd" d="M3.50002 12C3.50002 7.30558 7.3056 3.5 12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5C10.3278 20.5 8.77127 20.0182 7.45798 19.1861C7.21357 19.0313 6.91408 18.9899 6.63684 19.0726L3.75769 19.9319L4.84173 17.3953C4.96986 17.0955 4.94379 16.7521 4.77187 16.4751C3.9657 15.176 3.50002 13.6439 3.50002 12ZM12 1.5C6.20103 1.5 1.50002 6.20101 1.50002 12C1.50002 13.8381 1.97316 15.5683 2.80465 17.0727L1.08047 21.107C0.928048 21.4637 0.99561 21.8763 1.25382 22.1657C1.51203 22.4552 1.91432 22.5692 2.28599 22.4582L6.78541 21.1155C8.32245 21.9965 10.1037 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM14.2925 14.1824L12.9783 15.1081C12.3628 14.7575 11.6823 14.2681 10.9997 13.5855C10.2901 12.8759 9.76402 12.1433 9.37612 11.4713L10.2113 10.7624C10.5697 10.4582 10.6678 9.94533 10.447 9.53028L9.38284 7.53028C9.23954 7.26097 8.98116 7.0718 8.68115 7.01654C8.38113 6.96129 8.07231 7.046 7.84247 7.24659L7.52696 7.52195C6.76823 8.18414 6.3195 9.27236 6.69141 10.3741C7.07698 11.5163 7.89983 13.314 9.58552 14.9997C11.3991 16.8133 13.2413 17.5275 14.3186 17.8049C15.1866 18.0283 16.008 17.7288 16.5868 17.2572L17.1783 16.7752C17.4313 16.5691 17.5678 16.2524 17.544 15.9269C17.5201 15.6014 17.3389 15.308 17.0585 15.1409L15.3802 14.1409C15.0412 13.939 14.6152 13.9552 14.2925 14.1824Z"></path>
        </g>
    </svg>
);

const informativeCards = [
  {
    icon: <ShieldCheck className="h-10 w-10 text-primary mb-4" />,
    title: "Interação Mais Natural", 
    description: "Não é ferramenta de disparo em massa comum; é uma tecnologia que reproduz gestos e ritmos naturais de uso.", 
  },
  {
    icon: <Repeat className="h-10 w-10 text-primary mb-4" />, 
    title: "Envio de Multimídia", 
    description: "Envia ou encaminha textos personalizados, imagens, vídeos, documentos, áudios, figurinhas.", 
  },
  {
    icon: <WhatsAppIcon className="h-10 w-10 text-primary mb-4" />, 
    title: "WhatsApp", 
    description: "Automatiza tanto o WhatsApp Messenger como o WhatsApp Business com segurança máxima contra bloqueios.", 
  },
  {
    icon: <ShieldCheck className="h-10 w-10 text-primary mb-4" />,
    title: 'Grupos e Contatos',
    description: "Envia ou encaminha para grupos e contatos, sendo um aplicativo desenvolvido preferencialmente para envios e encaminhamentos para grupos.",
  },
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

const faqItems = [
  {
    question: '● Qual a Diferença entre Automação e Automatização?',
    answer:
      'A automação é quando um systema atua de forma autônoma dentro de uma plataforma, utilizando APIs, bots ou injeções de código — o que geralmente é detectado e viola as regras do WhatsApp, levando a bloqueios e suspensões de contas.\n\n' +
      'Já a automatização, como faz o Autozapplus, é um processo que reproduz o comportamento humano, passo a passo, como se o próprio usuário estivesse enviando a mensagem manualmente. O aplicativo digita o texto, seleciona a mídia, envia a mensagem e passa para a próxima conta de forma natural, sequencial e cadenciada, respeitando intervalos seguros entre cada ação.',
  },
  {
    question: '● Como o Autozapplus funciona automatizando suas mensagens?',
    answer:
      'O Autozapplus não utiliza APIs externas — ele reproduz o comportamento humano durante o envio e encaminhamento de mensagens. Em vez de se conectar diretamente ao WhatsApp por códigos ou integrações arriscadas, o aplicativo repete os mesmos passos que um usuário faria manualmente: seleciona o texto preparado, escolhe a mídia (imagem, vídeo, documento, figurinha ou áudio) definida pelo usuário, abre o campo de envio e dispara a mensagem.',
  },
  {
    question: '● Com quantas contas o Autozapplus opera?',
    answer: 'Utilização de até 5 contas de WhatsApp para envios e encaminhamentos de forma sequencial e inteligente: enquanto uma realiza o envio, as demais aguardam. Isso mantém o mesmo ritmo total de postagem, mas aumenta o intervalo entre as ações de cada conta, tornando o processo mais natural e muito mais seguro.',
  },
  {
    question: '● Como posso aprender a usar o Autozapplus?',
    answer:
      'O Autozapplus foi desenvolvido para ser fácil, intuitivo e acessível, mesmo para quem nunca utilizou um sistema de automatização de mensagens. Assim, na página web do aplicativo, você encontra tutoriais explicativos em vídeo, disponíveis na seção “Ajuda” do menu principal. Esses mesmos tutoriais também podem ser acessados diretamente dentro do aplicativo, pelo botão “Ajuda” localizado na lateral esquerda da interface.',
  },
  {
    question: '● Por que o Autozapplus é mais seguro que outros sistemas de automação?',
    answer:
      'Porque ele não utiliza APIs externas ou injeções de código no whatsapp.\n\n' +
      'Além disso, cada conta de WhatsApp é gerenciada de forma independente, evitando sobrecarga ou repetição excessiva de ações, fatores que normalmente acionam alertas de segurança no WhatsApp.',
  },
  {
    question: '● Quais são as principais funcionalidades do Autozapplus?',
    answer:
      'Utilização de até 5 contas de WhatsApp para envios e encaminhamentos de forma sequencial e inteligente: enquanto uma realiza o envio, as demais aguardam. Isso mantém o mesmo ritmo total de postagem, mas aumenta o intervalo entre as ações de cada conta, tornando o processo mais natural e muito mais seguro.\n\n' +
      'Além disso, the Autozapplus permite: Extração automática de contatos e grupos para criação de listas personalizadas; envio segmentado para grupos ou contatos, por nome ou número (com alerta sobre o uso responsável de listas por número, o que se configura spam); importação de listas externas para campanhas de envio; relatórios automáticos ao final de cada operation, facilitando o controle de resultados.',
  },
  {
    question: '● Como faço para instalar e ativar o Autozapplus?',
    answer:
      'Depois de adquirir o plano e fazer o download do instalador, basta executá-lo. Durante a instalação: Siga a orientação na tela principal do instalador, clicando inicialmente em configurações. Então, faça login com o mesmo e-mail e senha utilizados no cadastro da plataforma web. Com a instalação concluída, o aplicativo estará disponível com ícone na Área de Trabalho do Windows e também no Menu Iniciar.',
  },
  {
    question: '● Como faço para Começar a usar o Autozapplus?',
    answer:
      'Após a instalação, você acessa o aplicativo por meio dos ícones de atalho presentes na Área de Trabalho e no Menu Iniciar do Windows. Então, faça login com seu email e senha e, quando a tela principal for carregada, acesse o botão “Ajuda” localizado na lateral esquerda;\n\n' +
      'Em <a href="/ajuda" class="text-primary underline">Ajuda</a>, você encontrará vídeos tutoriais detalhados mostrando como utilizar cada função do Autozapplus. Se ainda tiver alguma dúvida, entre em contato com the equipe de suporte oficial pelo número de WhatsApp disponível na página web — nossa equipe terá prazer em ajudá-lo(a).',
  },
  {
    question: '● Quais são os planos e como funcionam as licenças do Autozapplus?',
    answer:
      'Os planos disponíveis são: Mensal, Trimestral, Semestral e Anual. Todos os planos oferecem as mesmas funcionalidades, mudando apenas o período de validade da licença. Você escolhe o que melhor se encaixa no seu ritmo e estratégia de trabalho.\n\n' +
      'As licenças são ilimitadas, o que significa que você pode adquirir quantas quiser. Por exemplo: é possível ativar uma licença para uma máquina e, conforme sua necessidade, adquirir licenças adicionais para quantos computadores desejar — sem restrição de quantidade.\n\n' +
      'Cada instalação do Autozapplus permite conectar de 1 até 5 contas de WhatsApp Web. Essa configuração foi pensada para garantir maior segurança e eficiência, distribuindo o envio ou encaminhamento de mensagens entre as contas reduzindo a sobrecarga entre elas.\n\n' +
      'Antes de adquirir qualquer plano, você pode testar o Autozapplus por 7 dias gratuitamente. Basta fazer seu cadastro com login e senha na página oficial, escolher a opção de teste, e fazer o download do instalador.',
  },
  {
    question: '● Como o Autozapplus pode evitar bloqueios no WhatsApp?',
    answer:
      'O aplicativo foi projeto para respeitar as regras do algorítmo. Primeiramente, ele não utiliza APIs externas, não injeta códigos ou realiza métodos artificiais de envio. O que o torna único é o seu mecanismo de reprodução do comportamento, realizando as ações do usuário: abrir o campo de mensagem, digitar, anexar mídias, aguardar o carregamento e enviar.\n\n' +
      'Além disso, o aplicativo opera em modo sequencial entre até 5 contas de WhatsApp Web, alternando os envios de modo a distribuir a carga de mensagens, e reproduz pausas naturais de uso, reduzindo a sobrecarga de cada conta.',
  },
    {
    question: '● Como gerenciar contas do WhatsApp no Autozapplus?',
    answer:
      'O Autozapplus embarca o WhatsApp Web em abas independentes, cada uma com cache exclusivo para cada conta — e o usuário pode excluir os caches a qualquer momento, tendo controle total sobre o gerenciamento de suas conexões.\n\n' +
      'É possível utilizar até 5 contas simultâneas por computador, sejam elas do WhatsApp Messenger ou WhatsApp Business, com desempenho estável e seguro.\n\n' +
      'Além disso, o aplicativo gera relatórios completos de atividades sobre o envio e encaminhamento de mensagens e mantém um relatório de log interno para monitorar todos os processos de automatização.\n\n' +
      'Esse log é essencial para a segurança e estabilidade do sistema: ele permite que qualquer falha de sincronia entre o Autozapplus e o WhatsApp seja detectada e corrigida imediatamente pela equipe de desenvolvedores, garantindo tranquilidade e confiança aos usuários.',
  },
  {
    question: '● O Autozapplus permite a prática de spam?',
    answer:
      'Sim, e por sua conta e risco. O aplicativo permite o envio de mensagens para números desconhecidos, inclusive de listas importadas, o que se configura como atividade de spam, que são práticas não aconselhadas que, se realizadas, devem ser com cautela, pois o excesso pode levar a restrições, bloqueios temporários ou permanentes de conta.\n\n' +
      'Seguindo as recomendações do desenvolvedor, o Autozapplus se mostra extremamente eficaz e seguro, sendo uma ferramenta poderosa para quem trabalha com: divulgação, marketing digital, vendas, promoção de imagem pessoal ou posicionamento de marcas.',
  },
  {
    question: '● Quais são as boas práticas e recomendações de uso para o Autozapplus?',
    answer:
      'O Autozapplus foi desenvolvido com um avançado sistema de controle interno de tempo, cadência e naturalidade entre cada envio ou encaminhamento de mensagem. Esses parâmetros são pré-configurados e não podem ser alterados pelo usuário — justamente para garantir que o aplicativo funcione de forma segura, estável e dentro dos limites aceitáveis pelos algoritmos do WhatsApp.\n\n' +
      'Essa configuração automática é um dos grandes diferenciais do Autozapplus, pois impede abusos e reduz drasticamente o risco de bloqueios. O aplicativo reproduz o comportamento humano, reproduz o mesmo ritmo que um usuário comum teria ao enviar mensagens manualmente.\n\n' +
      'Embora o Autozapplus não imponha restrições ao uso de listas de spam, e até permita a importação de listas externas de contatos desconhecidos, a equipe de desenvolvimento recomenda fortemente o uso consciente. Inclusive, você pode extrair números diretamente de grupos e montar listas de envio segmentadas dentro do próprio aplicativo — o que é altamente eficiente para campanhas direcionadas e profissionais, mas com a recomendação de cautela e uso consciente.',
  },
  {
    question: '● Os desenvolvedores disponibilizam atualizações periódicas?',
    answer: 'Sim! A equipe de desenvolvimento do Autozapplus trabalha constantemente para oferecer atualizações periódicas, tanto com melhorias na interface quanto com novas funcionalidades que tornam o uso do aplicativo ainda mais prático e confortável.\n\nEssas atualizações são essenciais porque o WhatsApp também realiza mudanças frequentes em sua interface e adiciona novos recursos. O Autozapplus acompanha de perto essa transformações para manter suas funcionalidades sempre sincronizadas com as do WhatsApp, evitando defasagens e garantindo o pleno funcionamento do sistema.',
  },
  {
    question: '● Por que o Windows Defender ou outros antivírus podem marcar o Autozapplus como “não seguro”?',
    answer:
      'Algumas ferramentas de proteção (Windows Defender / SmartScreen e antivírus) usam heurísticas e reputação de arquivo para identificar software potencialmente inseguro. Como o Autozapplus é um executável novo e distribuído diretamente pelo nosso site, pode acontecer que ele ainda não tenha “reputação” suficiente para essas plataformas — por isso às vezes aparece um aviso do tipo “Arquivo desconhecido” ou “editor não verificado”.\n\n' +
      'Isto não significa que o Autozapplus seja malicioso. O aplicativo é desenvolvido para rodar localmente no Windows e não contém código malicioso; não envia dados para servidores externos sem sua autorização e é entregue pelo nosso site oficial.\n\n' +
      'Como confiar no arquivo baixado? Baixe sempre do site oficial do Autozapplus. Qualquer dúvida, entre em contato com nosso suporte via WhatsApp na página web, nós ajudamos e fornecemos orientações seguras.',
  },
];

const bloqueioFaqItems = [
    {
        question: '● Por que o WhatsApp bloqueia números novos com frequência?',
        answer: 
            'O WhatsApp possui um sistema de proteção automático extremamente sensível para números recém-adquiridos. Este mecanismo de segurança é acionado quando:\n\n' +
            '• Um número de telefone é conectado ao WhatsApp pela primeira vez;\n' +
            '• O usuário realiza conexões múltiplas (WhatsApp Web, segundo aparelho) antes de estabelecer activity normal;\n' +
            '• A linha é detectada em plataformas de automação ou bots;\n' +
            '• Não há histórico de uso "humano" no número.\n\n' +
            'Na prática, o algoritmo interpreta comportamentos incomuns em números novos como atividade suspeita, resultando em bloqueio automático para proteger a comunidade de spam e uso inadequado.',
    },
    {
        question: '● Como evitar bloqueio em linhas telefônicas novas?',
        answer: 
            'Siga este protocolo de "aquecimento da linha":\n\n' +
            '**Primeiras 24-48 horas (Fase Crítica):**\n' +
            '✅ Troque mensagens com contatos conhecidos.\n' +
            '✅ Adicione contatos do seu círculo social.\n' +
            '✅ Interaja naturalmente como um usuário comum.\n' +
            '✅ Espere pelo menos 2 dias antes de qualquer conexão adicional.\n\n' +
            '**O que EVITAR absolutamente:**\n' +
            '❌ Conectar WhatsApp Web ou segundo aparelho imediatamente.\n' +
            '❌ Enviar mensagens para números desconhecidos.\n' +
            '❌ Participar de grupos grandes.\n' +
            '❌ Fazer muitas conexões em curto espaço de tempo.',
    },
    {
        question: '● O bloqueio em linhas novas pode ter relação com atividades anteriores?',
        answer: 
            'Sim, e esta é uma causa frequente! Muitas linhas "novas" podem ser:\n\n' +
            '📞 Números reciclados - Linhas que foram bloqueadas anteriormente e foram reativadas;\n' +
            '⚠️ Histórico suspeito - O número já foi usado para atividades contra as políticas do WhatsApp;\n' +
            '🔄 Reincidência - O sistema identifica padrões anteriores de violação.',
    },
    {
        question: '● O que fazer se for bloqueado logo após adquirir uma linha nova?',
        answer: 
            'Procedimento imediato:\n\n' +
            '• Não entre em pânico - É um bloqueio temporário de segurança;\n' +
            '• Solicite análise - Siga o procedimento indicado na mensagem de bloqueio;\n' +
            '• Aguarde 24 horas - Geralmente é deslocado automaticamente;\n' +
            '• Reinicie o processo - Após desbloqueio, faça o "aquecimento" correto da linha.\n\n' +
            'Após desbloqueio:\n' +
            '• Inicie com atividades básicas por 2-3 dias;\n' +
            '• Só então conecte dispositivos adicionais;\n' +
            '• Mantenha comportamento natural.',
    },
    {
        question: '● Conexão de linhas novas com o Autozapplus pode causar bloqueio?',
        answer: 'Não há conexão direta entre sua conta WhatsApp e o Autozapplus. Nosso sistema funciona com o um navegador do Windows Edge Browser, embarcado, que acessa o WhatsApp Web. Explicando de maneira mais simples: o que o Autozapplus faz é apenas verificar se os campos do WhatsApp estão presentes na tela e, detectando a presença destes, faz a postagem, sem injeção de códigos no WhatsApp Web.',
            
    },
    {
        question: '● Quais as diferenças cruciais entre a automatização do autozapplus e outros processos de automação?',
        answer: 'Nos processos de automação, existem sempre a injeção de códigos e utilização de APIs externas, resultando em processos que facilitam o bloqueio pelos algorítimos.\n\n● No Autozapplus não há injeção de códigos nem uso de APIs externas. A navegação é natural com a reprodução do comportamento humano e cadência humanizada no tempo entre as mensagens.',
    },
];

const renderAnswerWithBold = (answer: string) => {
    return answer.split('\n').map((paragraph, pIndex) => {
        // Further split paragraph by the bold delimiter, but keep the delimiter
        const parts = paragraph.split(/(\*\*.*?\*\*)/g);
        return (
            <p key={pIndex} className="whitespace-pre-line">
                {parts.map((part, i) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                        return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
                    }
                    return part;
                })}
            </p>
        );
    });
};

export default function HomePage() {
  const carouselPlugin = useRef(Autoplay({ delay: 8000, stopOnInteraction: true }));
  const [plans, setPlans] = useState<SignaturePlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isTrialProcessing, setIsTrialProcessing] = useState(false);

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
    async function fetchPlans() {
      try {
        const { plans: fetchedPlans } = await getPlansAndPricing();
        setPlans(fetchedPlans);
      } catch (error) {
        console.error("Failed to fetch plans:", error);
      } finally {
        setIsLoadingPlans(false);
      }
    }
    fetchPlans();
  }, []);


  useEffect(() => {
    // Handle scrolling to anchor links
    const hash = window.location.hash;
    if (hash) {
      const id = hash.replace('#', '');
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, []);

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
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      {/* Carousel Section */}
      <section className="mb-12">
        <Carousel
          className="w-full"
          opts={{
            align: "start",
            loop: true,
          }}
          plugins={[carouselPlugin.current]}
          onMouseEnter={carouselPlugin.current.stop}
          onMouseLeave={carouselPlugin.current.play}
        >
          <CarouselContent>
            {carouselImages.map((img, index) => (
              <CarouselItem key={index}>
                <div className="overflow-hidden rounded-lg aspect-[2/1]">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    width={1200}
                    height={600}
                    className="object-cover w-full h-full"
                    data-ai-hint={img["data-ai-hint"]}
                    unoptimized={true}
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden sm:flex" /> 
          <CarouselNext className="hidden sm:flex" />
        </Carousel>
      </section>

      <section className='mb-16'>
        <h2 className="text-3xl font-normal text-center mb-8 text-foreground">O Autozapplus é um agente virtual de divulgação que reproduz o seu comportamento no whatsapp, enviando ou encaminhando mensagens como se fosse você.</h2>
      </section>

      {/* Informational Text Section */}
      <section className="mb-16">
        <Card className="bg-card/50 border-border/50 rounded-lg shadow-lg p-8 md:p-12">
          <CardContent className="p-0">
            <div className="text-center text-foreground">
              <Target className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-2xl md:text-3xl font-bold mb-4 text-foreground">
                Aplicativo de alta performance para divulgação em grupos de WhatsApp
              </h3>
              <p className="text-lg md:text-xl text-muted-foreground max-w-4xl mx-auto mt-4 leading-relaxed">
                Automatize suas contas de WhatsApp Messenger ou WhatsApp Business sem limites para o envio ou encaminhamento de mensagens de texto, imagens, vídeos, documentos, áudios, figurinhas, de forma profissional com poucos cliques.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
      
      {/* Tutorial Video Card */}
      <section className="mb-16">
        <Link href="/ajuda" passHref>
          <Card className="bg-primary/10 border-primary/30 hover:bg-primary/20 transition-colors cursor-pointer">
            <CardHeader className="flex flex-col items-center text-center gap-2">
              <Youtube className="h-10 w-10 text-primary" />
              <CardTitle className="text-foreground">
                Importante!
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-muted-foreground">
                Assista os vídeos sobre o funcionamento do aplicativo em <span className="text-primary underline">Ajuda</span>.
              </p>
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* Informative Cards Section */}
      <section className="mb-16">
        <h2 className="text-3xl font-semibold text-center mb-8 text-foreground">Por que escolher o Autozapplus?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {informativeCards.map((card, index) => (
            <Card key={index} className="text-center bg-card border border-border rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 p-6 flex flex-col items-center">
              <CardHeader className="p-0 mb-2 flex flex-col items-center">
                {card.icon}
                <CardTitle className="text-xl font-semibold text-foreground">{card.title}</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <CardDescription className="text-muted-foreground">{card.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

       {/* Feature Info Blocks Section */}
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
      
      <section className="mb-16 max-w-3xl mx-auto">
        <Card className="bg-secondary/30 border-border">
            <CardHeader>
            <CardTitle className="text-foreground flex items-center">
                <Share2 className="h-6 w-6 mr-2 text-primary" />
                Novidade: Implementação do sistema de Proxy
            </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
                <p>Está em fase de implementação para as próximas atualizações o sistema de Proxy para escala extrema. Você terá a liberdade de escolher entre manter um único IP para suas 5 contas simultâneas ou configurar um IP exclusivo para cada conta, elevando a segurança da sua operação ao nível máximo.</p>
            </CardContent>
        </Card>
      </section>

       <section id="plans" className="mb-16 scroll-m-20">
        <h2 className="text-4xl font-bold text-center mb-4 text-primary">Escolha Seu Plano</h2>
        <p className="text-center text-muted-foreground mb-10">
            Selecione o plano de assinatura perfeito para automatizar seu WhatsApp.
        </p>
        
        {isLoadingPlans ? (
            <div className="flex justify-center items-center h-40">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {plans.map(plan => (
                <PlanCard key={plan.id} plan={plan} hasActivePlan={false} />
                ))}
            </div>
        )}

        <div className="text-center mt-8">
            <Link href="/plans" className="text-primary hover:underline">
                Ou veja todos os nossos planos
            </Link>
        </div>
      </section>

      <section id="trial" className="mb-16 scroll-m-20 flex justify-center">
        <Card className="flex flex-col justify-between transition-shadow duration-300 hover:shadow-lg border-2 border-orange-500 rounded-lg overflow-hidden bg-card h-full w-full max-sm:max-w-sm max-w-sm">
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
      </section>

      {/* System Requirements Section */}
      <section id="requirements" className="mb-16">
        <h2 className="text-3xl font-semibold text-center mb-10 text-foreground">
          <Laptop className="inline-block h-8 w-8 mr-2 text-primary" />
          Requisitos do Sistema
        </h2>
        <div className="flex justify-center max-w-lg mx-auto">
          {/* Minimum Requirements Card */}
          <Card className="bg-card border-primary/50 rounded-lg shadow-lg border-2 w-full">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold text-primary">Requisitos Mínimos</CardTitle>
              <CardDescription className="text-muted-foreground">O essencial para rodar o Autozapplus.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center">
                <Laptop className="h-5 w-5 mr-3 text-primary" />
                <span className="text-foreground">Windows 10 ou 11</span>
              </div>
              <div className="flex items-center">
                <MemoryStick className="h-5 w-5 mr-3 text-primary" />
                <span className="text-foreground">8GB de RAM</span>
              </div>
              <div className="flex items-center">
                <Monitor className="h-5 w-5 mr-3 text-primary" />
                <span className="text-foreground">Resolução mínima de 1280x720 pixels</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

       {/* FAQ Section */}
      <section className="mb-16">
        <div className="max-w-3xl mx-auto">
            <h2 id="faq" className="text-3xl font-medium text-left mb-10 text-foreground scroll-m-20">
                <HelpCircle className="inline-block h-8 w-8 mr-2 text-primary" />
                Perguntas Frequentes Sobre o Autozapplus
            </h2>
            <Accordion type="single" collapsible className="w-full">
                {faqItems.map((item, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                    <AccordionTrigger className="text-left hover:no-underline text-base font-medium text-foreground">
                    {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground text-sm space-y-3">
                    {item.answer.split('\n\n').map((paragraph, pIndex) => (
                         <p key={pIndex} dangerouslySetInnerHTML={{ __html: paragraph.replace(/<a/g, '<a target="_blank" rel="noopener noreferrer"') }} />
                    ))}
                    </AccordionContent>
                </AccordionItem>
                ))}
            </Accordion>
        </div>
      </section>

      {/* WhatsApp Blocking FAQ Section */}
      <section className="mb-16">
        <div className="max-w-3xl mx-auto">
            <h2 id="faq-bloqueio" className="text-3xl font-medium text-left mb-10 text-foreground scroll-m-20">
                <HelpCircle className="inline-block h-8 w-8 mr-2 text-primary" />
                Perguntas Frequentes sobre Bloqueios no WhatsApp
            </h2>
            <Accordion type="single" collapsible className="w-full">
                {bloqueioFaqItems.map((item, index) => (
                <AccordionItem value={`bloqueio-item-${index}`} key={index}>
                    <AccordionTrigger className="text-left hover:no-underline text-base font-medium text-foreground">
                    {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground text-sm space-y-3">
                    {renderAnswerWithBold(item.answer)}
                    </AccordionContent>
                </AccordionItem>
                ))}
            </Accordion>
        </div>
      </section>

      {/* Reminder Card Section */}
      <section className="mb-16 max-w-3xl mx-auto">
        <Card className="bg-primary/10 border-primary/30">
          <CardHeader>
            <CardTitle className="text-primary flex items-center">
              <Info className="h-6 w-6 mr-2" />
              Lembrete Importante
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>O WhatsApp é uma plataforma para conexões humanas, e ferramentas que respeitam esta essência são as únicas viáveis a longo prazo. Por isso, o Autozapplus é uma solução viável para você, desde que siga as orientações para uma navegação segura e eficaz.</p>
            <p>Se você precisar de mais orientações, a nossa equipe de suporte estará sempre disponível no WhatsApp da página.</p>
          </CardContent>
        </Card>
      </section>

    </div>
  );
}
