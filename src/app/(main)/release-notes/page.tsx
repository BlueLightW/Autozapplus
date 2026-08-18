import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Newspaper } from 'lucide-react';

export default function ReleaseNotesPage() {
  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h1 className="text-4xl font-bold text-center mb-4 text-primary">Atualizações</h1>
      <p className="text-center text-muted-foreground mb-10">
        Confira as últimas atualizações e melhorias do Autozapplus.
      </p>

      <div className="flex items-center justify-center">
        <Card className="w-full max-w-2xl text-center bg-card border-border rounded-lg shadow-lg">
          <CardHeader className="items-center">
            <Newspaper className="h-16 w-16 text-primary mb-4" />
            <CardTitle className="text-2xl font-semibold text-foreground">Versão 1.0.67</CardTitle>
            <CardDescription className="text-muted-foreground">
              Atualizado em 30/04/2026
            </CardDescription>
          </CardHeader>
          <CardContent className="text-left space-y-4">
              <ul className="list-disc list-inside space-y-2">
                <li>Melhorias futuras: Implementação do sistema de Proxy</li>
              </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
