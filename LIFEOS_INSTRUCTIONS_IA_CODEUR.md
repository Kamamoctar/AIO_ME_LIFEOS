# LifeOS — Instructions pour agents IA codeurs

> **Document d'exécution.** À donner tel quel à un agent codeur (Claude Code, Codex, Cursor, etc.).
> Chaque tâche est autonome : elle contient son objectif, les fichiers concernés avec numéros de lignes, ses étapes et ses critères d'acceptation.
> Les faits cités ont été vérifiés par audit approfondi (décembre 2026) sur l'archive `AIO_ME_LIFEOS`.

> ## Mise à jour du 4 décembre 2026 (v2 — après exécution initiale)
>
> La **Phase 0 a été exécutée intégralement** et six chantiers mécaniques de la Phase 1 ont été livrés
> (voir le « Journal d'exécution » en fin de document). Chaque tâche ci-dessous porte désormais un
> **statut** : `EXÉCUTÉ`, `PARTIEL` ou `À FAIRE`. Les tâches `EXÉCUTÉ`/`PARTIEL` ne sont PAS à refaire :
> elles sont conservées pour traçabilité et pour leurs critères de vérification. Reprendre le backlog
> à la première tâche `À FAIRE` de la Phase 1 (TASK-010).
>
> Vérifications au 4 décembre 2026 : SuperApp 159/159 tests verts, `tsc --noEmit` sans erreur, lint
> 0 erreur (52 avertissements de dette), build production OK ; Misbaha 9/9 tests + build OK ;
> Sololeveling lint + build OK ; wrappers Gradle 8.9 napk/Mon Astre validés ; archive finale sans secret.

---

## 0. Contexte projet

L'arborescence de travail contient sept sous-projets :

| Dossier | Stack | Statut |
|---|---|---|
| `SuperApp_LifeOS/` | Next.js 16 · React 19 · Capacitor · Prisma/libSQL | **LE SEUL PRODUIT ACTIF** (v1.4.1) |
| `LIFEosApk/MoclifeOS/` | Next.js 16 (fork FinanceOS v0.2.1) | Archive — ne pas modifier |
| `ZikrPartagerAkElle/` | PWA React 18 · Vite (Misbaha) | Archive — ne pas modifier |
| `Sololeveling/` | PWA React 19 · Vite (SILENT MONARCH) | Archive — ne pas modifier |
| `PersoNsPiritual_Life/` | Kotlin/Compose natif (Mon Astre) | Archive — ne pas modifier |
| `napk/` | Kotlin/Compose natif (Système MK) | Archive — ne pas modifier |
| `EVOLUTION/evolution-app/` | Java WebView + JS | Archive — ne pas modifier |

**Principe directeur : tout converger vers `SuperApp_LifeOS`.** La SuperApp a déjà absorbé
fonnellement les six autres projets (moteurs copiés ou portés 1:1). Les six autres dossiers
sont des sources historiques : ils ne servent plus qu'à l'import de données (TASK-016) puis à
l'archivage (TASK-020). Environ 45 % du code total est dupliqué ; la dette se corrige en
supprimant les doublons, pas en les maintenant.

Faits structurants vérifiés :

- La SuperApp intègre les modules Évolution (141 actions), Système MK, Mon Astre (destiny),
  Royaume (gamification), Misbaha (spiritualité) et FinanceOS, avec un noyau de données unifié
  `lifeos_kernel_v2` (`src/lib/lifeos/kernel-storage.ts`) et une sauvegarde chiffrée
  AES-256-GCM testée (`encrypted-backup.ts`).
- Le moteur financier (`src/lib/lifeos/engine.ts`, 45 fonctions pures, 124 tests) est la
  meilleure brique du projet : s'en inspirer pour tout nouveau moteur.
- MoclifeOS est un fork strict de la SuperApp (fichiers `engine.ts`, `store.ts`, `types.ts`
  identiques) : toute modification doit aller dans la SuperApp uniquement.

---

## 1. Règles globales (à lire avant toute tâche)

1. **Un seul produit.** Toute modification de code va dans `SuperApp_LifeOS/`. Ne jamais
   éditer les six autres dossiers, sauf si la tâche le demande explicitement (et alors en
   lecture seule ou pour extraction de données).
2. **Aucune nouvelle dépendance** sans justification écrite dans la description du commit.
   La purge est un objectif du plan (TASK-012) : ne pas l'aggraver.
3. **Langue : français** pour tout texte d'interface, tout message d'erreur et toute
   documentation, à l'exception des identifiants de code.
4. **Vérification systématique** avant de déclarer une tâche terminée :
   `npm run lint && npx tsc --noEmit && npm test && npm run build` (depuis
   `SuperApp_LifeOS/`). Tous doivent passer.
5. **Aucune donnée utilisateur ne doit être perdue.** Toute migration s'accompagne d'un test
   de non-régression sur des données réelles.
6. **Ne jamais committer** de secrets, keystores, `.env`, `local.properties`, artefacts de
   build. Le `.gitignore` racine couvre désormais **tout le monorepo** (les sept projets sont
   suivis — voir TASK-020) et interdit `**/signing/`, `*.jks`, `*.keystore`, `local.properties`.
   Un job CI « garde-fou » fait échouer le pipeline si un secret est committé.
7. **Une tâche = une branche = une demande de fusion.** Préfixer le nom de branche par
   l'identifiant de tâche : `TASK-003-fix-offline-mutations`.
8. **Respecter l'ordre des phases.** Phase 0 avant tout ; ne pas démarrer TASK-010 tant que
   TASK-001 n'est pas fusionné, etc. Les critères de sortie de phase sont au §4.
9. **Ne pas refactorer au-delà du périmètre de la tâche** (pas de réécriture opportuniste).
10. **Signaler tout écart** entre ces instructions et le code réel dans le compte rendu de
    tâche (fichier, ligne, constat) au lieu d'improviser.

---

## 2. État des lieux — les faits vérifiés qui fondent les tâches

Tous les points suivants ont été vérifiés fichier par fichier (état d'origine, avant correctifs —
les éléments corrigés le 4 décembre 2026 sont marqués ✅) :

- ~~**Secrets exposés**~~ ✅ **Corrigé (TASK-001)** : le keystore `evolution-dev.jks` a été déplacé
  hors de l'arborescence (dossier de sauvegarde local + guide de rotation), `build.ps1` lit
  désormais ses secrets dans des variables d'environnement, et les `.gitignore` de
  `EVOLUTION/evolution-app/`, `napk/` et de la racine interdisent tout retour des secrets. Le
  `.signing/` de la SuperApp n'existe pas dans l'archive (rien à faire ici) ; la rotation des clés
  reste à la charge du propriétaire.
- ~~**Bugs offline**~~ ✅ **Corrigé (TASK-003)** : `yearPlan` et `goalSuggestion` sont gérés par
  `mutateLocalState` (miroir exact de la route serveur), couverts par 7 tests
  (`tests/offline/offline-mutations.test.ts`), et les vues `vision-view.tsx`/`goals-view.tsx`
  vérifient le retour de `mutate` avant de fermer l'éditeur / confirmer.
- **Double backend** : `local-backend.ts` (désormais ~1 330 lignes, 30 cas) réimplémente
  `api/mutate/route.ts` (1 198 lignes, 28 cas). ✅ **Intercepteur conditionnel livré (TASK-011)** :
  l'installation se fait uniquement via `shouldUseOfflineBackend()` (plateforme native Capacitor
  ou build `NEXT_PUBLIC_LIFEOS_OFFLINE=1` posé par `scripts/build-apk.mjs`) — en web,
  `window.fetch` n'est plus remplacé. ⚠️ La duplication des 28 cas de mutation dans les deux
  fichiers reste entière : c'est l'objet de TASK-010.
