'use client';

import Link from 'next/link';
import Image from 'next/image'; // Import next/image
import { Menu, HelpCircle, ShoppingCart, BookOpen, Home, Mail, ShieldCheck, LogOut, Newspaper, User, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAdmin } from '@/hooks/useAdmin'; // Import useAdmin hook
import { usePathname, useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';


const navLinks = [
  { href: '/', label: 'Início' },
  { href: '/plans', label: 'Planos' },
  { href: '/blog', label: 'Blog' },
  { href: '/ajuda', label: 'Ajuda' },
  { href: '/release-notes', label: 'Atualizações'},
  { href: '/#faq', label: 'Perguntas' },
  { href: '/contact', label: 'Contato' },
];

export function AppBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isAdmin } = useAdmin(); // Use the admin hook
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const pathname = usePathname();
  const router = useRouter();


  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  useEffect(() => {
    if (!auth) {
      console.warn("AppBar: Firebase Auth instance not available.");
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        if (href.startsWith('/#')) {
            e.preventDefault();
            const targetId = href.substring(2);

            if (pathname === '/') {
                const targetElement = document.getElementById(targetId);
                targetElement?.scrollIntoView({ behavior: 'smooth' });
            } else {
                router.push(`/#${targetId}`);
            }
            closeMobileMenu();
        } else {
            closeMobileMenu();
        }
    };


  const handleLogout = async () => {
    if (!auth) {
        console.error("Firebase Auth instance not available for logout.");
        return;
    }
    try {
      await auth.signOut();
      closeMobileMenu();
      router.push('/');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const renderNavLink = (link: typeof navLinks[0], isMobile: boolean) => {
    const props = {
      href: link.href,
      className: isMobile 
        ? "text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center"
        : "text-accent-foreground transition-colors hover:text-accent-foreground/80 flex items-center",
      onClick: (e: React.MouseEvent<HTMLAnchorElement>) => handleNavClick(e, link.href)
    };

    const icon = isMobile
      ? (
          <>
            {link.label === 'Início' && <Home className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Planos' && <ShoppingCart className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Blog' && <FileText className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Ajuda' && <BookOpen className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Atualizações' && <Newspaper className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Perguntas' && <HelpCircle className="inline-block h-5 w-5 mr-1.5" />}
            {link.label === 'Contato' && <Mail className="inline-block h-5 w-5 mr-1.5" />}
          </>
        )
      : (
          <>
            {link.label === 'Início' && <Home className="h-6 w-6 mr-1" />}
            {link.label === 'Planos' && <ShoppingCart className="h-6 w-6 mr-1" />}
            {link.label === 'Blog' && <FileText className="h-6 w-6 mr-1" />}
            {link.label === 'Ajuda' && <BookOpen className="h-6 w-6 mr-1" />}
            {link.label === 'Atualizações' && <Newspaper className="h-6 w-6 mr-1" />}
            {link.label === 'Perguntas' && <HelpCircle className="h-6 w-6 mr-1" />}
            {link.label === 'Contato' && <Mail className="h-6 w-6 mr-1" />}
          </>
        );

    return (
        <Link key={link.href} {...props}>
            {icon}
            {link.label}
        </Link>
    );
};

const getInitials = (name: string | null | undefined): string => {
    if (!name) return '??';
    const names = name.split(' ').filter(n => n);
    if (names.length === 0) return '??';
    if (names.length === 1) return names[0][0].toUpperCase();
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  };


  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-accent text-accent-foreground backdrop-blur supports-[backdrop-filter]:bg-accent/90">
      <div className="w-full px-4 sm:px-6 flex h-20 items-center justify-between">
        {/* Mobile: Left side - Menu Trigger */}
        <div className="flex items-center md:hidden">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
                <Button
                variant="ghost"
                size="icon"
                className="text-accent-foreground hover:bg-accent/80 hover:text-accent-foreground"
                aria-label="Abrir menu"
                >
                <Menu className="h-5 w-5" />
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="pr-0 bg-background text-foreground">
                <Link href="/" className="mr-6 flex items-center space-x-2" onClick={closeMobileMenu}>
                    <Image src="/LogotipoSVG.svg" alt="Autozapplus Logo" width={30} height={30} className="h-8 w-auto text-primary" />
                </Link>
                <nav className="mt-6 flex flex-col space-y-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center"
                  >
                    {link.label === 'Início' && <Home className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Planos' && <ShoppingCart className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Blog' && <FileText className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Ajuda' && <BookOpen className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Atualizações' && <Newspaper className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Perguntas' && <HelpCircle className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label === 'Contato' && <Mail className="inline-block h-5 w-5 mr-1.5" />}
                    {link.label}
                  </Link>
                ))}
                 {isAdmin && (
                    <Link
                        href="/admin-dashboard"
                        className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center gap-2"
                        onClick={closeMobileMenu}
                    >
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        Admin
                    </Link>
                )}
                </nav>
            </SheetContent>
            </Sheet>
        </div>
        
        {/* Mobile Logo (Centered) / Desktop Logo (Left) */}
        <div className="flex flex-1 items-center justify-center md:justify-start">
            <Link href="/" className="items-center space-x-2 flex">
                <Image 
                    src="/LogotipoSVG.svg" 
                    alt="Autozapplus Logo" 
                    width={200}
                    height={40} 
                    className="h-10 w-auto"
                />
            </Link>
        </div>


        {/* Desktop Navigation */}
        <nav className="hidden items-center space-x-6 text-xl font-medium md:flex">
          {navLinks.map((link) => renderNavLink(link, false))}
        </nav>

        {/* Right side icons */}
        <div className="flex items-center justify-end md:flex-1 gap-2">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={currentUser?.photoURL ?? ''} alt={currentUser?.displayName ?? 'User'} />
                        <AvatarFallback>
                            {currentUser ? getInitials(currentUser.displayName) : <User className="h-5 w-5"/>}
                        </AvatarFallback>
                    </Avatar>
                </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                {currentUser ? (
                    <>
                        <DropdownMenuItem asChild className="cursor-pointer">
                            <Link href="/profile">
                                <User className="mr-2 h-4 w-4"/>
                                <span>Perfil</span>
                            </Link>
                        </DropdownMenuItem>
                        {isAdmin && (
                            <DropdownMenuItem asChild className="cursor-pointer">
                                <Link href="/admin-dashboard">
                                    <ShieldCheck className="mr-2 h-4 w-4 text-primary" />
                                    <span>Admin</span>
                                </Link>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10">
                            <LogOut className="mr-2 h-4 w-4"/>
                            <span>Sair</span>
                        </DropdownMenuItem>
                    </>
                ) : (
                    <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href="/login">
                            <LogOut className="mr-2 h-4 w-4"/>
                            <span>Login / Registrar</span>
                        </Link>
                    </DropdownMenuItem>
                )}
                </DropdownMenuContent>
            </DropdownMenu>

        </div>
      </div>
    </header>
  );
}
