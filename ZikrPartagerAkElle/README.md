# Misbaha

Misbaha est un compagnon de zikr installable sur Android et iPhone. Il calcule les horaires de prière **sur l’appareil**, place chaque récitation dans sa fenêtre réelle, conserve le compteur en continu et suit les cures sans envoyer les données personnelles ailleurs.

> Misbaha est un aide-mémoire. Se référer à son guide spirituel pour la validité des protocoles.

## Ce que l’application fait

- calcule Fajr, Dhuhr, Asr, Maghrib et Isha avec la position choisie, même hors ligne ;
- recalcule les fenêtres de zikr chaque jour — Ya-Rachid commence donc au Maghrib réel, jamais à une heure fixe ;
- sauvegarde chaque tap dans la base locale : une session fermée à 623 reprend à 623 et le tap suivant donne 624 ;
- affiche le rythme requis et le temps restant avant la fin de la fenêtre ;
- garde l’écran allumé pendant une session ;
- propose haptique sur Android et tick audio doux sur iPhone ;
- suit intentions, cure Ya-Aziz de 40 jours, série Quddus et rappels Wahhab après les prières choisies ;
- exporte les rappels du mois au format calendrier `.ics` ;
- importe, exporte et édite la bibliothèque `zikr.json` ;
- fonctionne après le premier chargement sans connexion, avec la police arabe Amiri intégrée.

Toutes les données spirituelles, la position, les intentions, le journal et les compteurs restent dans le navigateur de l’appareil. Le serveur push est entièrement facultatif et ne reçoit que des heures anonymes et un abonnement technique.

## Installer sur Android avec Chrome

1. Ouvrir l’adresse HTTPS de Misbaha dans **Google Chrome**.
2. Attendre que la page d’accueil soit visible.
3. Toucher le menu **⋮** en haut à droite.
4. Toucher **Installer l’application** ou **Ajouter à l’écran d’accueil**.
5. Confirmer avec **Installer**.
6. Fermer Chrome et ouvrir Misbaha depuis sa nouvelle icône.

Repères visuels : le menu recherché est l’icône à trois points verticaux de Chrome. La fenêtre suivante montre l’icône ronde de perles dorées, le nom « Misbaha » et un bouton bleu ou blanc « Installer ». Une fois installée, l’app s’ouvre sans barre d’adresse.

Pour les rappels, ouvrir **Réglages → Rappels** puis toucher **Autoriser les rappels locaux**. Android peut aussi demander l’autorisation système la première fois.

## Installer sur iPhone avec Safari

1. Ouvrir l’adresse HTTPS de Misbaha dans **Safari**. Ne pas utiliser le navigateur intégré de WhatsApp, Gmail ou Instagram.
2. Toucher le bouton **Partager** — un carré avec une flèche vers le haut.
3. Faire défiler la feuille d’actions.
4. Toucher **Sur l’écran d’accueil**.
5. Vérifier le nom « Misbaha », puis toucher **Ajouter** en haut à droite.
6. Revenir à l’écran d’accueil et ouvrir Misbaha depuis son icône.

Repères visuels : dans Safari, le bouton Partager se trouve dans la barre du bas ou près de la barre d’adresse selon la version d’iOS. L’écran « Sur l’écran d’accueil » montre un aperçu de l’icône et le bouton bleu « Ajouter ». L’app installée s’ouvre ensuite en plein écran.

Les notifications Web sur iPhone nécessitent **iOS 16.4 ou plus** et l’ouverture depuis l’icône installée. Si ces conditions ne sont pas réunies, Misbaha l’indique clairement et propose **Réglages → Exporter les rappels du mois (.ics)**. Ce calendrier reste le choix le plus fiable sur les deux plateformes.

## Premier démarrage

1. Toucher **Utiliser ma position**. La position est mémorisée seulement sur l’appareil.
2. Si l’autorisation est refusée, continuer avec **Lomé · GMT**, choisir une ville embarquée ou saisir latitude et longitude dans **Réglages**.
3. Vérifier la méthode de calcul des prières avec les usages locaux. Les corrections Fajr, Maghrib et Isha sont réglables en minutes.
4. Ouvrir **Aujourd’hui** pour voir le programme chronologique.
5. Toucher **Compter** pour ouvrir le tasbih.

## Utiliser le tasbih

- Le grand bouton **TAP** ajoute une récitation.
- Les raccourcis **+10**, **+33** et **+100** demandent une confirmation explicite.
- Le bouton **−** annule le dernier tap.
- Le compteur, le temps écoulé et la progression sont enregistrés en continu.
- Les repères 33 et 100 produisent un signal renforcé si le son ou l’haptique est activé.
- Ya-Badiou affiche toujours le badge **Formule complète** et la formule longue.
- Pour une quantité libre, toucher **Terminer la session libre** pour l’ajouter au journal.

## Modifier les protocoles

Le fichier de départ est [assets/zikr.json](assets/zikr.json). Dans l’app, ouvrir **Réglages → Données & zikrs personnels** :

