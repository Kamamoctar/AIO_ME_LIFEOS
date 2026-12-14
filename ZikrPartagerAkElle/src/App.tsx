import { useEffect, useMemo, useState } from 'react'
import { addDays, endOfDay, format, startOfDay } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { BellRing, Check, Download, LocateFixed, MapPin, Sparkles, X } from 'lucide-react'
import { db, DEFAULT_SETTINGS, replaceZikrLibrary } from './lib/db'
import { calculatePrayerDay, dateKey, getPrayerDay } from './lib/prayers'
import { resolveProgram } from './lib/temporal'
import { createMonthIcs, downloadText } from './lib/export'
import { enablePush, sendAnonymousTomorrowSchedule } from './lib/push'
import { useClock } from './hooks/useClock'
import { usePrayerProgram } from './hooks/usePrayerProgram'
import { useLocalReminders } from './hooks/useLocalReminders'
import { WarningBanner } from './components/WarningBanner'
import { BottomNav, type ViewName } from './components/BottomNav'
import { AppHeader } from './components/AppHeader'
import { TodayView } from './components/TodayView'
import { ZikrsView } from './components/ZikrsView'
import { RequestsView } from './components/RequestsView'
import { ProgressView } from './components/ProgressView'
import { SettingsView } from './components/SettingsView'
import { TasbihSession } from './components/TasbihSession'
import type { AppSettings, Intention, ProgramItem, Zikr, ZikrData } from './types'

function newId(prefix: string) {
  return `${prefix}_${typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`
}

