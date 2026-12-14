import { describe, expect, it } from 'vitest'
import zikrSeed from '../../assets/zikr.json'
import { DEFAULT_SETTINGS } from '../lib/db'
import { calculatePrayerDay } from '../lib/prayers'
import { resolveProgram } from '../lib/temporal'
import type { AppSettings, ZikrData } from '../types'

const zikrs = (zikrSeed as ZikrData).zikrs

function settingsAt(latitude: number, longitude: number, offsets: AppSettings['offsets'] = {}): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    coordinates: { latitude, longitude, label: 'Test', source: 'manual' },
    offsets,
  }
}

describe('moteur temporel', () => {
  it('ancre Ya-Rachid sur le Maghrib réel du jour à Lomé (GMT)', () => {
    const day = new Date('2026-08-30T12:00:00Z')
    const settings = settingsAt(6.1256, 1.2254)
    const prayers = calculatePrayerDay(day, settings)
    const program = resolveProgram({ day, now: prayers.maghrib, prayerDay: prayers, zikrs })
    const rachid = program.find((item) => item.zikrId === 'ya_rachid')
    expect(rachid).toBeDefined()
    expect(rachid?.start.getTime()).toBe(prayers.maghrib.getTime())
    expect(rachid?.end.getTime()).toBe(prayers.isha.getTime())
    expect(rachid?.status).toBe('active')
    expect(rachid?.end.getTime()).toBeGreaterThan(rachid!.start.getTime())
  })

  it('recalcule la fenêtre quand la saison change', () => {
    const settings = settingsAt(6.1256, 1.2254)
    const june = new Date('2026-06-21T12:00:00Z')
    const december = new Date('2026-12-21T12:00:00Z')
    const junePrayers = calculatePrayerDay(june, settings)
    const decemberPrayers = calculatePrayerDay(december, settings)
    expect(junePrayers.maghrib.getTime()).not.toBe(decemberPrayers.maghrib.getTime())
  })

  it('supporte les équinoxes et une latitude élevée sans fenêtre négative', () => {
    const settings = settingsAt(59.9139, 10.7522)
    for (const iso of ['2026-03-20T12:00:00Z', '2026-09-23T12:00:00Z']) {
      const day = new Date(iso)
      const prayers = calculatePrayerDay(day, settings)
      const [rachid] = resolveProgram({ day, now: prayers.maghrib, prayerDay: prayers, zikrs: zikrs.filter((item) => item.id === 'ya_rachid') })
      expect(Number.isNaN(rachid.start.getTime())).toBe(false)
      expect(rachid.end.getTime()).toBeGreaterThan(rachid.start.getTime())
    }
  })

  it('applique les offsets manuels avant de résoudre les fenêtres', () => {
    const day = new Date('2026-08-30T12:00:00Z')
    const base = calculatePrayerDay(day, settingsAt(6.1256, 1.2254))
    const adjusted = calculatePrayerDay(day, settingsAt(6.1256, 1.2254, { fajr: -3, maghrib: 7, isha: 11 }))
    expect(adjusted.fajr.getTime() - base.fajr.getTime()).toBe(-3 * 60_000)
    expect(adjusted.maghrib.getTime() - base.maghrib.getTime()).toBe(7 * 60_000)
    expect(adjusted.isha.getTime() - base.isha.getTime()).toBe(11 * 60_000)
  })

  it('calcule un rythme à partir du restant et du temps restant', () => {
    const day = new Date('2026-08-30T12:00:00Z')
    const prayers = calculatePrayerDay(day, settingsAt(6.1256, 1.2254))
    const halfway = new Date((prayers.maghrib.getTime() + prayers.isha.getTime()) / 2)
    const instanceKey = `2026-08-30:ya_rachid:daily`
    const [rachid] = resolveProgram({
      day,
      now: halfway,
      prayerDay: prayers,
      zikrs: zikrs.filter((item) => item.id === 'ya_rachid'),
      sessions: [{ id: instanceKey, zikrId: 'ya_rachid', instanceKey, dateKey: '2026-08-30', count: 600, target: 1000, startedAt: day.toISOString(), updatedAt: day.toISOString(), elapsedSeconds: 100 }],
    })
    expect(rachid.remainingCount).toBe(400)
    expect(rachid.requiredPacePerMinute).toBeGreaterThan(0)
  })
})
