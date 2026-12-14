import { useMemo, useState } from 'react'
import { BookOpen, Check, ChevronRight, Clock3, Play, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import type { Completion, Zikr, ZikrNature } from '../types'
import { formatShortDate } from '../lib/format'

const filters: Array<{ id: 'tous' | ZikrNature; label: string }> = [
  { id: 'tous', label: 'Tous' },
  { id: 'cure', label: 'Cures' },
  { id: 'quotidien', label: 'Quotidiens' },
  { id: 'protocole', label: 'Protocoles' },
  { id: 'libre', label: 'Libres' },
  { id: 'micro-dose', label: 'Micro-doses' },
]

const natureLabels: Record<ZikrNature, string> = {
  cure: 'Cure',
  quotidien: 'Quotidien',
  libre: 'Libre',
  protocole: 'Protocole',
  'micro-dose': 'Micro-dose',
}

export function ZikrsView({ zikrs, completions, onStart }: {
  zikrs: Zikr[]
  completions: Completion[]
  onStart: (zikr: Zikr) => void
}) {
  const [filter, setFilter] = useState<'tous' | ZikrNature>('tous')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Zikr | null>(null)
  const filtered = useMemo(() => zikrs.filter((zikr) => {
    const matchFilter = filter === 'tous' || zikr.nature === filter
    const query = search.toLocaleLowerCase('fr')
    return matchFilter && (!query || `${zikr.nom} ${zikr.formule} ${zikr.sens}`.toLocaleLowerCase('fr').includes(query))
  }), [zikrs, filter, search])

  return (
    <main className="px-4 pb-28 sm:px-7">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Bibliothèque locale</p><h2 className="mt-1 text-2xl font-semibold text-cream">Mes zikrs</h2></div>
        <span className="rounded-full border border-cream/10 px-3 py-1 text-xs text-sand/55">{zikrs.length} formules</span>
      </div>

      <label className="mt-5 flex min-h-12 items-center gap-3 rounded-2xl border border-cream/10 bg-cream/[.035] px-4 text-sand focus-within:border-gold/35">
        <Search size={18} className="text-sand/45" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un nom ou un sens…" className="min-w-0 flex-1 bg-transparent text-sm text-cream outline-none placeholder:text-sand/35" />
      </label>

      <div className="hide-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-7 sm:px-7">
        {filters.map((item) => <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`shrink-0 rounded-full border px-3.5 py-2 text-xs ${filter === item.id ? 'border-gold/35 bg-gold/10 font-semibold text-gold' : 'border-cream/[.08] text-sand/55'}`}>{item.label}</button>)}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((zikr) => {
          const history = completions.filter((item) => item.zikrId === zikr.id)
          const total = history.reduce((sum, item) => sum + item.count, 0)
          return (
            <button key={zikr.id} type="button" onClick={() => setSelected(zikr)} className="panel group flex min-h-40 flex-col rounded-3xl p-5 text-left hover:border-gold/25">
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-sage/[.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-sage">{natureLabels[zikr.nature]}</span>
                {zikr.formuleLongue && <Sparkles size={16} className="text-gold" aria-label="Formule complète" />}
              </div>
              <p className="arabic mt-3 truncate text-3xl leading-relaxed text-cream" lang="ar">{zikr.arabe}</p>
              <div className="mt-auto flex items-end justify-between gap-3">
                <div className="min-w-0"><h3 className="truncate font-semibold text-cream">{zikr.nom}</h3><p className="mt-1 truncate text-xs text-sand/55">{zikr.quantite ? `${zikr.quantite.toLocaleString('fr-FR')} fois` : 'Quantité libre'} · {total.toLocaleString('fr-FR')} à vie</p></div>
                <ChevronRight size={18} className="shrink-0 text-sand/30 group-hover:text-gold" />
              </div>
            </button>
          )
        })}
      </div>
      {!filtered.length && <div className="py-16 text-center text-sand/55"><SlidersHorizontal className="mx-auto mb-3" /><p>Aucun zikr ne correspond à ce filtre.</p></div>}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-5" onClick={() => setSelected(null)}>
          <article className="panel max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] p-5 sm:rounded-[2rem] sm:p-7" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-sage/[.08] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-sage">{natureLabels[selected.nature]}</span>
              <button type="button" onClick={() => setSelected(null)} className="grid h-10 w-10 place-items-center rounded-full text-sand hover:bg-cream/[.05]"><X size={19} /></button>
            </div>
            <p className="arabic mt-5 text-center text-5xl leading-[1.6] text-cream" lang="ar">{selected.arabe}</p>
            <h2 className="mt-2 text-center text-2xl font-semibold text-cream">{selected.nom}</h2>
            <p className="mt-1 text-center text-sm text-sand/65">{selected.formule}</p>
            <p className="mt-1 text-center text-sm italic text-sage">{selected.sens}</p>
            {selected.formuleLongue && <div className="mx-auto mt-4 w-fit rounded-full border border-gold/20 bg-gold/[.06] px-3 py-1 text-xs text-gold">Formule complète obligatoire</div>}

            <div className="mt-6 rounded-2xl border border-cream/[.07] bg-ink/20 p-4">
              <div className="flex items-start gap-3"><BookOpen size={17} className="mt-0.5 shrink-0 text-gold" /><div><p className="text-xs font-semibold uppercase tracking-wider text-sand/45">Instruction transmise</p><p className="mt-2 text-sm leading-6 text-cream/85">{selected.instruction}</p></div></div>
              {selected.notes && <p className="mt-4 border-t border-cream/[.07] pt-4 text-xs leading-5 text-sand/55">Note : {selected.notes}</p>}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-cream/[.03] p-4"><Clock3 size={16} className="text-sage" /><strong className="mt-2 block text-xl text-cream">{selected.quantite?.toLocaleString('fr-FR') ?? 'Libre'}</strong><span className="text-xs text-sand/50">objectif par session</span></div>
              <div className="rounded-2xl bg-cream/[.03] p-4"><Check size={16} className="text-sage" /><strong className="mt-2 block text-xl text-cream">{completions.filter((item) => item.zikrId === selected.id).length}</strong><span className="text-xs text-sand/50">sessions achevées</span></div>
            </div>

            {completions.some((item) => item.zikrId === selected.id) && (
              <div className="mt-5"><p className="text-xs font-semibold uppercase tracking-wider text-sand/45">Dernières récitations</p><div className="mt-2 space-y-2">{completions.filter((item) => item.zikrId === selected.id).slice(-3).reverse().map((item) => <div key={item.id} className="flex justify-between rounded-xl bg-cream/[.025] px-3 py-2 text-xs text-sand/60"><span>{formatShortDate(new Date(item.completedAt))}</span><span>{item.count.toLocaleString('fr-FR')} récitations</span></div>)}</div></div>
            )}

            <button type="button" onClick={() => { setSelected(null); onStart(selected) }} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gold font-semibold text-ink"><Play size={17} fill="currentColor" /> Compter maintenant</button>
          </article>
        </div>
      )}
    </main>
  )
}
