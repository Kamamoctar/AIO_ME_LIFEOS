"use client";

import {
  BarChart3,
  CheckCircle2,
  FolderKanban,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useLifeOS } from "@/lib/lifeos/store";
import type { ViewId } from "@/lib/lifeos/constants";
import { NAV_ITEMS } from "@/lib/lifeos/navigation";
import { PageHeader } from "@/components/lifeos/page-header";
import { getTodayEntry, useUnifiedModules } from "@/lib/modules/store";
import { initialDailyQuests } from "@/data/monarch-seed";
import { buildWeeklyLifeReview } from "@/lib/lifeos/intelligence";

const REVIEW_FIELDS = ["win", "friction", "nextFocus"] as const;

interface HubLink {
  view: ViewId;
  value?: string;
}

function HubGrid({ links }: { links: HubLink[] }) {
  const setView = useLifeOS((store) => store.setView);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((link) => {
        const { label, description, icon: Icon } = NAV_ITEMS[link.view];
        return (
          <button key={link.view} onClick={() => setView(link.view)} className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Card className="h-full transition hover:border-primary/50 hover:shadow-sm">
              <CardContent className="flex h-full items-start gap-3 pt-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><strong>{label}</strong>{link.value && <Badge variant="secondary">{link.value}</Badge>}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span>
                </span>
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}

export function PlanningHub() {
  const state = useLifeOS((store) => store.state);
  const modules = useUnifiedModules((store) => store.data);
  const activeGoals = state?.goals.filter((goal) => !["TERMINE", "ANNULE"].includes(goal.status)).length ?? 0;
  const activeProjects = (state?.projects.filter((project) => !project.archived && !["TERMINE", "ANNULE"].includes(project.status)).length ?? 0)
    + modules.mk.projects.filter((project) => project.state === "ACTIVE").length;
  const pendingActions = state?.actions.filter((action) => !action.done).length ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader view="plan" />
      <HubGrid links={[
        { view: "vision" },
        { view: "goals", value: String(activeGoals) },
        { view: "projects", value: String(activeProjects) },
        { view: "calendar", value: String(pendingActions) },
        { view: "mk" },
        { view: "destiny" },
      ]} />
    </div>
  );
}

export function DomainsHub() {
  const state = useLifeOS((store) => store.state);
  const modules = useUnifiedModules((store) => store.data);
  const today = getTodayEntry(modules);
  return (
    <div className="space-y-5">
      <PageHeader view="domains" />
      <HubGrid links={[
        { view: "evolution", value: `${modules.evolution.activeActionCodes.length}/3` },
        { view: "monarch", value: `${today.questDone.length}` },
        { view: "spiritual", value: `${today.prayersDone.length}/5` },
        { view: "finances", value: String(state?.accounts.length ?? 0) },
        { view: "health", value: String(state?.healthMetrics.length ?? 0) },
        { view: "skills", value: String(state?.skills.length ?? 0) },
      ]} />
    </div>
  );
}

export function ReviewHub() {
  const state = useLifeOS((store) => store.state);
  const modules = useUnifiedModules((store) => store.data);
  const today = getTodayEntry(modules);
  const rituals = [...today.morningRituals, ...today.eveningRituals].filter(Boolean).length;
  const dailyScore = Math.round(((today.questDone.length / initialDailyQuests.length) * 0.45 + (today.prayersDone.length / 5) * 0.35 + (rituals / 8) * 0.2) * 100);
  const recentEvents = modules.events.slice(0, 8);
  const setGuidedReview = useUnifiedModules((store) => store.setGuidedReview);
  const weekly = buildWeeklyLifeReview(modules, state ? new Date(state.today) : new Date());

  return (
    <div className="space-y-5">
      <PageHeader view="review" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="pt-5"><BarChart3 className="size-5 text-primary" /><p className="mt-2 text-2xl font-black">{dailyScore}%</p><p className="text-xs text-muted-foreground">score du jour</p><Progress className="mt-3" value={dailyScore} /></CardContent></Card>
        <Card><CardContent className="pt-5"><CheckCircle2 className="size-5 text-emerald-500" /><p className="mt-2 text-2xl font-black">{modules.monarch.xpTotal}</p><p className="text-xs text-muted-foreground">XP unifiés</p></CardContent></Card>
        <Card><CardContent className="pt-5"><FolderKanban className="size-5 text-amber-500" /><p className="mt-2 text-2xl font-black">{state?.actions.filter((action) => !action.done).length ?? 0}</p><p className="text-xs text-muted-foreground">actions ouvertes</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Revue guidée · 7 jours</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <ReviewMetric label="Quêtes" value={`${weekly.questRate}%`} />
            <ReviewMetric label="Prières" value={`${weekly.prayerRate}%`} />
            <ReviewMetric label="Rituels" value={`${weekly.ritualRate}%`} />
            <ReviewMetric label="Évolution" value={String(weekly.evolutionDone)} />
            <ReviewMetric label="XP gagnés" value={String(weekly.xpEarned)} />
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {REVIEW_FIELDS.map((field, index) => (
              <label key={field} className="text-xs font-medium">{weekly.prompts[index]}
                <Textarea className="mt-2" rows={4} value={modules.mk.guidedReview[field]} onChange={(event) => setGuidedReview(field, event.target.value)} placeholder="Écris une réponse concrète…" />
              </label>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Journal d’activité unifié</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recentEvents.length === 0 ? <p className="text-sm text-muted-foreground">Les prochaines actions validées apparaîtront ici.</p> : recentEvents.map((event) => (
            <div key={event.id} className="flex items-center gap-3 rounded-lg border p-3"><Badge variant="outline">{event.source}</Badge><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{event.title}</p><p className="text-[11px] text-muted-foreground">{new Date(event.createdAt).toLocaleString("fr-FR")}</p></div>{event.xp > 0 && <strong className="text-xs text-primary">+{event.xp} XP</strong>}</div>
          ))}
        </CardContent>
      </Card>
      <HubGrid links={[
        { view: "cockpit" },
        { view: "mk" },
        { view: "monarch" },
      ]} />
    </div>
  );
}

function ReviewMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border bg-muted/30 p-3"><p className="text-lg font-black text-primary">{value}</p><p className="text-[10px] text-muted-foreground">{label}</p></div>;
}
