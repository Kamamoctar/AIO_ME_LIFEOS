import { useMemo, useRef, useState } from 'react'
import { Bell, BellRing, Check, ChevronDown, CloudOff, Download, FileJson, Globe2, LocateFixed, MapPin, MoonStar, RefreshCw, Smartphone, Upload, Volume2 } from 'lucide-react'
import type { AppSettings, BreakPolicy, MainPrayerName, PrayerMethod, Zikr, ZikrData, ZikrNature } from '../types'
import { getPlatformCapabilities } from '../lib/platform'

const methods: Array<{ value: PrayerMethod; label: string }> = [
  { value: 'MWL', label: 'Ligue islamique mondiale (MWL)' },
  { value: 'UOIF_12', label: 'UOIF — angles 12°' },
  { value: 'ISNA', label: 'ISNA Amérique du Nord' },
  { value: 'Egypt', label: 'Autorité égyptienne' },
  { value: 'Makkah', label: 'Umm al-Qura, La Mecque' },
  { value: 'Karachi', label: 'Université de Karachi' },
]

const cities = [
  { label: 'Lomé · GMT', latitude: 6.1256, longitude: 1.2254 },
  { label: 'Abidjan', latitude: 5.359952, longitude: -4.008256 },
  { label: 'Dakar', latitude: 14.716677, longitude: -17.467686 },
  { label: 'Paris', latitude: 48.856613, longitude: 2.352222 },
  { label: 'Bruxelles', latitude: 50.850346, longitude: 4.351721 },
  { label: 'Montréal', latitude: 45.501689, longitude: -73.567256 },
]

const prayerNames: MainPrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
const prayerLabels: Record<MainPrayerName, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }

