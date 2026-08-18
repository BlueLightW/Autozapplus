
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShoppingCart, Gift, Download, RefreshCw, Trash2, Send, Forward, ListPlus, LifeBuoy, Share2, FileVideo, ArrowRightLeft, UserPlus, ShieldBan, FileText, ShieldAlert } from 'lucide-react';

export default function AjudaPage() {
  const videoIdCompra = 'DDStCrvTseE';
  const videoIdTeste = 'h5r9i043ffw';
  const videoIdInstalacao = 'wAj6k5cdchE';
  const videoIdDemonstracao = 'dkQEz7zR7lA';
  const videoIdApresentacao = 'REHS4zG97ak';
  const videoIdEnvio = 'dVZLcuAW-yI';
  const videoIdEncaminhamento = 'L0drZFIucCs';
  const videoIdListas = 'DHhT7lH9S4M';
  const videoIdListasDeGrupos = 'dY48LpJn_Hg';
  const videoIdSuporte = 'TZnKbSCoWfc';
  const videoIdOrigemEncaminhamento = 'hDVQut6Gnj4';
  const videoIdOrigensEnvio = 'I-Dm8eQhzqs';
  const videoIdComprimindoVideo = 'GYIKoFYyHzw';
  const videoIdSequenciamento = '52UA9G-Gxag';
  const videoIdExtraindoContatos = 'NBqTTB420b0';
  const videoIdVerificandoBloqueios = 'wg51p8yv2yg';
  const videoIdExcluindoCache = '_mFQAQ35lUI';
  const videoIdEnviandoRelatorio = 'lHhJt6bmlGA';
  const videoIdEnviarSpam = 'iJ6w7BW611Y';

  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h1 className="text-4xl font-bold text-center mb-4 text-primary">Página de Ajuda</h1>
      <p className="text-center text-muted-foreground mb-10">
        Aprenda a tirar o máximo proveito do Autozapplus com nossos guias e vídeos.
      </p>

      <div className="flex flex-col items-center gap-12">
        
        {/* Card para Comprar Plano */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ShoppingCart className="mr-3 h-6 w-6 text-primary" />
              Como adquirir um plano no Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Assista ao vídeo para começar a usar o Autozapplus.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdCompra}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Teste Gratuito */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Gift className="mr-3 h-6 w-6 text-primary" />
              Como Ativar o Plano de Teste Gratuito
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Experimente o Autozapplus gratuitamente por 7 dias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdTeste}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Instalação */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Download className="mr-3 h-6 w-6 text-primary" />
              Como Instalar o Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda a instalar o aplicativo em seu computador Windows.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdInstalacao}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Atualização */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <RefreshCw className="mr-3 h-6 w-6 text-primary" />
              Como Atualizar o Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
             Aprenda como manter seu aplicativo Autozapplus sempre atualizado com a última versão.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdDemonstracao}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Desinstalação */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Trash2 className="mr-3 h-6 w-6 text-primary" />
              Como Desinstalar o Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda como remover completamente o Autozapplus do seu computador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdApresentacao}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Suporte Técnico */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <LifeBuoy className="mr-3 h-6 w-6 text-primary" />
              Suporte Técnico
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Saiba como entrar em contato com nosso suporte técnico para obter ajuda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdSuporte}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Criar Listas de Contatos */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ListPlus className="mr-3 h-6 w-6 text-primary" />
              Criando Listas de Contatos
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda a criar e gerenciar listas de contatos para suas campanhas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdListas}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Criar Listas de Grupos */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ListPlus className="mr-3 h-6 w-6 text-primary" />
              Criando Listas de Grupos com o Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Organize seus grupos do WhatsApp em listas para envios segmentados e eficientes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdListasDeGrupos}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Envio de Mensagens */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Send className="mr-3 h-6 w-6 text-primary" />
              Como Funciona o Envio de Mensagens
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Entenda como o Autozapplus automatiza o envio de suas mensagens de forma segura.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdEnvio}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Encaminhar Mensagens */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Forward className="mr-3 h-6 w-6 text-primary" />
              Como Encaminhar Mensagens com o Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda a encaminhar mensagens existentes para seus contatos e grupos de forma automatizada.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdEncaminhamento}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Origem do Encaminhamento */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Forward className="mr-3 h-6 w-6 text-primary" />
              Origem do encaminhamento da mensagem
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda de onde encaminhar mensagens e como selecionar a origem correta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdOrigemEncaminhamento}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Origens do Envio */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Send className="mr-3 h-6 w-6 text-primary" />
              Origens para o envio da mensagem
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Conheça as diferentes origens para seus envios de mensagens.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdOrigensEnvio}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Comprimir Vídeo */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <FileVideo className="mr-3 h-6 w-6 text-primary" />
              Comprimindo Vídeos
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Saiba como comprimir vídeos para que possam ser enviados pelo WhatsApp.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdComprimindoVideo}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Sequenciamento de Envio */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ArrowRightLeft className="mr-3 h-6 w-6 text-primary" />
              Sequenciamento de Envio de Mensagens
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Entenda como funciona a sequência de envios para garantir segurança.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdSequenciamento}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Extrair Contatos */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <UserPlus className="mr-3 h-6 w-6 text-primary" />
              Extraindo Contatos de Grupos (Uso Consciente)
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda a extrair contatos de grupos e a importância do uso responsável.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdExtraindoContatos}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Verificar Bloqueios */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ShieldBan className="mr-3 h-6 w-6 text-primary" />
              Verificando Bloqueios em Grupos
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Saiba como identificar se você foi bloqueado ou removido de um grupo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdVerificandoBloqueios}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Excluir Cache */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <Trash2 className="mr-3 h-6 w-6 text-primary" />
              Excluindo o Cache
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Aprenda a limpar o cache do Autozapplus para resolver problemas comuns.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdExcluindoCache}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>
        
        {/* Card para Enviar Relatório */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <FileText className="mr-3 h-6 w-6 text-primary" />
              Enviando o Relatório de Erros
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Saiba como gerar e enviar um relatório de erros para nossa equipe de suporte.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdEnviandoRelatorio}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

        {/* Card para Enviar Spam */}
        <Card className="w-full max-w-4xl bg-card border-border rounded-lg shadow-lg overflow-hidden">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground flex items-center">
              <ShieldAlert className="mr-3 h-6 w-6 text-primary" />
              Como Enviar Spam no Autozapplus
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              processo de ativação do envio de spam no aplicativo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video">
              <iframe
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${videoIdEnviarSpam}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

// Simple Aspect Ratio CSS for the video embed (can be in globals.css too)
const styles = `
  .aspect-video {
    position: relative;
    width: 100%;
    padding-bottom: 56.25%; /* 16:9 Aspect Ratio */
  }
  .aspect-video > iframe {
    position: absolute;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
  }
`;

// Inject styles into the head
if (typeof window !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}
