import { addDays, endOfMonth, format, startOfMonth } from 'date-fns'
import type { AppSettings, Zikr } from '../types'
import { calculatePrayerDay } from './prayers'
import { resolveProgram } from './temporal'

function icsDate(date: Date) {
  return format(date, "yyyyMMdd'T'HHmmss")
}

function escapeIcs(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

export function createMonthIcs(reference: Date, settings: AppSettings, zikrs: Zikr[]) {
  const events: string[] = []
  let cursor = startOfMonth(reference)
  const end = endOfMonth(reference)
  while (cursor <= end) {
    const prayerDay = calculatePrayerDay(cursor, settings)
    const program = resolveProgram({
      day: cursor,
      now: new Date(0),
      prayerDay,
      zikrs,
      prayerSelections: settings.prayerSelections,
    }).filter((item) => item.kind !== 'libre')
    for (const item of program) {
      events.push([
        'BEGIN:VEVENT',
        `UID:${item.instanceKey}@misbaha.local`,
        `DTSTAMP:${icsDate(new Date())}`,
        `DTSTART:${icsDate(item.start)}`,
        `DTEND:${icsDate(item.end)}`,
        `SUMMARY:${escapeIcs(`Misbaha · ${item.zikr.nom}`)}`,
        `DESCRIPTION:${escapeIcs(`${item.zikr.formule} — ${item.target ?? 'quantité libre'}`)}`,
        'BEGIN:VALARM',
        'TRIGGER:PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcs(`Fenêtre de ${item.zikr.nom}`)}`,
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n'))
    }
    cursor = addDays(cursor, 1)
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Misbaha//FR', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n')
}

export function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