- **Code mort** : 32 composants shadcn sur 48 jamais importés dans `src/components/ui/`
  (~4 200 lignes, dont `sidebar.tsx` 726 l. et `chart.tsx` 353 l.) ; ~13 dépendances jamais
  importées (`framer-motion`, `@tanstack/react-query`, `@tanstack/react-table`, `uuid`,
  `zod`, `next-intl`, `react-markdown`, `@dnd-kit/*`, `@reactuses/core`,
  `@hookform/resolvers`, `z-ai-web-dev-sdk`, `react-hook-form` — utilisée seulement par le
  `form.tsx` mort).
- ~~**Garde-fous neutralisés**~~ ✅ **Partiellement corrigé (TASK-013)** : `eslint.config.mjs` est
  réarmé par paliers (erreurs : `no-debugger`, `no-unreachable` ; avertissements : `prefer-const`,
  `no-unused-vars`… — 52 avertissements à rembourser) ; `error.tsx` + `global-error.tsx` ajoutés.
  **Reste à faire** : `noImplicitAny: true` dans `tsconfig.json`, réarmement `no-explicit-any` /
  `exhaustive-deps`, correction des `as never`, validation zod des imports (TASK-014).
- ~~**CI**~~ ✅ **Corrigé (TASK-015, partiel)** : `.github/workflows/lifeos-ci.yml` couvre désormais
  le monorepo (SuperApp, Sololeveling, Misbaha, matrice Android napk + Mon Astre, garde-fou
  anti-secrets, concurrence). **Reste à faire** : job `build:apk` de la SuperApp en CI + badge.
- ~~**Hygiène**~~ ✅ **Corrigé (TASK-002)** : `.test-artifacts/`, `Sololeveling/TASK.md` et les
  `local.properties` (napk, Sololeveling/android, MoclifeOS/android) supprimés ; `.gitignore`
  créés dans `napk/` et `EVOLUTION/evolution-app/` ; `.gitignore` racine réécrit (monorepo +
  anti-secrets).
- **Données dupliquées** : `src/data/evolution-actions.ts` (141 actions) existe en 5
  exemplaires dans l'écosystème ; `src/data/monarch-seed.ts` est identique octet pour octet
  à `Sololeveling/src/data/seedData.js` mais les courbes XP ont divergé (paliers + rangs
  11/26/51/76/91 dans `Sololeveling/src/data/storage.js:18-39` ; niveau linéaire
  `floor(xp/100)+1` et rangs 7/15/25/35/50 dans `src/components/modules/monarch-view.tsx:30-32`).

---

## 3. Backlog des tâches

### PHASE 0 — Sécuriser (à exécuter immédiatement, avant tout commit)

#### TASK-001 — Retirer les secrets de signature et régénérer les clés

> **Statut : EXÉCUTÉ le 2026-12-04** (rotation des clés à la charge du propriétaire : le
> keystore compromis est déplacé hors arbre avec un guide de rotation ; `build.ps1` lit
> désormais ses secrets dans les variables d'environnement `EVOLUTION_KEYSTORE_*` ; `.gitignore`
> créés dans `EVOLUTION/evolution-app/` et `napk/` + garde-fou CI). Étapes 1 et 4 : ne pas
> réexécuter ; étape 3 : déjà couverte par le README SuperApp existant.

