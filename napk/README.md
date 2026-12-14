# Système MK

Application Android personnelle, locale et sans compte. Les données ne quittent jamais le téléphone : Room/SQLite stocke le journal, les idées, projets, contrats et bilans ; DataStore conserve les préférences.

## Architecture

```
Compose UI → ViewModel / repository → Room (SQLite)
                         ↘ DataStore (préférences)
AlarmManager → ReminderReceiver → NotificationManager
BootReceiver ────────────────────↗
```

Les entités principales se trouvent dans `app/src/main/java/fr/mk/systeme/data/Entities.kt` :

- `DailyEntry` : priorité, 4 blocs, intuitions, énergie et rituels, clé `yyyy-MM-dd` ;
- `Idea` : date de capture, date de déverrouillage au premier du mois suivant et état ;
- `Project` : avancement, prochaine étape et état actif/terminé/abandonné ;
- `SaturnContract` et `SaturnReview` ;
- `WeeklyReview` et `MonthlyReview`.

## Ouvrir et compiler

1. Installez Android Studio avec l’Android SDK Platform 35, Build Tools et JDK 17.
2. Ouvrez ce dossier, puis laissez Android Studio synchroniser Gradle.
3. Branchez un téléphone Android 8.0+ (API 26) ou démarrez un émulateur.
4. Lancez **Run**. Pour créer un APK installable : **Build > Generate Signed Bundle / APK > APK**, créez/choisissez un keystore, puis sélectionnez `release`.

Le fichier signé sera placé sous `app/build/outputs/apk/release/`.

## Permissions

- `POST_NOTIFICATIONS` : afficher les rappels sur Android 13+ ;
- `SCHEDULE_EXACT_ALARM` : respecter une heure de rituel choisie ;
- `RECEIVE_BOOT_COMPLETED` : reprogrammer les rappels après redémarrage.

Aucune permission Internet n’est demandée.

## Règles métier importantes

- Toute idée capturée est verrouillée jusqu’au premier jour du mois suivant.
- L’idée ne se transforme en projet que si moins de trois projets sont actifs.
- Les données sont locales et restent disponibles hors ligne.
