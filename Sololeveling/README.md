# 👑 SILENT MONARCH — Life Leveling System (Solo Leveling)

Application Android & Web progressive (PWA) 100% hors-ligne, inspirée de l'univers de **Solo Leveling**, conçue sur-mesure pour transformer le développement personnel en RPG.

---

## ⚡ Fonctionnalités Incluses (100% Conforme au Cahier des Charges)

1. **🏠 Dashboard / Fiche de Statut** :
   - Fiche du Joueur : *The Silent Monarch*, Niveau 1, Rang 🟤 E, progression d'XP.
   - **Double compteur de Streaks** : Flamme Pureté NoFap (jours sans rechute + record) & Streak Quêtes (jours à 100%).
   - **Grille des 7 Stats** : Force (STR), Intelligence (INT), Charisme (CHA), Vitalité (VIT), Discipline (DSC), Richesse (WLT), Spiritualité (SPI) avec paliers d'évolution (+1 pt / 50 XP).
   - Boss du Mois 1 en direct : barre de progression du donjon *L'INERTIE*.
   - Rotation quotidienne des 30 citations Solo Leveling.

2. **📋 Quêtes Quotidiennes (10) & Hebdomadaires (5)** :
   - Découpage par blocs : 🌅 Matin (Coran, Entraînement, Journal), 🚗 Trajet intelligent, ☀️ Présence & Pureté, 🌙 Soir (Business, Lecture, Bilan, Sommeil 23h).
   - Checkboxes tactiles avec sons procéduraux (Web Audio API), vibrations haptiques et pluie de particules.
   - Sous-tâches dépliables avec cases à cocher.
   - **Système de pénalités** : -5 XP par quête ratée à minuit et alerte du Système le lendemain.

3. **🚨 Protocole d'Urgence Pureté (Bouton SOS Tentation)** :
   - Modal plein écran anti-rechute en 6 étapes :
     1. Respiration guidée 4-4-4 (Inspire, Bloque, Expire) avec cercle animé.
     2. **20 Pompes obligatoires** avec compteur tactile à toucher à chaque répétition.
     3. Récitation de l'Istighfar (`أَسْتَغْفِرُ اللّٰهَ` en arabe, phonétique et traduction).
     4. Ordre physique de changer de pièce et boire un verre d'eau.
     5. Rappel de l'identité du Monarque et du streak à préserver.
     6. Bouton de victoire : *« J'ai résisté »* (+15 XP bonus Discipline) ou déclaration de rechute (-50 XP).

4. **💰 Donjons Financiers (5 Projets Business)** :
   - Jauge financière : 203 000 FCFA → **733 333 FCFA / mois** (multiplicateur x3.6).
   - 📚 Donjon 1 : Écriture & Amazon KDP (Fables africaines & poésie).
   - 🐔 Donjon 2 : Aviculture & Élevage de poulets (100-200 poulets, rotation 6-8 sem.).
   - 💼 Donjon 3 : Freelance GED & Organisation documentaire.
   - 🔍 Donjon 4 : Enquêtes en ligne & Services OSINT.
   - 📈 Donjon 5 : Copy Trading & Bourse (avec avertissement strict de risque).
   - Budget mensuel ventilé sur les 203 000 FCFA.

5. **🏋️ Corps de Thor & Entraînement** :
   - 4 routines de calisthenics : Lundi Push, Mardi Pull, Jeudi Legs+Core, Samedi Skills.
   - Minuteur de repos intégré (60s, 90s, 120s avec bip sonore).
   - Module Progression Handstand en 5 niveaux avec chronomètre de maintien.
   - Suivi du poids corporel (65 kg → 75 kg sec).

6. **🕌 Coran & Spiritualité** :
   - Tracker de mémorisation de sourates et versets.
   - Tracker des 5 prières quotidiennes (+1 XP Spiritualité chacune).
   - Tasbih numérique avec vibration tous les 33 clics.

7. **⚙️ Titres, Boutique, Journal & Sauvegarde** :
   - Galerie des 10 titres déblocables (L'Éveillé, Le Discipliné, Le Pur, Shadow Monarch, etc.).
   - Boutique XP pour s'offrir des récompenses réelles.
   - Bibliothèque (L'Alchimiste, Père Riche Père Pauvre, Atomic Habits, L'Art de la Guerre).
   - Journal du matin (3 intentions / 3 gratitudes) & Journal du soir (accomplissements / slider 1-10).
   - Export & Import de sauvegarde JSON (100% des données restent sur l'appareil).

---

## 📱 Comment installer l'application sur votre téléphone Android

### Option 1 : Installation Immédiate en PWA (Recommandée — 10 secondes)
1. Assurez-vous que votre téléphone et votre PC sont connectés au même réseau Wi-Fi.
2. Sur votre téléphone, ouvrez le navigateur **Chrome** et tapez l'adresse :
   ```
   http://192.168.1.72:5173/
   ```
3. Cliquez sur le menu de Chrome (les 3 points verticaux en haut à droite) puis sélectionnez :
   👉 **« Ajouter à l'écran d'accueil »** ou **« Installer l'application »**.
4. L'icône **Silent Monarch** apparaît sur l'écran d'accueil de votre téléphone. L'application s'ouvre en **plein écran sans aucune barre de navigateur**, fonctionne **100% hors-ligne**, avec toutes les données sauvegardées sur votre téléphone.

---

### Option 2 : Générer le fichier binaire `.apk` via GitHub Actions
Le projet est déjà configuré avec **Capacitor Android** et un workflow GitHub Actions automatisé :
1. Poussez ce dossier sur un dépôt GitHub (privé ou public).
2. L'onglet **Actions** sur GitHub déclenche automatiquement le fichier `.github/workflows/build-apk.yml`.
3. En moins de 3 minutes, GitHub compile l'application avec Java 17 et le SDK Android dans le cloud.
4. Téléchargez directement le fichier `SilentMonarch-Debug-APK.zip` contenant le fichier `.apk` prêt à installer sur votre téléphone !

---

### Option 3 : Compiler localement via Android Studio
Si vous avez Android Studio installé :
```bash
npm run build
npx cap sync android
npx cap open android
```
Dans Android Studio, cliquez simplement sur **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