- le formulaire rapide ajoute un zikr personnel ;
- l’éditeur complet permet de modifier toutes les règles ;
- **Télécharger JSON** conserve une copie ;
- **Valider et enregistrer** remplace la bibliothèque locale après vérification des champs essentiels.

Il n’existe aucune règle spirituelle cachée dans l’interface : quantité, nature, fenêtre et instructions viennent de cette bibliothèque.

## Sauvegarder ou changer de téléphone

Dans **Réglages → Sauvegarde de l’app**, toucher **Exporter**. Conserver le fichier JSON obtenu dans un endroit sûr. Sur le nouvel appareil, installer Misbaha, ouvrir la même section, toucher **Restaurer** et choisir le fichier. La restauration remplace les données locales présentes.

## Rappels disponibles

### N1 — local, sans serveur

À l’ouverture, Misbaha détecte les fenêtres actives, affiche un rappel dans l’app et pose un badge de progression si le système le permet. Ce niveau ne dépend d’aucun serveur.

### N2 — push facultatif

Le dossier `worker/` fournit un petit serveur Cloudflare Worker. Le client lui transmet le programme du lendemain : uniquement les instants ISO, des clés anonymisées, une échéance de 48 heures et l’abonnement push. Le message envoyé est générique et le stockage expire automatiquement.

Mise en place technique :

1. Dans `worker/`, installer les dépendances avec `npm install`.
2. Générer des clés VAPID avec `npx web-push generate-vapid-keys`.
3. Créer un espace KV Cloudflare, copier `wrangler.toml.example` vers `wrangler.toml`, puis renseigner son identifiant et l’origine HTTPS de l’app.
4. Enregistrer les clés avec `npx wrangler secret put VAPID_PUBLIC_KEY` puis `npx wrangler secret put VAPID_PRIVATE_KEY`.
5. Déployer avec `npm run deploy`.
6. À la racine, copier `.env.example` vers `.env` et renseigner `VITE_PUSH_ENDPOINT=https://…workers.dev/schedule` ainsi que `VITE_VAPID_PUBLIC_KEY=…`.
7. Reconstruire et republier l’app. Le bouton **Activer le serveur push optionnel** apparaît dans Réglages.

Le cron Worker tourne chaque minute. Il supprime automatiquement les abonnements expirés et ne contient aucun nom de zikr, formule, intention, position ni historique.

### N3 — calendrier `.ics`

Dans **Réglages → Rappels**, toucher **Exporter les rappels du mois (.ics)**, puis ouvrir le fichier avec le calendrier du téléphone. L’export est recalculé avec les prières du mois et la position actuelle.

## Pour les personnes qui hébergent l’application

Prérequis : Node.js 20 ou plus et un hébergement HTTPS capable de servir une application statique.

```bash
npm install
npm run test:run
npm run build
```

Le dossier `dist/` contient le site prêt à publier. L’hébergement doit renvoyer `index.html` pour les routes inconnues et ne doit pas mettre en cache `sw.js` de manière immuable. HTTPS est obligatoire hors `localhost`.

### Déploiement Vercel

Le dépôt contient `vercel.json`, déjà configuré pour Vite et la PWA. Dans Vercel, importer le dépôt GitHub `Kamamoctar/ZikrPartagerAkElle`, conserver les paramètres détectés puis lancer **Deploy**. La commande de build est `npm run build` et le dossier publié est `dist/client`. Les mises à jour suivantes sont redéployées automatiquement après chaque push sur `main`.

Commandes utiles :

```bash
npm run dev       # aperçu local
npm run typecheck # vérification TypeScript
npm run test:run  # tests du moteur, des cures et de la reprise
npm run build     # version de production PWA
```

## Vérifications couvertes

- fenêtre Ya-Rachid ancrée au Maghrib calculé de Lomé en GMT (UTC+0) ;
- changement saisonnier, équinoxes, latitude élevée et offsets manuels ;
- calcul du rythme restant ;
- reprise exacte 623 → 624 dans IndexedDB ;
- trois politiques de rupture, dont jour manqué au jour 23 de Ya-Aziz ;
- manifest installable, icônes normales et maskable, service worker Workbox et ressources hors ligne.

## Structure principale

- `assets/zikr.json` — source éditable des protocoles ;
- `src/lib/prayers.ts` — calcul local et cache des prières ;
- `src/lib/temporal.ts` — résolution des fenêtres et rythme requis ;
- `src/components/TasbihSession.tsx` — compteur, reprise, wake lock et signaux ;
- `src/lib/db.ts` — base locale Dexie / IndexedDB ;
- `src/sw.ts` — cache PWA et réception des notifications ;
- `worker/` — serveur push anonyme facultatif ;
- `src/test/` — tests d’acceptation du moteur et de la persistance.

## Limites importantes

- Les horaires dépendent de la méthode, des coordonnées et des corrections choisies. Les vérifier avec l’autorité ou le guide de référence local.
- iOS décide librement de la livraison des notifications et peut retarder certains événements. Le calendrier `.ics` reste le repli recommandé.
- Supprimer les données du site dans le navigateur efface la base locale si aucune sauvegarde n’a été exportée.