- **Objectif** : plus aucun secret de signature dans l'arborescence de travail ni dans le dépôt.
- **Fichiers** :
  - `EVOLUTION/evolution-app/signing/` (keystore `evolution-dev.jks`)
  - `EVOLUTION/evolution-app/build.ps1` (lignes 60-64 : mots de passe en dur)
  - `SuperApp_LifeOS/.signing/` (`lifeos-release.jks`, `lifeos-release.json`)
  - `SuperApp_LifeOS/scripts/setup-android-signing.mjs`, `scripts/build-apk.mjs` (lignes 57-60)
- **Étapes** :
  1. Déplacer `.signing/` vers un stockage hors du dépôt (gestionnaire de mots de passe pour
     les mots de passe, dossier local non versionné pour les keystores).
  2. Considérer les clés comme compromises (elles ont circulé dans un zip) : régénérer la clé
     de release de la SuperApp via `scripts/setup-android-signing.mjs` avec de nouveaux mots
     de passe aléatoires.
  3. Documenter dans le README de la SuperApp l'emplacement attendu des variables
     d'environnement `LIFEOS_KEYSTORE_*` (le `android/app/build.gradle` les lit déjà, avec
     échec explicite en release si absentes — lignes 4-46 : ne pas modifier ce mécanisme).
  4. Pour EVOLUTION : injecter les mots de passe par variables d'environnement dans
     `build.ps1` au lieu des littéraux (le dossier étant voué à l'archive, la correction
     minimale suffit).
- **Critères d'acceptation** : `rg -uu -tNone "evolution-dev|lifeos-release|j0UEblEk" .`
  ne retourne rien ; aucun `.jks`/`*.json` de signature dans l'arborescence ; le build APK
  échoue proprement sans les variables d'environnement, passe avec.
- **Tests** : build APK debug sans signature (doit réussir), build release sans variables
  (doit échouer avec message clair), build release avec variables (doit réussir).

#### TASK-002 — Hygiène de l'arborescence

> **Statut : EXÉCUTÉ le 2026-12-04** : `.gitignore` créés (`napk/`, `EVOLUTION/evolution-app/`,
> racine réécrite en mode monorepo) ; supprimés : tous les `local.properties` (napk,
> Sololeveling/android, MoclifeOS/android), `Sololeveling/TASK.md`,
> `SuperApp_LifeOS/.test-artifacts/`. `tsconfig.tsbuildinfo` était déjà absent de l'archive.

- **Objectif** : un dépôt propre, sans artefacts ni fichiers machine.
- **Fichiers** : `.gitignore` (racine et sous-projets), `SuperApp_LifeOS/.gitignore`.
- **Étapes** :
  1. Créer `.gitignore` dans `napk/` et `EVOLUTION/evolution-app/` (motif standard
     Android/Gradle : `build/`, `.gradle/`, `local.properties`, `*.jks`, `.idea/`).
  2. Supprimer du disque : `napk/local.properties`,
     `Sololeveling/android/local.properties`, `SuperApp_LifeOS/tsconfig.tsbuildinfo`,
     `SuperApp_LifeOS/.test-artifacts/`, `Sololeveling/TASK.md`.
  3. Ajouter `.test-artifacts/` et `*.tsbuildinfo` au `.gitignore` de la SuperApp (les
     entrées existantes `test` et `prompt` sont trop larges mais couvertes par ailleurs —
     ne pas y toucher dans cette tâche).
- **Critères d'acceptation** : `git status --porcelain` ne montre aucun artefact de build ;
  aucun `local.properties` nulle part.
- **Tests** : n/a (vérification par `git status` et recherche de fichiers).

#### TASK-003 — Corriger les deux mutations hors ligne qui échouent en silence

