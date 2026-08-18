
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-muted text-muted-foreground py-8 mt-16 border-t border-border">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        {/* Copyright */}
        <div className="flex flex-col items-center md:items-start">
          <h3 className="font-semibold text-foreground mb-2">Autozapplus</h3>
          <p>&copy; {currentYear} Autozapplus. Todos os direitos reservados.</p> {/* Translated text */}
        </div>

        {/* Contact Information */}
        <div className="flex flex-col items-center md:items-start">
          <h3 className="font-semibold text-foreground mb-2">Contato</h3> {/* Translated heading */}
          <div className="flex items-center mb-1">
            <Mail className="h-4 w-4 mr-2 flex-shrink-0" />
            <a href="mailto:autozapplusaplicativo@gmail.com" className="hover:text-primary transition-colors">
              autozapplusaplicativo@gmail.com
            </a>
          </div>
          <div className="flex items-center">
            <Phone className="h-4 w-4 mr-2 flex-shrink-0" />
            <a href="tel:+5593981039478" className="hover:text-primary transition-colors">
              +55 93 98103-9478
            </a>
          </div>
        </div>

        {/* Address */}
        <div className="flex flex-col items-center md:items-start">
          <h3 className="font-semibold text-foreground mb-2">Nossa Localização</h3> {/* Translated heading */}
          <div className="flex items-start">
             <MapPin className="h-4 w-4 mr-2 flex-shrink-0 mt-1" />
             <p>
                Brasil
             </p>
          </div>
        </div>
      </div>
       {/* reCAPTCHA notice */}
      <div className="container mx-auto px-4 mt-8 pt-4 border-t border-border/50 text-center text-xs">
        <p>
          Este site é protegido pelo reCAPTCHA e a{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
            Política de Privacidade
          </a>{' '}
          e os{' '}
          <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
            Termos de Serviço
          </a>{' '}
          do Google se aplicam.
        </p>
      </div>
    </footer>
  );
}
