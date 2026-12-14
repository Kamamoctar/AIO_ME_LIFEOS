# Mon Astre

Mon Astre est une application Android privée qui transforme la grille de destin fournie en un copilote quotidien. Elle croise le jour de semaine, le jour du mois, le mois, l'étape d'âge et le moment de la journée. Elle fonctionne intégralement hors ligne : le manifeste ne contient aucune permission `INTERNET`.

## Installer l'APK déjà compilé

1. Copiez `mon-astre-debug.apk` sur le téléphone Android (Android 8.0 minimum).
2. Ouvrez le fichier depuis l'application **Fichiers**.
3. Si Android le demande, ouvrez **Paramètres**, puis autorisez **Installer des applications inconnues** pour l'application Fichiers utilisée.
4. Revenez au fichier APK, touchez **Installer**, puis **Ouvrir**.
5. Au premier lancement, lisez l'explication puis autorisez les notifications.
6. Dans **Plus → Réglages**, touchez **Autoriser les alarmes exactes** et activez l'autorisation pour Mon Astre. Touchez aussi **Fiabiliser : exemption batterie** si le fabricant du téléphone retarde les alarmes.

L'APK debug est signé automatiquement avec une clé de développement et peut être installé directement pour un usage personnel. Pour une mise à jour, utilisez un APK construit avec la même clé ; sinon désinstallez l'ancienne version avant d'installer la nouvelle (une désinstallation efface les données locales de l'application).

## Construire l'APK avec GitHub, sans savoir programmer

Si aucun APK n'accompagne votre copie du projet :

1. Créez gratuitement un compte sur [GitHub](https://github.com/), puis cliquez sur **New repository**.
2. Nommez-le par exemple `mon-astre`, choisissez **Private**, puis créez-le sans ajouter de README.
3. Sur la page du dépôt, cliquez sur **uploading an existing file**. Déposez tout le contenu de ce dossier, y compris les dossiers cachés `.github` et `gradle`, puis validez avec **Commit changes**. Pour conserver tous les sous-dossiers plus facilement, GitHub Desktop peut aussi publier ce dossier avec **Add local repository → Publish repository**.
4. Ouvrez l'onglet **Actions** du dépôt et choisissez **Construire l'APK Mon Astre**. Si nécessaire, cliquez sur **Run workflow**.
5. Attendez que le cercle devienne vert. Ouvrez l'exécution terminée.
6. Tout en bas, dans **Artifacts**, téléchargez `mon-astre-apk`.
7. Décompressez le ZIP : il contient `app-debug.apk`. Suivez ensuite les étapes d'installation ci-dessus.

Chaque push sur la branche `main` ou `master` relance les tests et produit un nouvel artifact pendant 30 jours.

## Utilisation

- **Aujourd'hui** affiche le score, les verdicts matin/soir, les domaines, combos et checklists persistées.
- **Calendrier** colore le mois, affiche sa courbe et les règles sources de chaque date.
- **Planifier** classe les 45 prochains jours selon neuf intentions.
- **Spirituel** regroupe prières, compte à rebours, jeûnes, veillées, aumônes et checklist annuelle.
- **Plus** ouvre Santé & Alimentation, Relations et Réglages.
- **Réglages** permet d'indiquer la date de naissance, modifier les heures, éditer/importer/exporter la grille JSON, ajouter des règles libres et exporter les prières en calendrier `.ics` via le sélecteur Android. Aucune permission de stockage n'est nécessaire.

Les notifications sont réparties dans quatre canaux Android : Briefings, Prières, Alertes du jour et Combos. Ils peuvent être configurés séparément dans les paramètres Android de Mon Astre.

## Confidentialité et audit

Tout est enregistré localement avec Room et DataStore. Il n'y a ni compte, ni publicité, ni télémétrie, ni appel réseau. Le fichier source de la grille se trouve dans `app/src/main/assets/grille.json` et une copie éditée reste dans la base locale.

Pour vérifier l'absence de permission réseau dans le code :

```bash
grep -R "android.permission.INTERNET" app/src/main || echo "Aucune permission INTERNET"
```

Pour inspecter un APK avec les outils Android :

```bash
aapt dump permissions app-debug.apk
```

## Développement local

Prérequis : Android Studio récent avec Android SDK 34 et JDK 17.

```bash
./gradlew testDebugUnitTest
./gradlew assembleDebug
```

L'APK est généré dans `app/build/outputs/apk/debug/app-debug.apk`. Configuration : Kotlin 1.9.24, Jetpack Compose Material 3, application mono-Activity, `minSdk 26`, `targetSdk 34`.
