
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';
import mammoth from 'mammoth';

async function getContractHtml(): Promise<string> {
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br';
    const templateResponse = await fetch(`${appUrl}/contrato_termos_de_uso.docx`, { next: { revalidate: 3600 } }); // Revalidate every hour
    if (!templateResponse.ok) {
        throw new Error(`Failed to fetch contract template. Status: ${templateResponse.status}`);
    }
    const templateBuffer = await templateResponse.arrayBuffer();
    const { value: html } = await mammoth.convertToHtml({ buffer: Buffer.from(templateBuffer) });

    // Simply return the HTML, no placeholder replacement needed for this public page.
    return html;
  } catch (error) {
    console.error("Error reading or processing contract file for terms page:", error);
    return `<div class="bg-destructive/10 border border-destructive text-destructive p-4 rounded-md flex items-center">
              <AlertCircle class="h-5 w-5 mr-3" />
              <p>Ocorreu um erro ao carregar os termos de uso. Por favor, tente novamente mais tarde.</p>
            </div>`;
  }
}

export default async function TermosDeUsoPage() {
  const contractHtml = await getContractHtml();

  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <Card className="w-full max-w-4xl mx-auto bg-card border-border rounded-lg shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-primary">Termos de Uso</CardTitle>
          <CardDescription>
            Contrato de Licença de Uso de Software Autozapplus
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="prose prose-sm md:prose-base dark:prose-invert max-w-none text-foreground space-y-4"
            dangerouslySetInnerHTML={{ __html: contractHtml }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
