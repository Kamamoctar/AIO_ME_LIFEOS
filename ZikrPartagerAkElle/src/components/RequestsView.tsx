import { Archive, CalendarDays, CheckCircle2, HeartHandshake, Plus, Sparkles } from 'lucide-react'
import type { CureDay, Intention, Zikr } from '../types'
import { formatShortDate } from '../lib/format'

export function RequestsView({ intentions, cureDays, zikrs, onAdd, onStatus }: {
  intentions: Intention[]
  cureDays: CureDay[]
  zikrs: Zikr[]
  onAdd: () => void
  onStatus: (intention: Intention, status: Intention['status']) => void
}) {
  const active = intentions.filter((item) => item.status !== 'temoignage')
  const archived = intentions.filter((item) => item.status === 'temoignage')
  const zikrName = (id: string) => zikrs.find((item) => item.id === id)?.nom ?? 'Zikr personnel'

  return (
    <main className="px-4 pb-28 sm:px-7">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Intention & confiance</p><h2 className="mt-1 text-2xl font-semibold text-cream">Mes demandes</h2></div>
        <button type="button" onClick={onAdd} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gold px-3 text-xs font-semibold text-ink"><Plus size={15} /> Nouvelle</button>
      </div>

      {!active.length ? (
        <div className="panel mt-6 rounded-[1.75rem] p-8 text-center">
          <HeartHandshake size={36} strokeWidth={1.4} className="mx-auto text-gold" />
          <h3 className="mt-4 text-lg font-semibold text-cream">Dépose une intention</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-sand/60">Lie une demande à une cure. Elle reste uniquement sur cet appareil, comme tout ton journal.</p>
          <button type="button" onClick={onAdd} className="mt-5 min-h-11 rounded-xl border border-gold/25 px-5 text-sm font-semibold text-gold">Écrire une intention</button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {active.map((intention) => {
            const days = cureDays.filter((day) => day.intentionId === intention.id && day.status === 'fait')
            const zikr = zikrs.find((item) => item.id === intention.zikrId)
            const duration = zikr?.dureeJours
            return (
              <article key={intention.id} className="panel rounded-3xl p-5">
                <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-gold/[.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">{intention.status === 'confiee' ? 'Confiée' : 'En cours'}</span><span className="text-xs text-sand/45">{formatShortDate(new Date(intention.createdAt))}</span></div>
                <p className="mt-5 text-lg leading-7 text-cream">« {intention.text} »</p>
                <p className="mt-2 text-xs text-sage">Avec {zikrName(intention.zikrId)}</p>
                {duration && <div className="mt-5"><div className="flex justify-between text-xs text-sand/55"><span>Parcours</span><span>{Math.min(days.length, duration)}/{duration} jours</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/[.07]"><div className="h-full rounded-full bg-sage" style={{ width: `${Math.min(days.length / duration * 100, 100)}%` }} /></div>{days.length === Math.ceil(duration / 2) && <p className="mt-2 flex items-center gap-1 text-xs text-gold"><Sparkles size={12} /> Mi-parcours atteint</p>}</div>}
                <div className="mt-5 flex gap-2 border-t border-cream/[.07] pt-4">
                  {intention.status === 'en-cours' && <button type="button" onClick={() => onStatus(intention, 'confiee')} className="min-h-10 flex-1 rounded-xl border border-cream/10 text-xs text-sand">Confier</button>}
                  <button type="button" onClick={() => onStatus(intention, 'temoignage')} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-sage/20 bg-sage/[.07] text-xs font-semibold text-sage"><CheckCircle2 size={14} /> Témoigner</button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {zikrs.filter((zikr) => zikr.dureeJours && cureDays.some((day) => day.zikrId === zikr.id)).map((zikr) => (
        <section className="mt-8" key={zikr.id}>
          <div className="flex items-center gap-2"><CalendarDays size={17} className="text-gold" /><h3 className="font-semibold text-cream">Cure {zikr.nom} · {zikr.dureeJours} jours</h3></div>
          <div className="panel mt-3 rounded-3xl p-5"><div className="grid grid-cols-8 gap-2 sm:grid-cols-10">{Array.from({ length: zikr.dureeJours ?? 0 }, (_, index) => { const day = cureDays.find((entry) => entry.zikrId === zikr.id && entry.dayNumber === index + 1); return <div key={index} title={`Jour ${index + 1}${day?.status === 'manque' ? ' manqué' : day?.status === 'fait' ? ' accompli' : ''}`} className={`grid aspect-square place-items-center rounded-lg text-[10px] ${day?.status === 'fait' ? 'bg-sage text-ink' : day?.status === 'manque' ? 'border border-coral/50 bg-coral/10 text-coral' : 'bg-cream/[.04] text-sand/35'}`}>{index + 1}</div> })}</div></div>
        </section>
      ))}

      {archived.length > 0 && <section className="mt-8"><div className="flex items-center gap-2 text-sand/55"><Archive size={16} /><h3 className="text-sm font-semibold">Témoignages archivés</h3></div><div className="mt-3 space-y-2">{archived.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-cream/[.06] px-4 py-3"><div><p className="text-sm text-cream/75">{item.text}</p><p className="mt-1 text-xs text-sand/40">{zikrName(item.zikrId)}</p></div><CheckCircle2 size={17} className="shrink-0 text-sage" /></div>)}</div></section>}
    </main>
  )
}
