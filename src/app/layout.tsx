import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import Script from 'next/script';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { CookieConsent } from '@/components/cookie-consent';

export const metadata: Metadata = {
  title: 'Autozapplus - Planos de Assinatura',
  description: 'Escolha o melhor plano de assinatura para suas necessidades.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${GeistSans.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
          <CookieConsent />
        </ThemeProvider>
        <Script
          src="https://www.google.com/recaptcha/enterprise.js?render=6LdzxMIsAAAAACgdOUs-z0juyYeEUB0J1A3XxTRE"
          strategy="beforeInteractive"
        />
      </body>
    </html>
  );
}
