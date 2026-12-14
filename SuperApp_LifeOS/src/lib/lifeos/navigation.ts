// Life OS — Registre unique de navigation
//
// Source de vérité pour chaque vue : libellé, libellé court (barre mobile),
// icône, description et espace d'appartenance. La barre latérale, le menu
// mobile, les hubs, la recherche et les en-têtes de page lisent tous ce
// registre : un module ne doit plus définir son propre titre ou son icône.
import type { LucideIcon } from "lucide-react";
import {
  Brain,
  CalendarClock,
  CalendarDays,
  CircleHelp,
  ClipboardCheck,
  Crown,
  FlaskConical,
  FolderKanban,
  Gauge,
  GraduationCap,
  HeartPulse,
  Landmark,
  LayoutGrid,
  MoonStar,
  Orbit,
  Scale,
  Settings,
  Sprout,
  Stethoscope,
  Sun,
  Target,
  Telescope,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ViewId } from "./constants";

export type NavSectionId =
  | "essentiel"
  | "planifier"
  | "grandir"
  | "esprit"
  | "finances"
  | "systeme";

export interface NavItem {
  id: ViewId;
  label: string;
  /** Libellé de la barre de navigation mobile (≤ 9 caractères). */
  shortLabel?: string;
  description: string;
  icon: LucideIcon;
  section: NavSectionId;
}

export interface NavSection {
  id: NavSectionId;
  label: string;
  items: ViewId[];
}