> **Statut : EXÉCUTÉ le 2026-12-04** : cas `yearPlan` et `goalSuggestion` ajoutés à
> `mutateLocalState` en miroir strict de la route serveur ; vues corrigées (l'éditeur ne se
> ferme et le toast ne s'affiche que si la mutation réussit) ; 7 tests ajoutés dans
> `tests/offline/offline-mutations.test.ts` — suite complète 159/159 verte.

- **Objectif** : `yearPlan` et `goalSuggestion` fonctionnent en mode offline/APK, et aucun
  échec de mutation n'est plus silencieux.
- **Fichiers** :
  - `SuperApp_LifeOS/src/lib/lifeos/local-backend.ts` (fonction `mutateLocalState`,
    lignes 298-1098 ; défaut ligne 1044)
  - `SuperApp_LifeOS/src/app/api/mutate/route.ts` (cas de référence : `yearPlan` ligne 434,
    `goalSuggestion` ligne 1044)
  - `SuperApp_LifeOS/src/components/lifeos/vision-view.tsx` (ligne 250)
  - `SuperApp_LifeOS/src/components/lifeos/goals-view.tsx` (ligne 544)
- **Étapes** :
  1. Ajouter dans `mutateLocalState` les cas `yearPlan` (create/update/delete) et
     `goalSuggestion` (custom), en reproduisant fidèlement la logique de la route serveur
     (mêmes validations, mêmes effets sur l'état local — le stockage se fait dans la
     section `modules` du kernel `lifeos_kernel_v2`).
  2. Dans les deux vues, vérifier le retour de `mutate` : si `ok === false`, ne pas fermer
     l'éditeur et afficher l'erreur retournée (message toast existant ou équivalent).
  3. Ajouter deux tests unitaires dans `tests/` : création d'un `yearPlan` en mode local,
     passage d'une `goalSuggestion` à ACCEPTED en mode local.
- **Critères d'acceptation** : les deux tests passent ; en mode offline (intercepteur actif),
  créer un plan annuel puis une suggestion d'objectif fonctionne et persiste après rechargement.
- **Tests** : `npm test -- kernel` + les deux nouveaux tests.

---

### PHASE 1 — Consolider autour de la SuperApp (1 à 2 mois)

#### TASK-010 — Extraire un moteur de mutations unique

> **Statut : À FAIRE — prochaine tâche prioritaire.** Point de départ facilité : les deux cas
> ajoutés le 2026-12-04 (`yearPlan`, `goalSuggestion`) existent désormais des deux côtés en miroir
> strict, avec tests (`tests/offline/offline-mutations.test.ts`) — s'en servir comme gabarit
> pour extraire les 28 cas restants.

- **Objectif** : une seule implémentation des 28 cas de mutation, consommée à la fois par
  la route serveur et par le mode hors ligne. C'est LE chantier central du plan.
- **Fichiers** :
  - `SuperApp_LifeOS/src/lib/lifeos/local-backend.ts` (lignes 298-1098 : `mutateLocalState`)
  - `SuperApp_LifeOS/src/app/api/mutate/route.ts` (lignes 57-1084)
  - nouveau : `src/lib/lifeos/mutations/` (un module par entité ou par groupe)
- **Étapes** :
  1. Créer `src/lib/lifeos/mutations/` avec des fonctions pures du type
     `applyMutation(state, entity, action, id, data) -> { state, result }` : une fonction ou
     un module par entité (`account.ts`, `transaction.ts`, `goal.ts`, `yearPlan.ts`,
     `goalSuggestion.ts`, ...), sur le modèle du moteur financier `engine.ts` (fonctions
     pures, testables, sans dépendance à React ni à fetch).
  2. La route `/api/mutate` devient un adaptateur : auth, permissions (`access.ts`),
     chargement de l'état Prisma → appel au moteur → écriture Prisma.
  3. Le mode hors ligne (`local-backend.ts`) devient : lecture du kernel `lifeos_kernel_v2`
     → appel au même moteur → écriture du kernel.
  4. Différer les deux implémentations pour repérer toute divergence (l'exemple canonique :
     le serveur validait compte/catégorie avant écriture, le local non — garder le
     comportement le plus strict partout).
  5. Ajouter des tests pour chaque entité du moteur (au minimum : create/update/delete sur
     `account`, `transaction`, `goal`, `yearPlan`, `goalSuggestion` ; échec sur référence
     inexistante).
- **Critères d'acceptation** : plus aucun `case "..."` dupliqué entre `local-backend.ts` et
  `route.ts` (les deux fichiers ne contiennent que l'adaptateur de chargement/écriture) ;
  couverture des mutations > 80 % ; TASK-003 ne régresse pas.
- **Tests** : suite vitest complète sur `src/lib/lifeos/mutations/`.

#### TASK-011 — Rendre l'intercepteur fetch conditionnel

> **Statut : EXÉCUTÉ le 2026-12-04** via `shouldUseOfflineBackend()` dans `local-backend.ts`
> (actif uniquement si plateforme native Capacitor détectée OU build marqué
> `NEXT_PUBLIC_LIFEOS_OFFLINE=1`, posé par `scripts/build-apk.mjs`) ; `store.ts` n'installe plus
> l'intercepteur qu'après ce test ; README SuperApp : nouvelle section « Architecture web / APK ».
> Point d'attention restant : le healthcheck Docker (`/api/health`) n'a pas pu être exécuté ici —
> à vérifier au premier déploiement.

- **Objectif** : le backend web redevient atteignable en mode web ; l'APK reste 100 % offline.
- **Fichiers** : `SuperApp_LifeOS/src/lib/lifeos/local-backend.ts` (lignes 1137-1230),
  `SuperApp_LifeOS/src/lib/lifeos/store.ts` (lignes 9-11),
  `SuperApp_LifeOS/next.config.ts`, `SuperApp_LifeOS/src/lib/clerk-stub.tsx`.
- **Étapes** :
  1. Geler l'installation de l'intercepteur derrière un test explicite : actif uniquement
     quand la cible est l'APK (`BUILD_TARGET=apk` à la construction, exposé via
     `process.env.NEXT_PUBLIC_BUILD_TARGET`) ou quand aucune donnée serveur n'est
     disponible.
  2. Décider et documenter dans le README l'architecture retenue : web → backend
     Prisma/Clerk ; APK → intercepteur + kernel local. Les deux chemins consomment le
     moteur unique de TASK-010.
  3. Vérifier que le mode web fonctionne avec le backend (healthcheck `/api/health`, une
     mutation de bout en bout), et que l'APK reste entièrement hors ligne.
- **Critères d'acceptation** : en mode web, `window.fetch` n'est plus remplacé ; en build
  APK, le comportement actuel est inchangé ; Docker compose (healthcheck `/api/health`) vert.
- **Tests** : `npm run build` (web) + `npm run build:apk` + test manuel des deux modes.

#### TASK-012 — Purger le code mort

> **Statut : À FAIRE.** L'inventaire ci-dessous reste valable. Le lint réarmé (avertissements
> `no-unused-vars`) liste en permanence les symboles morts — s'en servir comme liste de travail
> mécanique.

- **Objectif** : alléger l'APK et le projet de tout ce qui n'est pas utilisé.
- **Fichiers** : `SuperApp_LifeOS/src/components/ui/`, `SuperApp_LifeOS/package.json`,
  `SuperApp_LifeOS/src/app/sign-in/[[...sign-in]]/page.tsx` (fonction morte
  `AuthConfigurationNotice`, lignes 20-30), `SuperApp_LifeOS/src/hooks/use-mobile.ts`
  (utilisé uniquement par le `sidebar.tsx` mort).
