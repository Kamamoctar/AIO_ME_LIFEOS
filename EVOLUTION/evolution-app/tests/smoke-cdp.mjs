import fs from 'node:fs/promises';

const endpoint = process.argv[2] || 'http://127.0.0.1:9229';
const screenshotPath = process.argv[3];
const progressScreenshotPath = process.argv[4];
const mapScreenshotPath = process.argv[5];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const targets = await (await fetch(`${endpoint}/json`)).json();
const target = targets.find(item => item.type === 'page' && item.url.includes('index.html'));
assert(target, 'Page de test introuvable');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else resolve(message.result);
});

function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) {
    const detail = result.exceptionDetails.exception && result.exceptionDetails.exception.description;
    throw new Error(detail || result.exceptionDetails.text || 'Erreur JavaScript dans la page');
  }
  return result.result.value;
}

await send('Runtime.enable');
await evaluate('new Promise(resolve => setTimeout(resolve, 250))');

const initial = await evaluate(`({
  href: location.href,
  readyState: document.readyState,
  actionsType: typeof window.ACTIONS,
  actions: Array.isArray(window.ACTIONS) ? window.ACTIONS.length : -1,
  onboardingOpen: document.getElementById('onboardingDialog').open,
  catalogCards: document.querySelectorAll('.catalog-card').length
})`);
console.log('Initial:', JSON.stringify(initial));
assert(initial.actions === 141, 'Le catalogue ne contient pas 141 actions');
assert(initial.onboardingOpen, 'Le démarrage personnalisé ne s’ouvre pas');

