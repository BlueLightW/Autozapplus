
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Cookie, Info } from 'lucide-react';

const COOKIE_CONSENT_KEY = 'cookie-consent-given';

export function CookieConsent() {
  const [consentGiven, setConsentGiven] = useState(true); // Default to true to avoid flash of content
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    // This effect runs only on the client
    const storedConsent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (storedConsent === 'true') {
      setConsentGiven(true);
    } else {
      setConsentGiven(false);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'true');
    setConsentGiven(true);
  };

  const handleLearnMore = () => {
    setIsExpanded(true);
  };

  if (consentGiven) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4">
      <Card className="w-full max-w-4xl mx-auto bg-background/95 backdrop-blur-sm border-border shadow-2xl animate-in slide-in-from-bottom-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center p-4">
            <div className="flex-shrink-0 mr-4">
                <Cookie className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-grow mb-4 sm:mb-0">
                <CardTitle className="text-lg">Nós Usamos Cookies</CardTitle>
                {!isExpanded && (
                    <CardDescription className="text-sm">
                        Usamos cookies para garantir a funcionalidade essencial e melhorar sua experiência.
                    </CardDescription>
                )}
            </div>
            <div className="flex gap-2 self-start sm:self-center">
                 {!isExpanded && (
                     <Button variant="outline" size="sm" onClick={handleLearnMore}>
                        <Info className="mr-2 h-4 w-4"/>
                        Saber Mais
                    </Button>
                 )}
                <Button size="sm" onClick={handleAccept}>
                    Aceitar
                </Button>
            </div>
        </div>
        {isExpanded && (
             <CardContent className="px-6 pb-4 border-t pt-4">
                 <p className="text-sm text-muted-foreground mb-4">
                    Cookies são pequenos arquivos que armazenamos em seu navegador. Eles nos ajudam a:
                 </p>
                 <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
                    <li>
                    <strong>Manter você conectado:</strong> Usamos cookies essenciais para gerenciar sua sessão de login de forma segura.
                    </li>
                    <li>
                    <strong>Lembrar suas preferências:</strong> Usamos cookies para salvar suas escolhas, como o tema claro ou escuro do site.
                    </li>
                </ul>
                <p className="text-xs text-muted-foreground mt-4">
                    Ao clicar em "Aceitar", você concorda com o uso desses cookies.
                </p>
             </CardContent>
        )}
      </Card>
    </div>
  );
}
