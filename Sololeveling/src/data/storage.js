import {
  initialPlayer,
  initialStats,
  initialDailyQuests,
  initialWeeklyQuests,
  initialMonthlyBoss,
  initialBusinessProjects,
  initialWorkouts,
  initialHandstandLevels,
  initialBooks,
  initialTitles,
  initialRewards,
  initialBudget
} from './seedData.js';

const STORAGE_KEY = 'silent_monarch_data_v1';
const RECOVERY_KEY = 'silent_monarch_data_v1_recovery';

// Clé de date LOCALE (AAAA-MM-JJ) — les resets quotidiens et les pénalités
// doivent basculer à minuit HEURE LOCALE, pas à minuit UTC (bug corrigé :
// auparavant new Date().toISOString() renvoyait la date UTC).
export function localDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function xpRequiredForLevel(level) {
  if (level <= 10) return 50 * level;
  if (level <= 25) return 500 + (100 * (level - 10));
  if (level <= 50) return 2000 + (120 * (level - 25));
  if (level <= 75) return 5000 + (200 * (level - 50));
  if (level <= 90) return 10000 + (666 * (level - 75));
  return 20000 + (1000 * (level - 90));
}

export function calculateLevelAndRank(xpTotal) {
  let level = 1;
  while (level < 100 && xpTotal >= xpRequiredForLevel(level + 1)) {
    level++;
  }

  let rank = 'E';
  if (level >= 91) rank = 'S';
  else if (level >= 76) rank = 'A';
  else if (level >= 51) rank = 'B';
  else if (level >= 26) rank = 'C';
  else if (level >= 11) rank = 'D';
  else rank = 'E';

  const xpCurrentLevelFloor = level === 1 ? 0 : xpRequiredForLevel(level);
  const xpNextLevelTarget = xpRequiredForLevel(level + 1);

  return { level, rank, xpCurrentLevelFloor, xpNextLevelTarget };
}

function defaultSections() {
  return {
    player: { ...initialPlayer },
    stats: JSON.parse(JSON.stringify(initialStats)),
    dailyQuests: JSON.parse(JSON.stringify(initialDailyQuests)),
    weeklyQuests: JSON.parse(JSON.stringify(initialWeeklyQuests)),
    monthlyBoss: JSON.parse(JSON.stringify(initialMonthlyBoss)),
    businessProjects: JSON.parse(JSON.stringify(initialBusinessProjects)),
    workouts: JSON.parse(JSON.stringify(initialWorkouts)),
    handstandLevels: JSON.parse(JSON.stringify(initialHandstandLevels)),
    books: JSON.parse(JSON.stringify(initialBooks)),
    titles: JSON.parse(JSON.stringify(initialTitles)),
    rewards: JSON.parse(JSON.stringify(initialRewards)),
    budget: JSON.parse(JSON.stringify(initialBudget)),
    prayers: {
      date: localDateKey(),
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false
    },
    tasbihCount: 0,
    quranVerses: [],
    journalEntries: [],
    reviews: {
      weekly: [],
      monthly: []
    },
    history: [],
    lastPenaltyNotice: null
  };
}

// Fusionne des données existantes (sauvegarde locale ou import) avec les
// sections par défaut : toute section manquante ou invalide est complétée,
// les données valides ne sont jamais écrasées.
export function mergeWithDefaults(data) {
  const defaults = defaultSections();
  if (!data || typeof data !== 'object' || Array.isArray(data)) return defaults;

  const merged = { ...defaults, ...data };
  merged.player = {
    ...defaults.player,
    ...(data.player && typeof data.player === 'object' ? data.player : {})
  };
  merged.reviews = {
    ...defaults.reviews,
    ...(data.reviews && typeof data.reviews === 'object' ? data.reviews : {})
  };
  merged.prayers = {
    ...defaults.prayers,
    ...(data.prayers && typeof data.prayers === 'object' ? data.prayers : {})
  };
  if (!Array.isArray(merged.dailyQuests)) merged.dailyQuests = defaults.dailyQuests;
  if (!Array.isArray(merged.weeklyQuests)) merged.weeklyQuests = defaults.weeklyQuests;
  if (!Array.isArray(merged.quranVerses)) merged.quranVerses = [];
  if (!Array.isArray(merged.journalEntries)) merged.journalEntries = [];
  if (!Array.isArray(merged.history)) merged.history = [];
  if (typeof merged.tasbihCount !== 'number') merged.tasbihCount = 0;
  return merged;
}

