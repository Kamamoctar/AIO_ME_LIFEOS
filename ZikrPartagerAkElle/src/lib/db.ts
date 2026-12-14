import Dexie, { type EntityTable } from 'dexie'
import zikrSeed from '../../assets/zikr.json'
import type {
  AppSettings,
  Completion,
  CureDay,
  Intention,
  PrayerDay,
  SessionProgress,
  ZikrData,
  ZikrRecord,
} from '../types'

const seededPrayerSelections = Object.fromEntries(
  (zikrSeed as ZikrData).zikrs.flatMap((zikr) =>
    zikr.fenetre.type === 'apres-priere' && zikr.fenetre.prieres
      ? [[zikr.id, zikr.fenetre.prieres]]
      : [],
  ),
)

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'main',
  coordinates: {
    latitude: 6.1256,
    longitude: 1.2254,
    label: 'Lomé · GMT',
    source: 'default',
  },
  prayerMethod: 'MWL',
  offsets: { fajr: 0, maghrib: 0, isha: 0 },
  breakPolicy: 'dissocier-jour-manque',
  notificationLevel: 'local',
  notificationsEnabled: false,
  soundEnabled: true,
  hapticsEnabled: true,
  tickVolume: 0.25,
  metronomeEnabled: false,
  briefingTime: '20:00',
  prayerSelections: seededPrayerSelections,
  appearance: 'night',
  onboardingDone: false,
}

class MisbahaDatabase extends Dexie {
  settings!: EntityTable<AppSettings, 'id'>
  zikrs!: EntityTable<ZikrRecord, 'id'>
  sessions!: EntityTable<SessionProgress, 'id'>
  completions!: EntityTable<Completion, 'id'>
  intentions!: EntityTable<Intention, 'id'>
  cureDays!: EntityTable<CureDay, 'id'>
  prayerCache!: EntityTable<PrayerDay, 'dateKey'>

  constructor() {
    super('misbaha-local')
    this.version(1).stores({
      settings: 'id',
      zikrs: 'id, data.nature, data.nom',
      sessions: 'id, zikrId, dateKey, instanceKey, updatedAt',
      completions: 'id, zikrId, dateKey, completedAt, instanceKey',
      intentions: 'id, zikrId, status, createdAt',
      cureDays: 'id, zikrId, intentionId, dateKey, status',
      prayerCache: 'dateKey, coordinatesKey, method',
    })
    this.version(2).stores({
      settings: 'id',
      zikrs: 'id, data.nature, data.nom',
      sessions: 'id, zikrId, dateKey, instanceKey, updatedAt',
      completions: 'id, zikrId, dateKey, completedAt, instanceKey',
      intentions: 'id, zikrId, status, createdAt',
      cureDays: 'id, zikrId, intentionId, dateKey, status',
      prayerCache: 'dateKey, coordinatesKey, method',
    }).upgrade(async (transaction) => {
      const settings = await transaction.table('settings').get('main')
      if (settings && !settings.prayerSelections) {
        settings.prayerSelections = seededPrayerSelections
        delete settings.selectedWahhabPrayers
        await transaction.table('settings').put(settings)
      }
    })
  }
}

export const db = new MisbahaDatabase()

export async function ensureDatabase() {
  const seed = zikrSeed as ZikrData
  await db.transaction('rw', db.settings, db.zikrs, async () => {
    if (!(await db.settings.get('main'))) {
      await db.settings.add(DEFAULT_SETTINGS)
    }
    if ((await db.zikrs.count()) === 0) {
      await db.zikrs.bulkAdd(
        seed.zikrs.map((data) => ({
          id: data.id,
          data: { ...data, actif: true },
          updatedAt: new Date().toISOString(),
        })),
      )
    }
  })
}

export async function replaceZikrLibrary(data: ZikrData) {
  if (!data?.meta || !Array.isArray(data.zikrs)) {
    throw new Error('Le JSON doit contenir « meta » et une liste « zikrs ».')
  }
  const ids = new Set<string>()
  for (const zikr of data.zikrs) {
    if (!zikr.id || !zikr.nom || !zikr.arabe || !zikr.formule || !zikr.fenetre) {
      throw new Error('Chaque zikr doit avoir id, nom, arabe, formule et fenetre.')
    }
    if (ids.has(zikr.id)) throw new Error(`Identifiant en double : ${zikr.id}`)
    ids.add(zikr.id)
  }
  await db.transaction('rw', db.zikrs, async () => {
    await db.zikrs.clear()
    await db.zikrs.bulkAdd(
      data.zikrs.map((zikr) => ({
        id: zikr.id,
        data: { ...zikr, actif: zikr.actif ?? true },
        updatedAt: new Date().toISOString(),
      })),
    )
  })
}

export async function resetLocalData() {
  await db.transaction(
    'rw',
    [db.settings, db.zikrs, db.sessions, db.completions, db.intentions, db.cureDays, db.prayerCache],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.zikrs.clear(),
        db.sessions.clear(),
        db.completions.clear(),
        db.intentions.clear(),
        db.cureDays.clear(),
        db.prayerCache.clear(),
      ])
    },
  )
  await ensureDatabase()
}