export function SettingsView({
  settings,
  zikrs,
  onUpdate,
  onReplaceLibrary,
  onExportIcs,
  onExportBackup,
  onImportBackup,
  onEnablePush,
}: {
  settings: AppSettings
  zikrs: Zikr[]
  onUpdate: (patch: Partial<AppSettings>) => Promise<void>
  onReplaceLibrary: (data: ZikrData) => Promise<void>
  onExportIcs: () => void
  onExportBackup: () => Promise<void>
  onImportBackup: (file: File) => Promise<void>
  onEnablePush: () => Promise<void>
}) {
  const capabilities = useMemo(getPlatformCapabilities, [])
  const [message, setMessage] = useState<string | null>(null)
  const [locationBusy, setLocationBusy] = useState(false)
  const [manual, setManual] = useState({ latitude: settings.coordinates.latitude.toString(), longitude: settings.coordinates.longitude.toString(), label: settings.coordinates.label })
  const [jsonOpen, setJsonOpen] = useState(false)
  const [installOpen, setInstallOpen] = useState(false)
  const [jsonText, setJsonText] = useState(() => JSON.stringify(libraryObject(zikrs, settings), null, 2))
  const [custom, setCustom] = useState({ nom: '', arabe: '', quantite: '', fenetre: 'libre' })
  const backupInput = useRef<HTMLInputElement>(null)

  const flash = (value: string) => {
    setMessage(value)
    window.setTimeout(() => setMessage(null), 3500)
  }

  const useGeolocation = () => {
    if (!navigator.geolocation) return flash('La géolocalisation n’est pas disponible sur ce navigateur.')
    setLocationBusy(true)
    navigator.geolocation.getCurrentPosition(async (position) => {
      await onUpdate({ coordinates: { latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'Ma position', source: 'geolocation' } })
      setLocationBusy(false)
      flash('Position enregistrée uniquement sur cet appareil.')
    }, () => {
      setLocationBusy(false)
      flash('Position non autorisée. Tu peux choisir une ville ou saisir les coordonnées.')
    }, { enableHighAccuracy: true, timeout: 12_000 })
  }

  const requestLocalNotifications = async () => {
    if (!('Notification' in window)) return flash('Les notifications ne sont pas disponibles ici. Utilise le calendrier .ics.')
    const permission = await Notification.requestPermission()
    await onUpdate({ notificationsEnabled: permission === 'granted' })
    flash(permission === 'granted' ? 'Rappels locaux activés.' : 'Autorisation non accordée. Le calendrier reste disponible.')
  }

  const saveJson = async () => {
    try {
      const data = JSON.parse(jsonText) as ZikrData
      await onReplaceLibrary(data)
      flash('Bibliothèque de zikrs mise à jour.')
    } catch (error) {
      flash(error instanceof Error ? error.message : 'JSON invalide.')
    }
  }

  const addCustom = async () => {
    if (!custom.nom.trim() || !custom.arabe.trim()) return flash('Le nom et le texte arabe sont requis.')
    const id = `personnel_${Date.now()}`
    const amount = custom.quantite ? Number(custom.quantite) : null
    const next: Zikr = {
      id,
      nom: custom.nom.trim(),
      arabe: custom.arabe.trim(),
      formule: custom.nom.trim(),
      sens: '',
      quantite: Number.isFinite(amount) ? amount : null,
      nature: 'libre' as ZikrNature,
      fenetre: custom.fenetre === 'journee' ? { type: 'journee' } : { type: 'libre' },
      instruction: 'Zikr personnel.',
      notes: '',
      actif: true,
      personnel: true,
    }
    const data = libraryObject([...zikrs, next], settings)
    await onReplaceLibrary(data)
    setJsonText(JSON.stringify(data, null, 2))
    setCustom({ nom: '', arabe: '', quantite: '', fenetre: 'libre' })
    flash('Zikr personnel ajouté.')
  }

  return (
    <main className="px-4 pb-28 sm:px-7">
      <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Tout reste sur cet appareil</p><h2 className="mt-1 text-2xl font-semibold text-cream">Réglages</h2></div>
      {message && <div className="fixed left-1/2 top-5 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-sage/25 bg-[#17322f] px-4 py-3 text-center text-sm text-cream shadow-2xl"><Check size={15} className="mr-2 inline text-sage" />{message}</div>}

      <div className="mt-6 grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className="panel rounded-3xl p-5 sm:p-6">
          <SectionTitle icon={MapPin} title="Position & prières" subtitle="Calcul local avec adhan, sans appel réseau" />
          <div className="mt-5 rounded-2xl bg-sage/[.07] p-4"><p className="text-xs text-sand/50">Position actuelle</p><p className="mt-1 font-semibold text-cream">{settings.coordinates.label}</p><p className="mt-1 font-mono text-xs text-sage">{settings.coordinates.latitude.toFixed(4)}, {settings.coordinates.longitude.toFixed(4)}</p></div>
          <button type="button" onClick={useGeolocation} disabled={locationBusy} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-gold/25 text-sm font-semibold text-gold disabled:opacity-50"><LocateFixed size={17} className={locationBusy ? 'animate-spin' : ''} /> {locationBusy ? 'Localisation…' : 'Utiliser ma position'}</button>
          <label className="mt-4 block text-xs text-sand/55">Ville embarquée<select value={cities.some((city) => city.label === settings.coordinates.label) ? settings.coordinates.label : ''} onChange={(event) => { const city = cities.find((item) => item.label === event.target.value); if (city) void onUpdate({ coordinates: { ...city, source: 'city' } }) }} className="mt-2 min-h-11 w-full rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none"><option value="">Choisir…</option>{cities.map((city) => <option key={city.label}>{city.label}</option>)}</select></label>
          <div className="mt-3 grid grid-cols-2 gap-2"><input aria-label="Latitude" value={manual.latitude} onChange={(event) => setManual((value) => ({ ...value, latitude: event.target.value }))} inputMode="decimal" placeholder="Latitude" className="min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none" /><input aria-label="Longitude" value={manual.longitude} onChange={(event) => setManual((value) => ({ ...value, longitude: event.target.value }))} inputMode="decimal" placeholder="Longitude" className="min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none" /></div>
          <div className="mt-2 flex gap-2"><input aria-label="Nom de la position" value={manual.label} onChange={(event) => setManual((value) => ({ ...value, label: event.target.value }))} placeholder="Nom du lieu" className="min-h-11 min-w-0 flex-1 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none" /><button type="button" onClick={() => { const latitude = Number(manual.latitude.replace(',', '.')); const longitude = Number(manual.longitude.replace(',', '.')); if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return flash('Coordonnées invalides.'); void onUpdate({ coordinates: { latitude, longitude, label: manual.label || 'Position manuelle', source: 'manual' } }); flash('Coordonnées appliquées.') }} className="rounded-xl bg-cream px-4 text-xs font-semibold text-ink">Appliquer</button></div>
          <label className="mt-5 block text-xs text-sand/55">Méthode de calcul<select value={settings.prayerMethod} onChange={(event) => void onUpdate({ prayerMethod: event.target.value as PrayerMethod })} className="mt-2 min-h-11 w-full rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none">{methods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></label>
          <div className="mt-5"><p className="text-xs text-sand/55">Corrections manuelles (minutes)</p><div className="mt-2 grid grid-cols-3 gap-2">{(['fajr', 'maghrib', 'isha'] as MainPrayerName[]).map((name) => <label key={name} className="text-center text-[10px] text-sand/45">{prayerLabels[name]}<input type="number" value={settings.offsets[name] ?? 0} onChange={(event) => void onUpdate({ offsets: { ...settings.offsets, [name]: Number(event.target.value) } })} className="mt-1 min-h-10 w-full rounded-xl border border-cream/10 bg-night px-2 text-center font-mono text-sm text-cream outline-none" /></label>)}</div></div>
          {zikrs.map((zikr) => {
            if (zikr.fenetre.type !== 'apres-priere' || !zikr.fenetre.prieres) return null
            const selected = settings.prayerSelections[zikr.id] ?? zikr.fenetre.prieres
            return <div key={zikr.id} className="mt-5 border-t border-cream/[.07] pt-4"><p className="text-xs font-semibold text-cream">{zikr.nom} · prières actives</p><div className="mt-2 flex flex-wrap gap-2">{prayerNames.map((prayer) => <label key={prayer} className={`cursor-pointer rounded-xl border px-2.5 py-2 text-[11px] ${selected.includes(prayer) ? 'border-sage/30 bg-sage/10 text-sage' : 'border-cream/[.07] text-sand/40'}`}><input type="checkbox" className="sr-only" checked={selected.includes(prayer)} onChange={(event) => { const next = event.target.checked ? [...selected, prayer] : selected.filter((item) => item !== prayer); void onUpdate({ prayerSelections: { ...settings.prayerSelections, [zikr.id]: next } }) }} />{prayerLabels[prayer]}</label>)}</div></div>
          })}
        </section>

        <section className="panel rounded-3xl p-5 sm:p-6">
          <SectionTitle icon={BellRing} title="Rappels" subtitle="Trois niveaux, du local au calendrier" />
          {capabilities.isIOS && !capabilities.isStandalone && <div className="mt-5 rounded-2xl border border-coral/20 bg-coral/[.07] p-4"><p className="text-sm font-semibold text-coral">iPhone : installation requise pour le push</p><p className="mt-1 text-xs leading-5 text-sand/60">Dans Safari, touche Partager puis « Sur l’écran d’accueil ». En attendant, utilise l’export calendrier fiable.</p><button type="button" onClick={onExportIcs} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-coral/15 px-3 py-2 text-xs font-semibold text-coral"><Download size={14} /> Exporter le calendrier</button></div>}
          <div className="mt-5 grid grid-cols-3 gap-2">{(['local', 'push', 'ics'] as const).map((level) => { const disabled = level === 'push' && !capabilities.canPush; return <button type="button" key={level} disabled={disabled} onClick={() => void onUpdate({ notificationLevel: level })} className={`min-h-16 rounded-2xl border px-2 text-xs ${settings.notificationLevel === level ? 'border-gold/35 bg-gold/[.08] font-semibold text-gold' : 'border-cream/[.08] text-sand/50'} disabled:opacity-30`}><span className="block text-sm">N{level === 'local' ? '1' : level === 'push' ? '2' : '3'}</span>{level === 'local' ? 'Local' : level === 'push' ? 'Push' : 'Calendrier'}</button> })}</div>
          <button type="button" onClick={requestLocalNotifications} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-cream/10 text-sm text-cream"><Bell size={16} /> {settings.notificationsEnabled ? 'Rappels locaux autorisés' : 'Autoriser les rappels locaux'}</button>
          {capabilities.canPush && <button type="button" onClick={() => void onEnablePush().then(() => flash('Push activé et programme anonyme transmis.')).catch((error) => flash(error instanceof Error ? error.message : 'Push indisponible.'))} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-sage/20 bg-sage/[.06] text-sm font-semibold text-sage"><Globe2 size={16} /> Activer le serveur push optionnel</button>}
          <button type="button" onClick={onExportIcs} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cream text-sm font-semibold text-ink"><Download size={16} /> Exporter les rappels du mois (.ics)</button>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-sand/45"><CloudOff size={14} className="mt-0.5 shrink-0" /> Le serveur facultatif ne reçoit que les heures anonymes et le jeton push, jamais le nom ni le contenu de tes zikrs.</p>
        </section>

        <section className="panel rounded-3xl p-5 sm:p-6">
          <SectionTitle icon={Volume2} title="Tasbih & ressenti" subtitle="Adapté automatiquement à Android et iPhone" />
          <div className="mt-5 space-y-3"><Toggle label="Son doux à chaque tap" checked={settings.soundEnabled} onChange={(checked) => void onUpdate({ soundEnabled: checked })} /><Toggle label="Haptique Android" hint={capabilities.isIOS ? 'Non disponible sur iPhone' : undefined} disabled={capabilities.isIOS} checked={settings.hapticsEnabled && !capabilities.isIOS} onChange={(checked) => void onUpdate({ hapticsEnabled: checked })} /><Toggle label="Métronome par défaut" checked={settings.metronomeEnabled} onChange={(checked) => void onUpdate({ metronomeEnabled: checked })} /></div>
          <label className="mt-5 block text-xs text-sand/55">Volume du tick · {Math.round(settings.tickVolume * 100)} %<input type="range" min="0" max="0.5" step="0.05" value={settings.tickVolume} onChange={(event) => void onUpdate({ tickVolume: Number(event.target.value) })} className="mt-2 w-full accent-[#d9ad59]" /></label>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-cream/[.03] p-4"><div><p className="text-sm text-cream">Apparence</p><p className="text-xs text-sand/45">Nuit par défaut</p></div><button type="button" onClick={() => void onUpdate({ appearance: settings.appearance === 'night' ? 'day' : 'night' })} className="inline-flex items-center gap-2 rounded-xl border border-cream/10 px-3 py-2 text-xs text-sand"><MoonStar size={14} /> {settings.appearance === 'night' ? 'Nuit' : 'Jour'}</button></div>
        </section>

        <section className="panel rounded-3xl p-5 sm:p-6">
          <SectionTitle icon={RefreshCw} title="Continuité des cures" subtitle="Décide comment traiter un jour manqué" />
          <div className="mt-5 space-y-2">{([
            ['dissocier-jour-manque', 'Dissocier le jour manqué', 'Le jour est noté, la cure continue sans le compter.'],
            ['rattraper', 'Rattraper', 'Les jours manqués restent visibles et peuvent être rattrapés.'],
            ['recommencer', 'Recommencer', 'Une rupture relance la cure au jour 1.'],
          ] as Array<[BreakPolicy, string, string]>).map(([value, label, hint]) => <label key={value} className={`flex cursor-pointer gap-3 rounded-2xl border p-3.5 ${settings.breakPolicy === value ? 'border-gold/25 bg-gold/[.06]' : 'border-cream/[.06]'}`}><input type="radio" name="breakPolicy" checked={settings.breakPolicy === value} onChange={() => void onUpdate({ breakPolicy: value })} className="mt-1 accent-[#d9ad59]" /><span><strong className="block text-sm text-cream">{label}</strong><span className="mt-1 block text-xs leading-5 text-sand/50">{hint}</span></span></label>)}</div>
        </section>

        <section className="panel rounded-3xl p-5 sm:p-6 lg:col-span-2">
          <SectionTitle icon={FileJson} title="Données & zikrs personnels" subtitle="Édition complète, import et export" />
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-cream/[.07] p-4"><p className="text-sm font-semibold text-cream">Ajouter simplement</p><div className="mt-3 grid grid-cols-2 gap-2"><input value={custom.nom} onChange={(event) => setCustom((value) => ({ ...value, nom: event.target.value }))} placeholder="Nom / translittération" className="min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none" /><input value={custom.arabe} onChange={(event) => setCustom((value) => ({ ...value, arabe: event.target.value }))} dir="rtl" placeholder="Texte arabe" className="arabic min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-lg text-cream outline-none" /><input value={custom.quantite} onChange={(event) => setCustom((value) => ({ ...value, quantite: event.target.value }))} inputMode="numeric" placeholder="Quantité (facultatif)" className="min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none" /><select value={custom.fenetre} onChange={(event) => setCustom((value) => ({ ...value, fenetre: event.target.value }))} className="min-h-11 rounded-xl border border-cream/10 bg-night px-3 text-sm text-cream outline-none"><option value="libre">Fenêtre libre</option><option value="journee">Dans la journée</option></select></div><button type="button" onClick={() => void addCustom()} className="mt-3 min-h-10 w-full rounded-xl border border-gold/25 text-xs font-semibold text-gold">Ajouter à ma bibliothèque</button></div>
            <div className="rounded-2xl border border-cream/[.07] p-4"><p className="text-sm font-semibold text-cream">Sauvegarde de l’app</p><p className="mt-1 text-xs leading-5 text-sand/50">Exporte ou restaure les réglages, intentions, sessions, cures et historique.</p><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => void onExportBackup()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cream/10 text-xs text-sand"><Download size={14} /> Exporter</button><button type="button" onClick={() => backupInput.current?.click()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cream/10 text-xs text-sand"><Upload size={14} /> Restaurer</button></div><input ref={backupInput} type="file" accept="application/json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void onImportBackup(file).then(() => flash('Sauvegarde restaurée.')).catch((error) => flash(error instanceof Error ? error.message : 'Import impossible.')) }} /></div>
          </div>
          <button type="button" onClick={() => setJsonOpen((value) => !value)} className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl border border-cream/10 px-4 text-sm text-cream"><span className="inline-flex items-center gap-2"><FileJson size={16} className="text-gold" /> Éditeur complet zikr.json</span><ChevronDown size={17} className={jsonOpen ? 'rotate-180' : ''} /></button>
          {jsonOpen && <div className="mt-3"><textarea value={jsonText} onChange={(event) => setJsonText(event.target.value)} spellCheck={false} className="h-96 w-full resize-y rounded-2xl border border-cream/10 bg-ink p-4 font-mono text-xs leading-5 text-sage outline-none focus:border-gold/30" /><div className="mt-2 grid grid-cols-2 gap-2"><button type="button" onClick={() => { const content = new Blob([jsonText], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(content); link.download = 'zikr.json'; link.click(); URL.revokeObjectURL(link.href) }} className="min-h-11 rounded-xl border border-cream/10 text-xs text-sand">Télécharger JSON</button><button type="button" onClick={() => void saveJson()} className="min-h-11 rounded-xl bg-gold text-xs font-semibold text-ink">Valider et enregistrer</button></div></div>}
        </section>

        <section className="panel rounded-3xl p-5 sm:p-6 lg:col-span-2">
          <button type="button" onClick={() => setInstallOpen((value) => !value)} className="flex w-full items-center justify-between text-left"><SectionTitle icon={Smartphone} title="Installer Misbaha" subtitle={capabilities.isIOS ? 'Guide iPhone / Safari' : 'Guides Android et iPhone'} /><ChevronDown size={18} className={`text-sand ${installOpen ? 'rotate-180' : ''}`} /></button>
          {installOpen && <div className="mt-5 grid gap-4 md:grid-cols-2"><InstallCard title="Android · Chrome" steps={['Ouvre Misbaha dans Chrome.', 'Touche le menu ⋮ en haut à droite.', 'Choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».', 'Confirme. Lance ensuite Misbaha depuis son icône.']} /><InstallCard title="iPhone · Safari" steps={['Ouvre Misbaha dans Safari (pas dans un navigateur intégré).', 'Touche le bouton Partager □↑.', 'Fais défiler puis touche « Sur l’écran d’accueil ».', 'Touche « Ajouter ». Ouvre l’icône installée pour activer le push sur iOS 16.4+.']} /></div>}
          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-sage/[.06] p-4"><CloudOff size={18} className="mt-0.5 shrink-0 text-sage" /><p className="text-xs leading-5 text-sand/60"><strong className="text-cream">Confidentialité par défaut.</strong> Position, intentions, textes, compteurs et historique restent dans la base locale de ton appareil. Après le premier chargement, l’app fonctionne en mode avion.</p></div>
        </section>
      </div>
    </main>
  )
}

function libraryObject(zikrs: Zikr[], settings: AppSettings): ZikrData {
  return {
    meta: { version: 1, note: 'Protocoles tels que transmis. Champs « notes » libres. Validité : se référer à son guide.' },
    priere: {
      methodeDefaut: settings.prayerMethod,
      methodesDisponibles: ['MWL', 'UOIF_12', 'ISNA', 'Egypt', 'Makkah', 'Karachi'],
      offsetManuelMinutes: settings.offsets,
      position: { mode: 'geoloc-au-1er-lancement | ville-liste-embarquee | lat-long-manuel', cacheeLocalement: true },
    },
    zikrs,
  }
}

function SectionTitle({ icon: Icon, title, subtitle }: { icon: typeof MapPin; title: string; subtitle: string }) {
  return <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/[.08] text-gold"><Icon size={18} /></span><div className="min-w-0"><h3 className="font-semibold text-cream">{title}</h3><p className="mt-0.5 text-xs text-sand/45">{subtitle}</p></div></div>
}

function Toggle({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return <label className={`flex items-center justify-between gap-3 rounded-2xl border border-cream/[.06] p-3.5 ${disabled ? 'opacity-40' : 'cursor-pointer'}`}><span><span className="block text-sm text-cream">{label}</span>{hint && <span className="mt-0.5 block text-[10px] text-sand/45">{hint}</span>}</span><input type="checkbox" disabled={disabled} checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 accent-[#d9ad59]" /></label>
}

function InstallCard({ title, steps }: { title: string; steps: string[] }) {
  return <div className="rounded-2xl border border-cream/[.07] p-4"><h4 className="font-semibold text-cream">{title}</h4><ol className="mt-3 space-y-3">{steps.map((step, index) => <li key={step} className="flex gap-3 text-xs leading-5 text-sand/60"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold/10 text-[10px] font-bold text-gold">{index + 1}</span><span>{step}</span></li>)}</ol></div>
}
