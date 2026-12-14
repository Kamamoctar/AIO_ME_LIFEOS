# Zone d’Évolution — application Android

Application Android hors ligne construite à partir du catalogue et du plan d’évolution présents dans le dossier parent.

## Fonctions de la version 1.7

- **Gestion native des actions récurrentes et rendez-vous espacés** (ex. coiffure tous les 2 mois, bilans mensuels, contrôles trimestriels ou annuels).
- **Section dédiée « Rendez-vous & récurrences »** sur l'écran d'accueil : les récurrences ne bloquent plus les 3 places du trio de focus d'habitudes.
- **Calcul et suivi automatique de la prochaine échéance** : dès qu'une action récurrente est validée (+XP), sa prochaine échéance est automatiquement repoussée à l'intervalle voulu (ex. +2 mois pour la coiffure).
- **Ajustement manuel de date d’échéance** : possibilité de fixer une date précise dès qu'un rendez-vous est pris dans l'agenda.
- **Filtre dédié « 📅 Récurrences » dans le catalogue** : accès immédiat aux 28 actions récurrentes et de contrôle du catalogue.
- **Alertes et statuts clairs** : indication visuelle « Échue », « Aujourd’hui », « Dans X jours (à planifier) » ou « À venir ».
- **Trio de focus (jusqu'à 3 actions en parallèle)** sans conflit d'attention.
- **Recommandation intelligente d'actions compagnes** : dès qu'une action est choisie, le système propose automatiquement 1 ou 2 actions en synergie logique (même projet, même rituel matin/soir, ou rythme complémentaire habitude + contrôle).
- **Plafond strict et protecteur de 3 actions** : impossible de s'éparpiller ou de surcharger son esprit.
- **Validation quotidienne indépendante** : chaque action active dispose de ses boutons de consigne rapide (version complète, petit pas, sauté).
- **Mise en pause ou consolidation facile** : libère immédiatement une place dans le focus pour accueillir un nouveau pas.
- **Bilan par action avec onglets** : révise chaque action active indépendamment sans perdre le fil.
- 141 actions intégrées, avec recherche et filtres par domaine.
- Démarrage personnalisé avec prénom, raison d’évoluer et rythme initial.
- Objectif hebdomadaire adapté à la fréquence de l’action, puis modifiable.
- Rappel Android quotidien configurable et restauré après redémarrage.
- Indication « à faire aujourd’hui » selon le rythme restant de la semaine.
- Modification, déplacement ou suppression d’une occurrence du journal.
- Export direct dans un véritable fichier de sauvegarde JSON.
- Stockage natif SQLite avec migration automatique des données existantes.
- Import direct d’un fichier JSON depuis le téléphone.
- Calendrier mensuel des actions et des XP.
- Widget Android affichant le focus actif et le total d’XP.
- Mode sombre automatique et navigation clavier plus visible.
- Carte interactive des cinq domaines avec niveau et progression propres.
- Arbre d’évolution visuel qui grandit avec les XP et les consolidations.
- Trois quêtes hebdomadaires symboliques, sans bonus XP artificiel.
- Données stockées uniquement sur le téléphone.

## Construire l’APK

Prérequis : JDK 17 et Android SDK API 35 avec Build Tools 35.0.0.

```powershell
.\build.ps1
```

L’APK signé est produit dans `dist/Zone-Evolution-v1.7.apk`. Conserver le fichier `signing/evolution-dev.jks` : la même clé est nécessaire pour installer de futures mises à jour par-dessus cette version.

## Architecture

L’application est une interface web locale emballée dans un WebView Android natif. Elle ne dépend d’aucun service externe. Le catalogue se trouve dans `app/src/main/assets/actions.js`, l’interface dans `index.html`, `styles.css` et `app.js`, et le conteneur Android dans `MainActivity.java`.
