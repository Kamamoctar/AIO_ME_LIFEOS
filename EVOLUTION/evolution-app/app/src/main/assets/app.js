(() => {
  'use strict';

  const STORAGE_KEY = 'zone-evolution-state-v1';
  const DOMAIN_LABELS = {
    '1': 'Personnel',
    '2': 'Religieux',
    '3': 'Professionnel',
    '4': 'Financier',
    '5': 'Relations'
  };
  const DOMAIN_ICONS = { '1': '◐', '2': '✦', '3': '◆', '4': '◈', '5': '♥' };
  const SCREEN_TITLES = {
    home: 'Aujourd’hui', catalog: 'Catalogue', progress: 'Ma progression',
    projects: 'Ma carte', review: 'Mon bilan'
  };
  const MODE_LABELS = {
    full: 'Version complète', minimum: 'Version minimale', skipped: 'Non faite'
  };
  const BADGES = [
    { id: 'first', icon: '✦', title: 'Premier pas', detail: '1 action consignée', test: s => s.positiveLogs >= 1 },
    { id: 'five', icon: '◆', title: 'Élan', detail: '5 actions consignées', test: s => s.positiveLogs >= 5 },
    { id: 'week', icon: '7', title: 'Sept jours', detail: 'Série de 7 jours', test: s => s.streak >= 7 },
    { id: 'xp50', icon: '⚡', title: '50 XP', detail: '50 XP gagnés', test: s => s.xp >= 50 },
    { id: 'steady', icon: '◎', title: 'Régularité', detail: '25 actions consignées', test: s => s.positiveLogs >= 25 },
    { id: 'builder', icon: '▣', title: 'Bâtisseur', detail: '1 changement consolidé', test: s => s.consolidated >= 1 }
  ];

  const actions = Array.isArray(window.ACTIONS) ? window.ACTIONS : [];
  const byCode = new Map(actions.map(action => [action.code, action]));
  const ui = { screen: 'home', query: '', domain: '', calendarOffset: 0, mapDomain: '', reviewCode: null, recurringOnly: false };
  let toastTimer;
  let loadedFromNative = false;

  const blankState = () => ({
    version: 2,
    profile: { name: '', why: '', onboardingDone: false },
    activeCodes: [],
    activeCode: null,
    activeGoals: {},
    activeActivatedAt: {},
    activatedAt: null,
    activeWeeklyGoal: null,
    recurringCodes: [],
    recurrenceOverrides: {},
    logs: [],
    statuses: {},
    reviews: [],
    settings: { weeklyGoal: 5, reminderEnabled: false, reminderTime: '19:00', reminderDays: [1,2,3,4,5,6,7] }
  });

  let state = loadState();

  function loadState() {
    try {
      let raw = '';
      if (window.AndroidBridge && window.AndroidBridge.loadState) {
        raw = window.AndroidBridge.loadState() || '';
        loadedFromNative = Boolean(raw);
      }
      if (!raw) raw = localStorage.getItem(STORAGE_KEY) || '';
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return blankState();

      let activeCodes = Array.isArray(parsed.activeCodes) ? parsed.activeCodes : [];
      if (!activeCodes.length && parsed.activeCode) {
        activeCodes = [parsed.activeCode];
      }
      activeCodes = activeCodes.slice(0, 3);

      const activeGoals = parsed.activeGoals && typeof parsed.activeGoals === 'object' ? parsed.activeGoals : {};
      if (parsed.activeCode && parsed.activeWeeklyGoal && !activeGoals[parsed.activeCode]) {
        activeGoals[parsed.activeCode] = parsed.activeWeeklyGoal;
      }

      const activeActivatedAt = parsed.activeActivatedAt && typeof parsed.activeActivatedAt === 'object' ? parsed.activeActivatedAt : {};
      if (parsed.activeCode && parsed.activatedAt && !activeActivatedAt[parsed.activeCode]) {
        activeActivatedAt[parsed.activeCode] = parsed.activatedAt;
      }

      const recurringCodes = Array.isArray(parsed.recurringCodes) ? parsed.recurringCodes : [];
      const recurrenceOverrides = parsed.recurrenceOverrides && typeof parsed.recurrenceOverrides === 'object' ? parsed.recurrenceOverrides : {};

      const legacyActive = activeCodes[0] || null;

      return {
        ...blankState(),
        ...parsed,
        version: 2,
        activeCodes,
        activeCode: legacyActive,
        activeGoals,
        activeActivatedAt,
        activeWeeklyGoal: legacyActive ? (activeGoals[legacyActive] || parsed.activeWeeklyGoal || 5) : null,
        activatedAt: legacyActive ? (activeActivatedAt[legacyActive] || parsed.activatedAt || null) : null,
        recurringCodes,
        recurrenceOverrides,
        profile: { name: '', why: '', onboardingDone: false, ...(parsed.profile || {}) },
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        statuses: parsed.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        settings: { weeklyGoal: 5, reminderEnabled: false, reminderTime: '19:00', reminderDays: [1,2,3,4,5,6,7], ...(parsed.settings || {}) }
      };
    } catch (_) {
      return blankState();
    }
  }

  function saveState() {
    state.activeCode = state.activeCodes[0] || null;
    state.activeWeeklyGoal = state.activeCode ? (state.activeGoals[state.activeCode] || state.settings.weeklyGoal || 5) : null;
    state.activatedAt = state.activeCode ? (state.activeActivatedAt[state.activeCode] || null) : null;

    const payload = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, payload);
    if (window.AndroidBridge && window.AndroidBridge.saveState) {
      const titles = state.activeCodes
        .map(c => byCode.get(c))
        .filter(Boolean)
        .map(a => a.action);
      const activeTitle = titles.length === 0
        ? ''
        : titles.length === 1
          ? titles[0]
          : `Focus (${titles.length}/3) : ${titles.join(' • ')}`;
      window.AndroidBridge.saveState(payload, activeTitle, totalXp());
      loadedFromNative = true;
    }
  }

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseLocalDate(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  }

  function formatDate(key, options = { day: 'numeric', month: 'short' }) {
    return new Intl.DateTimeFormat('fr-FR', options).format(parseLocalDate(key));
  }

  function totalXp() {
    return state.logs.reduce((sum, log) => sum + Number(log.xp || 0), 0);
  }

  function positiveLogs() {
    return state.logs.filter(log => Number(log.xp) > 0);
  }

  function currentStreak() {
    const dates = new Set(positiveLogs().map(log => log.date));
    if (!dates.size) return 0;
    let cursor = new Date();
    if (!dates.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (dates.has(localDateKey(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }

  function levelInfo() {
    const xp = totalXp();
    const size = 50;
    const level = Math.floor(xp / size) + 1;
    const inside = xp % size;
    return { xp, level, inside, size, remaining: size - inside, percent: Math.round(inside / size * 100) };
  }

  function weekStart(date = new Date()) {
    const result = new Date(date);
    const day = (result.getDay() + 6) % 7;
    result.setDate(result.getDate() - day);
    result.setHours(12, 0, 0, 0);
    return result;
  }

  function thisWeekLogs(code) {
    const start = weekStart();
    const end = new Date(start); end.setDate(end.getDate() + 7);
    return positiveLogs().filter(log => {
      const date = parseLocalDate(log.date);
      const matchesDate = date >= start && date < end;
      if (!matchesDate) return false;
      if (code) return log.code === code;
      return state.activeCodes.includes(log.code);
    });
  }

  function isInCurrentWeek(dateKey) {
    const start = weekStart();
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const date = parseLocalDate(dateKey);
    return date >= start && date < end;
  }

  function weeklyQuests() {
    const totalGoal = state.activeCodes.reduce((sum, c) => sum + (Number(state.activeGoals[c]) || 3), 0) || Math.max(1, Number(state.settings.weeklyGoal || 5));
    const activeLogs = state.logs.filter(log => state.activeCodes.includes(log.code) && isInCurrentWeek(log.date));
    const completed = activeLogs.filter(log => Number(log.xp) > 0).length;
    const minimums = activeLogs.filter(log => log.mode === 'minimum' && Number(log.xp) > 0).length;
    const reviews = state.reviews.filter(review => state.activeCodes.includes(review.code) && isInCurrentWeek(review.date)).length;
    return [
      { icon: '◎', title: 'Tenir le rythme', detail: `${Math.min(completed, totalGoal)}/${totalGoal} occurrences`, value: completed, target: totalGoal },
      { icon: '·', title: 'Honorer un petit pas', detail: `${Math.min(minimums, 1)}/1 version minimale`, value: minimums, target: 1 },
      { icon: '✓', title: 'Apprendre de la semaine', detail: `${Math.min(reviews, 1)}/1 bilan`, value: reviews, target: 1 }
    ];
  }

  function domainStats() {
    const result = {};
    Object.keys(DOMAIN_LABELS).forEach(id => { result[id] = { xp: 0, logs: 0, consolidated: 0, actions: actions.filter(action => action.domain_num === id).length }; });
    positiveLogs().forEach(log => {
      const action = byCode.get(log.code);
      if (action && result[action.domain_num]) {
        result[action.domain_num].xp += Number(log.xp);
        result[action.domain_num].logs += 1;
      }
    });
    Object.entries(state.statuses).forEach(([code, status]) => {
      const action = byCode.get(code);
      if (action && status === 'Consolidée' && result[action.domain_num]) result[action.domain_num].consolidated += 1;
    });
    Object.values(result).forEach(stats => {
      stats.level = Math.floor(stats.xp / 25) + 1;
      stats.progress = Math.round((stats.xp % 25) / 25 * 100);
    });
    return result;
  }

  function getRecurrence(action) {
    if (!action) return null;
    const freq = String(action.frequence || '').toLocaleLowerCase('fr');
    const type = action.type;
    if (/tous les 2 mois/.test(freq)) return { unit: 'month', value: 2, label: 'Tous les 2 mois', days: 60 };
    if (/trimestre|trimestrielle/.test(freq)) return { unit: 'month', value: 3, label: '1 fois / trimestre', days: 90 };
    if (/annuel/.test(freq)) return { unit: 'month', value: 12, label: '1 fois / an', days: 365 };
    if (/1 fois\/mois|1 fois\/mois au d|mensuel/.test(freq)) return { unit: 'month', value: 1, label: '1 fois / mois', days: 30 };
    if (/quinzaine/.test(freq)) return { unit: 'day', value: 14, label: '1 fois / 15 jours', days: 14 };
    if (type === 'Rendez-vous récurrent') {
      if (/semaine/.test(freq)) return { unit: 'day', value: 7, label: '1 fois / semaine', days: 7 };
      return { unit: 'month', value: 1, label: 'Rendez-vous périodique', days: 30 };
    }
    return null;
  }

  function isRecurringAction(action) {
    return Boolean(getRecurrence(action));
  }

  function addInterval(dateStr, rec) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const target = new Date(y, m - 1, d, 12);
    if (rec.unit === 'month') {
      target.setMonth(target.getMonth() + rec.value);
    } else {
      target.setDate(target.getDate() + rec.value);
    }
    return localDateKey(target);
  }

  function recurrenceStatus(action) {
    const rec = getRecurrence(action);
    if (!rec) return null;

    const actionLogs = positiveLogs()
      .filter(l => l.code === action.code)
      .sort((a, b) => b.date.localeCompare(a.date));
    const lastLog = actionLogs[0] || null;

    const override = state.recurrenceOverrides && state.recurrenceOverrides[action.code];

    let nextDueDate;
    if (override && override.nextDueDate && (!lastLog || (override.setAt || '') >= (lastLog.createdAt || ''))) {
      nextDueDate = override.nextDueDate;
    } else if (lastLog) {
      nextDueDate = addInterval(lastLog.date, rec);
    } else {
      nextDueDate = localDateKey();
    }

    const todayStr = localDateKey();
    const today = parseLocalDate(todayStr);
    const dueDate = parseLocalDate(nextDueDate);
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    let statusType = 'future';
    let statusText = '';
    let badgeLabel = '';
    let badgeClass = '';

    if (diffDays < 0) {
      statusType = 'overdue';
      const abs = Math.abs(diffDays);
      badgeLabel = `Échue (${abs} j)`;
      badgeClass = 'rec-overdue';
      statusText = `Échéance dépassée depuis ${abs} jour${abs > 1 ? 's' : ''} · À planifier ou réaliser`;
    } else if (diffDays === 0) {
      statusType = 'today';
      badgeLabel = 'Aujourd’hui';
      badgeClass = 'rec-today';
      statusText = 'Échéance aujourd’hui ! Prends le temps de la réaliser.';
    } else if (diffDays <= 7) {
      statusType = 'soon';
      badgeLabel = `Dans ${diffDays} j`;
      badgeClass = 'rec-soon';
      statusText = `Échéance proche (dans ${diffDays} jour${diffDays > 1 ? 's' : ''}) · Pense à planifier.`;
    } else {
      statusType = 'future';
      badgeLabel = `Dans ${diffDays} j`;
      badgeClass = 'rec-future';
      statusText = `Prochaine échéance le ${formatDate(nextDueDate, { day: 'numeric', month: 'long' })}`;
    }

    return {
      rec,
      lastLog,
      nextDueDate,
      diffDays,
      statusType,
      statusText,
      badgeLabel,
      badgeClass
    };
  }

  function suggestedWeeklyGoal(action) {
    if (!action) return Number(state.settings.weeklyGoal || 5);
    const frequency = String(action.frequence || '').toLocaleLowerCase('fr');
    if (/chaque jour|chaque matin|chaque soir|quotidien/.test(frequency)) return 7;
    const explicit = frequency.match(/(\d+)\s*fois\s*\/\s*semaine/);
    if (explicit) return Math.max(1, Math.min(7, Number(explicit[1])));
    if (/semaine/.test(frequency)) return 1;
    if (/quinzaine|mois|trimestre|ponctuelle|tous les 2 mois|selon|avant tout|au fil/.test(frequency)) return 1;
    return Number(state.settings.weeklyGoal || 3);
  }

  function dueStatus(goal, weekly, todayLog, action) {
    if (action && isRecurringAction(action)) {
      const recStat = recurrenceStatus(action);
      if (todayLog && Number(todayLog.xp) > 0) {
        return { complete: true, text: `Réalisée aujourd’hui (+${todayLog.xp} XP). Prochaine échéance : ${formatDate(recStat.nextDueDate)}.` };
      }
      if (recStat.statusType === 'overdue' || recStat.statusType === 'today' || recStat.statusType === 'soon') {
        return { complete: false, text: recStat.statusText };
      }
      return { complete: true, text: `${recStat.statusText} · Pas de pression cette semaine.` };
    }
    if (weekly >= goal) return { complete: true, text: 'Objectif de la semaine atteint. Consolide sans accumuler artificiellement les XP.' };
    if (todayLog && Number(todayLog.xp) > 0) return { complete: true, text: 'Petit pas réalisé aujourd’hui. Reviens à la prochaine échéance prévue.' };
    const dayIndex = (new Date().getDay() + 6) % 7;
    const daysLeft = 7 - dayIndex;
    const remaining = goal - weekly;
    const daily = action && /chaque jour|chaque matin|chaque soir|quotidien/i.test(action.frequence || '');
    if (daily || remaining >= daysLeft) return { complete: false, text: `À faire aujourd’hui · ${remaining} occurrence${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''} cette semaine.` };
    return { complete: false, text: `Disponible aujourd’hui · encore ${remaining} occurrence${remaining > 1 ? 's' : ''} avant dimanche.` };
  }

  function statusFor(code) {
    if (state.activeCodes.includes(code)) return 'En acquisition';
    return state.statuses[code] || 'Réserve';
  }

  function summaryStats() {
    return {
      xp: totalXp(),
      positiveLogs: positiveLogs().length,
      streak: currentStreak(),
      consolidated: Object.values(state.statuses).filter(v => v === 'Consolidée').length
    };
  }

  function getCompanions(targetCodes = state.activeCodes, limit = 2) {
    const activeSet = new Set(targetCodes || []);
    if (!activeSet.size) {
      return actions
        .filter(a => statusFor(a.code) === 'Réserve' && a.priority === 'P1')
        .slice(0, limit)
        .map(a => ({
          action: a,
          score: 10,
          reason: 'Action prioritaire recommandée pour démarrer'
        }));
    }

    const baseActions = [...activeSet].map(c => byCode.get(c)).filter(Boolean);
    const candidates = [];

    for (const a of actions) {
      if (activeSet.has(a.code)) continue;
      if (statusFor(a.code) === 'Consolidée') continue;

      let maxScore = 0;
      let bestReason = '';

      for (const base of baseActions) {
        let score = 0;
        let reasons = [];

        // 1. Same project (highest synergy)
        if (base.project && a.project && base.project === a.project) {
          score += 100;
          reasons.push(`Même projet : ${base.project}`);
        }

        // 2. Same section / sub-domain
        if (a.section === base.section) {
          score += 50;
          reasons.push(`Même sous-domaine : ${base.sous_domaine}`);
        } else if (a.domain_num === base.domain_num) {
          score += 15;
          reasons.push(`Même domaine : ${DOMAIN_LABELS[base.domain_num]}`);
        }

        // 3. Same axis
        if (a.axe && base.axe && a.axe === base.axe) {
          score += 25;
        }

        // 4. Complementary non-competing rhythms & types
        if (base.type === 'Habitude' && (a.type === 'Contrôle / bilan' || a.type === 'Rendez-vous récurrent')) {
          score += 30;
          reasons.push('Rythme complémentaire (bilan / hebdo)');
        } else if (base.type !== 'Habitude' && a.type === 'Habitude') {
          score += 20;
          reasons.push('Habitude quotidienne d’appui');
        }

        // 5. Morning / Evening synergy
        const fBase = String(base.frequence || '').toLowerCase();
        const fA = String(a.frequence || '').toLowerCase();
        if ((fBase.includes('matin') && fA.includes('soir')) || (fBase.includes('soir') && fA.includes('matin'))) {
          score += 30;
          reasons.push('Synergie rituel matin / soir');
        }

        // 6. Priority bonus
        if (a.priority === 'P1') score += 10;
        else if (a.priority === 'P2') score += 5;

        if (score > maxScore) {
          maxScore = score;
          bestReason = reasons[0] || 'Synergie logique';
        }
      }

      if (maxScore > 0) {
        candidates.push({ action: a, score: maxScore, reason: bestReason });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, limit);
  }

  function haptic() {
    try { if (window.AndroidBridge) window.AndroidBridge.haptic(); } catch (_) {}
  }

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function navigate(screen) {
    ui.screen = screen;
    document.querySelectorAll('.screen').forEach(el => el.classList.toggle('active', el.id === `screen-${screen}`));
    document.querySelectorAll('.bottom-nav button').forEach(el => el.classList.toggle('active', el.dataset.screen === screen));
    document.getElementById('pageTitle').textContent = SCREEN_TITLES[screen];
    renderScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAll() {
    document.getElementById('todayLabel').textContent = new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long'
    }).format(new Date());
    ['home', 'catalog', 'progress', 'projects', 'review'].forEach(renderScreen);
  }

  function renderScreen(screen) {
    if (screen === 'home') renderHome();
    if (screen === 'catalog') renderCatalog();
    if (screen === 'progress') renderProgress();
    if (screen === 'projects') renderProjects();
    if (screen === 'review') renderReview();
  }

  function renderHome() {
    const el = document.getElementById('screen-home');
    const level = levelInfo();
    const activeList = state.activeCodes.map(c => byCode.get(c)).filter(Boolean);
    const recurringList = (state.recurringCodes || [])
      .map(c => byCode.get(c))
      .filter(Boolean);

    recurringList.sort((a, b) => {
      const sa = recurrenceStatus(a);
      const sb = recurrenceStatus(b);
      return (sa ? sa.diffDays : 999) - (sb ? sb.diffDays : 999);
    });

    const totalWeekly = state.activeCodes.reduce((sum, c) => sum + thisWeekLogs(c).length, 0);
    const totalGoal = state.activeCodes.reduce((sum, c) => sum + (Number(state.activeGoals[c]) || 3), 0) || Number(state.settings.weeklyGoal || 5);
    const quests = weeklyQuests();
    const stars = quests.filter(quest => quest.value >= quest.target).length;
    const companions = getCompanions(state.activeCodes, 1);
    const topCompanion = companions[0];
    const recurringTotalCount = actions.filter(isRecurringAction).length;

    el.innerHTML = `
      <article class="card hero">
        <div class="hero-row">
          <div class="level-ring" style="--progress:${level.percent}%"><b>${level.level}</b><small>Niveau</small></div>
          <div><h2>${level.xp} XP gagnés</h2><p>${level.remaining} XP avant le niveau ${level.level + 1}</p></div>
        </div>
        <div class="xp-line">Progression du niveau · ${level.inside}/${level.size} XP</div>
        <div class="progress-track"><div class="progress-fill" style="width:${level.percent}%"></div></div>
      </article>

      ${state.profile.why ? `<article class="card why-card"><b>${state.profile.name ? `${esc(state.profile.name)}, garde ton cap` : 'Garde ton cap'}</b><p>${esc(state.profile.why)}</p></article>` : ''}

      <div class="section-head">
        <h2>Mon focus d’habitudes <span class="focus-pill">${activeList.length}/3</span></h2>
        ${activeList.length ? '<button class="link-button" data-nav="review">Faire un bilan</button>' : ''}
      </div>

      ${activeList.length ? activeList.map(action => activeActionHtml(action)).join('') : `
        <article class="card empty-state">
          <div class="empty-mark">↗</div>
          <h2>Choisis tes habitudes actives (jusqu’à 3 en parallèle)</h2>
          <p>Commence par une première habitude clé. Le système te suggérera ensuite logiquement des actions compagnes pour former un rituel sans dispersion.</p>
          <button class="button primary" data-nav="catalog">Explorer les 141 actions</button>
        </article>`}

      ${activeList.length > 0 && activeList.length < 3 && topCompanion ? `
        <article class="card companion-card">
          <div class="companion-head">
            <div class="companion-tag">✦ Action compagne suggérée · synergie ${activeList.length}/3</div>
            <span class="companion-reason">${esc(topCompanion.reason)}</span>
          </div>
          <h3 style="margin:6px 0 4px;font-size:16px">${esc(topCompanion.action.action)}</h3>
          <div class="meta">${esc(topCompanion.action.section)} · ${esc(topCompanion.action.sous_domaine)} • ${esc(topCompanion.action.frequence)} • +${esc(topCompanion.action.xp)} XP</div>
          <div class="companion-brief"><b>Pourquoi l’associer :</b> ${esc(topCompanion.reason)}. <b>Petit pas :</b> ${esc(topCompanion.action.minimum)}</div>
          <div class="companion-actions">
            <button class="button primary select" data-select="${esc(topCompanion.action.code)}">+ Ajouter au focus (${activeList.length + 1}/3)</button>
          </div>
        </article>` : ''}

      ${activeList.length === 3 ? `
        <div class="trio-banner">
          <span>✦</span>
          <div>
            <b>Trio de focus complet (3/3)</b>
            <small>Tes 3 habitudes progressent en synergie sans se concurrencer. Consolide l’une d’elles avant d’en intégrer une nouvelle.</small>
          </div>
        </div>` : ''}

      <div class="section-head">
        <h2>Rendez-vous & récurrences <span class="focus-pill">${recurringList.length}</span></h2>
        <button class="link-button" data-filter-recurring="true">+ Ajouter une récurrence</button>
      </div>

      ${recurringList.length ? recurringList.map(action => recurringCardHtml(action)).join('') : `
        <article class="card empty-recurring">
          <div class="empty-rec-row">
            <span class="rec-icon">📅</span>
            <div>
              <b>Rendez-vous & bilans périodiques</b>
              <p>Suis tes actions récurrentes (ex. coiffure tous les 2 mois, bilan mensuel, contrôles) selon leur propre échéance, sans encombrer ton trio de focus d’habitudes.</p>
            </div>
          </div>
          <button class="button secondary" style="width:100%;margin-top:12px" data-filter-recurring="true">📅 Découvrir les actions récurrentes (${recurringTotalCount})</button>
        </article>`}

      <div class="section-head">
        <h2>Cette semaine</h2>
        <span class="muted">${totalWeekly}/${totalGoal} occurrences</span>
      </div>
      <article class="card">
        ${weekHtml()}
        <div class="progress-track" style="margin-top:16px;background:#e6ecee"><div class="progress-fill" style="width:${Math.min(100, totalGoal ? (totalWeekly / totalGoal * 100) : 0)}%"></div></div>
        <p class="muted" style="margin:10px 0 0">L’objectif mesure la régularité. Une journée manquée ne retire aucun XP.</p>
      </article>

      ${activeList.length ? `<div class="section-head"><h2>Quêtes de la semaine</h2><button class="link-button" data-nav="projects">${stars}/3 étoiles · voir</button></div><article class="card quest-summary">${quests.map(quest => `<div class="mini-quest ${quest.value >= quest.target ? 'done' : ''}"><span>${quest.icon}</span><div><b>${esc(quest.title)}</b><small>${esc(quest.detail)}</small></div></div>`).join('')}</article>` : ''}
    `;
  }

  function activeActionHtml(action) {
    const todayLog = state.logs.find(log => log.code === action.code && log.date === localDateKey());
    const isRec = isRecurringAction(action);
    const recStat = isRec ? recurrenceStatus(action) : null;
    const weekly = thisWeekLogs(action.code).length;
    const goal = Number(state.activeGoals[action.code] || suggestedWeeklyGoal(action));
    const due = dueStatus(goal, weekly, todayLog, action);
    const mode = todayLog ? MODE_LABELS[todayLog.mode] : null;

    const metaLine = isRec
      ? `${esc(action.frequence)} · ${esc(action.type)} · +${esc(action.xp)} XP · 📅 Échéance : ${formatDate(recStat.nextDueDate)}`
      : `${esc(action.frequence)} · ${esc(action.type)} · ${esc(action.xp)} XP · Objectif : ${weekly}/${goal} cette semaine`;

    return `<article class="card active-card">
      <div class="card-head-row">
        <div class="status-line">
          <span class="code">${esc(action.code)}</span>
          <span class="pill">${esc(action.section)} · ${esc(action.sous_domaine)}</span>
          ${isRec ? `<span class="rec-chip">📅 ${esc(recStat.rec.label)}</span>` : ''}
        </div>
        <button class="pause-btn" data-pause="${esc(action.code)}" title="Mettre cette action en pause">⏸ Pause</button>
      </div>
      <h2>${esc(action.action)}</h2>
      <div class="meta">${metaLine}</div>
      <div class="due-banner ${due.complete ? 'complete' : ''}">${esc(due.text)}</div>
      <div class="minimum"><b>Version minimale</b>${esc(action.minimum)}</div>
      ${todayLog ? `<div class="note">Aujourd’hui : <b>${esc(mode)}</b> · ${todayLog.xp > 0 ? '+' : ''}${todayLog.xp} XP. Tu peux modifier cet enregistrement.</div>` : ''}
      <div class="action-grid" style="margin-top:13px">
        <button class="button full" data-log="full" data-code="${esc(action.code)}">✓ Version complète · +${esc(action.xp)} XP</button>
        <button class="button minimum-button" data-log="minimum" data-code="${esc(action.code)}">Petit pas · +${Math.min(1, action.xp)} XP</button>
        <button class="button skip" data-log="skipped" data-code="${esc(action.code)}">Pas aujourd’hui · 0 XP</button>
      </div>
      ${isRec ? `<div style="margin-top:10px;text-align:center"><button class="link-small" data-edit-recurrence="${esc(action.code)}">📅 Modifier la date d’échéance (${formatDate(recStat.nextDueDate)})</button></div>` : ''}
    </article>`;
  }

  function recurringCardHtml(action) {
    const recStat = recurrenceStatus(action);
    const todayLog = state.logs.find(log => log.code === action.code && log.date === localDateKey());
    const lastDoneText = recStat.lastLog ? `Dernière : ${formatDate(recStat.lastLog.date)}` : 'Pas encore consignée';

    return `<article class="card rec-card">
      <div class="card-head-row">
        <div class="status-line">
          <span class="code">${esc(action.code)}</span>
          <span class="pill">${esc(action.section)} · ${esc(action.sous_domaine)}</span>
          <span class="rec-chip">📅 ${esc(recStat.rec.label)}</span>
        </div>
        <span class="rec-badge ${esc(recStat.badgeClass)}">${esc(recStat.badgeLabel)}</span>
      </div>
      <h3>${esc(action.action)}</h3>
      <div class="meta">${esc(action.frequence)} · +${esc(action.xp)} XP · ${esc(lastDoneText)}</div>
      <div class="rec-info-banner ${esc(recStat.badgeClass)}">
        <span>${esc(recStat.statusText)}</span>
        <button class="link-button" data-edit-recurrence="${esc(action.code)}" style="flex:0 0 auto">Modifier date</button>
      </div>
      <div class="minimum"><b>Version minimale</b>${esc(action.minimum)}</div>
      ${todayLog ? `<div class="note">Aujourd’hui : <b>${esc(MODE_LABELS[todayLog.mode])}</b> · +${todayLog.xp} XP. Prochaine échéance recalibrée.</div>` : ''}
      <div class="rec-actions-row">
        <button class="button full" data-log="full" data-code="${esc(action.code)}">✓ Effectuée · +${esc(action.xp)} XP</button>
        <button class="button minimum-button" data-log="minimum" data-code="${esc(action.code)}">Petit pas (RDV pris) · +${Math.min(1, action.xp)} XP</button>
      </div>
      <div class="rec-subactions">
        <button class="link-small" data-edit-recurrence="${esc(action.code)}">📅 Fixer une date précise</button>
        <button class="link-small" data-unfollow-rec="${esc(action.code)}">Retirer du suivi</button>
      </div>
    </article>`;
  }

  function weekHtml() {
    const start = weekStart();
    const positiveDates = new Set(positiveLogs().map(log => log.date));
    const labels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    return `<div class="week">${labels.map((label, i) => {
      const date = new Date(start); date.setDate(start.getDate() + i);
      const key = localDateKey(date);
      const classes = ['day', positiveDates.has(key) ? 'done' : '', key === localDateKey() ? 'today' : ''].join(' ');
      return `<div class="${classes}"><small>${label}</small><div class="day-dot">${date.getDate()}</div></div>`;
    }).join('')}</div>`;
  }

  function renderCatalog() {
    const el = document.getElementById('screen-catalog');
    const query = ui.query.trim().toLocaleLowerCase('fr');
    const recurringCount = actions.filter(isRecurringAction).length;
    const filtered = actions.filter(action => {
      if (ui.recurringOnly && !isRecurringAction(action)) return false;
      const matchesDomain = !ui.domain || action.domain_num === ui.domain;
      const haystack = [action.code, action.section, action.action, action.axe, action.sous_domaine, action.project, action.note].join(' ').toLocaleLowerCase('fr');
      return matchesDomain && (!query || haystack.includes(query));
    });
    el.innerHTML = `
      <div class="search">
        <input id="catalogSearch" type="search" value="${esc(ui.query)}" placeholder="Rechercher une action, un projet…">
        <div class="chips">
          <button class="chip ${!ui.domain && !ui.recurringOnly ? 'active' : ''}" data-domain="">Tous · ${actions.length}</button>
          <button class="chip ${ui.recurringOnly ? 'active' : ''}" data-recurring="true">📅 Récurrences · ${recurringCount}</button>
          ${Object.entries(DOMAIN_LABELS).map(([id, label]) => `<button class="chip ${ui.domain === id && !ui.recurringOnly ? 'active' : ''}" data-domain="${id}">${label} · ${actions.filter(a => a.domain_num === id).length}</button>`).join('')}
        </div>
      </div>
      <div class="section-head">
        <h2>${filtered.length} action${filtered.length > 1 ? 's' : ''}${ui.recurringOnly ? ' récurrentes' : ''}</h2>
        <span class="muted">${state.activeCodes.length}/3 focus · ${(state.recurringCodes || []).length} récurrence${(state.recurringCodes || []).length > 1 ? 's' : ''}</span>
      </div>
      <div class="catalog-list">${filtered.map(catalogCardHtml).join('') || '<article class="card empty-state"><h2>Aucun résultat</h2><p>Essaie un mot plus court ou un autre domaine.</p></article>'}</div>
    `;
  }

  function catalogCardHtml(action) {
    const status = statusFor(action.code);
    const isActive = state.activeCodes.includes(action.code);
    const isRec = isRecurringAction(action);
    const recStat = isRec ? recurrenceStatus(action) : null;
    const isFollowedRec = (state.recurringCodes || []).includes(action.code);
    const statusClass = isActive ? 'active' : status === 'Consolidée' ? 'done' : '';
    const companions = getCompanions(state.activeCodes, 3);
    const isCompanion = !isActive && companions.some(c => c.action.code === action.code);
    const companionInfo = isCompanion ? companions.find(c => c.action.code === action.code) : null;
    const isFull = state.activeCodes.length >= 3;

    let actionButton = '';
    if (isActive) {
      actionButton = `<button class="button secondary select" data-pause="${esc(action.code)}">✓ Dans mon focus · Mettre en pause</button>`;
    } else if (isRec) {
      if (isFollowedRec) {
        actionButton = `<button class="button secondary select" data-unfollow-rec="${esc(action.code)}">✓ Récurrence suivie (${esc(recStat.badgeLabel)}) · Retirer</button>`;
      } else {
        actionButton = `<button class="button primary select" data-follow-rec="${esc(action.code)}">📅 Suivre cette récurrence</button>`;
      }
      if (!isFull) {
        actionButton += `<button class="link-small" data-select="${esc(action.code)}" style="display:block;margin:6px auto 0;text-align:center">+ Ou ajouter au focus habituel (${state.activeCodes.length + 1}/3)</button>`;
      }
    } else if (isFull) {
      actionButton = `<button class="button secondary select disabled" data-select="${esc(action.code)}" title="Plafond de 3 actions atteint">Focus plein (3/3)</button>`;
    } else if (isCompanion) {
      actionButton = `<button class="button primary select" data-select="${esc(action.code)}">✦ Ajouter en synergie (${state.activeCodes.length + 1}/3)</button>`;
    } else {
      actionButton = `<button class="button primary select" data-select="${esc(action.code)}">+ Choisir cette action (${state.activeCodes.length + 1}/3)</button>`;
    }

    return `<article class="card catalog-card">
      <div class="row">
        <div class="status-line">
          <span class="pill">${esc(action.code)}</span>
          <span class="status ${statusClass}">${esc(status)}</span>
          ${isRec ? `<span class="rec-chip">📅 ${esc(recStat.rec.label)}</span>` : ''}
          ${isCompanion ? `<span class="synergy-chip">✦ ${esc(companionInfo.reason)}</span>` : ''}
        </div>
        <span class="xp-badge">+${esc(action.xp)} XP</span>
      </div>
      <h3>${esc(action.action)}</h3>
      <div class="meta">${esc(action.section)} · ${esc(action.sous_domaine)}<br>${esc(action.frequence)} · ${esc(action.priority)}</div>
      <details><summary>Voir comment la réaliser</summary>
        <div class="detail"><b>Déclencheur :</b> ${esc(action.declencheur)}</div>
        <div class="detail"><b>Petit pas :</b> ${esc(action.minimum)}</div>
        <div class="detail"><b>Réussite :</b> ${esc(action.validation)}</div>
        ${action.note ? `<div class="note">${esc(action.note)}</div>` : ''}
      </details>
      ${actionButton}
    </article>`;
  }

  function renderProgress() {
    const el = document.getElementById('screen-progress');
    const stats = summaryStats();
    const domainXp = {};
    positiveLogs().forEach(log => {
      const action = byCode.get(log.code);
      if (action) domainXp[action.domain_num] = (domainXp[action.domain_num] || 0) + Number(log.xp);
    });
    const maxDomain = Math.max(1, ...Object.values(domainXp));
    const history = [...state.logs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 20);
    el.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${stats.xp}</b><span>XP gagnés</span></div>
        <div class="stat"><b>${stats.streak}</b><span>Jours de série</span></div>
        <div class="stat"><b>${stats.positiveLogs}</b><span>Occurrences</span></div>
      </div>
      <div class="section-head"><h2>Progression par domaine</h2></div>
      <article class="card">${Object.entries(DOMAIN_LABELS).map(([id, label]) => {
        const xp = domainXp[id] || 0;
        return `<div class="bar-row"><span>${label}</span><div class="bar-track"><div class="bar-value" style="width:${xp / maxDomain * 100}%"></div></div><b>${xp}</b></div>`;
      }).join('')}</article>
      <div class="section-head"><h2>Badges</h2><span class="muted">${BADGES.filter(b => b.test(stats)).length}/${BADGES.length}</span></div>
      <div class="badges">${BADGES.map(badge => `<div class="badge ${badge.test(stats) ? 'unlocked' : ''}"><div class="badge-icon">${badge.icon}</div><div><b>${badge.title}</b><small>${badge.detail}</small></div></div>`).join('')}</div>
      <div class="section-head"><h2>Calendrier</h2><button class="link-button" data-calendar="0">Ce mois-ci</button></div>
      <article class="card">${calendarHtml(ui.calendarOffset)}</article>
      <div class="section-head"><h2>Historique</h2><span class="muted">${state.logs.length} entrée${state.logs.length > 1 ? 's' : ''}</span></div>
      <article class="card">${history.length ? history.map(historyHtml).join('') : '<p class="muted">Tes actions consignées apparaîtront ici.</p>'}</article>
    `;
  }

  function calendarHtml(offset) {
    const base = new Date();
    const first = new Date(base.getFullYear(), base.getMonth() + offset, 1, 12);
    const year = first.getFullYear();
    const month = first.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leading = (first.getDay() + 6) % 7;
    const xpByDate = new Map();
    state.logs.forEach(log => {
      const date = parseLocalDate(log.date);
      if (date.getFullYear() === year && date.getMonth() === month) xpByDate.set(log.date, (xpByDate.get(log.date) || 0) + Number(log.xp || 0));
    });
    const cells = Array.from({ length: leading }, () => '<div class="calendar-cell blank"></div>');
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const xp = xpByDate.get(key);
      const classes = ['calendar-cell', key === localDateKey() ? 'today' : '', xp > 0 ? 'done' : ''].join(' ');
      cells.push(`<div class="${classes}"><b>${day}</b>${xp !== undefined ? `<small>${xp} XP</small>` : ''}</div>`);
    }
    return `<div class="calendar-head"><button data-calendar="-1" aria-label="Mois précédent">‹</button><b>${new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(first)}</b><button data-calendar="1" aria-label="Mois suivant">›</button></div><div class="calendar-weekdays">${['L','M','M','J','V','S','D'].map(d => `<span>${d}</span>`).join('')}</div><div class="calendar-grid">${cells.join('')}</div>`;
  }

  function historyHtml(log) {
    const action = byCode.get(log.code) || { action: log.code };
    const date = parseLocalDate(log.date);
    return `<div class="history-item">
      <div class="date-box"><b>${date.getDate()}</b><small>${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date)}</small></div>
      <div><h4>${esc(action.action)}</h4><p>${esc(MODE_LABELS[log.mode] || log.mode)}${log.note ? ` · ${esc(log.note)}` : ''}</p></div>
      <div class="history-tail"><span class="history-xp">${log.xp > 0 ? '+' : ''}${log.xp} XP</span><button class="edit-log" data-edit-log="${esc(log.id)}" aria-label="Modifier cette entrée">✎</button><button class="delete-log" data-delete-log="${esc(log.id)}" aria-label="Supprimer cette entrée">×</button></div>
    </div>`;
  }

  function renderProjects() {
    const el = document.getElementById('screen-projects');
    const stats = domainStats();
    const active = byCode.get(state.activeCodes[0]);
    if (!ui.mapDomain) ui.mapDomain = active ? active.domain_num : '1';
    const selectedStats = stats[ui.mapDomain];
    const quests = weeklyQuests();
    const stars = quests.filter(quest => quest.value >= quest.target).length;
    const grouped = new Map();
    actions.filter(action => action.project && action.domain_num === ui.mapDomain).forEach(action => {
      if (!grouped.has(action.project)) grouped.set(action.project, []);
      grouped.get(action.project).push(action);
    });
    const touchedCodes = new Set(positiveLogs().map(log => log.code));
    el.innerHTML = `
      ${gardenHtml(stats)}
      <div class="section-head"><h2>Quêtes hebdomadaires</h2><span class="star-count">${stars}/3 ✦</span></div>
      <div class="quest-grid">${quests.map(quest => `<article class="quest-card ${quest.value >= quest.target ? 'done' : ''}"><div class="quest-icon">${quest.icon}</div><div><b>${esc(quest.title)}</b><p>${esc(quest.detail)}</p><div class="bar-track"><div class="bar-value" style="width:${Math.min(100, quest.value / quest.target * 100)}%"></div></div></div></article>`).join('')}</div>

      <div class="section-head"><h2>Mes cinq domaines</h2><span class="muted">Niveaux indépendants</span></div>
      <div class="domain-map">${Object.entries(DOMAIN_LABELS).map(([id, label]) => `<button class="domain-node ${ui.mapDomain === id ? 'selected' : ''} ${stats[id].xp > 0 ? 'started' : ''}" data-map-domain="${id}"><span class="domain-icon">${DOMAIN_ICONS[id]}</span><span><b>${label}</b><small>Niveau ${stats[id].level} · ${stats[id].xp} XP</small></span><em>${stats[id].consolidated}</em></button>`).join('')}</div>

      <article class="card domain-detail">
        <div class="domain-level"><span>${DOMAIN_ICONS[ui.mapDomain]}</span><div><div class="eyebrow">${esc(DOMAIN_LABELS[ui.mapDomain])}</div><h2>Niveau ${selectedStats.level}</h2></div><b>${selectedStats.xp % 25}/25 XP</b></div>
        <div class="progress-track"><div class="progress-fill" style="width:${selectedStats.progress}%"></div></div>
        <p class="muted">${selectedStats.consolidated} action${selectedStats.consolidated > 1 ? 's' : ''} consolidée${selectedStats.consolidated > 1 ? 's' : ''} · ${selectedStats.logs} occurrence${selectedStats.logs > 1 ? 's' : ''} consignée${selectedStats.logs > 1 ? 's' : ''}</p>
      </article>

      <div class="section-head"><h2>Chemin d’évolution</h2><span class="muted">Par sous-domaines</span></div>
      <div class="evolution-path">${sectionPathHtml(ui.mapDomain, touchedCodes)}</div>
      ${recommendedActionHtml(ui.mapDomain)}

      <div class="section-head"><h2>Projets et pistes</h2><span class="muted">${grouped.size}</span></div>
      ${grouped.size ? [...grouped.entries()].map(([name, items]) => {
        const touched = items.filter(item => touchedCodes.has(item.code) || statusFor(item.code) === 'Consolidée').length;
        const percent = Math.round(touched / items.length * 100);
        return `<article class="card project-card">
          <span class="pill">${esc(items[0].domaine)}</span><h3>${esc(name)}</h3>
          <p class="muted">${items.length} étape${items.length > 1 ? 's' : ''} dans le catalogue</p>
          <div class="project-progress"><div class="bar-track"><div class="bar-value" style="width:${percent}%"></div></div><small>${touched}/${items.length}</small></div>
          <button class="link-button" data-project="${esc(name)}">Voir les actions</button>
        </article>`;
      }).join('') : '<article class="card"><p class="muted">Aucun projet distinct dans ce domaine. Le chemin reste composé d’habitudes et de bilans.</p></article>'}
    `;
  }

  function gardenHtml(stats) {
    const totalConsolidated = Object.values(stats).reduce((sum, item) => sum + item.consolidated, 0);
    const global = levelInfo();
    const leafCount = Math.min(12, Math.max(2, global.level + totalConsolidated));
    return `<article class="card garden-card"><div class="garden-copy"><div class="eyebrow">Mon univers</div><h2>Jardin d’évolution · niveau ${global.level}</h2><p>Chaque répétition nourrit l’arbre. Chaque consolidation fait apparaître une nouvelle feuille.</p></div><div class="garden-scene" role="img" aria-label="Arbre d’évolution avec ${leafCount} feuilles"><div class="garden-sun"></div><div class="tree-crown">${Array.from({length: leafCount}, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="tree-trunk"></div><div class="garden-ground"></div></div><div class="garden-stats"><span><b>${global.xp}</b> XP</span><span><b>${totalConsolidated}</b> consolidées</span><span><b>${Object.values(stats).filter(item => item.xp > 0).length}</b>/5 domaines actifs</span></div></article>`;
  }

  function sectionPathHtml(domainId, touchedCodes) {
    const sections = new Map();
    actions.filter(action => action.domain_num === domainId).forEach(action => {
      if (!sections.has(action.section)) sections.set(action.section, []);
      sections.get(action.section).push(action);
    });
    return [...sections.entries()].map(([section, items], index) => {
      const consolidated = items.filter(item => statusFor(item.code) === 'Consolidée').length;
      const touched = items.filter(item => touchedCodes.has(item.code)).length;
      const hasActive = items.some(item => state.activeCodes.includes(item.code));
      const nodeClass = hasActive ? 'active' : consolidated > 0 ? 'done' : touched > 0 ? 'started' : '';
      return `<button class="path-node ${nodeClass}" data-map-section="${esc(section)}"><span class="path-step">${hasActive ? '▶' : consolidated > 0 ? '✓' : index + 1}</span><span><b>${esc(section)} · ${esc(items[0].sous_domaine)}</b><small>${touched} touchée${touched > 1 ? 's' : ''} · ${consolidated} consolidée${consolidated > 1 ? 's' : ''} · ${items.length} actions</small></span></button>`;
    }).join('');
  }

  function recommendedActionHtml(domainId) {
    const activeCount = state.activeCodes.length;
    if (activeCount >= 3) {
      return `<article class="card recommendation">
        <div>
          <div class="eyebrow">Trio complet (3/3)</div>
          <b>3 actions actives en cours</b>
          <p>Consolide ou mets en pause une action pour en introduire une nouvelle.</p>
        </div>
        <button class="button secondary" data-nav="home">Voir mon focus</button>
      </article>`;
    }
    const companions = getCompanions(state.activeCodes, 3);
    const recommended = companions.find(c => c.action.domain_num === domainId)
      || actions.find(action => action.domain_num === domainId && action.priority === 'P1' && statusFor(action.code) === 'Réserve')
      || actions.find(action => action.domain_num === domainId && statusFor(action.code) === 'Réserve');
    if (!recommended) return '';
    const act = recommended.action || recommended;
    const reason = recommended.reason || 'Prochain petit pas recommandé';
    return `<article class="card recommendation">
      <div>
        <div class="eyebrow">Synergie proposée (${activeCount + 1}/3)</div>
        <b>${esc(act.action)}</b>
        <p>${esc(reason)} · ${esc(act.minimum)}</p>
      </div>
      <button class="button primary" data-select="${esc(act.code)}">Ajouter</button>
    </article>`;
  }

  function renderReview() {
    const el = document.getElementById('screen-review');
    const activeList = state.activeCodes.map(c => byCode.get(c)).filter(Boolean);
    if (!activeList.length) {
      el.innerHTML = `<article class="card empty-state"><div class="empty-mark">✓</div><h2>Aucun changement en cours</h2><p>Choisis jusqu’à 3 actions en synergie, réalise quelques répétitions, puis reviens ici pour les ajuster ou les consolider.</p><button class="button primary" data-nav="catalog">Choisir une action</button></article>${reviewHistoryHtml()}`;
      return;
    }

    if (!ui.reviewCode || !state.activeCodes.includes(ui.reviewCode)) {
      ui.reviewCode = state.activeCodes[0];
    }
    const active = byCode.get(ui.reviewCode) || activeList[0];
    const logs = positiveLogs().filter(log => log.code === active.code);
    const xp = logs.reduce((sum, log) => sum + Number(log.xp), 0);
    const weekLogs = thisWeekLogs(active.code);
    const goal = Number(state.activeGoals[active.code] || 1);
    const guidance = weeklyGuidance(weekLogs.length, goal, logs.length, daysSinceActivation(active.code));

    el.innerHTML = `
      <div class="section-head">
        <h2>Bilan hebdomadaire</h2>
        <span class="focus-pill">${activeList.length}/3 en cours</span>
      </div>

      ${activeList.length > 1 ? `
        <div class="review-tabs">
          ${activeList.map(a => `
            <button class="chip ${a.code === active.code ? 'active' : ''}" data-review-code="${esc(a.code)}">
              ${esc(a.code)} · ${esc(a.action.slice(0, 18))}…
            </button>
          `).join('')}
        </div>` : ''}

      <article class="card review-block">
        <div class="status-line">
          <span class="pill">${esc(active.code)} · ${esc(active.frequence)}</span>
        </div>
        <h3 style="margin-top:12px">${esc(active.action)}</h3>
        <div class="stats" style="margin-top:15px">
          <div class="stat"><b>${logs.length}</b><span>Répétitions</span></div>
          <div class="stat"><b>${xp}</b><span>XP</span></div>
          <div class="stat"><b>${daysSinceActivation(active.code)}</b><span>Jours suivis</span></div>
        </div>
        <div class="guidance"><b>Bilan guidé · ${weekLogs.length}/${goal} cette semaine</b>${esc(guidance)}</div>
        <label class="field">Ma réussite de la semaine
          <textarea id="reviewWin" rows="2" placeholder="Qu’est-ce qui a fonctionné, même un peu ?"></textarea>
        </label>
        <label class="field">Mon obstacle principal
          <textarea id="reviewNote" rows="3" placeholder="À quel moment l’action devient-elle difficile à démarrer ?"></textarea>
        </label>
        <label class="field">Nouvel ajustement concret
          <input id="reviewAdjustment" placeholder="Ex. poser le carnet sur le bureau">
        </label>
        <label class="field">Objectif hebdomadaire pour cette action
          <select id="reviewGoal">${[1,2,3,4,5,6,7].map(n => `<option value="${n}" ${goal === n ? 'selected' : ''}>${n} occurrence${n > 1 ? 's' : ''}</option>`).join('')}</select>
        </label>
        <div class="review-actions">
          <button class="button primary" data-review="Continuer">Continuer encore</button>
          <button class="button minimum-button" data-review="Ajuster">Ajuster</button>
          <button class="button secondary" data-review="En pause">Mettre en pause</button>
          <button class="button secondary" data-review="Consolidée">Marquer consolidée</button>
        </div>
        <p class="muted">Consolider ou mettre en pause libère une place dans ton focus pour accueillir un nouveau pas.</p>
      </article>
      ${reviewHistoryHtml()}
    `;
  }

  function daysSinceActivation(code = state.activeCodes[0]) {
    const at = (state.activeActivatedAt && state.activeActivatedAt[code]) || state.activatedAt;
    if (!at) return 0;
    const start = parseLocalDate(at.slice(0, 10));
    const now = parseLocalDate(localDateKey());
    return Math.max(1, Math.floor((now - start) / 86400000) + 1);
  }

  function weeklyGuidance(weekCount, goal, totalCount, activeDays) {
    if (weekCount === 0) return 'Réduis la difficulté au plus petit geste possible et rends le déclencheur visible.';
    if (weekCount < goal) return 'Le mouvement existe déjà. Ajuste le déclencheur ou baisse temporairement le rythme pour rendre la répétition réaliste.';
    if (activeDays >= 21 && totalCount >= goal * 3) return 'Le rythme devient stable. Vérifie s’il tient aussi pendant une semaine difficile avant de le consolider.';
    return 'L’objectif est atteint. Répète encore sans augmenter la difficulté trop vite.';
  }

  function reviewHistoryHtml() {
    if (!state.reviews.length) return '';
    const recent = [...state.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
    return `<div class="section-head"><h2>Bilans précédents</h2></div><article class="card">${recent.map(review => {
      const action = byCode.get(review.code) || { action: review.code };
      return `<div class="history-item"><div class="date-box"><b>${parseLocalDate(review.date).getDate()}</b><small>${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(parseLocalDate(review.date))}</small></div><div><h4>${esc(action.action)}</h4><p>${esc(review.decision)}${review.adjustment ? ` · ${esc(review.adjustment)}` : ''}</p></div></div>`;
    }).join('')}</article>`;
  }

  function selectAction(code) {
    const action = byCode.get(code);
    if (!action) return;
    if (state.activeCodes.includes(code)) {
      toast('Cette action fait déjà partie de ton focus');
      navigate('home');
      return;
    }
    if (state.activeCodes.length >= 3) {
      toast('Plafond de 3 actions atteint ! Mets-en une en pause ou consolide-la');
      return;
    }
    state.activeCodes.push(code);
    state.activeGoals[code] = suggestedWeeklyGoal(action);
    state.activeActivatedAt[code] = new Date().toISOString();
    state.statuses[code] = 'En acquisition';
    saveState();
    syncNativeReminder();
    haptic();
    renderAll();
    navigate('home');
    toast(`« ${action.action} » ajoutée (${state.activeCodes.length}/3)`);
  }

  function pauseAction(code) {
    const action = byCode.get(code);
    if (!action) return;
    if (!confirm(`Mettre « ${action.action} » en pause et libérer une place dans ton focus ?`)) return;
    state.statuses[code] = 'En pause';
    state.activeCodes = state.activeCodes.filter(c => c !== code);
    delete state.activeGoals[code];
    delete state.activeActivatedAt[code];
    if (ui.reviewCode === code) ui.reviewCode = state.activeCodes[0] || null;
    saveState();
    syncNativeReminder();
    haptic();
    renderAll();
    toast('Action mise en pause · place libérée dans ton focus');
  }

  function followRecurrence(code) {
    const action = byCode.get(code);
    if (!action) return;
    if (!state.recurringCodes) state.recurringCodes = [];
    if (!state.recurringCodes.includes(code)) {
      state.recurringCodes.push(code);
    }
    const rec = getRecurrence(action);
    if (!state.recurrenceOverrides) state.recurrenceOverrides = {};
    if (!state.recurrenceOverrides[code]) {
      const logs = positiveLogs().filter(l => l.code === code).sort((a, b) => b.date.localeCompare(a.date));
      const nextDate = logs[0] ? addInterval(logs[0].date, rec) : localDateKey();
      state.recurrenceOverrides[code] = { nextDueDate: nextDate, setAt: new Date().toISOString() };
    }
    saveState();
    haptic();
    renderAll();
    navigate('home');
    toast(`« ${action.action} » ajoutée aux récurrences suivies`);
  }

  function unfollowRecurrence(code) {
    const action = byCode.get(code);
    if (!action) return;
    if (!confirm(`Retirer « ${action.action} » de ton suivi des récurrences ?`)) return;
    state.recurringCodes = (state.recurringCodes || []).filter(c => c !== code);
    if (state.recurrenceOverrides) delete state.recurrenceOverrides[code];
    saveState();
    haptic();
    renderAll();
    toast('Action retirée des récurrences');
  }

  function openRecurrenceDialog(code) {
    const action = byCode.get(code);
    if (!action) return;
    const recStat = recurrenceStatus(action);
    document.getElementById('recurrenceCode').value = code;
    document.getElementById('recurrenceTitle').textContent = action.action;
    document.getElementById('recurrenceDetail').textContent = `Fréquence : ${action.frequence} (${recStat ? recStat.rec.label : ''})`;
    document.getElementById('recurrenceDate').value = recStat ? recStat.nextDueDate : localDateKey();
    document.getElementById('recurrenceDialog').showModal();
  }

  function openLog(mode, code) {
    const targetCode = code || state.activeCodes[0];
    const action = byCode.get(targetCode);
    if (!action) return;
    const existing = state.logs.find(log => log.code === action.code && log.date === localDateKey());
    document.getElementById('logId').value = existing ? existing.id : '';
    document.getElementById('logCode').value = action.code;
    document.getElementById('logDate').value = localDateKey();
    document.getElementById('logDate').max = localDateKey();
    document.getElementById('logMode').value = existing ? existing.mode : mode;
    document.getElementById('logTitle').textContent = existing ? `Modifier · ${action.code}` : `${MODE_LABELS[mode]} · ${action.code}`;
    document.getElementById('logNote').value = existing ? existing.note || '' : '';
    document.getElementById('logDialog').showModal();
  }

  function editLog(id) {
    const existing = state.logs.find(log => log.id === id);
    if (!existing) return;
    const action = byCode.get(existing.code);
    document.getElementById('logId').value = existing.id;
    document.getElementById('logCode').value = existing.code;
    document.getElementById('logDate').value = existing.date;
    document.getElementById('logDate').max = localDateKey();
    document.getElementById('logMode').value = existing.mode;
    document.getElementById('logTitle').textContent = action ? `Modifier · ${action.code}` : 'Modifier l’occurrence';
    document.getElementById('logNote').value = existing.note || '';
    document.getElementById('logDialog').showModal();
  }

  function recordLog(mode, note, date, id, code) {
    const previous = id ? state.logs.find(log => log.id === id) : null;
    const targetCode = code || (previous ? previous.code : state.activeCodes[0]);
    const action = byCode.get(targetCode);
    if (!action) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > localDateKey()) {
      toast('Choisis une date valide, aujourd’hui ou avant');
      return false;
    }
    const xp = mode === 'full' ? Number(action.xp) : mode === 'minimum' ? Math.min(1, Number(action.xp)) : 0;
    let existingIndex = id ? state.logs.findIndex(log => log.id === id) : state.logs.findIndex(log => log.code === action.code && log.date === date);
    const conflictIndex = state.logs.findIndex(log => log.code === action.code && log.date === date && log.id !== id);
    if (conflictIndex >= 0) {
      if (!confirm('Une occurrence existe déjà à cette date pour cette action. La remplacer ?')) return false;
      state.logs.splice(conflictIndex, 1);
      existingIndex = id ? state.logs.findIndex(log => log.id === id) : -1;
    }
    const log = {
      id: existingIndex >= 0 ? state.logs[existingIndex].id : `${Date.now()}-${action.code}`,
      date, code: action.code, mode, xp, note: note.trim(),
      createdAt: existingIndex >= 0 ? state.logs[existingIndex].createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (existingIndex >= 0) state.logs.splice(existingIndex, 1, log);
    else state.logs.push(log);

    if (xp > 0 && isRecurringAction(action)) {
      const rec = getRecurrence(action);
      const nextDate = addInterval(date, rec);
      if (!state.recurrenceOverrides) state.recurrenceOverrides = {};
      state.recurrenceOverrides[action.code] = { nextDueDate: nextDate, setAt: new Date().toISOString() };
      if (!state.recurringCodes) state.recurringCodes = [];
      if (!state.recurringCodes.includes(action.code)) {
        state.recurringCodes.push(action.code);
      }
    }

    saveState();
    if (xp > 0) haptic();
    renderAll();
    const recStat = (xp > 0 && isRecurringAction(action)) ? recurrenceStatus(action) : null;
    toast(xp > 0
      ? (recStat ? `+${xp} XP · Prochaine échéance le ${formatDate(recStat.nextDueDate)}` : `+${xp} XP · progrès enregistré`)
      : 'Journée notée sans pénalité');
    return true;
  }

  function submitReview(decision) {
    const currentCode = ui.reviewCode || state.activeCodes[0];
    const active = byCode.get(currentCode);
    if (!active) return;
    const win = document.getElementById('reviewWin').value.trim();
    const note = document.getElementById('reviewNote').value.trim();
    const adjustment = document.getElementById('reviewAdjustment').value.trim();
    const goal = Math.max(1, Math.min(7, Number(document.getElementById('reviewGoal').value || 1)));
    state.activeGoals[active.code] = goal;
    state.reviews.push({
      id: String(Date.now()), date: localDateKey(), createdAt: new Date().toISOString(),
      code: active.code, decision, win, note, adjustment
    });
    if (decision === 'En pause' || decision === 'Consolidée') {
      state.statuses[active.code] = decision;
      state.activeCodes = state.activeCodes.filter(c => c !== active.code);
      delete state.activeGoals[active.code];
      delete state.activeActivatedAt[active.code];
      ui.reviewCode = state.activeCodes[0] || null;
    } else {
      state.statuses[active.code] = 'En acquisition';
    }
    saveState(); syncNativeReminder(); haptic(); renderAll();
    toast(decision === 'Consolidée' ? 'Changement consolidé · place libérée dans ton focus !' : 'Bilan enregistré');
  }

  function backupPayload() {
    return JSON.stringify({ app: 'Zone d’Évolution', schema: 2, exportedAt: new Date().toISOString(), state }, null, 2);
  }

  function exportBackup() {
    const payload = backupPayload();
    if (window.AndroidBridge && window.AndroidBridge.exportBackup) {
      window.AndroidBridge.exportBackup(payload);
      return;
    }
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'zone-evolution-sauvegarde.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function syncNativeReminder() {
    if (!window.AndroidBridge || !window.AndroidBridge.scheduleReminder) return;
    const parts = String(state.settings.reminderTime || '19:00').split(':').map(Number);
    const titles = state.activeCodes.map(c => byCode.get(c)).filter(Boolean).map(a => a.action);
    const actionTitle = titles.length === 0
      ? 'Un petit pas suffit pour avancer aujourd’hui.'
      : titles.length === 1
        ? titles[0]
        : `Focus (${titles.length}/3) : ${titles.join(' • ')}`;
    const days = Array.isArray(state.settings.reminderDays) && state.settings.reminderDays.length ? state.settings.reminderDays : [1,2,3,4,5,6,7];
    window.AndroidBridge.scheduleReminder(parts[0] || 0, parts[1] || 0, Boolean(state.settings.reminderEnabled), actionTitle, days.join(','));
  }

  function shareBackup() {
    const payload = backupPayload();
    if (window.AndroidBridge) window.AndroidBridge.shareBackup(payload);
    else if (navigator.share) navigator.share({ title: 'Sauvegarde Zone d’Évolution', text: payload });
    else navigator.clipboard.writeText(payload);
  }

  function copyBackup() {
    const payload = backupPayload();
    if (window.AndroidBridge) window.AndroidBridge.copyBackup(payload);
    else navigator.clipboard.writeText(payload).then(() => toast('Sauvegarde copiée'));
  }

  function applyImportPayload(payload) {
    try {
      const parsed = JSON.parse(payload);
      const incoming = parsed.state || parsed;
      if (!incoming || !Array.isArray(incoming.logs) || !Array.isArray(incoming.reviews)) throw new Error('Format invalide');
      if (!confirm('Remplacer les données actuelles par cette sauvegarde ?')) return;

      let activeCodes = Array.isArray(incoming.activeCodes) ? incoming.activeCodes : [];
      if (!activeCodes.length && incoming.activeCode) activeCodes = [incoming.activeCode];
      activeCodes = activeCodes.slice(0, 3);

      const recurringCodes = Array.isArray(incoming.recurringCodes) ? incoming.recurringCodes : [];
      const recurrenceOverrides = incoming.recurrenceOverrides && typeof incoming.recurrenceOverrides === 'object' ? incoming.recurrenceOverrides : {};

      state = {
        ...blankState(),
        ...incoming,
        version: 2,
        activeCodes,
        activeCode: activeCodes[0] || null,
        recurringCodes,
        recurrenceOverrides,
        profile: { name: '', why: '', onboardingDone: true, ...(incoming.profile || {}) },
        settings: { weeklyGoal: 5, reminderEnabled: false, reminderTime: '19:00', reminderDays: [1,2,3,4,5,6,7], ...(incoming.settings || {}) }
      };
      saveState(); syncNativeReminder(); renderAll(); document.getElementById('backupDialog').close(); toast('Sauvegarde restaurée');
    } catch (_) {
      toast('Sauvegarde invalide');
    }
  }

  function importBackup() {
    applyImportPayload(document.getElementById('importData').value);
  }

  function chooseBackupFile() {
    if (window.AndroidBridge && window.AndroidBridge.openBackupFile) {
      window.AndroidBridge.openBackupFile();
      return;
    }
    const picker = document.createElement('input');
    picker.type = 'file'; picker.accept = 'application/json,.json';
    picker.addEventListener('change', () => {
      const file = picker.files && picker.files[0];
      if (file) file.text().then(applyImportPayload).catch(() => toast('Sauvegarde illisible'));
    });
    picker.click();
  }

  window.receiveNativeImport = applyImportPayload;

  document.addEventListener('click', event => {
    const nav = event.target.closest('[data-nav]');
    if (nav) navigate(nav.dataset.nav);
    const bottom = event.target.closest('.bottom-nav [data-screen]');
    if (bottom) navigate(bottom.dataset.screen);
    const domain = event.target.closest('[data-domain]');
    if (domain) { ui.domain = domain.dataset.domain; ui.recurringOnly = false; renderCatalog(); }
    const recurringChip = event.target.closest('[data-recurring]');
    if (recurringChip) {
      ui.recurringOnly = !ui.recurringOnly;
      ui.domain = '';
      renderCatalog();
    }
    const filterRecurring = event.target.closest('[data-filter-recurring]');
    if (filterRecurring) {
      ui.recurringOnly = true;
      ui.domain = '';
      ui.query = '';
      navigate('catalog');
    }
    const followRec = event.target.closest('[data-follow-rec]');
    if (followRec) followRecurrence(followRec.dataset.followRec);
    const unfollowRec = event.target.closest('[data-unfollow-rec]');
    if (unfollowRec) unfollowRecurrence(unfollowRec.dataset.unfollowRec);
    const editRec = event.target.closest('[data-edit-recurrence]');
    if (editRec) openRecurrenceDialog(editRec.dataset.editRecurrence);
    const select = event.target.closest('[data-select]');
    if (select) selectAction(select.dataset.select);
    const pause = event.target.closest('[data-pause]');
    if (pause) pauseAction(pause.dataset.pause);
    const log = event.target.closest('[data-log]');
    if (log) openLog(log.dataset.log, log.dataset.code);
    const edit = event.target.closest('[data-edit-log]');
    if (edit) editLog(edit.dataset.editLog);
    const project = event.target.closest('[data-project]');
    if (project) { ui.query = project.dataset.project; ui.domain = ''; navigate('catalog'); }
    const mapDomain = event.target.closest('[data-map-domain]');
    if (mapDomain) { ui.mapDomain = mapDomain.dataset.mapDomain; renderProjects(); }
    const mapSection = event.target.closest('[data-map-section]');
    if (mapSection) { ui.query = mapSection.dataset.mapSection; ui.domain = ui.mapDomain; navigate('catalog'); }
    const reviewCode = event.target.closest('[data-review-code]');
    if (reviewCode) { ui.reviewCode = reviewCode.dataset.reviewCode; renderReview(); }
    const review = event.target.closest('[data-review]');
    if (review) submitReview(review.dataset.review);
    const calendar = event.target.closest('[data-calendar]');
    if (calendar) {
      const direction = Number(calendar.dataset.calendar);
      ui.calendarOffset = direction === 0 ? 0 : ui.calendarOffset + direction;
      renderProgress();
    }
    const deleteLog = event.target.closest('[data-delete-log]');
    if (deleteLog && confirm('Supprimer cette entrée du journal ?')) {
      state.logs = state.logs.filter(log => log.id !== deleteLog.dataset.deleteLog);
      saveState(); renderAll(); toast('Entrée supprimée');
    }
  });

  document.addEventListener('input', event => {
    if (event.target.id === 'catalogSearch') {
      ui.query = event.target.value;
      const position = event.target.selectionStart;
      renderCatalog();
      const input = document.getElementById('catalogSearch');
      input.focus(); input.setSelectionRange(position, position);
    }
  });

  document.getElementById('logForm').addEventListener('submit', event => {
    if (event.submitter && event.submitter.value === 'cancel') return;
    event.preventDefault();
    const saved = recordLog(
      document.getElementById('logMode').value,
      document.getElementById('logNote').value,
      document.getElementById('logDate').value,
      document.getElementById('logId').value,
      document.getElementById('logCode').value
    );
    if (saved) document.getElementById('logDialog').close();
  });

  document.getElementById('recurrenceForm').addEventListener('submit', event => {
    if (event.submitter && event.submitter.value === 'cancel') return;
    event.preventDefault();
    const code = document.getElementById('recurrenceCode').value;
    const date = document.getElementById('recurrenceDate').value;
    const action = byCode.get(code);
    if (!action || !date) return;
    if (!state.recurringCodes) state.recurringCodes = [];
    if (!state.recurringCodes.includes(code)) {
      state.recurringCodes.push(code);
    }
    if (!state.recurrenceOverrides) state.recurrenceOverrides = {};
    state.recurrenceOverrides[code] = { nextDueDate: date, setAt: new Date().toISOString() };
    saveState();
    haptic();
    renderAll();
    document.getElementById('recurrenceDialog').close();
    toast(`Échéance fixée au ${formatDate(date)}`);
  });

  document.getElementById('onboardingForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('onboardingName').value.trim();
    const why = document.getElementById('onboardingWhy').value.trim();
    if (!name || !why) return;
    state.profile = { name, why, onboardingDone: true };
    state.settings.weeklyGoal = Number(document.getElementById('onboardingGoal').value || 5);
    saveState(); document.getElementById('onboardingDialog').close(); renderAll(); navigate('catalog');
    toast(`Bienvenue ${name}`);
  });

  document.getElementById('settingsButton').addEventListener('click', () => {
    document.getElementById('settingsName').value = state.profile.name || '';
    document.getElementById('settingsWhy').value = state.profile.why || '';
    document.getElementById('settingsGoal').value = String(state.activeWeeklyGoal || state.settings.weeklyGoal || 5);
    document.getElementById('settingsReminder').checked = Boolean(state.settings.reminderEnabled);
    document.getElementById('settingsReminderTime').value = state.settings.reminderTime || '19:00';
    const selectedDays = new Set((state.settings.reminderDays || [1,2,3,4,5,6,7]).map(Number));
    document.querySelectorAll('[data-reminder-day]').forEach(input => { input.checked = selectedDays.has(Number(input.dataset.reminderDay)); });
    document.getElementById('settingsDialog').showModal();
  });

  document.getElementById('settingsForm').addEventListener('submit', event => {
    if (event.submitter && event.submitter.value === 'cancel') return;
    event.preventDefault();
    state.profile.name = document.getElementById('settingsName').value.trim();
    state.profile.why = document.getElementById('settingsWhy').value.trim();
    const goal = Math.max(1, Math.min(7, Number(document.getElementById('settingsGoal').value || 5)));
    state.settings.weeklyGoal = goal;
    state.settings.reminderEnabled = document.getElementById('settingsReminder').checked;
    state.settings.reminderTime = document.getElementById('settingsReminderTime').value || '19:00';
    state.settings.reminderDays = [...document.querySelectorAll('[data-reminder-day]:checked')].map(input => Number(input.dataset.reminderDay));
    if (state.settings.reminderEnabled && !state.settings.reminderDays.length) {
      toast('Choisis au moins un jour de rappel');
      return;
    }
    state.activeCodes.forEach(c => {
      state.activeGoals[c] = goal;
    });
    state.activeWeeklyGoal = goal;
    saveState(); syncNativeReminder(); document.getElementById('settingsDialog').close(); renderAll(); toast('Réglages enregistrés');
  });

  document.getElementById('openBackup').addEventListener('click', () => {
    document.getElementById('settingsDialog').close();
    document.getElementById('backupDialog').showModal();
  });
  document.getElementById('shareBackup').addEventListener('click', shareBackup);
  document.getElementById('exportBackup').addEventListener('click', exportBackup);
  document.getElementById('copyBackup').addEventListener('click', copyBackup);
  document.getElementById('chooseBackupFile').addEventListener('click', chooseBackupFile);
  document.getElementById('importBackup').addEventListener('click', importBackup);

  if (!loadedFromNative && localStorage.getItem(STORAGE_KEY)) saveState();
  renderAll();
  if (!state.profile.onboardingDone) {
    setTimeout(() => document.getElementById('onboardingDialog').showModal(), 80);
  }
})();
