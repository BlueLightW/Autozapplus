
import { Suspense } from 'react';
import PrepaymentContent from './prepayment-content';
import { Loader2 } from 'lucide-react';

export default function PrepaymentPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-3 text-lg text-muted-foreground">Carregando...</p>
      </div>
    }>
      <PrepaymentContent />
    </Suspense>
  );
}
