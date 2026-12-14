import { BookOpenCheck } from 'lucide-react'

export function WarningBanner() {
  return (
    <div className="border-b border-gold/15 bg-gold/[.07] px-4 py-2 text-center text-[11px] leading-4 text-sand">
      <span className="inline-flex items-center justify-center gap-1.5">
        <BookOpenCheck size={13} className="shrink-0 text-gold" aria-hidden="true" />
        Se référer à ton guide spirituel pour la validité des protocoles.
      </span>
    </div>
  )
}