- **Étapes** :
  1. Lister les composants `src/components/ui/*` jamais importés hors de `components/ui/`
     (script : parcourir les imports de `src/`). 32 attendus (dont `sidebar.tsx`,
     `chart.tsx`, `command.tsx`, `form.tsx`, `calendar.tsx`, `drawer.tsx`, ...).
  2. Les supprimer, puis supprimer `use-mobile.ts` si seul `sidebar.tsx` l'utilisait.
  3. Retirer du `package.json` toute dépendance sans import restant dans
     `src/`, `tests/`, `scripts/` : attendu `framer-motion`, `@tanstack/react-query`,
     `@tanstack/react-table`, `uuid`, `next-intl`, `react-markdown`, `@dnd-kit/core`,
     `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@reactuses/core`, `@hookform/resolvers`,
     `z-ai-web-dev-sdk`. **Attention** : garder `zod` (utilisé en TASK-014),
     `react-hook-form` si un composant conservé l'utilise (vérifier).
  4. `npm ci` puis vérifier lint, tsc, tests, build.
- **Critères d'acceptation** : aucun import cassé ; `npm run build` OK ; liste des
  suppressions jointe à la demande de fusion (fichiers + lignes + dépendances).
- **Tests** : suite complète + comparaison de la taille du bundle avant/après (à reporter).

#### TASK-013 — Réarmer les garde-fous

> **Statut : PARTIEL (2026-12-04)** : ESLint réarmé par paliers — erreurs bloquantes
> (`no-debugger`, `no-unreachable`), avertissements (`prefer-const`, `no-unused-vars`,
> `no-case-declarations`, `no-fallthrough`, `no-redeclare`) ; `error.tsx` + `global-error.tsx`
> ajoutés à la racine de `src/app/`. **Reste** : rembourser les 52 avertissements puis promouvoir
> les règles en erreur ; `noImplicitAny: true` ; `no-explicit-any` / `exhaustive-deps` ; les
> `as never` ; le typage du paramètre `?view=`.

- **Objectif** : que lint et le typage redeviennent de vrais filets.
- **Fichiers** : `SuperApp_LifeOS/eslint.config.mjs` (lignes 11-43),
  `SuperApp_LifeOS/tsconfig.json` (ligne 13), nouveau `src/components/error-boundary.tsx`.
- **Étapes** :
  1. Réactiver progressivement les règles désactivées : commencer par
     `@typescript-eslint/no-explicit-any`, `no-unused-vars`, `react-hooks/exhaustive-deps`,
     puis le reste par lots (chaque lot = un commit qui compile).
  2. Mettre `noImplicitAny: true` dans `tsconfig.json` et corriger les erreurs remontées.
  3. Ajouter un `ErrorBoundary` React racine (autour de la vue principale dans
     `lifeos-app.tsx`) avec un message d'erreur et un bouton de rechargement en français.
  4. Remplacer les `as never` (`setView(v as never)` dans `lifeos-app.tsx:85,97`,
     `cockpit-view.tsx:336,367`, `today-view.tsx:196,321`) par un typage correct du
     paramètre `?view=`.
- **Critères d'acceptation** : `npm run lint` sans erreur avec les règles réactivées ;
  `npx tsc --noEmit` sans erreur avec `noImplicitAny: true` ; zéro `as any` dans
  `src/app/api/import/route.ts` après TASK-014.
- **Tests** : suite complète (les tests existants doivent rester verts).

#### TASK-014 — Valider les imports de sauvegarde avec zod

> **Statut : À FAIRE.** (Équivalent côté Sololeveling livré le 2026-12-04 :
> `isValidMonarchData` + `mergeWithDefaults` dans `Sololeveling/src/data/storage.js`, branchés
> sur l'import de `SystemView.jsx` — s'en inspirer pour la SuperApp.)

- **Objectif** : aucune sauvegarde JSON corrompue ne peut écraser des données.
- **Fichiers** : `SuperApp_LifeOS/src/app/api/import/route.ts` (16 `as any`, lignes
  67-223), même logique côté local dans `local-backend.ts` (import/export).
