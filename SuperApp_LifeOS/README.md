# LifeOS

LifeOS réunit six systèmes personnels dans une seule application Android hors
ligne : organisation quotidienne, évolution, finances, planification
personnelle, gamification et spiritualité.

## Modules intégrés

- **Aujourd'hui** : vue commune des priorités, focus, quêtes, rituels, prières
  et indicateurs financiers.
- **Évolution** : catalogue de 141 actions, trio de focus, validation quotidienne
  et XP par domaine.
- **Système MK** : priorité unique, quatre blocs, rituels, journal, boîte à idées
  temporisée et limite de trois projets actifs.
- **Mon Astre** : moteur local de lecture du jour et classement des 45 prochains
  jours selon une intention.
- **Royaume** : quêtes, XP, statistiques, rangs, donjons, entraînements et
  protocole SOS.
- **Misbaha** : calcul local des prières, programme de zikr, zikrs personnels,
  tasbih persistant avec retour haptique natif, intentions et progression.
- **FinanceOS Foyer** : comptes, budgets, transactions, objectifs, patrimoine,
  investissements, décisions et simulations.

Les modules partagent la navigation, un briefing quotidien local, la recherche,
la capture universelle, un calendrier transversal, une revue hebdomadaire et
une sauvegarde globale. Le tableau du jour est personnalisable.

Le module Finances comprend une allocation optionnelle en six poches. Le modèle
50/10/10/10/10/10 transforme automatiquement le revenu net attendu ou encaissé
en cibles FCFA personnalisables, compare le réel aux objectifs et classe les
transactions existantes sans dupliquer le budget ni les enveloppes.

Les données de l'APK sont conservées sur l'appareil. La version Android propose
un verrou biométrique de confort testable depuis l'application, des rappels
Android vérifiables immédiatement, un transfert inter-appareils manuel chiffré
par AES-256-GCM et un effacement local avec double confirmation. La phrase
secrète de transfert n'est jamais enregistrée.

## Stack

- Next.js 16, React 19 et TypeScript
- Tailwind CSS, shadcn/ui, Radix UI et Lucide
- Zustand pour l'état client hors ligne
- Prisma/libSQL et Clerk pour le mode web/foyer optionnel
- Capacitor Android pour produire l'APK
- Vitest pour les moteurs métier

## Architecture web / APK

L'application fonctionne selon deux modes de persistance, pilotés
automatiquement :

- **Web (navigateur)** : le backend Next.js (routes API, Prisma/libSQL,
  Clerk) est la source de vérité. `window.fetch` n'est jamais remplacé.
- **APK (Capacitor natif, ou build marqué hors-ligne)** : les routes API
  sont retirées du bundle ; l'intercepteur local
  (`src/lib/lifeos/local-backend.ts`) répond aux requêtes `/api/*` depuis le
  noyau local `lifeos_kernel_v2` (localStorage). Le test est fait par
  `shouldUseOfflineBackend()` : plateforme native Capacitor détectée, ou
  variable de build `NEXT_PUBLIC_LIFEOS_OFFLINE=1` (posée par
  `scripts/build-apk.mjs`).

À terme, les deux chemins doivent consommer un moteur de mutations unique
(voir `LIFEOS_INSTRUCTIONS_IA_CODEUR.md`, TASK-010).

## Développement

Prérequis : Node.js 20.19 ou supérieur (22 recommandé, comme la CI).

```bash
npm install
npm run dev
```

L'application web est disponible sur `http://localhost:3000`.

## Tests et vérifications

```bash
npm test
npx tsc --noEmit
```

Les tests couvrent notamment le moteur financier, les permissions du foyer, le
catalogue Évolution, Mon Astre, les horaires/programmes spirituels, le briefing
LifeOS et le chiffrement des transferts.

## Construire l'APK

Prérequis supplémentaires : Android SDK et JDK 21. Le script
détecte automatiquement Android Studio ou un JDK compatible. La variable
`LIFEOS_JAVA_HOME` permet de désigner explicitement le JDK si nécessaire.

```bash
npm run build:apk
```

La commande effectue successivement :

1. l'export statique Next.js ;
2. la synchronisation Capacitor ;
3. la compilation Gradle ;
4. la copie du résultat vers `LifeOS.apk`.

L'APK, les dépendances et les sorties de build sont volontairement ignorés par
Git. Ils doivent être reconstruits localement ou dans une chaîne CI.

### APK de production signé

La signature est créée une seule fois dans `.signing/`, dossier local exclu de
Git. Il faut impérativement sauvegarder ce dossier en lieu sûr : la même clé est
nécessaire pour toutes les futures mises à jour Android.

```bash
npm run setup:android-signing
npm run build:apk:release
```

Le résultat signé est copié vers `LifeOS-release.apk`. Les quatre variables
`LIFEOS_KEYSTORE_PATH`, `LIFEOS_KEYSTORE_PASSWORD`, `LIFEOS_KEY_ALIAS` et
`LIFEOS_KEY_PASSWORD` permettent aussi d'utiliser une signature conservée hors
du projet, par exemple dans un coffre CI.

## Structure principale

```text
src/components/lifeos/      Socle FinanceOS et coquille applicative
src/components/modules/     Écrans des modules fusionnés
src/lib/lifeos/             Moteur financier et backend local
src/lib/modules/            État partagé des nouveaux modules
src/modules/destiny/        Moteur Mon Astre
src/modules/spiritual/      Calcul des prières, temporalité et cures
src/data/                   Catalogues et grilles réutilisés
tests/                      Tests métier et d'intégration
android/                    Projet Capacitor Android
```

Les six dossiers historiques situés à la racine du dépôt (MoclifeOS,
Misbaha, Sololeveling, Mon Astre, Système MK, EVOLUTION) sont des sources
archivées : le dépôt les suit à des fins d'import de données et de traçabilité,
mais plus aucun code actif ne doit y être modifié. Leur consolidation dans la
SuperApp et leur archivage définitif sont décrits dans
`LIFEOS_INSTRUCTIONS_IA_CODEUR.md`.
