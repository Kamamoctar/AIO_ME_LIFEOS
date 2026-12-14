"use client";

// Life OS — Coquille applicative (navigation desktop + mobile)
import { useEffect, useMemo, useState } from "react";
import { useLifeOS } from "@/lib/lifeos/store";
import { PRIMARY_VIEWS, type ViewId } from "@/lib/lifeos/constants";
import { NAV_ITEMS, NAV_SECTIONS } from "@/lib/lifeos/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/lifeos/theme-toggle";
import { QuickAddButton, QuickAddSheet } from "@/components/lifeos/quick-add";
import { GlobalSearch, LIFEOS_SEARCH_EVENT } from "@/components/lifeos/global-search";
import { UniversalCaptureSheet } from "@/components/lifeos/universal-capture";
import { Compass, MoreHorizontal, Search } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { generateAlerts } from "@/lib/lifeos/engine";
import { AuthUserControl } from "@/components/auth/user-control";

const ALL_VIEWS: ViewId[] = NAV_SECTIONS.flatMap((section) => section.items);

type CouplePermissions = Partial<Record<string, string>> | undefined;

function isAllowed(view: ViewId, permissions: CouplePermissions) {
  return !permissions || permissions[view] !== "NONE";
}

/** Sections de navigation filtrées selon les permissions du foyer. */
function useVisibleSections() {
  const permissions = useLifeOS((store) => store.state?.couple?.permissions) as CouplePermissions;
  return useMemo(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((id) => isAllowed(id, permissions)),
      })).filter((section) => section.items.length > 0),
    [permissions]
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, view, setView, refresh, loaded, loading } = useLifeOS();
  const sections = useVisibleSections();

  useEffect(() => {
    if (!loaded) void refresh();
  }, [loaded, refresh]);

  const alerts = state ? generateAlerts(state, new Date(state.today)) : [];
  const importantAlerts = alerts.filter((a) => a.severity !== "info").length;
  const permissions = state?.couple?.permissions as CouplePermissions;

  useEffect(() => {
    if (!isAllowed(view, permissions)) {
      setView(ALL_VIEWS.find((id) => isAllowed(id, permissions)) ?? "today");
    }
  }, [permissions, setView, view]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="brand-stripe" aria-hidden="true" />
      {/* ---------------------------------------------------------------- */}
      {/* Desktop : barre latérale */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex flex-1">
        <aside className="safe-top hidden lg:flex w-60 shrink-0 flex-col border-r bg-sidebar sticky top-0 h-screen">
          <div className="flex items-center gap-2.5 px-5 pt-6 pb-4">
            <div className="brand-mark flex size-9 items-center justify-center rounded-xl text-white shadow-sm">
              <Compass className="size-5" />
            </div>
            <div>
              <p className="font-bold leading-none tracking-tight">Life OS</p>
              <p className="text-[10px] text-muted-foreground mt-1">
                Ma vie en un seul système
              </p>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-4" aria-label="Navigation principale">
            {sections.map((section) => (
              <div key={section.id} role="group" aria-labelledby={`nav-${section.id}`}>
                <p
                  id={`nav-${section.id}`}
                  className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[.16em] text-muted-foreground"
                >
                  {section.label}
                </p>
                <div className="space-y-0.5">
                  {section.items.map((id) => {
                    const item = NAV_ITEMS[id];
                    const Icon = item.icon;
                    const active = view === id;
                    return (
                      <button
                        key={id}
                        onClick={() => setView(id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors text-left",
                          active
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                        {id === "cockpit" && importantAlerts > 0 && !active && (
                          <Badge className="ml-auto bg-red-500 hover:bg-red-500 text-[9px] px-1.5 min-w-5 flex justify-center">
                            {importantAlerts}
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t px-4 py-3 flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Rechercher dans LifeOS"
              onClick={() => window.dispatchEvent(new Event(LIFEOS_SEARCH_EVENT))}
            >
              <Search className="size-4" />
            </Button>
            <AuthUserControl compact />
            <p className="text-[10px] text-muted-foreground">
              FCFA · {state?.settings.mode === "analyse" ? "Mode Analyse" : "Mode Simple"}
            </p>
            <ThemeToggle />
          </div>
        </aside>

        {/* -------------------------------------------------------------- */}
        {/* Contenu principal */}
        {/* -------------------------------------------------------------- */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* En-tête mobile */}
          <header className="safe-top lg:hidden sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="brand-mark flex size-8 items-center justify-center rounded-lg text-white shadow-sm shrink-0">
                  <Compass className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm leading-none">Life OS</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {NAV_ITEMS[view]?.label}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Rechercher dans LifeOS"
                  onClick={() => window.dispatchEvent(new Event(LIFEOS_SEARCH_EVENT))}
                >
                  <Search className="size-4" />
                </Button>
                {importantAlerts > 0 && (
                  <button
                    onClick={() => setView("cockpit")}
                    className="flex items-center justify-center size-8 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300"
                    aria-label={`${importantAlerts} alertes`}
                  >
                    <span className="text-xs font-bold">{importantAlerts}</span>
                  </button>
                )}
                <ThemeToggle />
              </div>
            </div>
          </header>

          <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28 lg:pb-10 lg:pt-6">
            {loading && !state ? (
              <LoadingScreen />
            ) : !state ? (
              <ErrorScreen onRetry={refresh} />
            ) : (
              children
            )}
          </main>

          <footer className="hidden lg:block mt-auto border-t">
            <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                LifeOS — organisation, évolution, finances et spiritualité · Données locales
              </span>
              <span>
                Réel · Budget · Prévision · Provision · Objectif · Projection · Simulation — jamais mélangés
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Mobile : navigation basse */}
      {/* ---------------------------------------------------------------- */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t bg-background/95 backdrop-blur safe-bottom"
        aria-label="Navigation mobile"
      >
        <div className="grid grid-cols-5">
          {PRIMARY_VIEWS.filter((id) => isAllowed(id, permissions)).map((id) => {
            const item = NAV_ITEMS[id];
            const Icon = item.icon;
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={cn(
                  "flex min-h-14 touch-manipulation flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-[18px]" />
                <span className="truncate max-w-full px-0.5">
                  {item.shortLabel ?? item.label}
                </span>
              </button>
            );
          })}
          <MoreNav />
        </div>
      </nav>

      {/* Bouton flottant + saisie rapide */}
      <QuickAddButton />
      <QuickAddSheet />
      <UniversalCaptureSheet />
      <GlobalSearch />
    </div>
  );
}

function MoreNav() {
  const view = useLifeOS((store) => store.view);
  const setView = useLifeOS((store) => store.setView);
  const [open, setOpen] = useState(false);
  const sections = useVisibleSections()
    .map((section) => ({
      ...section,
      items: section.items.filter((id) => !PRIMARY_VIEWS.includes(id)),
    }))
    .filter((section) => section.items.length > 0);
  const active = sections.some((section) => section.items.includes(view));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          className={cn(
            "flex min-h-14 touch-manipulation flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium transition-colors",
            active ? "text-primary" : "text-muted-foreground"
          )}
          aria-label="Plus de sections"
        >
          <MoreHorizontal className="size-[18px]" />
          <span>Plus</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="safe-bottom max-h-[85vh] overflow-y-auto">
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base">Toutes les sections</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-8">
          {sections.map((section) => (
            <div key={section.id}>
              <p className="pb-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-muted-foreground">
                {section.label}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {section.items.map((id) => {
                  const item = NAV_ITEMS[id];
                  const Icon = item.icon;
                  const current = view === id;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setView(id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium text-left transition-colors",
                        current ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"
                      )}
                      aria-current={current ? "page" : undefined}
                    >
                      <Icon className="size-4 text-primary shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LoadingScreen() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Chargement">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <p className="text-sm font-medium text-red-600 dark:text-red-400">
        Impossible de charger tes données.
      </p>
      <Button onClick={onRetry} variant="outline" size="sm">
        Réessayer
      </Button>
    </div>
  );
}
