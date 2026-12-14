import { describe, expect, it } from "vitest";
import {
  MAX_LEVEL,
  levelForXp,
  levelProgress,
  rankForLevel,
  xpRequiredForLevel,
} from "../../src/lib/modules/xp-curve";

describe("courbe d'XP unique", () => {
  it("0 XP correspond au niveau 1, rang E", () => {
    expect(levelForXp(0)).toBe(1);
    expect(rankForLevel(1)).toBe("E");
    expect(levelProgress(0)).toMatchObject({ level: 1, rank: "E", floor: 0, next: 100, percent: 0 });
  });

  it("franchit les paliers exactement au seuil", () => {
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(500)).toBe(10);
    expect(levelForXp(599)).toBe(10);
    expect(levelForXp(600)).toBe(11);
    expect(levelForXp(2000)).toBe(25);
    expect(levelForXp(2120)).toBe(26);
    expect(levelForXp(5200)).toBe(51);
    expect(levelForXp(10666)).toBe(76);
    expect(levelForXp(21000)).toBe(91);
  });

  it("attribue les rangs aux niveaux 11/26/51/76/91", () => {
    expect([10, 11, 25, 26, 50, 51, 75, 76, 90, 91].map(rankForLevel)).toEqual([
      "E", "D", "D", "C", "C", "B", "B", "A", "A", "S",
    ]);
  });

  it("est strictement croissante et plafonnée au niveau maximum", () => {
    for (let level = 2; level <= MAX_LEVEL; level++) {
      expect(xpRequiredForLevel(level)).toBeGreaterThan(xpRequiredForLevel(level - 1));
    }
    expect(levelForXp(10_000_000)).toBe(MAX_LEVEL);
    expect(levelProgress(10_000_000).percent).toBe(100);
  });

  it("calcule la progression dans le niveau", () => {
    // Niveau 2 : de 100 à 150 XP.
    expect(levelProgress(125)).toMatchObject({ level: 2, inLevel: 25, span: 50, percent: 50 });
  });

  it("neutralise les valeurs invalides", () => {
    expect(levelForXp(-50)).toBe(1);
    expect(levelForXp(Number.NaN)).toBe(1);
  });
});
