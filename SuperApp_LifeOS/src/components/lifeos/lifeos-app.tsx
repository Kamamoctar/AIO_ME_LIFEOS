"use client";

// Life OS — Application racine (SPA)
import { useEffect, useState } from "react";
import { KERNEL_STORAGE_ERROR_EVENT } from "@/lib/lifeos/kernel-storage";
import { useLifeOS } from "@/lib/lifeos/store";
import { AppShell } from "@/components/lifeos/app-shell";
import { TodayView } from "@/components/lifeos/today-view";
import { CockpitView } from "@/components/lifeos/cockpit-view";
import { VisionView } from "@/components/lifeos/vision-view";
import { GoalsView } from "@/components/lifeos/goals-view";
import { ProjectsView } from "@/components/lifeos/projects-view";
import { FinancesView } from "@/components/lifeos/finances-view";
import { AccountsView } from "@/components/lifeos/accounts-view";
import { InvestmentsView } from "@/components/lifeos/investments-view";
import { PatrimoineView } from "@/components/lifeos/patrimoine-view";
import { DecisionsView } from "@/components/lifeos/decisions-view";
import { SimulationsView } from "@/components/lifeos/simulations-view";
import { HealthView } from "@/components/lifeos/health-view";
import { SkillsView } from "@/components/lifeos/skills-view";
import { CalendarView } from "@/components/lifeos/calendar-view";
import { SettingsView } from "@/components/lifeos/settings-view";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/use-toast";
import { EvolutionView } from "@/components/modules/evolution-view";
import { MkView } from "@/components/modules/mk-view";
import { DestinyView } from "@/components/modules/destiny-view";
import { MonarchView } from "@/components/modules/monarch-view";
import { SpiritualView } from "@/components/modules/spiritual-view";
import { useUnifiedModules } from "@/lib/modules/store";
import { DomainsHub, PlanningHub, ReviewHub } from "@/components/lifeos/life-hubs";
import { DiagnosticsView } from "@/components/lifeos/diagnostics-view";
import { LifeOSOnboarding } from "@/components/lifeos/onboarding";
import { AppLockGate } from "@/components/lifeos/app-lock-gate";

export function LifeOSApp() {
  const { state, view, error, setView, setQuickAddOpen } = useLifeOS();
  const { toast } = useToast();
  const hydrateModules = useUnifiedModules((store) => store.hydrate);
  const modulesHydrated = useUnifiedModules((store) => store.hydrated);
  const reminderSettings = useUnifiedModules((store) => store.data.spiritual.settings);

  // Restaure la copie native du noyau (APK) AVANT toute hydratation des stores.
  const [kernelReady, setKernelReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void import("@/lib/native/kernel-mirror")
      .then(({ setupKernelMirror }) => setupKernelMirror())
      .then((result) => {
        if (!cancelled && result === "restored") {
          toast({ title: "Données restaurées", description: "Ta copie de sécurité locale a été rechargée." });
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setKernelReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [toast]);

  useEffect(() => {
    const onStorageError = () =>
      toast({
        title: "Enregistrement impossible",
        description:
          "Le stockage de l'appareil est plein ou bloqué : ta dernière modification n'a pas été sauvegardée. Exporte une sauvegarde depuis les Paramètres.",
        variant: "destructive",
      });
    window.addEventListener(KERNEL_STORAGE_ERROR_EVENT, onStorageError);
    return () => window.removeEventListener(KERNEL_STORAGE_ERROR_EVENT, onStorageError);
  }, [toast]);

  useEffect(() => {
    if (kernelReady) hydrateModules();
  }, [hydrateModules, kernelReady]);

  // En développement local, un ancien cache PWA peut masquer les changements
  // de l'interface. On le désactive ; il reste actif dans les builds production.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister()))
        )
        .then(() =>
          "caches" in window
            ? caches
                .keys()
                .then((keys) =>
                  Promise.all(
                    keys
                      .filter((key) => key.startsWith("lifeos-"))
                      .map((key) => caches.delete(key))
                  )
                )
            : undefined
        )
        .catch(() => {
          /* silencieux : le mode local reste utilisable sans CacheStorage */
        });
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* silencieux : la PWA reste utilisable */
    });
  }, []);

  // Raccourcis PWA : /?view=... et /?quickadd=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (v) setView(v as never);
    if (params.get("quickadd")) setQuickAddOpen(true);
  }, [setView, setQuickAddOpen]);

  useEffect(() => {
    let disposed = false;
    let removeListener: (() => Promise<void>) | undefined;
    void Promise.all([import("@capacitor/core"), import("@capacitor/local-notifications")]).then(
      async ([{ Capacitor }, { LocalNotifications }]) => {
        if (disposed || !Capacitor.isNativePlatform()) return;
        const handle = await LocalNotifications.addListener("localNotificationActionPerformed", (action) => {
          const target = action.notification.extra?.lifeosView;
          if (typeof target === "string") setView(target as never);
        });
        removeListener = () => handle.remove();
      }
    ).catch(() => undefined);
    return () => {
      disposed = true;
      void removeListener?.();
    };
  }, [setView]);

  useEffect(() => {
    if (!modulesHydrated || !reminderSettings.notificationsEnabled) return;
    void import("@/lib/native/reminders")
      .then(({ refreshLifeOSRemindersIfNeeded }) => refreshLifeOSRemindersIfNeeded(reminderSettings))
      .catch(() => undefined);
  }, [modulesHydrated, reminderSettings]);

  // Messages d'erreur globaux
  useEffect(() => {
    if (error) {
      toast({ title: "Erreur", description: error, variant: "destructive" });
    }
  }, [error, toast]);

  // Rendu des vues uniquement si l'état est chargé
  const views: Record<string, React.ReactNode> = {
    today: <TodayView />,
    plan: <PlanningHub />,
    domains: <DomainsHub />,
    review: <ReviewHub />,
    evolution: <EvolutionView />,
    mk: <MkView />,
    destiny: <DestinyView />,
    monarch: <MonarchView />,
    spiritual: <SpiritualView />,
    cockpit: <CockpitView />,
    vision: <VisionView />,
    goals: <GoalsView />,
    projects: <ProjectsView />,
    finances: <FinancesView />,
    accounts: <AccountsView />,
    investments: <InvestmentsView />,
    patrimoine: <PatrimoineView />,
    decisions: <DecisionsView />,
    simulations: <SimulationsView />,
    health: <HealthView />,
    skills: <SkillsView />,
    calendar: <CalendarView />,
    diagnostics: <DiagnosticsView />,
    settings: <SettingsView />,
  };

  if (!kernelReady) return null;

  return (
    <AppShell>
      {state ? views[view] : null}
      <LifeOSOnboarding />
      <AppLockGate />
      <Toaster />
    </AppShell>
  );
}
