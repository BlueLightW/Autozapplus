
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BookOpen } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { AppBar } from '@/components/app-bar';
import { Footer } from '@/components/footer';

export default function TutorialsCleanPage() {
  const pathname = usePathname();
  const isCleanLayout = pathname === '/tutorials-clean';

  return (
    <div className="flex flex-col min-h-screen">
      {!isCleanLayout && <AppBar />}
      <main className="flex-grow container mx-auto px-4 py-12 flex items-center justify-center">
        <div className="w-full">
          <h1 className="text-4xl font-bold text-center mb-4 text-primary">Tutoriais</h1>
          <p className="text-center text-muted-foreground mb-10">
            Aprenda a tirar o máximo proveito do Autozapplus com nossos guias e vídeos.
          </p>

          <div className="flex items-center justify-center">
            <Card className="w-full max-w-lg text-center bg-card border-border rounded-lg shadow-lg">
              <CardHeader className="items-center">
                <BookOpen className="h-16 w-16 text-primary mb-4" />
                <CardTitle className="text-2xl font-semibold text-foreground">Em Breve</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Estamos preparando conteúdos incríveis para você.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm">
                  Nossa página de tutoriais está em construção. Volte em breve para encontrar guias detalhados e vídeos que ajudarão você a dominar todas as funcionalidades do Autozapplus!
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      {!isCleanLayout && <Footer />}
    </div>
  );
}
