// LifeOS — Copie de sécurité native du noyau de données (APK)
//
// Le localStorage de la WebView peut être vidé par Android ou saturé. Chaque
// écriture réussie du noyau est donc recopiée dans les SharedPreferences
// natives (@capacitor/preferences), qui survivent au vidage du cache. Au
// démarrage, si la copie native est plus récente (ou si la WebView a tout
// perdu), elle est restaurée AVANT l'hydratation des stores.
import {
  LIFEOS_KERNEL_STORAGE_KEY,
  onKernelWrite,
  parseKernelEnvelope,
} from "@/lib/lifeos/kernel-storage";

const NATIVE_KEY = "lifeos_kernel_v2_mirror";
const DEBOUNCE_MS = 400;

export type KernelRestoreResult = "web" | "restored" | "in-sync" | "empty" | "error";

async function loadPlugins() {
  const [{ Capacitor }, { Preferences }] = await Promise.all([
    import("@capacitor/core"),
    import("@capacitor/preferences"),
  ]);
  return { native: Capacitor.isNativePlatform(), Preferences };
}

function updatedAt(raw: string | null): number {
  const envelope = parseKernelEnvelope(raw);
  return envelope ? Date.parse(envelope.updatedAt) || 0 : -1;
}

/**
 * À appeler une seule fois au démarrage. Restaure la copie native si besoin,
 * puis active la recopie de chaque écriture. Sans effet hors APK.
 */
export async function setupKernelMirror(): Promise<KernelRestoreResult> {
  if (typeof window === "undefined") return "web";
  try {
    const { native, Preferences } = await loadPlugins();
    if (!native) return "web";

    const webRaw = window.localStorage.getItem(LIFEOS_KERNEL_STORAGE_KEY);
    const { value: nativeRaw } = await Preferences.get({ key: NATIVE_KEY });
    let result: KernelRestoreResult = "in-sync";

    if (nativeRaw && updatedAt(nativeRaw) > updatedAt(webRaw)) {
      window.localStorage.setItem(LIFEOS_KERNEL_STORAGE_KEY, nativeRaw);
      result = "restored";
    } else if (webRaw && webRaw !== nativeRaw) {
      await Preferences.set({ key: NATIVE_KEY, value: webRaw });
    } else if (!webRaw && !nativeRaw) {
      result = "empty";
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: string | null = null;
    const flush = () => {
      if (pending === null) return;
      const value = pending;
      pending = null;
      void Preferences.set({ key: NATIVE_KEY, value }).catch(() => undefined);
    };
    onKernelWrite((raw) => {
      pending = raw;
      clearTimeout(timer);
      timer = setTimeout(flush, DEBOUNCE_MS);
    });
    // Ne rien perdre si l'app passe en arrière-plan avant la fin du délai.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        clearTimeout(timer);
        flush();
      }
    });
    return result;
  } catch {
    return "error";
  }
}