export const NAV_ITEMS: Record<ViewId, NavItem> = {
  // --- Essentiel : les quatre portes d'entrée -------------------------------
  today: {
    id: "today",
    label: "Aujourd'hui",
    shortLabel: "Jour",
    description: "Priorités, quêtes, prières et finances du jour en un coup d'œil.",
    icon: Sun,
    section: "essentiel",
  },
  plan: {
    id: "plan",
    label: "Planifier",
    description: "Vision, objectifs, projets et calendrier réunis dans un seul parcours.",
    icon: CalendarClock,
    section: "essentiel",
  },
  domains: {
    id: "domains",
    label: "Domaines",
    description: "Les piliers de ta vie, chacun avec sa profondeur, sur un même noyau.",
    icon: LayoutGrid,
    section: "essentiel",
  },
  review: {
    id: "review",
    label: "Bilan",
    description: "Un bilan transversal pour voir, apprendre et ajuster.",
    icon: ClipboardCheck,
    section: "essentiel",
  },

  // --- Planifier -------------------------------------------------------------
  vision: {
    id: "vision",
    label: "Vision",
    description: "Où je vais : revenus, patrimoine, épargne, projets, compétences, santé, famille, immobilier.",
    icon: Telescope,
    section: "planifier",
  },
  goals: {
    id: "goals",
    label: "Objectifs",
    description: "Vision → objectif annuel → projet → jalons → actions.",
    icon: Target,
    section: "planifier",
  },
  projects: {
    id: "projects",
    label: "Projets",
    description: "Financement multi-sources · jalons · progression physique et financière.",
    icon: FolderKanban,
    section: "planifier",
  },
  calendar: {
    id: "calendar",
    label: "Calendrier",
    description: "Actions, évolution, objectifs, projets et échéances financières au même endroit.",
    icon: CalendarDays,
    section: "planifier",
  },
  mk: {
    id: "mk",
    label: "Focus MK",
    description: "Une priorité, quatre blocs : exécution quotidienne, maturation des idées, projets limités.",
    icon: Brain,
    section: "planifier",
  },
  destiny: {
    id: "destiny",
    label: "Mon Astre",
    description: "Lecture locale de la grille personnelle : jour, mois, âge et moment de la journée.",
    icon: Orbit,
    section: "planifier",
  },

  // --- Grandir ---------------------------------------------------------------
  evolution: {
    id: "evolution",
    label: "Évolution",
    description: "141 actions, trois focus maximum, progression par XP.",
    icon: Sprout,
    section: "grandir",
  },
  monarch: {
    id: "monarch",
    label: "Royaume",
    description: "Quêtes, statistiques, rangs et discipline au quotidien.",
    icon: Crown,
    section: "grandir",
  },
  health: {
    id: "health",
    label: "Santé",
    description: "Suivi simple et non médical : poids, sport, sommeil, habitudes.",
    icon: HeartPulse,
    section: "grandir",
  },
  skills: {
    id: "skills",
    label: "Compétences",
    description: "Formations, certifications, langues — niveaux et progression.",
    icon: GraduationCap,
    section: "grandir",
  },

  // --- Esprit ----------------------------------------------------------------
  spiritual: {
    id: "spiritual",
    label: "Misbaha",
    description: "Horaires calculés sur l'appareil · tasbih persistant · intentions privées.",
    icon: MoonStar,
    section: "esprit",
  },

  // --- Finances --------------------------------------------------------------
  cockpit: {
    id: "cockpit",
    label: "Cockpit",
    description: "Où j'en suis · combien je possède · où va mon argent · que prioriser.",
    icon: Gauge,
    section: "finances",
  },
  finances: {
    id: "finances",
    label: "Budget",
    description: "Budget prévisionnel vs réel · six poches · enveloppes · charges · clôture.",
    icon: Wallet,
    section: "finances",
  },
  accounts: {
    id: "accounts",
    label: "Comptes",
    description: "Solde = solde initial + entrées − sorties.",
    icon: Landmark,
    section: "finances",
  },
  investments: {
    id: "investments",
    label: "Investissements",
    description: "Portefeuille BRVM réel · calculateurs · copy trading · autres placements — jamais mélangés.",
    icon: TrendingUp,
    section: "finances",
  },
  patrimoine: {
    id: "patrimoine",
    label: "Patrimoine",
    description: "Actifs − passifs · où se trouve ton argent · évolution dans le temps.",
    icon: Scale,
    section: "finances",
  },
  decisions: {
    id: "decisions",
    label: "Décisions",
    description: "« Puis-je me le permettre ? » — liquidités, charges, fonds d'urgence, projets et objectifs.",
    icon: CircleHelp,
    section: "finances",
  },
  simulations: {
    id: "simulations",
    label: "Simulations",
    description: "Investissement · changement de revenu · arbitrage entre objectifs — hypothèses toujours affichées.",
    icon: FlaskConical,
    section: "finances",
  },

  // --- Système ---------------------------------------------------------------
  settings: {
    id: "settings",
    label: "Paramètres",
    description: "Salaire, fonds d'urgence, mode, catégories, sécurité et sauvegarde.",
    icon: Settings,
    section: "systeme",
  },
  diagnostics: {
    id: "diagnostics",
    label: "Diagnostic",
    description: "Contrôle local du stockage, des sauvegardes, du mode hors ligne et des rappels.",
    icon: Stethoscope,
    section: "systeme",
  },
};

export const NAV_SECTIONS: NavSection[] = [
  { id: "essentiel", label: "Essentiel", items: ["today", "plan", "domains", "review"] },
  {
    id: "planifier",
    label: "Planifier",
    items: ["vision", "goals", "projects", "calendar", "mk", "destiny"],
  },
  { id: "grandir", label: "Grandir", items: ["evolution", "monarch", "health", "skills"] },
  { id: "esprit", label: "Esprit", items: ["spiritual"] },
  {
    id: "finances",
    label: "Finances",
    items: ["cockpit", "finances", "accounts", "investments", "patrimoine", "decisions", "simulations"],
  },
  { id: "systeme", label: "Système", items: ["settings", "diagnostics"] },
];

export function navItem(view: ViewId): NavItem {
  return NAV_ITEMS[view];
}

export function navSection(view: ViewId): NavSection {
  const section = NAV_SECTIONS.find((candidate) => candidate.id === NAV_ITEMS[view].section);
  return section ?? NAV_SECTIONS[0];
}
