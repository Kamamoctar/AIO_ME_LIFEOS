import { BellRing, ChevronRight, Clock3, MapPin, Play, Sunrise } from 'lucide-react'
import { format } from 'date-fns'
import type { AppSettings, Completion, PrayerDay, ProgramItem } from '../types'
import { formatWindow, paceLabel, PRAYER_LABELS } from '../lib/temporal'
import { timeLeft } from '../lib/format'

const prayerNames = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const

export function TodayView({
  now,
  settings,
  prayerDay,
  program,
  completions,
  onStart,
  onOpenZikr,
  onOpenSettings,
}: {
  now: Date
  settings: AppSettings
  prayerDay: PrayerDay | null
  program: ProgramItem[]
  completions: Completion[]
  onStart: (item: ProgramItem) => void
  onOpenZikr: (item: ProgramItem) => void
  onOpenSettings: () => void
}) {
  const active = program.find((item) => item.status === 'active' && item.kind !== 'libre' && (item.remainingCount ?? 1) > 0)
  const upcoming = program.find((item) => item.status === 'upcoming' && item.kind !== 'libre')
  const spotlight = active ?? upcoming
  const timeline = program
    .filter((item) => item.kind !== 'libre' || item.zikr.nature === 'cure')
    .slice(0, 10)
  const completedToday = new Set(completions.map((completion) => completion.instanceKey))

  return (
    <main className="px-4 pb-28 sm:px-7 lg:grid lg:grid-cols-[1.15fr_.85fr] lg:gap-6">
      <section>
        {spotlight ? (
          <div className={`panel relative overflow-hidden rounded-[1.75rem] p-5 sm:p-6 ${active ? 'ring-1 ring-gold/35' : ''}`}>
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sage/10 blur-2xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${active ? 'bg-gold/15 text-gold' : 'bg-sage/10 text-sage'}`}>
                  {active ? <BellRing size={12} /> : <Clock3 size={12} />}
                  {active ? 'Fenêtre en cours' : 'Prochaine fenêtre'}
                </span>
                <h2 className="mt-4 text-2xl font-semibold text-cream">{spotlight.zikr.nom}</h2>
                <p className="arabic mt-1 text-3xl leading-relaxed text-cream" lang="ar">{spotlight.zikr.arabe}</p>
                <p className="mt-1 text-sm text-sand/70">{spotlight.label} · {formatWindow(spotlight)}</p>
              </div>
              {spotlight.target && (
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-gold/25 bg-gold/[.07] text-center">
                  <div><strong className="block text-lg text-gold">{spotlight.target - (spotlight.remainingCount ?? spotlight.target)}</strong><span className="text-[10px] text-sand/60">/{spotlight.target}</span></div>
                </div>
              )}
            </div>
            <div className="relative mt-5 flex items-end justify-between gap-4 border-t border-cream/[.07] pt-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-sand/50">{active ? 'Temps restant' : 'Commence dans'}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-cream">{timeLeft(active ? spotlight.end : spotlight.start, now)}</p>
                {active && <p className="mt-1 text-xs text-sage">{paceLabel(spotlight.requiredPacePerMinute)}</p>}
              </div>
              <button type="button" onClick={() => onStart(spotlight)} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-gold px-5 font-semibold text-ink shadow-lg shadow-black/20 hover:brightness-110">
                <Play size={17} fill="currentColor" /> Compter
              </button>
            </div>
          </div>
        ) : (
          <div className="panel rounded-[1.75rem] p-6 text-center">
            <Sunrise className="mx-auto text-gold" />
            <h2 className="mt-3 text-xl font-semibold">Programme à jour</h2>
            <p className="mt-1 text-sm text-sand/65">Aucune fenêtre précise n’est prévue maintenant.</p>
          </div>
        )}

        <div className="mt-4 overflow-x-auto rounded-2xl border border-cream/[.07] bg-ink/25 p-2 hide-scrollbar">
          <div className="flex min-w-[520px] items-center justify-between">
            {prayerNames.map((name) => {
              const prayerTime = prayerDay?.[name]
              const isNext = prayerTime && prayerTime > now && !prayerNames.some((candidate) => {
                const candidateTime = prayerDay?.[candidate]
                return candidateTime && candidateTime > now && candidateTime < prayerTime
              })
              return (
                <div key={name} className={`min-w-[88px] rounded-xl px-3 py-2 text-center ${isNext ? 'bg-sage/10 ring-1 ring-sage/20' : ''}`}>
                  <p className={`text-[11px] ${isNext ? 'font-semibold text-sage' : 'text-sand/50'}`}>{PRAYER_LABELS[name]}</p>
                  <p className="mt-1 font-mono text-sm text-cream">{prayerTime ? format(prayerTime, 'HH:mm') : '—:—'}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="mt-7 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Le fil du jour</p>
            <h2 className="mt-1 text-xl font-semibold text-cream">Ton programme</h2>
          </div>
          <button type="button" onClick={onOpenSettings} className="inline-flex items-center gap-1 text-xs text-sand/60 hover:text-gold"><MapPin size={13} /> {settings.coordinates.label}</button>
        </div>

        <div className="relative mt-4 space-y-2 before:absolute before:bottom-8 before:left-[22px] before:top-8 before:w-px before:bg-cream/[.08]">
          {timeline.map((item) => {
            const done = completedToday.has(item.instanceKey) || item.remainingCount === 0
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onOpenZikr(item)}
                className={`relative flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left ${item.status === 'active' && !done ? 'border-gold/30 bg-gold/[.07]' : 'border-transparent bg-cream/[.025] hover:border-cream/10'}`}
              >
                <span className={`relative z-10 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-4 border-night ${done ? 'bg-sage' : item.status === 'active' ? 'bg-gold pulse-soft' : item.status === 'passed' ? 'bg-line' : 'bg-panel ring-1 ring-sand/25'}`} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <strong className={`truncate text-sm ${item.status === 'passed' && !done ? 'text-sand/45' : 'text-cream'}`}>{item.zikr.nom}</strong>
                    <span className="shrink-0 font-mono text-xs text-sand/55">{formatWindow(item)}</span>
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2 text-xs text-sand/55">
                    <span className="truncate">{item.label}</span>
                    <span>{done ? 'Fait' : item.target ? `${item.target - (item.remainingCount ?? item.target)}/${item.target}` : 'Libre'}</span>
                  </span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-sand/35" />
              </button>
            )
          })}
        </div>
      </section>

      <aside className="mt-8 lg:mt-0">
        <div className="panel rounded-3xl p-5 lg:sticky lg:top-6">
          <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Respirer · réciter · avancer</p>
          <p className="arabic mt-5 text-center text-5xl leading-[1.6] text-cream" lang="ar">وَاذْكُر رَّبَّكَ كَثِيرًا</p>
          <p className="mt-2 text-center text-sm text-sand/65">Rappelle-toi beaucoup ton Seigneur.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-cream/[.07] pt-5">
            <div className="rounded-2xl bg-ink/20 p-4"><strong className="block text-2xl text-cream">{completions.length}</strong><span className="text-xs text-sand/55">sessions accomplies</span></div>
            <div className="rounded-2xl bg-ink/20 p-4"><strong className="block text-2xl text-cream">{completions.reduce((sum, item) => sum + item.count, 0).toLocaleString('fr-FR')}</strong><span className="text-xs text-sand/55">récitations à vie</span></div>
          </div>
        </div>
      </aside>
    </main>
  )
}
