
import React from 'react';
import { Mail, MapPin, Phone, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
        <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
        <g id="SVGRepo_iconCarrier">
            <path fillRule="evenodd" clipRule="evenodd" d="M3.50002 12C3.50002 7.30558 7.3056 3.5 12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5C10.3278 20.5 8.77127 20.0182 7.45798 19.1861C7.21357 19.0313 6.91408 18.9899 6.63684 19.0726L3.75769 19.9319L4.84173 17.3953C4.96986 17.0955 4.94379 16.7521 4.77187 16.4751C3.9657 15.176 3.50002 13.6439 3.50002 12ZM12 1.5C6.20103 1.5 1.50002 6.20101 1.50002 12C1.50002 13.8381 1.97316 15.5683 2.80465 17.0727L1.08047 21.107C0.928048 21.4637 0.99561 21.8763 1.25382 22.1657C1.51203 22.4552 1.91432 22.5692 2.28599 22.4582L6.78541 21.1155C8.32245 21.9965 10.1037 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM14.2925 14.1824L12.9783 15.1081C12.3628 14.7575 11.6823 14.2681 10.9997 13.5855C10.2901 12.8759 9.76402 12.1433 9.37612 11.4713L10.2113 10.7624C10.5697 10.4582 10.6678 9.94533 10.447 9.53028L9.38284 7.53028C9.23954 7.26097 8.98116 7.0718 8.68115 7.01654C8.38113 6.96129 8.07231 7.046 7.84247 7.24659L7.52696 7.52195C6.76823 8.18414 6.3195 9.27236 6.69141 10.3741C7.07698 11.5163 7.89983 13.314 9.58552 14.9997C11.3991 16.8133 13.2413 17.5275 14.3186 17.8049C15.1866 18.0283 16.008 17.7288 16.5868 17.2572L17.1783 16.7752C17.4313 16.5691 17.5678 16.2524 17.544 15.9269C17.5201 15.6014 17.3389 15.308 17.0585 15.1409L15.3802 14.1409C15.0412 13.939 14.6152 13.9552 14.2925 14.1824Z"></path>
        </g>
    </svg>
);

export default function ContactPage() {
  const phoneNumber = "+5593981039478";
  const message = "Olá! Gostaria de mais informações sobre o Autozapplus.";
  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  return (
    <div className="container mx-auto px-4 py-12 pt-8 md:pt-12">
      <h1 className="text-4xl font-bold text-center mb-4 text-primary">Contato</h1>
      <p className="text-center text-muted-foreground mb-10">
        Tem dúvidas ou precisa de ajuda? Entre em contato conosco!
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Contact Information Section */}
        <Card className="bg-card border border-border rounded-lg shadow-md">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground">Entre em Contato</CardTitle>
            <CardDescription className="text-muted-foreground">
              Estamos aqui para ajudar. Contate-nos através de qualquer um dos métodos abaixo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <React.Fragment>
              <div className="flex items-start">
                <Mail className="h-5 w-5 mr-3 flex-shrink-0 text-primary mt-1" />
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Email</h4>
                  <a
                    href="mailto:autozapplusaplicativo@gmail.com"
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    autozapplusaplicativo@gmail.com
                  </a>
                </div>
              </div>
              <div className="flex items-start">
                <Phone className="h-5 w-5 mr-3 flex-shrink-0 text-primary mt-1" />
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Telefone</h4>
                  <a href="tel:+5593981039478" className="text-muted-foreground hover:text-primary transition-colors">
                    +55 93 98103-9478
                  </a>
                </div>
              </div>
              <div className="flex items-start">
                <MapPin className="h-5 w-5 mr-3 flex-shrink-0 text-primary mt-1" />
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Endereço</h4>
                  <p className="text-muted-foreground">
                    Brasil
                  </p>
                </div>
              </div>
            </React.Fragment>
          </CardContent>
        </Card>

        {/* WhatsApp Contact Card */}
        <Card className="bg-card border border-border rounded-lg shadow-md flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold text-foreground">Fale Conosco no WhatsApp</CardTitle>
            <CardDescription className="text-muted-foreground">
              Clique no botão abaixo para iniciar uma conversa diretamente com nossa equipe de suporte.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow flex flex-col items-center justify-center text-center">
            <WhatsAppIcon className="h-24 w-24 text-green-500 mb-4" />
            <p className="text-muted-foreground">
              Atendimento rápido e personalizado para tirar suas dúvidas.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild className="w-full bg-green-500 hover:bg-green-600 text-white">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-2 h-5 w-5" />
                Iniciar Conversa
              </a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
