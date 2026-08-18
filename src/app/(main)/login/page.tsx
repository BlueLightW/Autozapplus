
import { AuthForm } from '@/components/auth-form';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-var(--header-height)-var(--footer-height))] items-center justify-center py-12 px-4">
      <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin" />}>
        <AuthForm />
      </Suspense>
    </div>
  );
}
