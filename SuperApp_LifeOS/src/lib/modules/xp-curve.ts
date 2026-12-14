// LifeOS — Courbe d'expérience unique (TASK-022)
//
// Seule définition du niveau et du rang dans toute l'application. Portée 1:1
// depuis l'application d'origine (Sololeveling/src/data/storage.js) pour qu'un
// même total d'XP affiche le même niveau partout, y compris après import.

export type Rank = "E" | "D" | "C" | "B" | "A" | "S";

export const MAX_LEVEL = 100;

/** XP total nécessaire pour atteindre `level` (le niveau 1 démarre à 0 XP). */
export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level <= 10) return 50 * level;
  if (level <= 25) return 500 + 100 * (level - 10);
  if (level <= 50) return 2000 + 120 * (level - 25);
  if (level <= 75) return 5000 + 200 * (level - 50);
  if (level <= 90) return 10000 + 666 * (level - 75);
  return 20000 + 1000 * (level - 90);
}

export function levelForXp(xpTotal: number): number {
  const xp = Number.isFinite(xpTotal) ? Math.max(0, xpTotal) : 0;
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpRequiredForLevel(level + 1)) level++;
  return level;
}

export function rankForLevel(level: number): Rank {
  if (level >= 91) return "S";
  if (level >= 76) return "A";
  if (level >= 51) return "B";
  if (level >= 26) return "C";
  if (level >= 11) return "D";
  return "E";
}

export interface LevelProgress {
  level: number;
  rank: Rank;
  /** XP total au début du niveau courant. */
  floor: number;
  /** XP total requis pour le niveau suivant (= floor au niveau maximum). */
  next: number;
  /** XP gagnés dans le niveau courant. */
  inLevel: number;
  /** XP nécessaires pour passer le niveau (0 au niveau maximum). */
  span: number;
  /** Progression dans le niveau, de 0 à 100. */
  percent: number;
}

export function levelProgress(xpTotal: number): LevelProgress {
  const xp = Number.isFinite(xpTotal) ? Math.max(0, xpTotal) : 0;
  const level = levelForXp(xp);
  const floor = xpRequiredForLevel(level);
  const next = level >= MAX_LEVEL ? floor : xpRequiredForLevel(level + 1);
  const span = next - floor;
  const inLevel = xp - floor;
  return {
    level,
    rank: rankForLevel(level),
    floor,
    next,
    inLevel,
    span,
    percent: span > 0 ? Math.min(100, Math.round((inLevel / span) * 100)) : 100,
  };
}
