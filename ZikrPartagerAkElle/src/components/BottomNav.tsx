import { BarChart3, HeartHandshake, Home, Library, Settings } from 'lucide-react'

export type ViewName = 'today' | 'zikrs' | 'requests' | 'progress' | 'settings'

const items: Array<{ id: ViewName; label: string; Icon: typeof Home }> = [
  { id: 'today', label: 'Aujourd’hui', Icon: Home },
  { id: 'zikrs', label: 'Mes zikrs', Icon: Library },
  { id: 'requests', label: 'Demandes', Icon: HeartHandshake },
  { id: 'progress', label: 'Progrès', Icon: BarChart3 },
  { id: 'settings', label: 'Réglages', Icon: Settings },
]

export function BottomNav({ active, onChange }: { active: ViewName; onChange: (view: ViewName) => void }) {
  return (
    <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 mx-auto border-x-0 border-b-0 lg:bottom-5 lg:max-w-2xl lg:rounded-2xl lg:border" aria-label="Navigation principale">
      <div className="mx-auto grid max-w-2xl grid-cols-5 px-1 pt-1.5">
        {items.map(({ id, label, Icon }) => {
          const selected = id === active
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] ${selected ? 'text-gold' : 'text-sand/65 hover:text-sand'}`}
              aria-current={selected ? 'page' : undefined}
            >
              {selected && <span className="absolute top-0 h-0.5 w-5 rounded-full bg-gold" />}
              <Icon size={20} strokeWidth={selected ? 2.2 : 1.6} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
