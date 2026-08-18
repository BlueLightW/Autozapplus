
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, User, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import images from '@/app/lib/placeholder-images.json';

const blogPosts = [
  {
    id: 'evitar-bloqueios',
    title: 'Como projetar sua imagem pessoal utilizando o WhatsApp com o Autozapplus?',
    description: 'Aprenda a construir uma autoridade digital sólida e humanizada em 2026 com o poder da alta performance em grupos.',
    date: '15 de Maio, 2024',
    author: 'Equipe Autozapplus',
    category: 'Imagem Pessoal',
    image: images.blog.bloqueios
  },
  {
    id: 'vantagens-negocios',
    title: 'Como fazer propaganda no WhatsApp com respeito à Lei de Proteção de Dados?',
    description: 'Entenda como utilizar a automação de forma ética e jurídica, respeitando a LGPD e as diretrizes do WhatsApp.',
    date: '10 de Maio, 2024',
    author: 'Marketing Autozapplus',
    category: 'LGPD',
    image: images.blog.vantagens
  },
  {
    id: 'comparativo-api',
    title: 'Credibilidade e Humanização: O Segredo da Divulgação no WhatsApp',
    description: 'Entenda por que a automatização humanizada é superior aos sistemas robóticos tradicionais.',
    date: '05 de Maio, 2024',
    author: 'Desenvolvimento',
    category: 'Tecnologia',
    image: images.blog.comparativo
  },
  {
    id: 'marketing-whatsapp',
    title: 'Como utilizar o WhatsApp na política e construir sua imagem pessoal com o Autozapplus?',
    description: 'Aprenda a alcançar escala massiva sem perder a humanização e sem arriscar o banimento de suas contas em campanhas políticas.',
    date: '01 de Maio, 2024',
    author: 'Marketing',
    category: 'Política',
    image: images.blog.marketing
  }
];

export default function BlogPage() {
  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h1 className="text-4xl font-bold text-center mb-4 text-primary">Blog Autozapplus</h1>
      <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
        Fique por dentro das melhores estratégias de divulgação, dicas de segurança e novidades do mundo da automatização.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {blogPosts.map((post) => (
          <Card key={post.id} className="flex flex-col h-full bg-card border-border hover:shadow-md transition-shadow overflow-hidden">
            <div className="relative w-full h-48">
              <Image 
                src={post.image.url} 
                alt={post.title} 
                fill 
                className="object-cover"
                data-ai-hint={post.image.hint}
              />
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 text-xs text-primary font-semibold mb-2 uppercase tracking-wider">
                <span className="bg-primary/10 px-2 py-1 rounded">{post.category}</span>
              </div>
              <CardTitle className="text-xl line-clamp-2 hover:text-primary transition-colors cursor-pointer">
                <Link href={`/blog/${post.id}`}>{post.title}</Link>
              </CardTitle>
              <CardDescription className="line-clamp-3 pt-2">
                {post.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <div className="flex items-center text-xs text-muted-foreground gap-4">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {post.date}
                </div>
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {post.author}
                </div>
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button variant="link" className="p-0 text-primary group" asChild>
                <Link href={`/blog/${post.id}`}>
                  Ler mais <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
