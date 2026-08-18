'use client';

import { usePathname } from 'next/navigation';
import { AppBar } from '@/components/app-bar';
import { Footer } from '@/components/footer';
import WhatsAppButton from '@/components/whatsapp-button';

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isCleanLayout = pathname === '/ajuda-clean';
  const isLandingPage = pathname === '/landing';

  if (isCleanLayout) {
    return <>{children}</>;
  }

  if (isLandingPage) {
    return (
      <>
        {children}
        <WhatsAppButton />
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <AppBar />
      <main className="flex-grow">{children}</main>
      <WhatsAppButton />
      <Footer />
    </div>
  );
}
