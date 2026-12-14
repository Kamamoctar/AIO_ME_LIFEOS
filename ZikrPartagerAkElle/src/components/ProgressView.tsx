import { Award, BarChart3, CalendarCheck, Flame, TrendingUp } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Completion, Zikr } from '../types'
import { currentStreak } from '../lib/cures'

export function ProgressView({ completions, zikrs }: { completions: Completion[]; zikrs: Zikr[] }) {
  const total = completions.reduce((sum, item) => sum + item.count, 0)
  const uniqueDays = [...new Set(completions.map((item) => item.dateKey))]
  const streak = currentStreak(uniqueDays)
  const heatDays = Array.from({ length: 42 }, (_, index) => subDays(new Date(), 41 - index))
  const byZikr = zikrs.map((zikr) => {
    const entries = completions.filter((item) => item.zikrId === zikr.id)
    return { zikr, count: entries.reduce((sum, item) => sum + item.count, 0), sessions: entries.length }
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count)
  const max = Math.max(...byZikr.map((item) => item.count), 1)

  return (
    <main className="px-4 pb-28 sm:px-7">
      <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Journal local</p><h2 className="mt-1 text-2xl font-semibold text-cream">Tes progrès</h2></div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={BarChart3} value={total.toLocaleString('fr-FR')} label="récitations à vie" color="gold" />
        <Stat icon={CalendarCheck} value={completions.length.toString()} label="sessions accomplies" color="sage" />
        <Stat icon={Flame} value={`${streak} j`} label="série actuelle" color="coral" />
        <Stat icon={Award} value={uniqueDays.length.toString()} label="jours de pratique" color="cream" />
      </div>

      <section className="panel mt-5 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-sand/45">Présence</p><h3 className="mt-1 font-semibold text-cream">Les 6 dernières semaines</h3></div><TrendingUp size={20} className="text-sage" /></div>
        <div className="mt-5 grid grid-cols-7 gap-2">
          {heatDays.map((day) => {
            const key = format(day, 'yyyy-MM-dd')
            const amount = completions.filter((item) => item.dateKey === key).reduce((sum, item) => sum + item.count, 0)
            const level = amount === 0 ? 0 : amount < 50 ? 1 : amount < 200 ? 2 : amount < 1000 ? 3 : 4
            return <div key={key} title={`${format(day, 'd MMMM', { locale: fr })} : ${amount.toLocaleString('fr-FR')}`} className={`aspect-square rounded-md ${['bg-cream/[.035]', 'bg-sage/20', 'bg-sage/40', 'bg-sage/65', 'bg-sage'][level]}`} />
          })}
        </div>
        <div className="mt-3 flex justify-between text-[10px] text-sand/35"><span>Il y a 6 semaines</span><span>Aujourd’hui</span></div>
      </section>

      <section className="mt-7">
        <div className="flex items-end justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Détail</p><h3 className="mt-1 text-xl font-semibold text-cream">Par zikr</h3></div><span className="text-xs text-sand/45">Total cumulé</span></div>
        {byZikr.length ? <div className="mt-4 space-y-3">{byZikr.map(({ zikr, count, sessions }) => <div key={zikr.id} className="panel rounded-2xl p-4"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-cream">{zikr.nom}</p><p className="arabic mt-1 truncate text-lg text-sand" lang="ar">{zikr.arabe}</p></div><div className="text-right"><strong className="block text-lg text-gold">{count.toLocaleString('fr-FR')}</strong><span className="text-[10px] text-sand/45">{sessions} session{sessions > 1 ? 's' : ''}</span></div></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream/[.05]"><div className="h-full rounded-full bg-gradient-to-r from-sage to-gold" style={{ width: `${Math.max(5, count / max * 100)}%` }} /></div></div>)}</div> : <div className="mt-4 rounded-3xl border border-dashed border-cream/10 py-12 text-center text-sm text-sand/50">Tes premières sessions apparaîtront ici.</div>}
      </section>
    </main>
  )
}

function Stat({ icon: Icon, value, label, color }: { icon: typeof BarChart3; value: string; label: string; color: 'gold' | 'sage' | 'coral' | 'cream' }) {
  const colors = { gold: 'text-gold bg-gold/10', sage: 'text-sage bg-sage/10', coral: 'text-coral bg-coral/10', cream: 'text-cream bg-cream/[.06]' }
  return <div className="panel rounded-2xl p-4"><span className={`grid h-8 w-8 place-items-center rounded-xl ${colors[color]}`}><Icon size={16} /></span><strong className="mt-3 block text-xl text-cream sm:text-2xl">{value}</strong><span className="mt-0.5 block text-[11px] text-sand/50">{label}</span></div>
}
