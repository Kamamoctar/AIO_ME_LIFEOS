import { MapPin, MoonStar, Sun } from 'lucide-react'
import { formatLongDate } from '../lib/format'
import type { AppSettings } from '../types'

export function AppHeader({ now, settings, onToggleTheme, onOpenSettings }: {
  now: Date
  settings: AppSettings
  onToggleTheme: () => void
  onOpenSettings: () => void
}) {
  return (
    <header className="safe-top flex items-start justify-between gap-4 px-5 pb-5 pt-5 sm:px-7">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-[.22em] text-gold">Misbaha</p>
        <h1 className="balance text-2xl font-semibold tracking-tight text-cream">As-salāmu ʿalaykum</h1>
        <p className="mt-1 capitalize text-sm text-sand/70">{formatLongDate(now)}</p>
        <button type="button" onClick={onOpenSettings} className="mt-2 inline-flex items-center gap-1.5 text-xs text-sage hover:text-cream">
          <MapPin size={13} aria-hidden="true" /> {settings.coordinates.label}
        </button>
      </div>
      <button
        type="button"
        onClick={onToggleTheme}
        className="grid h-10 w-10 place-items-center rounded-full border border-cream/10 bg-cream/[.04] text-sand hover:border-gold/35 hover:text-gold"
        aria-label={settings.appearance === 'night' ? 'Activer le thème jour' : 'Activer le thème nuit'}
      >
        {settings.appearance === 'night' ? <Sun size={18} /> : <MoonStar size={18} />}
      </button>
    </header>
  )
}
