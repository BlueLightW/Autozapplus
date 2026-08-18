
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blog - Autozapplus',
  description: 'Dicas, estratégias e novidades sobre automatização de WhatsApp e marketing digital.',
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