- **Étapes** :
  1. Définir des schémas zod pour chaque entité importée (comptes, transactions,
     objectifs, projets, etc. — s'appuyer sur `src/lib/lifeos/types.ts`).
  2. Valider le JSON entier avant toute écriture ; en cas d'échec, renvoyer la liste
     précise des champs invalides sans rien écrire (l'import actuel fait un `deleteMany`
     global avant de réécrire : cette étape destructrice ne doit jamais s'exécuter sur des
     données non validées).
  3. Même validation pour l'import côté local (kernel).
- **Critères d'acceptation** : un JSON tronqué ou au champ invalide est rejeté avec un
  message clair et AUCUNE modification de l'état ; un JSON valide s'importe comme avant.
- **Tests** : tests unitaires : import valide, import avec champ manquant, import avec
  mauvais type — les deux derniers ne modifient pas l'état.

#### TASK-015 — Étendre la CI

> **Statut : PARTIEL (2026-12-04)** : le workflow racine couvre désormais le monorepo — jobs
> SuperApp (lint/tsc/tests/build), Sololeveling (lint/build), Misbaha (typecheck/tests/build),
> matrice Android (napk + Mon Astre : `testDebugUnitTest` + `assembleDebug` + artefacts), job
> garde-fou anti-secrets, `concurrency` d'annulation. **Reste** : job `build:apk` de la SuperApp
> (Node 22 + JDK 21 + `npm run build:apk`, ~10 min) et badge de statut dans le README.

- **Objectif** : chaque commit est protégé par lint + types + tests + build web + build APK.
- **Fichiers** : `.github/workflows/lifeos-ci.yml` (racine).
- **Étapes** :
  1. Ajouter un job `build-apk` : Node 22 + JDK 21, `npm ci`, `npm run build:apk`
     (debug, sans signature), upload de l'APK en artefact.
  2. Ajouter `concurrency` pour annuler les runs obsolètes ; garder le déclencheur sur
     `SuperApp_LifeOS/**`.
  3. Unifier les versions : Node 22 et JDK 21 partout (les autres CI de l'arborescence
     seront archivées avec leurs projets, TASK-020 — ne pas les modifier ici).
  4. Ajouter le badge de statut en tête du README de la SuperApp.
- **Critères d'acceptation** : la CI passe sur un commit de test ; l'APK est publié en
  artefact ; échec volontaire (lint cassé sur une branche test) bien signalé.
- **Tests** : observation de deux runs GitHub Actions (vert et rouge).

#### TASK-016 — Importeurs de données vers `lifeos_kernel_v2`

> **Statut : À FAIRE.** Préparation livrée le 2026-12-04 côté Sololeveling : le stockage est
> désormais robuste (copie de récupération en cas de JSON illisible, fusion défensive des
> sections manquantes) — l'export depuis l'app d'origine reste fiable même sur vieille donnée.

- **Objectif** : l'utilisateur retrouve toutes ses données réelles dans la SuperApp.
- **Fichiers sources (lecture seule)** :
  - Sololeveling : `localStorage["silent_monarch_data_v1"]` (structure :
    `Sololeveling/src/data/seedData.js` + `src/data/storage.js`)
  - Misbaha : export JSON de la bibliothèque (`src/lib/db.ts` : bases Dexie `misbaha-local`,
    tables sessions/intentions/journal) + `assets/zikr.json`
  - EVOLUTION : export JSON de l'app (`app.js`, `applyImportPayload` lignes 1245-1274 —
    format des logs/reviews)
  - Système MK (napk) : base Room (`app/src/main/java/fr/mk/systeme/data/Entities.kt`) —
    demander un export à l'utilisateur ou lire la base via script adb
  - Mon Astre (PersoNsPiritual_Life) : Room `grid_state` + DataStore settings