export default function App() {
  const now = useClock(1000)
  const settings = useLiveQuery(() => db.settings.get('main'), [], DEFAULT_SETTINGS)
  const records = useLiveQuery(() => db.zikrs.toArray(), [], [])
  const completions = useLiveQuery(() => db.completions.orderBy('completedAt').toArray(), [], [])
  const intentions = useLiveQuery(() => db.intentions.orderBy('createdAt').reverse().toArray(), [], [])
  const cureDays = useLiveQuery(() => db.cureDays.toArray(), [], [])
  const zikrs = useMemo(() => records.map((record) => record.data), [records])
  const { prayerDay, program, sessions } = usePrayerProgram(now, settings, zikrs)
  const [view, setView] = useState<ViewName>('today')
  const [activeItem, setActiveItem] = useState<ProgramItem | null>(null)
  const [sessionIntention, setSessionIntention] = useState<Intention | undefined>()
  const [intentionPrompt, setIntentionPrompt] = useState<{ zikr: Zikr; item?: ProgramItem } | null>(null)
  const [newIntentionText, setNewIntentionText] = useState('')
  const [newIntentionZikr, setNewIntentionZikr] = useState('')
  const [reminder, setReminder] = useState<ProgramItem | null>(null)
  const [updateReady, setUpdateReady] = useState(false)
  useLocalReminders(program, settings)

  useEffect(() => {
    const onReminder = (event: Event) => {
      const item = (event as CustomEvent<ProgramItem>).detail
      setReminder(item)
      window.setTimeout(() => setReminder(null), 7000)
    }
    const onUpdate = () => setUpdateReady(true)
    window.addEventListener('misbaha:reminder', onReminder)
    window.addEventListener('misbaha:update-ready', onUpdate)
    return () => {
      window.removeEventListener('misbaha:reminder', onReminder)
      window.removeEventListener('misbaha:update-ready', onUpdate)
    }
  }, [])

  useEffect(() => {
    if (!settings || settings.notificationLevel !== 'push' || !('serviceWorker' in navigator)) return
    const tomorrow = addDays(now, 1)
    const syncKey = `misbaha-push-sync:${dateKey(tomorrow)}`
    if (localStorage.getItem(syncKey)) return
    let alive = true
    void navigator.serviceWorker.ready.then(async (registration) => {
      const subscription = await registration.pushManager.getSubscription()
      if (!subscription || !alive) return
      const prayers = await getPrayerDay(tomorrow, settings)
      const tomorrowProgram = resolveProgram({ day: tomorrow, now: new Date(0), prayerDay: prayers, zikrs, prayerSelections: settings.prayerSelections })
      await sendAnonymousTomorrowSchedule(subscription, tomorrowProgram, settings)
      localStorage.setItem(syncKey, new Date().toISOString())
    }).catch(() => undefined)
    return () => { alive = false }
  }, [settings?.notificationLevel, settings?.coordinates.latitude, settings?.coordinates.longitude, settings?.prayerMethod, now.toDateString(), zikrs.length])

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('action') !== 'tasbih' || activeItem || !program.length) return
    const candidate = program.find((item) => item.status === 'active') ?? program.find((item) => item.status === 'upcoming') ?? program[0]
    if (candidate) startItem(candidate)
  }, [program.length])

  const updateSettings = async (patch: Partial<AppSettings>) => {
    await db.settings.update('main', patch)
    if (patch.coordinates || patch.prayerMethod || patch.offsets) await db.prayerCache.clear()
  }

  const createLooseItem = (zikr: Zikr): ProgramItem => {
    const found = program.find((item) => item.zikrId === zikr.id && item.status === 'active')
      ?? program.find((item) => item.zikrId === zikr.id && item.status === 'upcoming')
      ?? program.find((item) => item.zikrId === zikr.id)
    if (found) return found
    const instanceKey = `${dateKey(now)}:${zikr.id}:daily`
    return {
      id: instanceKey,
      zikrId: zikr.id,
      zikr,
      instanceKey,
      label: 'Session libre',
      start: startOfDay(now),
      end: endOfDay(now),
      target: zikr.quantite,
      kind: zikr.fenetre.type,
      status: 'active',
      remainingCount: zikr.quantite,
      requiredPacePerMinute: null,
    }
  }

  const openSession = (item: ProgramItem, intention?: Intention) => {
    setSessionIntention(intention)
    setActiveItem(item)
  }

  const startItem = (item: ProgramItem) => {
    const activeIntention = intentions.find((intention) => intention.zikrId === item.zikrId && intention.status !== 'temoignage')
    if (item.zikr.nature === 'cure' && !activeIntention) {
      setIntentionPrompt({ zikr: item.zikr, item })
      setNewIntentionZikr(item.zikrId)
      return
    }
    openSession(item, activeIntention)
  }

  const startZikr = (zikr: Zikr) => startItem(createLooseItem(zikr))

  const createIntention = async (startAfter = false) => {
    if (!newIntentionText.trim()) return
    const zikrId = intentionPrompt?.zikr.id ?? newIntentionZikr ?? zikrs.find((item) => item.nature === 'cure')?.id
    if (!zikrId) return
    const intention: Intention = {
      id: newId('intention'),
      zikrId,
      text: newIntentionText.trim(),
      createdAt: new Date().toISOString(),
      status: 'en-cours',
    }
    await db.intentions.add(intention)
    const targetPrompt = intentionPrompt
    setNewIntentionText('')
    setIntentionPrompt(null)
    if (startAfter && targetPrompt) openSession(targetPrompt.item ?? createLooseItem(targetPrompt.zikr), intention)
  }

  const exportIcs = () => {
    if (!settings) return
    downloadText(`misbaha-rappels-${format(now, 'yyyy-MM')}.ics`, createMonthIcs(now, settings, zikrs), 'text/calendar;charset=utf-8')
  }

  const exportBackup = async () => {
    const data = {
      format: 'misbaha-backup-v1',
      exportedAt: new Date().toISOString(),
      settings: await db.settings.toArray(),
      zikrs: await db.zikrs.toArray(),
      sessions: await db.sessions.toArray(),
      completions: await db.completions.toArray(),
      intentions: await db.intentions.toArray(),
      cureDays: await db.cureDays.toArray(),
    }
    downloadText(`misbaha-sauvegarde-${format(now, 'yyyy-MM-dd')}.json`, JSON.stringify(data, null, 2), 'application/json')
  }

  const importBackup = async (file: File) => {
    const parsed = JSON.parse(await file.text()) as Record<string, unknown>
    if (parsed.format !== 'misbaha-backup-v1' || !Array.isArray(parsed.settings) || !Array.isArray(parsed.zikrs)) throw new Error('Ce fichier n’est pas une sauvegarde Misbaha valide.')
    await db.transaction('rw', [db.settings, db.zikrs, db.sessions, db.completions, db.intentions, db.cureDays], async () => {
      await Promise.all([db.settings.clear(), db.zikrs.clear(), db.sessions.clear(), db.completions.clear(), db.intentions.clear(), db.cureDays.clear()])
      await db.settings.bulkAdd(parsed.settings as AppSettings[])
      await db.zikrs.bulkAdd(parsed.zikrs as typeof records)
      if (Array.isArray(parsed.sessions)) await db.sessions.bulkAdd(parsed.sessions)
      if (Array.isArray(parsed.completions)) await db.completions.bulkAdd(parsed.completions)
      if (Array.isArray(parsed.intentions)) await db.intentions.bulkAdd(parsed.intentions)
      if (Array.isArray(parsed.cureDays)) await db.cureDays.bulkAdd(parsed.cureDays)
    })
  }

  const enableServerPush = async () => {
    if (!settings) return
    const subscription = await enablePush()
    const tomorrow = addDays(now, 1)
    const prayers = await getPrayerDay(tomorrow, settings)
    const tomorrowProgram = resolveProgram({ day: tomorrow, now: new Date(0), prayerDay: prayers, zikrs, prayerSelections: settings.prayerSelections })
    await sendAnonymousTomorrowSchedule(subscription, tomorrowProgram, settings)
    await updateSettings({ notificationLevel: 'push', notificationsEnabled: true })
  }

  if (!settings) return <div className="grid min-h-dvh place-items-center bg-night text-sand">Préparation de Misbaha…</div>

  return (
    <div className="app-shell" data-theme={settings.appearance}>
      <WarningBanner />
      <div className="desktop-frame">
        <AppHeader now={now} settings={settings} onToggleTheme={() => void updateSettings({ appearance: settings.appearance === 'night' ? 'day' : 'night' })} onOpenSettings={() => setView('settings')} />
        {view === 'today' && <TodayView now={now} settings={settings} prayerDay={prayerDay} program={program} completions={completions} onStart={startItem} onOpenZikr={startItem} onOpenSettings={() => setView('settings')} />}
        {view === 'zikrs' && <ZikrsView zikrs={zikrs} completions={completions} onStart={startZikr} />}
        {view === 'requests' && <RequestsView intentions={intentions} cureDays={cureDays} zikrs={zikrs} onAdd={() => { const first = zikrs.find((item) => item.nature === 'cure' || item.nature === 'protocole') ?? zikrs[0]; if (first) { setNewIntentionZikr(first.id); setIntentionPrompt({ zikr: first }); setNewIntentionText('') } }} onStatus={(intention, status) => void db.intentions.update(intention.id, { status, archivedAt: status === 'temoignage' ? new Date().toISOString() : undefined })} />}
        {view === 'progress' && <ProgressView completions={completions} zikrs={zikrs} />}
        {view === 'settings' && <SettingsView settings={settings} zikrs={zikrs} onUpdate={updateSettings} onReplaceLibrary={replaceZikrLibrary} onExportIcs={exportIcs} onExportBackup={exportBackup} onImportBackup={importBackup} onEnablePush={enableServerPush} />}
      </div>
      <BottomNav active={view} onChange={setView} />

      {activeItem && <TasbihSession item={activeItem} settings={settings} existing={sessions.find((session) => session.id === activeItem.instanceKey)} intention={sessionIntention} onCompleted={() => undefined} onClose={() => { setActiveItem(null); setSessionIntention(undefined); setView('today') }} />}

      {intentionPrompt && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-5" onClick={() => setIntentionPrompt(null)}>
          <div className="panel w-full max-w-lg rounded-t-[2rem] p-5 sm:rounded-[2rem] sm:p-7" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><Sparkles size={18} /></span><button type="button" onClick={() => setIntentionPrompt(null)} className="grid h-10 w-10 place-items-center rounded-full text-sand"><X size={19} /></button></div>
            <h2 className="mt-4 text-xl font-semibold text-cream">Poser une intention</h2>
            <p className="mt-1 text-sm leading-6 text-sand/60">Cette demande sera liée à ta pratique et restera seulement sur cet appareil.</p>
            {!intentionPrompt.item && <label className="mt-4 block text-xs text-sand/55">Zikr associé<select value={newIntentionZikr} onChange={(event) => { setNewIntentionZikr(event.target.value); const zikr = zikrs.find((item) => item.id === event.target.value); if (zikr) setIntentionPrompt({ zikr }) }} className="mt-2 min-h-11 w-full rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none">{zikrs.filter((item) => item.nature === 'cure' || item.nature === 'protocole').map((item) => <option key={item.id} value={item.id}>{item.nom}</option>)}</select></label>}
            <textarea autoFocus value={newIntentionText} onChange={(event) => setNewIntentionText(event.target.value)} placeholder="J’entreprends cette récitation avec l’intention de…" className="mt-4 h-32 w-full resize-none rounded-2xl border border-cream/10 bg-ink/35 p-4 text-sm leading-6 text-cream outline-none placeholder:text-sand/30 focus:border-gold/30" />
            <p className="mt-2 text-xs text-sage">Associée à {intentionPrompt.zikr.nom}</p>
            <div className="mt-5 grid grid-cols-2 gap-3"><button type="button" onClick={() => setIntentionPrompt(null)} className="min-h-11 rounded-xl border border-cream/10 text-sm text-sand">Annuler</button><button type="button" disabled={!newIntentionText.trim()} onClick={() => void createIntention(Boolean(intentionPrompt.item))} className="min-h-11 rounded-xl bg-gold text-sm font-semibold text-ink disabled:opacity-40">{intentionPrompt.item ? 'Commencer la cure' : 'Enregistrer'}</button></div>
          </div>
        </div>
      )}

      {!settings.onboardingDone && <Onboarding settings={settings} onUpdate={updateSettings} />}

      {reminder && !activeItem && <button type="button" onClick={() => { setReminder(null); startItem(reminder) }} className="fixed bottom-24 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-gold/30 bg-[#1b302f] p-4 text-left shadow-2xl"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><BellRing size={18} /></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-cream">{reminder.zikr.nom} t’attend</strong><span className="text-xs text-sand/55">La fenêtre est ouverte · toucher pour compter</span></span></button>}

      {updateReady && <div className="fixed bottom-24 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-sage/25 bg-[#17322f] p-4 shadow-2xl"><p className="text-sm text-cream">Une nouvelle version est prête.</p><button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-sage px-3 py-2 text-xs font-semibold text-ink">Actualiser</button></div>}
    </div>
  )
}

