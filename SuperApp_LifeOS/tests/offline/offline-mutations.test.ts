// Tests des correctifs Phase 0 / Phase 1 :
//  1. mutations offline « yearPlan » et « goalSuggestion » (auparavant perdues en mode APK)
//  2. activation conditionnelle de l'intercepteur fetch (mode APK uniquement)
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getLocalState,
  mutateLocalState,
  shouldUseOfflineBackend,
} from "../../src/lib/lifeos/local-backend";
import type { StorageLike } from "../../src/lib/lifeos/kernel-storage";

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function stubBrowserWindow(extra: Record<string, unknown> = {}) {
  const storage = new MemoryStorage();
  vi.stubGlobal("window", { localStorage: storage, ...extra });
  return storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Backend offline — mutations yearPlan", () => {
  it("crée une fiche d'année puis la met à jour sans dupliquer", () => {
    stubBrowserWindow();
    // L'état offline initial sème les fiches 2027 → 2035 (2035 y compris).
    const seededCount = getLocalState().yearPlans.length;
    expect(seededCount).toBeGreaterThan(0);

    const created = mutateLocalState("yearPlan", "create", undefined, {
      year: 2035,
      vision: "Indépendance financière",
      targetIncome: 12_000_000,
      targetNetWorth: 90_000_000,
      majorProjects: null,
    });
    expect(created.ok).toBe(true);

    let state = getLocalState();
    const plan = state.yearPlans.find((y) => y.year === 2035);
    expect(plan?.vision).toBe("Indépendance financière");
    expect(plan?.targetIncome).toBe(12_000_000);

    // Un second « create » sur la même année met à jour au lieu de dupliquer
    // (miroir de l'API serveur).
    const updated = mutateLocalState("yearPlan", "create", undefined, {
      year: 2035,
      targetNetWorth: 120_000_000,
      skillsFocus: "Trading",
    });
    expect(updated.ok).toBe(true);
    state = getLocalState();
    expect(state.yearPlans.filter((y) => y.year === 2035)).toHaveLength(1);
    expect(state.yearPlans).toHaveLength(seededCount); // aucune duplication
    expect(state.yearPlans.find((y) => y.year === 2035)?.targetNetWorth).toBe(
      120_000_000
    );
    expect(plan?.vision).toBe("Indépendance financière"); // non écrasé
    expect(state.yearPlans.find((y) => y.year === 2035)?.skillsFocus).toBe(
      "Trading"
    );
  });

  it("refuse une fiche d'année sans année", () => {
    stubBrowserWindow();
    const res = mutateLocalState("yearPlan", "create", undefined, {
      vision: "Sans année",
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe("Année requise");
  });
});

describe("Backend offline — goalSuggestion (accepter / refuser / reporter)", () => {
  it("applique les trois décisions sur un objectif suggéré", () => {
    stubBrowserWindow();
    const created = mutateLocalState("goal", "create", undefined, {
      title: "Fonds d'urgence",
      isSuggested: true,
      suggestedState: "PENDING",
      year: 2027,
    });
    expect(created.ok).toBe(true);
    const goalId = created.id;
    expect(goalId).toBeTruthy();

    // Accepter
    const accepted = mutateLocalState("goalSuggestion", "custom", goalId, {
      state: "ACCEPTED",
    });
    expect(accepted.ok).toBe(true);
    let goal = getLocalState().goals.find((g) => g.id === goalId);
    expect(goal?.suggestedState).toBe("ACCEPTED");
    expect(goal?.status).toBe("A_PLANIFIER");

    // Reporter d'un an
    const postponed = mutateLocalState("goalSuggestion", "custom", goalId, {
      state: "POSTPONED",
    });
    expect(postponed.ok).toBe(true);
    goal = getLocalState().goals.find((g) => g.id === goalId);
    expect(goal?.year).toBe(2028);
    expect(goal?.status).toBe("REPORTE");

    // Refuser
    const refused = mutateLocalState("goalSuggestion", "custom", goalId, {
      state: "REFUSED",
    });
    expect(refused.ok).toBe(true);
    goal = getLocalState().goals.find((g) => g.id === goalId);
    expect(goal?.suggestedState).toBe("REFUSED");
    expect(goal?.status).toBe("ANNULE");
  });

  it("rejette un état de décision inconnu", () => {
    stubBrowserWindow();
    const res = mutateLocalState("goalSuggestion", "custom", "goal_x", {
      state: "INCONNU",
    });
    expect(res.ok).toBe(false);
  });
});

describe("Backend offline — activation conditionnelle de l'intercepteur fetch", () => {
  it("reste désactivé dans un navigateur web classique (backend réel utilisé)", () => {
    stubBrowserWindow(); // pas de window.Capacitor
    expect(shouldUseOfflineBackend()).toBe(false);
  });

  it("s'active sur la plateforme native Capacitor (APK)", () => {
    stubBrowserWindow({ Capacitor: { isNativePlatform: () => true } });
    expect(shouldUseOfflineBackend()).toBe(true);
  });

  it("reste désactivé côté serveur (SSR / Node)", () => {
    // window non défini : aucune interception côté serveur
    expect(shouldUseOfflineBackend()).toBe(false);
  });
});