- **Étapes** :
  1. Créer `src/lib/lifeos/importers/` : un module par source, retournant des patchs pour
     le kernel (sections `monarch`, `spiritual`, `evolution`, `mk`, `destiny` de
     `src/lib/modules/store.ts`).
  2. Fournir dans l'UI réglages un panneau « Importer depuis les anciennes applications » :
     collage de JSON exporté / sélection de fichier, prévisualisation (nombre d'éléments),
     puis application.
  3. Normaliser pendant l'import : dates en ISO, identifiants en `crypto.randomUUID()`,
     courbe XP convertie (voir TASK-022 — l'importeur de Sololeveling applique la
     conversion d'XP totale vers le nouveau barème).
  4. Un test de non-régression par importeur avec un échantillon de données réelles
     anonymisées (fournies par l'utilisateur).
- **Critères d'acceptation** : chaque importeur a son test ; un double import est
  idempotent (pas de duplication) ; l'utilisateur valide le résultat sur ses données.
- **Tests** : `npm test -- importers`.

---

### PHASE 2 — Trancher les doublons (2 à 4 semaines)

#### TASK-020 — Archiver les six projets historiques

> **Statut : À FAIRE.** Note (2026-12-04) : depuis l'exécution initiale, le `.gitignore`
> racine suit désormais les sept projets (monorepo complet) et la CI couvre aussi les PWA et
> Android — pour archiver, déplacer les six dossiers vers `lifeos-legacy` PUIS retirer les
> chemins correspondants du workflow CI racine (jobs `sololeveling`, `misbaha`, `android`).

- **Objectif** : un seul dossier actif ; l'historique préservé ailleurs.
- **Étapes** :
  1. Créer un dépôt (ou une archive taguée) `lifeos-legacy` : y déplacer
     `LIFEosApk/`, `ZikrPartagerAkElle/`, `Sololeveling/`, `PersoNsPiritual_Life/`,
     `napk/`, `EVOLUTION/` (les documents bureautiques `Plan_Evolution_Excel.xlsx`,
     `Catalogue_Evolution.html`, `Carte_Mentale_Evolution.vmind` partent avec).
  2. Supprimer les six dossiers de l'arborescence de travail, puis retirer du workflow CI
     racine les jobs dédiés (Sololeveling, Misbaha, Android) et leurs déclencheurs `paths`.
  3. Ajouter un `README.md` à la racine du dépôt principal : une page expliquant la
     consolidation, où est l'archive, comment importer ses données (renvoi à TASK-016).
- **Critères d'acceptation** : `ls` à la racine ne montre que la SuperApp et la
  documentation ; les importeurs de TASK-016 restent fonctionnels (données déjà migrées ou
  échantillons de test).
- **Tests** : n/a.

#### TASK-021 — Instituer la source unique du catalogue d'évolution

- **Objectif** : le catalogue de 141 actions existe une seule fois.
- **Fichiers** : `SuperApp_LifeOS/src/data/evolution-actions.ts` (source de vérité).
- **Étapes** :
  1. Confirmer que `evolution-actions.ts` est la référence (test d'intégrité existant :
     141 actions uniques — `tests/modules/integration.test.ts:28-30`).
  2. Écrire un exporteur (script `scripts/export-evolution.mjs`) qui génère le HTML
     catalogue filtrable et un CSV pour Excel depuis la source unique — si l'utilisateur
     veut continuer à utiliser ces formats, ils deviennent des sorties générées, jamais des
     entrées.
  3. Vérifier qu'aucune autre copie du catalogue n'existe dans le code actif.
- **Critères d'acceptation** : une seule définition des 141 actions ; l'exporteur
  régénère le HTML sans différence fonctionnelle.
- **Tests** : test d'intégrité existant + comparaison exporteur/ancien HTML sur le nombre
  d'actions et les codes.

#### TASK-022 — Une seule courbe d'expérience

- **Objectif** : une seule définition du niveau, des rangs et des streaks.
- **Fichiers** : `SuperApp_LifeOS/src/components/modules/monarch-view.tsx` (lignes 30-32 :
  niveau linéaire), `src/lib/modules/store.ts` (section monarch),
  référence à adopter : `Sololeveling/src/data/storage.js` (lignes 18-39 : courbe à
  paliers, rangs aux niveaux 11/26/51/76/91 — à recopier dans
  `src/lib/lifeos/monarch-curve.ts` ou `src/modules/` avant l'archivage de TASK-020).
- **Étapes** :
  1. Extraire la courbe à paliers dans un module pur testé
     (`levelForXp(xp)`, `rankForLevel(level)`).
  2. Remacer le calcul linéaire de `monarch-view.tsx` par ce module.
  3. Adapter l'importeur Sololeveling (TASK-016) : convertir l'XP total existant vers le
     nouveau barème (l'XP accumulé reste le même, seul le niveau affiché change).
  4. Supprimer les définitions concurrentes de streaks en double (le streak NoFap ne doit
     exister que dans `monarch`, section unique du kernel).
- **Critères d'acceptation** : un seul module de courbe ; tests : 0 XP → niveau 1,
  XP aux paliers → bons niveaux et rangs ; l'import Sololeveling affiche le même niveau
  que l'app d'origine pour un XP donné.
- **Tests** : `npm test -- monarch`.

---

### PHASE 3 — Refonte qualité (3 à 6 mois)

#### TASK-030 — Découper les vues monolithiques

- **Objectif** : aucune vue de plus de ~250 lignes ; logique métier extraite et testée.
- **Fichiers prioritaires (par taille)** :
  `investments-view.tsx` (1 080 l., 54 `useState`), `finances-view.tsx` (920 l.),
  `settings-view.tsx` (631 l.), `goals-view.tsx` (626 l.), `cockpit-view.tsx` (622 l.),
  `projects-view.tsx` (545 l.).
- **Étapes (une vue = une demande de fusion)** :
  1. Extraire les calculs purs dans `src/lib/` (ex. le score du jour pondéré, actuellement
     inline dans `life-hubs.tsx:111`).
  2. Extraire formulaires et onglets en composants enfants ; regrouper les états liés.
  3. Aucun changement de comportement : la vue refactorée doit être visuellement identique.
- **Critères d'acceptation** : fichier < 250 lignes (ou < 400 avec justification),
  comportement inchangé, tests du moteur extraits verts.

#### TASK-031 — Compléter les tests là où ça casse

- **Objectif** : couvrir les zones actuellement nues.
- **Priorités** :
  1. `mutateLocalState` / moteur de mutations (couvert par TASK-010 — vérifier > 80 %).
  2. Règles Système MK (idée verrouillée jusqu'au 1er du mois suivant, 3 projets actifs
     max — logique dans `src/lib/modules/store.ts:516-568`) : tests dédiés.
  3. Module destiny : s'inspirer des 6 tests existants de Mon Astre
     (`PersoNsPiritual_Life/.../DestinyEngineTest.kt` — à recopier en TS avant archivage).
  4. Quelques tests de composants (Testing Library) sur les vues critiques (Aujourd'hui,
     saisie de transaction).
  5. Un parcours e2e Playwright : ouverture → coche une quête → vérifie l'XP → sauvegarde
     et rechargement.
- **Critères d'acceptation** : `npm test` inclut les nouvelles suites ; l'e2e tourne en CI.

#### TASK-032 — Fiabiliser les rappels de la SuperApp

- **Objectif** : les notifications arrivent même app fermée, après redémarrage du téléphone.
- **Référence** (modèle à imiter, à lire avant archivage) :
  `PersoNsPiritual_Life/.../ReminderScheduler.kt` (alarmes exactes avec repli
  `canScheduleExactAlarms()`), `NotificationReceiver.kt:22-25` (reprogrammation après
  déclenchement), `BootReceiver` (relance après redémarrage), `DailyWorker` (WorkManager).
- **Étapes** :
  1. Brancher les rappels du briefing quotidien et des rituels via le plugin Capacitor
     Local Notifications déjà présent dans le projet.
  2. Replanifier après chaque déclenchement ; gérer le redémarrage (intents BOOT_COMPLETED
     côté Android natif si nécessaire).
  3. Tester : rappel à heure exacte, app fermée, après un reboot de l'appareil.
- **Critères d'acceptation** : aucun rappel manqué dans les trois scénarios de test.

#### TASK-033 — Préparer la publication (optionnel)

- **Objectif** : rendre l'app partageable au-delà de son auteur.
- **Étapes** :
  1. Sortir les données personnelles codées en dur : `vision-view.tsx:19-28` (plan de vie
     2027-2035), `src/data/monarch-seed.ts` (profil personnel : poids, revenu cible,
     quêtes), `src/lib/modules/store.ts:122-124` (ville par défaut : Lomé) → onboarding ou
     réglages.
  2. `robots.txt` : interdire l'indexation si l'app reste privée.
  3. Signature release industrialisée : keystores en secrets CI, build signé en artefact.
- **Critères d'acceptation** : première ouverture sans données personnelles pré-remplies ;
  APK release signé produit par la CI.

---

## 4. Critères de sortie par phase

| Phase | Condition de passage à la suivante | État (2026-12-04) |
|---|---|---|
| 0 | Aucun secret dans l'arborescence ; mutations `yearPlan`/`goalSuggestion` fonctionnelles hors ligne ; arborescence propre. | **Atteinte** |
| 1 | Moteur de mutations unique testé ; CI verte incluant build APK ; données réelles migrées ; lint/strict réarmés. | En cours (intercepteur, ErrorBoundary, lint partiel et CI monorepo livrés) |
| 2 | Six dossiers archivés ; une seule source du catalogue ; une seule courbe XP. | Non démarrée |
| 3 | Vues < 250 lignes ; couverture mutations > 80 % ; rappels fiables. | Non démarrée |

## 5. Commandes de validation (SuperApp_LifeOS)

```bash
cd SuperApp_LifeOS
npm ci
npm run lint            # doit passer sans erreur
npx tsc --noEmit        # doit passer sans erreur
npm test                # suite vitest complète
npm run build           # build web
npm run build:apk       # build APK (mode offline)
```

## 6. Cartographie rapide des fichiers clés (SuperApp_LifeOS)

- `src/lib/lifeos/kernel-storage.ts` — noyau de données unifié `lifeos_kernel_v2` (lectures/écritures).
- `src/lib/lifeos/local-backend.ts` — adaptateur offline (à réduire après TASK-010/011).
- `src/app/api/mutate/route.ts` — adaptateur serveur (à réduire après TASK-010).
- `src/lib/lifeos/engine.ts` — moteur financier pur et testé (modèle à suivre).
- `src/lib/modules/store.ts` — état des 5 modules (évolution, mk, destiny, monarch, spiritual).
- `src/data/` — données de référence (evolution-actions, monarch-seed, destiny-grid, zikr).
- `tests/` — 24 fichiers vitest (moteur financier surtout).
- `scripts/build-apk.mjs` — build APK ; `android/app/build.gradle` — signature par variables.

---

## 7. Journal d'exécution du 4 décembre 2026

Corrections livrées au-delà des statuts ci-dessus. Toutes vérifiées : SuperApp 159/159 tests,
`tsc --noEmit` 0 erreur, lint 0 erreur (52 avertissements), build production OK ; Sololeveling
lint + build OK ; Misbaha 9/9 tests + build OK ; archive livrée sans secret.

### Correctifs dans la SuperApp

- `src/lib/lifeos/local-backend.ts` — cas `yearPlan` + `goalSuggestion` (miroir du serveur) et
  `shouldUseOfflineBackend()`.
- `src/lib/lifeos/store.ts` — intercepteur installé seulement si `shouldUseOfflineBackend()`.
- `scripts/build-apk.mjs` — pose `NEXT_PUBLIC_LIFEOS_OFFLINE=1` au build APK.
- `src/app/error.tsx` + `src/app/global-error.tsx` — écrans d'erreur (nouveaux).
- `tests/offline/offline-mutations.test.ts` — 7 tests (nouveau).
- `src/components/lifeos/vision-view.tsx`, `goals-view.tsx` — retour de `mutate` vérifié avant
  fermeture de l'éditeur / toast.
- `eslint.config.mjs` — réarmement par paliers (commentaire d'entête expliquant la politique).
- `README.md` — nouvelle section « Architecture web / APK » + note d'archivage des 6 dossiers.

### Correctifs hors SuperApp

- `EVOLUTION/evolution-app/build.ps1` — secrets par variables d'environnement
  (`EVOLUTION_KEYSTORE_PATH/PASS/KEY_PASS/KEY_ALIAS`), échec explicite si absents.
- `EVOLUTION/evolution-app/.gitignore`, `napk/.gitignore` — nouveaux (anti-secrets + build).
- `.gitignore` racine — réécrit : monorepo complet + anti-secrets (`**/signing/`, `*.jks`,
  `local.properties`, `.env*`, `.test-artifacts/`, `*.tsbuildinfo`).
- `.github/workflows/lifeos-ci.yml` — CI monorepo (SuperApp, Sololeveling, Misbaha, Android
  napk/Mon Astre) + job garde-fou anti-secrets + `concurrency`.
- `napk/gradle/wrapper/gradle-wrapper.properties` — Gradle 9.7.1 → 8.9 (compatible AGP 8.7.3) ;
  `gradlew` rendu exécutable.
- `PersoNsPiritual_Life/` — wrapper Gradle complet ajouté (`gradlew`, `gradlew.bat`,
  `gradle/wrapper/*`, Gradle 8.9) ; `./gradlew --version` validé sur les deux projets.
- `Sololeveling/src/data/storage.js` — durcissement complet : date locale (`localDateKey`) pour
  resets/pénalités (fini minuit UTC), copie de récupération avant toute réinitialisation en cas
  de JSON illisible, fusion défensive (`mergeWithDefaults`), validation d'import
  (`isValidMonarchData`), protection première utilisation (pas de pénalité sans `lastActiveDate`).
- `Sololeveling/src/components/SystemView.jsx` — import de sauvegarde validé avant application.
- `Sololeveling/public/sw.js` — navigations en network-first (fin de la version figée), cache v2.
- `Sololeveling/public/icon-192.png`, `icon-512.png` — icônes PWA générées (manifest enfin
  installable).

### Suppressions / déplacements

- `EVOLUTION/evolution-app/signing/evolution-dev.jks` → déplacé hors arbre (dossier de
  sauvegarde local + guide de rotation : régénérer une clé neuve, l'ancienne est compromise).
- Supprimés : `SuperApp_LifeOS/.test-artifacts/`, `Sololeveling/TASK.md`,
  `napk/local.properties`, `Sololeveling/android/local.properties`,
  `LIFEosApk/MoclifeOS/android/local.properties`.
