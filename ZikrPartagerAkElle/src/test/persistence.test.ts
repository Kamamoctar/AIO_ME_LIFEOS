import { afterEach, describe, expect, it } from 'vitest'
import { db } from '../lib/db'

describe('reprise du tasbih', () => {
  afterEach(async () => {
    await db.sessions.clear()
  })

  it('restaure 623 puis persiste le tap suivant à 624', async () => {
    const id = '2026-08-30:ya_rachid:daily'
    await db.sessions.put({
      id,
      zikrId: 'ya_rachid',
      instanceKey: id,
      dateKey: '2026-08-30',
      count: 623,
      target: 1000,
      startedAt: '2026-08-30T18:45:00.000Z',
      updatedAt: '2026-08-30T19:15:00.000Z',
      elapsedSeconds: 1800,
    })
    const restored = await db.sessions.get(id)
    expect(restored?.count).toBe(623)
    await db.sessions.update(id, { count: (restored?.count ?? 0) + 1 })
    expect((await db.sessions.get(id))?.count).toBe(624)
  })
})
