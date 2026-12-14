"use client";

// Life OS — En-tête de page unique
//
// Toutes les vues commencent par ce composant : surtitre = espace de
// navigation, titre + icône = registre (`navigation.ts`), description courte,
// puis éventuellement des actions (boutons) ou un indicateur clé à droite.
// Objectif : qu'aucun module ne ressemble plus à « l'ancienne application ».
import type { ReactNode } from "react";
import type { ViewId } from "@/lib/lifeos/constants";
import { navItem, navSection } from "@/lib/lifeos/navigation";
import { cn } from "@/lib/utils";

export function PageHeader({
  view,
  title,
  description,
  actions,
  className,
}: {
  view: ViewId;
  /** Remplace le libellé du registre (à réserver aux titres dynamiques). */
  title?: ReactNode;
  /** Remplace la description du registre. */
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const item = navItem(view);
  const section = navSection(view);
  const Icon = item.icon;

  return (
    <header
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-primary">
          {section.label}
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-[18px]" />
          </span>
          <span className="min-w-0 truncate">{title ?? item.label}</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{description ?? item.description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Indicateur compact à placer dans `actions` (ex. XP, score, solde). */
export function HeaderStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-2.5 text-right shadow-sm">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-xl font-bold tabular-nums text-primary">{value}</p>
    </div>
  );
}
