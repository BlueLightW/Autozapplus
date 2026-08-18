import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Autozapplus - Automatize seu WhatsApp',
  description: 'Aumente seu alcance e resultados com a automação inteligente do Autozapplus. Teste gratuitamente!',
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