await evaluate(`(() => {
  document.getElementById('onboardingName').value = 'Test';
  document.getElementById('onboardingWhy').value = 'Construire une évolution durable.';
  document.getElementById('onboardingGoal').value = '3';
  document.getElementById('onboardingForm').requestSubmit();
  return true;
})()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
assert(await evaluate(`document.querySelectorAll('.catalog-card').length`) === 141, 'Le catalogue complet ne s’affiche pas');

await evaluate(`document.querySelector('[data-select]').click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
const selected = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(selected.activeCode === '1-1-01', 'La sélection de l’action active a échoué');
assert(selected.activeWeeklyGoal === 7, 'Le rythme quotidien suggéré est incorrect');
assert(await evaluate(`document.querySelector('.due-banner').textContent.includes('aujourd')`), 'Le statut quotidien est absent');

// Test de la recommandation d'action compagne et du plafond à 3 actions
assert(await evaluate(`Boolean(document.querySelector('.companion-card'))`), 'La carte compagne n’est pas affichée');
await evaluate(`document.querySelector('.companion-card [data-select]').click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
let stateTrio = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(stateTrio.activeCodes.length === 2, 'L’ajout de la 2e action compagne a échoué');

// Ajout de la 3e action via la recommandation
assert(await evaluate(`Boolean(document.querySelector('.companion-card'))`), 'La 2e carte compagne n’est pas affichée');
await evaluate(`document.querySelector('.companion-card [data-select]').click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
stateTrio = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(stateTrio.activeCodes.length === 3, 'L’ajout de la 3e action a échoué');
assert(await evaluate(`Boolean(document.querySelector('.trio-banner'))`), 'La bannière trio complet n’est pas affichée');

// Vérification du verrouillage au plafond strict de 3
await evaluate(`document.querySelector('.bottom-nav [data-screen="catalog"]').click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
await evaluate(`document.querySelectorAll('.catalog-card [data-select]')[0].click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
stateTrio = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(stateTrio.activeCodes.length === 3, 'Le plafond strict de 3 actions n’est pas respecté');

// Retour à l'accueil pour la suite des tests
await evaluate(`document.querySelector('.bottom-nav [data-screen="home"]').click()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');

await evaluate(`(() => {
  document.querySelector('[data-log="minimum"]').click();
  document.getElementById('logNote').value = 'Test du petit pas';
  document.getElementById('logForm').requestSubmit(document.querySelector('#logForm button[type="submit"]'));
  return true;
})()`);
await evaluate('new Promise(resolve => setTimeout(resolve, 80))');
const logged = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(logged.logs.length === 1, 'Le journal n’a pas enregistré l’action');
assert(logged.logs[0].xp === 1 && logged.logs[0].mode === 'minimum', 'Le calcul du petit pas est incorrect');

await evaluate(`document.querySelector('.bottom-nav [data-screen="progress"]').click()`);
const progress = await evaluate(`({
  history: document.querySelectorAll('.history-item').length,
  unlocked: document.querySelectorAll('.badge.unlocked').length,
  calendarDays: document.querySelectorAll('.calendar-cell:not(.blank)').length
})`);
assert(progress.history === 1, 'L’historique ne reflète pas le journal');
assert(progress.unlocked >= 1, 'Le premier badge ne se débloque pas');
assert(progress.calendarDays >= 28, 'Le calendrier mensuel ne s’affiche pas');

await evaluate(`(() => {
  document.querySelector('[data-edit-log]').click();
  const date = new Date(); date.setDate(date.getDate() - 1);
  const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  document.getElementById('logDate').value = key;
  document.getElementById('logNote').value = 'Occurrence déplacée';
  document.getElementById('logForm').requestSubmit(document.querySelector('#logForm button[type="submit"]'));
  return key;
})()`);
const moved = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(moved.logs[0].date !== new Date().toISOString().slice(0, 10), 'Le déplacement de l’occurrence a échoué');

await evaluate(`document.querySelector('.bottom-nav [data-screen="review"]').click()`);
assert(await evaluate(`document.querySelector('.guidance').textContent.length > 20`), 'Le bilan guidé est absent');
await evaluate(`(() => {
  document.getElementById('reviewWin').value = 'Le petit pas était simple.';
  document.getElementById('reviewNote').value = 'Déclencheur à rendre visible.';
  document.getElementById('reviewAdjustment').value = 'Préparer la veille.';
  document.querySelector('[data-review="Continuer"]').click();
  return true;
})()`);
const reviewed = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(reviewed.reviews.length === 1 && reviewed.reviews[0].win, 'Le bilan hebdomadaire n’est pas conservé');

await evaluate(`(() => {
  document.getElementById('settingsButton').click();
  document.getElementById('settingsGoal').value = '4';
  document.getElementById('settingsReminder').checked = true;
  document.getElementById('settingsReminderTime').value = '08:30';
  document.querySelectorAll('[data-reminder-day]').forEach(input => { input.checked = ['1','3','5'].includes(input.dataset.reminderDay); });
  document.getElementById('settingsForm').requestSubmit(document.querySelector('#settingsForm button[type="submit"]'));
  return true;
})()`);
const finalState = await evaluate(`JSON.parse(localStorage.getItem('zone-evolution-state-v1'))`);
assert(finalState.activeWeeklyGoal === 4, 'Le réglage du rythme n’est pas conservé');
assert(finalState.settings.reminderEnabled && finalState.settings.reminderTime === '08:30', 'Le rappel n’est pas conservé');
assert(finalState.settings.reminderDays.join(',') === '1,3,5', 'Les jours du rappel ne sont pas conservés');

await evaluate(`document.querySelector('.bottom-nav [data-screen="projects"]').click()`);
const map = await evaluate(`({
  domains: document.querySelectorAll('[data-map-domain]').length,
  quests: document.querySelectorAll('.quest-card').length,
  leaves: document.querySelectorAll('.tree-crown i').length,
  pathNodes: document.querySelectorAll('.path-node').length
})`);
assert(map.domains === 5, 'La carte ne présente pas les cinq domaines');
assert(map.quests === 3, 'Les trois quêtes hebdomadaires sont absentes');
assert(map.leaves >= 2, 'L’arbre d’évolution ne réagit pas à la progression');
assert(map.pathNodes >= 1, 'Le chemin de progression est vide');
await evaluate(`document.querySelector('[data-map-domain="4"]').click()`);
assert(await evaluate(`document.querySelector('[data-map-domain="4"]').classList.contains('selected')`), 'La sélection d’un domaine échoue');

console.log(JSON.stringify({
  result: 'PASS',
  actions: initial.actions,
  activeCode: finalState.activeCode,
  logs: finalState.logs.length,
  xp: finalState.logs.reduce((sum, log) => sum + log.xp, 0),
  unlockedBadges: progress.unlocked,
  weeklyGoal: finalState.activeWeeklyGoal,
  reviews: finalState.reviews.length,
  reminder: finalState.settings.reminderTime,
  reminderDays: finalState.settings.reminderDays,
  calendarDays: progress.calendarDays,
  mapDomains: map.domains,
  quests: map.quests,
  treeLeaves: map.leaves
}, null, 2));

if (screenshotPath) {
  await evaluate(`document.querySelector('.bottom-nav [data-screen="home"]').click()`);
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 1, mobile: true });
  const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await fs.writeFile(screenshotPath, Buffer.from(capture.data, 'base64'));
}
if (progressScreenshotPath) {
  await evaluate(`document.querySelector('.bottom-nav [data-screen="progress"]').click()`);
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 1, mobile: true });
  const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await fs.writeFile(progressScreenshotPath, Buffer.from(capture.data, 'base64'));
}
if (mapScreenshotPath) {
  await evaluate(`document.querySelector('.bottom-nav [data-screen="projects"]').click()`);
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 1, mobile: true });
  const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await fs.writeFile(mapScreenshotPath, Buffer.from(capture.data, 'base64'));
}

await send('Browser.close');
socket.close();