// Valide une sauvegarde avant import : structure minimale reconnue.
export function isValidMonarchData(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      data.player &&
      typeof data.player === 'object' &&
      typeof data.player.xpTotal === 'number' &&
      Array.isArray(data.dailyQuests) &&
      data.stats &&
      typeof data.stats === 'object'
  );
}

export function loadStoredData() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    console.error('localStorage inaccessible', err);
    return createDefaultData();
  }
  if (!raw) return createDefaultData();

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    // JSON illisible : conserver une copie de récupération AVANT toute
    // réinitialisation — ne jamais écraser silencieusement (bug corrigé :
    // la réinitialisation automatique détruisait la sauvegarde).
    console.error('Sauvegarde illisible — copie de récupération conservée', err);
    try {
      localStorage.setItem(RECOVERY_KEY, raw);
    } catch (e) {
      // Quota dépassé : rien de plus à faire.
    }
    return createDefaultData();
  }

  const merged = mergeWithDefaults(data);
  try {
    return checkDailyReset(merged);
  } catch (err) {
    // Le reset quotidien ne doit jamais détruire les données.
    console.error('Erreur lors du reset quotidien — données conservées telles quelles', err);
    return merged;
  }
}

export function saveStoredData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to localStorage', err);
  }
}

export function createDefaultData() {
  const data = defaultSections();
  data.player.lastActiveDate = localDateKey();
  data.prayers.date = localDateKey();
  saveStoredData(data);
  return data;
}

export function checkDailyReset(data) {
  const today = localDateKey();
  const lastActive = data.player.lastActiveDate;

  // Première utilisation (ou date perdue) : pas de pénalité.
  if (!lastActive) {
    data.player.lastActiveDate = today;
    data.prayers = { ...data.prayers, date: today };
    saveStoredData(data);
    return data;
  }

  if (lastActive === today) {
    return data;
  }

  // Days have passed! Calculate missed quests & streaks
  let missedQuests = 0;
  let penaltyApplied = 0;

  data.dailyQuests.forEach(q => {
    if (!q.completed) {
      missedQuests++;
      // -5 XP penalty in that stat and total
      const statCode = q.stat;
      if (data.stats[statCode]) {
        data.stats[statCode].xp = Math.max(0, data.stats[statCode].xp - 5);
      }
      penaltyApplied += 5;
    }
  });

  data.player.xpTotal = Math.max(0, data.player.xpTotal - penaltyApplied);

  // Recalculate level
  const calc = calculateLevelAndRank(data.player.xpTotal);
  data.player.level = calc.level;
  data.player.rank = calc.rank;

  // Streak Quests check (if >= 80% completed previous day)
  const completedCount = data.dailyQuests.filter(q => q.completed).length;
  if (completedCount >= 8) {
    data.player.streakQuests += 1;
    // 7-day bonus
    if (data.player.streakQuests % 7 === 0) {
      data.player.xpTotal += 20;
    }
  } else {
    data.player.streakQuests = 0;
  }

  // Reset checkboxes for today
  data.dailyQuests.forEach(q => {
    q.completed = false;
    if (q.subtasks) {
      q.subtasks.forEach(st => st.completed = false);
    }
  });

  // Reset prayers for today
  data.prayers = {
    date: today,
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false
  };

  // Record penalty notice if any
  if (penaltyApplied > 0) {
    data.lastPenaltyNotice = {
      date: today,
      missed: missedQuests,
      penalty: penaltyApplied
    };
  }

  data.player.lastActiveDate = today;
  saveStoredData(data);
  return data;
}

export function exportBackupJSON(data) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `silent_monarch_backup_${localDateKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
