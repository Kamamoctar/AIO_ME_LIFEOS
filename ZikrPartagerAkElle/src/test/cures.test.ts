import { describe, expect, it } from 'vitest'
import { applyBreakPolicy } from '../lib/cures'
import type { CureDay } from '../types'

function days(count: number): CureDay[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `ya_aziz:default:2026-08-${String(index + 1).padStart(2, '0')}`,
    zikrId: 'ya_aziz',
    dayNumber: index + 1,
    dateKey: `2026-08-${String(index + 1).padStart(2, '0')}`,
    status: 'fait' as const,
  }))
}

describe('politiques de rupture des cures', () => {
  it('dissocie un jour manqué au jour 23 sans planter ni perdre le parcours', () => {
    const result = applyBreakPolicy(days(22), 'ya_aziz', new Date('2026-08-24T12:00:00Z'), 'dissocier-jour-manque')
    expect(result.restarted).toBe(false)
    expect(result.currentDay).toBe(23)
    expect(result.days.some((day) => day.dateKey === '2026-08-23' && day.status === 'manque')).toBe(true)
    expect(result.days.some((day) => day.dateKey === '2026-08-24' && day.status === 'fait')).toBe(true)
  })

  it('recommence au jour 1 quand cette politique est choisie', () => {
    const result = applyBreakPolicy(days(22), 'ya_aziz', new Date('2026-08-24T12:00:00Z'), 'recommencer')
    expect(result.restarted).toBe(true)
    expect(result.currentDay).toBe(1)
    expect(result.days).toHaveLength(1)
  })

  it('reste idempotent si le jour est déjà fait', () => {
    const existing = days(23)
    const result = applyBreakPolicy(existing, 'ya_aziz', new Date('2026-08-23T12:00:00Z'), 'rattraper')
    expect(result.days).toHaveLength(23)
    expect(result.currentDay).toBe(23)
  })
})
