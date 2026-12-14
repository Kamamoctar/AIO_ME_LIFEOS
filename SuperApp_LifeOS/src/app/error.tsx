"use client";

// Écran d'erreur (ErrorBoundary Next.js App Router) — Phase 1 robustesse.
// Intercepte toute erreur de rendu non gérée dans la page et propose un repli
// propre (« Réessayer » / « Recharger ») au lieu d'un écran blanc.
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function LifeOSErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Journalisation locale (branchable sur un service de télémétrie plus tard)
    console.error("[LifeOS] Erreur de rendu interceptée :", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
      <AlertTriangle className="size-10 text-destructive" aria-hidden />
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">
          Une erreur inattendue est survenue
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Cet écran n&apos;a pas pu s&apos;afficher correctement. Vos données
          enregistrées ne sont pas affectées. Vous pouvez réessayer ou recharger
          l&apos;application.
        </p>
        {error.digest ? (
          <p className="text-xs text-muted-foreground">
            Référence : {error.digest}
          </p>
        ) : null}
      </div>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <RotateCcw className="size-4" aria-hidden /> Réessayer
        </button>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
        >
          Recharger
        </button>
      </div>
    </div>
  );
}
