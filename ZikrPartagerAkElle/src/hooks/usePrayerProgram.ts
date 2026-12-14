import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { AppSettings, PrayerDay, ProgramItem, Zikr } from '../types'
import { db } from '../lib/db'
import { warmPrayerCache } from '../lib/prayers'
import { resolveProgram } from '../lib/temporal'

export function usePrayerProgram(now: Date, settings?: AppSettings, zikrs: Zikr[] = []) {
  const [prayerDay, setPrayerDay] = useState<PrayerDay | null>(null)
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], [])

  useEffect(() => {
    if (!settings) return
    let alive = true
    void warmPrayerCache(now, settings).then(([today]) => {
      if (alive) setPrayerDay(today)
    })
    return () => { alive = false }
  }, [now.toDateString(), settings?.coordinates.latitude, settings?.coordinates.longitude, settings?.prayerMethod, JSON.stringify(settings?.offsets)])

  const program: ProgramItem[] = prayerDay && settings
    ? resolveProgram({
        day: now,
        now,
        prayerDay,
        zikrs,
        sessions,
        prayerSelections: settings.prayerSelections,
      })
    : []

  return { prayerDay, program, sessions }
}
