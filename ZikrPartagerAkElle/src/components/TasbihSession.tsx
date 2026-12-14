import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronLeft, Clock3, Minus, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { format } from 'date-fns'
import { db } from '../lib/db'
import { applyBreakPolicy } from '../lib/cures'
import { durationLabel, percent, timeLeft } from '../lib/format'
import { metronomeTick, tapFeedback } from '../lib/feedback'
import { paceLabel } from '../lib/temporal'
import { useWakeLock } from '../hooks/useWakeLock'
import type { AppSettings, Intention, ProgramItem, SessionProgress } from '../types'

const shortcuts = [10, 33, 100]

export function TasbihSession({
  item,
  settings,
  existing,
  intention,
  onClose,
  onCompleted,
}: {
  item: ProgramItem
  settings: AppSettings
  existing?: SessionProgress
  intention?: Intention
  onClose: () => void
  onCompleted: () => void
}) {
  const [count, setCount] = useState(existing?.count ?? 0)
  const [elapsed, setElapsed] = useState(existing?.elapsedSeconds ?? 0)
  const [confirmAmount, setConfirmAmount] = useState<number | null>(null)
  const [complete, setComplete] = useState(false)
  const [metronome, setMetronome] = useState(settings.metronomeEnabled)
  const [sound, setSound] = useState(settings.soundEnabled)
  const countRef = useRef(count)
  const startedAt = useRef(existing?.startedAt ?? new Date().toISOString())
  const finishing = useRef(false)
  useWakeLock(true)

  const progress = percent(count, item.target)
  const session: SessionProgress = useMemo(() => ({
    id: item.instanceKey,
    zikrId: item.zikrId,
    instanceKey: item.instanceKey,
    dateKey: format(item.start, 'yyyy-MM-dd'),
    count,
    target: item.target,
    startedAt: startedAt.current,
    updatedAt: new Date().toISOString(),
    elapsedSeconds: elapsed,
    intentionId: intention?.id,
    prayer: item.prayer,
  }), [count, elapsed, intention?.id, item])

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    countRef.current = count
    void db.sessions.put(session)
  }, [count, elapsed, session])

  useEffect(() => {
    if (!metronome || !item.requiredPacePerMinute || item.requiredPacePerMinute <= 0) return
    const interval = Math.max(250, 60_000 / item.requiredPacePerMinute)
    const timer = window.setInterval(() => metronomeTick(settings.tickVolume), interval)
    return () => window.clearInterval(timer)
  }, [metronome, item.requiredPacePerMinute, settings.tickVolume])

  useEffect(() => {
    const persistOnHide = () => {
      if (document.visibilityState === 'hidden') {
        void db.sessions.put({ ...session, count: countRef.current, updatedAt: new Date().toISOString() })
      }
    }
    document.addEventListener('visibilitychange', persistOnHide)
    return () => document.removeEventListener('visibilitychange', persistOnHide)
  }, [session])

  const finish = async (finalCount = countRef.current) => {
    if (finishing.current) return
    finishing.current = true
    const completedAt = new Date().toISOString()
    await db.transaction('rw', db.sessions, db.completions, db.cureDays, async () => {
      await db.sessions.put({ ...session, count: finalCount, completedAt, updatedAt: completedAt })
      await db.completions.put({
        id: item.instanceKey,
        zikrId: item.zikrId,
        instanceKey: item.instanceKey,
        dateKey: session.dateKey,
        count: finalCount,
        target: item.target,
        startedAt: startedAt.current,
        completedAt,
        elapsedSeconds: elapsed,
        intentionId: intention?.id,
      })
      if (item.zikr.dureeJours || item.zikr.nature === 'cure') {
        const current = await db.cureDays.where('zikrId').equals(item.zikrId).toArray()
        const update = applyBreakPolicy(current, item.zikrId, new Date(), settings.breakPolicy, intention?.id)
        if (update.restarted) await db.cureDays.where('zikrId').equals(item.zikrId).delete()
        await db.cureDays.bulkPut(update.days)
      }
    })
    setComplete(true)
    onCompleted()
  }

  const add = (amount: number) => {
    const next = item.target ? Math.min(countRef.current + amount, item.target) : countRef.current + amount
    const milestone = next === 33 || next === 100 || next % 100 === 0
    countRef.current = next
    setCount(next)
    tapFeedback({ sound, haptics: settings.hapticsEnabled, volume: settings.tickVolume, milestone })
    if (item.target && next >= item.target) void finish(next)
  }

  if (complete) {
    return (
      <div className="fixed inset-0 z-50 grid min-h-dvh place-items-center overflow-y-auto bg-ink px-6 py-10 text-center subtle-grid">
        <div className="w-full max-w-md">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-sage/35 bg-sage/10 text-sage shadow-[0_0_80px_rgba(115,167,146,.16)]">
            <Check size={45} strokeWidth={1.5} />
          </div>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[.24em] text-sage">Session accomplie</p>
          <h2 className="arabic mt-4 text-5xl leading-relaxed text-cream" lang="ar">{item.zikr.arabe}</h2>
          <p className="mt-1 text-lg font-medium text-cream">{item.zikr.formule}</p>
          <div className="panel mt-7 grid grid-cols-3 rounded-3xl p-5">
            <div><strong className="block text-xl text-gold">{count}</strong><span className="text-[11px] text-sand/55">récitations</span></div>
            <div className="border-x border-cream/[.07]"><strong className="block text-xl text-cream">{durationLabel(elapsed)}</strong><span className="text-[11px] text-sand/55">durée</span></div>
            <div><strong className="block text-sm text-cream">{format(new Date(), 'dd/MM')}</strong><span className="text-[11px] text-sand/55">journalisé</span></div>
          </div>
          {intention && <p className="mt-5 rounded-2xl border border-gold/15 bg-gold/[.05] p-4 text-sm italic text-sand">« {intention.text} »</p>}
          <button type="button" onClick={onClose} className="mt-8 min-h-12 w-full rounded-2xl bg-cream font-semibold text-ink hover:brightness-110">Revenir à aujourd’hui</button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex min-h-dvh flex-col overflow-hidden bg-[#0b181c] text-cream subtle-grid">
      <header className="safe-top flex items-center justify-between px-4 py-3">
        <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-1 rounded-xl px-2 text-sm text-sand hover:bg-cream/[.05] hover:text-cream"><ChevronLeft size={20} /> Quitter</button>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-[.2em] text-gold">Tasbih</p>
          <p className="mt-0.5 text-xs text-sand/60">Sauvegarde continue</p>
        </div>
        <button type="button" onClick={() => setSound((value) => !value)} className="grid h-10 w-10 place-items-center rounded-xl text-sand hover:bg-cream/[.05]" aria-label={sound ? 'Couper le son' : 'Activer le son'}>
          {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
      </header>

      <section className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 pb-3 pt-1">
        {item.zikr.formuleLongue && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-gold/[.07] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold"><Sparkles size={11} /> Formule complète</span>
        )}
        <h1 className={`arabic mt-2 max-w-xl text-center leading-[1.5] text-cream ${item.zikr.formuleLongue ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'}`} lang="ar">{item.zikr.arabe}</h1>
        <p className="mt-0.5 text-base font-semibold text-cream">{item.zikr.formule}</p>
        <p className="mt-1 text-center text-xs text-sand/60">{item.zikr.sens}</p>

        <div className="my-3 flex items-center gap-3 text-[11px] text-sand/60">
          {item.status === 'active' && item.kind !== 'libre' && <span className="inline-flex items-center gap-1"><Clock3 size={12} /> {timeLeft(item.end, new Date())} restant</span>}
          {paceLabel(item.requiredPacePerMinute) && <span className="rounded-full bg-sage/10 px-2.5 py-1 text-sage">Cible : {paceLabel(item.requiredPacePerMinute)}</span>}
        </div>

        <div className="progress-ring aspect-square w-[min(42vw,12rem)]" style={{ '--progress': `${progress}%` } as React.CSSProperties}>
          <div className="text-center">
            <strong className="block text-4xl font-semibold tabular-nums text-cream">{count.toLocaleString('fr-FR')}</strong>
            <span className="mt-1 block text-xs text-sand/55">{item.target ? `sur ${item.target.toLocaleString('fr-FR')}` : 'récitations'}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-2">
          <button type="button" disabled={count === 0} onClick={() => { countRef.current = Math.max(0, count - 1); setCount(countRef.current) }} className="grid h-9 w-9 place-items-center rounded-xl border border-cream/10 text-sand disabled:opacity-30" aria-label="Annuler le dernier compte"><Minus size={15} /></button>
          <button type="button" onClick={() => setMetronome((value) => !value)} className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs ${metronome ? 'border-sage/30 bg-sage/10 text-sage' : 'border-cream/10 text-sand'}`}>
            {metronome ? <Pause size={13} /> : <Play size={13} />} Métronome
          </button>
          <span className="rounded-xl border border-cream/10 px-3 py-2 font-mono text-xs text-sand/60">{durationLabel(elapsed)}</span>
        </div>
      </section>

      <section className="tap-surface safe-bottom shrink-0 rounded-t-[2rem] border-t border-cream/[.08] px-4 pb-3 pt-3">
        <div className="mb-3 flex justify-center gap-2">
          {shortcuts.map((amount) => (
            <button type="button" key={amount} onClick={() => setConfirmAmount(amount)} className="min-h-9 min-w-16 rounded-xl border border-cream/10 bg-cream/[.04] px-3 text-xs font-semibold text-sand hover:border-gold/30 hover:text-gold">+{amount}</button>
          ))}
        </div>
        <button type="button" onClick={() => add(1)} className="h-[18vh] min-h-28 w-full rounded-[1.75rem] border border-gold/20 bg-gold/[.08] text-center shadow-inner hover:bg-gold/[.12] active:scale-[.99]" aria-label={`Ajouter une récitation. Compteur actuel ${count}`}>
          <span className="block text-2xl font-semibold tracking-wide text-cream">TAP</span>
          <span className="mt-1 block text-[11px] uppercase tracking-[.2em] text-gold/75">Une récitation</span>
        </button>
        {!item.target && <button type="button" onClick={() => void finish()} className="mt-2 min-h-10 w-full rounded-xl text-xs font-semibold text-sage">Terminer la session libre</button>}
      </section>

      {confirmAmount !== null && (
        <div className="fixed inset-0 z-[60] grid place-items-end bg-black/65 p-4 sm:place-items-center" onClick={() => setConfirmAmount(null)}>
          <div className="panel w-full max-w-sm rounded-3xl p-5" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Ajouter {confirmAmount} ?</h2><button onClick={() => setConfirmAmount(null)} className="grid h-9 w-9 place-items-center text-sand"><X size={18} /></button></div>
            <p className="mt-2 text-sm leading-6 text-sand/65">Confirme seulement si tu as compté ces récitations toi-même. L’intention reste au cœur du geste.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirmAmount(null)} className="min-h-11 rounded-xl border border-cream/10 text-sm text-sand">Annuler</button>
              <button type="button" onClick={() => { const amount = confirmAmount; setConfirmAmount(null); add(amount) }} className="min-h-11 rounded-xl bg-gold text-sm font-semibold text-ink">Oui, ajouter</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