function Onboarding({ settings, onUpdate }: { settings: AppSettings; onUpdate: (patch: Partial<AppSettings>) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const locate = () => {
    if (!navigator.geolocation) return void onUpdate({ onboardingDone: true })
    setBusy(true)
    navigator.geolocation.getCurrentPosition(async (position) => {
      await onUpdate({ coordinates: { latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'Ma position', source: 'geolocation' }, onboardingDone: true })
      setBusy(false)
    }, async () => {
      await onUpdate({ onboardingDone: true })
      setBusy(false)
    }, { enableHighAccuracy: true, timeout: 12_000 })
  }
  return <div className="fixed inset-0 z-[65] grid place-items-end bg-black/75 p-0 sm:place-items-center sm:p-5"><div className="panel w-full max-w-md rounded-t-[2rem] p-6 text-center sm:rounded-[2rem] sm:p-8"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gold/10 text-gold"><MapPin size={29} /></div><p className="mt-5 text-[10px] font-semibold uppercase tracking-[.22em] text-gold">Bienvenue dans Misbaha</p><h2 className="mt-2 text-2xl font-semibold text-cream">Des horaires justes, là où tu es</h2><p className="mt-3 text-sm leading-6 text-sand/60">Ta position sert uniquement à calculer les prières sur cet appareil. Elle n’est jamais envoyée.</p><button type="button" disabled={busy} onClick={locate} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gold font-semibold text-ink disabled:opacity-50"><LocateFixed size={18} /> {busy ? 'Localisation…' : 'Utiliser ma position'}</button><button type="button" onClick={() => void onUpdate({ onboardingDone: true })} className="mt-2 min-h-11 w-full text-sm text-sand/55">Continuer avec {settings.coordinates.label}</button><p className="mt-3 text-[10px] leading-4 text-sand/35">Tu pourras changer la ville, la méthode et les offsets dans Réglages.</p></div></div>
}
