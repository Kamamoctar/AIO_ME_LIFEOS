# FinanceOS Foyer

FinanceOS est une PWA privee pour piloter les objectifs, finances, projets,
patrimoine, decisions et simulations d'un foyer. Chaque membre dispose de son
propre profil. Les donnees sont partagees par defaut et peuvent etre marquees
personnelles au cas par cas.

Les revenus attendus sont declares source par source au niveau du foyer. Une
affectation a un projet ou un objectif reserve de l'argent present sur un vrai
compte, diminue l'argent libre disponible, et ne cree ni faux revenu ni fausse
depense. Un journal du foyer conserve l'auteur et la date des changements
financiers reussis.

Le budget mensuel consolide les categories, les charges recurrentes et les
enveloppes sans compter deux fois une meme obligation. Il affiche le reste a
vivre projete, le rythme de depense, les sorties non budgetees et les echeances
des 120 prochains jours. Une enveloppe peut etre reliee a une categorie afin
que son realise provienne directement des transactions du foyer.

## Stack

- Next.js 16, React 19, TypeScript
- Tailwind CSS, shadcn/ui, Radix UI, Lucide, Recharts
- Prisma ORM avec adapter libSQL
- Turso/libSQL en production
- Clerk pour l'authentification des membres du foyer
- Zustand pour l'etat client
- PWA: manifest, icones, service worker

## Variables D'Environnement

Copier `.env.example` vers `.env.local` pour le developpement:

```bash
DATABASE_URL="file:./prisma/dev.db"
TURSO_DATABASE_URL="libsql://lifeos-example.turso.io"
TURSO_AUTH_TOKEN="replace-with-your-turso-token"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_replace-me"
CLERK_SECRET_KEY="sk_test_replace-me"
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
```

Notes:

- `DATABASE_URL` sert a Prisma pour les migrations locales SQLite.
- `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` sont utilises par l'application
  quand elle se connecte a Turso.
- Les deux cles Clerk activent les profils et sont obligatoires en production.
- En production Vercel, renseigner toutes ces variables.

## Demarrage Local

```bash
npm install
npm run db:apply
npm run dev
```

L'application sera disponible sur `http://localhost:3000`.

Sans variables Turso, l'application utilise le fichier SQLite local defini par
`DATABASE_URL`. Sans cles Clerk, elle fonctionne en mode developpement local
avec le profil administrateur historique.

## Demarrage Local Avec Docker

Docker est l'environnement de reference pour tester le projet sans dependance
cloud. Il lance Next.js en mode developpement et conserve SQLite dans un volume
Docker nomme. Clerk et Turso ne sont pas necessaires.

```bash
npm run docker:up
```

Ouvrir ensuite `http://localhost:3100`. Le port peut etre change sans modifier
le fichier Compose :

```bash
FINANCEOS_PORT=3200 docker compose up --build
```

Commandes utiles :

- `npm run docker:down` arrete le conteneur en conservant les donnees ;
- `npm run docker:reset` arrete le conteneur et supprime la base locale ;
- `docker compose logs -f financeos` affiche les journaux ;
- `GET /api/health` verifie l'application et l'acces a SQLite.

Le code source est monte dans le conteneur avec rechargement automatique. La
base est stockee dans le volume `financeos_data`, jamais dans le depot.

## Configurer Les Membres Du Foyer

1. Creer une application Clerk et copier les deux cles dans `.env.local`.
2. Se connecter en premier avec le compte administrateur. Ce premier compte
   recupere automatiquement les donnees historiques.
3. Ouvrir **Parametres > Notre foyer**, saisir le prenom et l'adresse e-mail
   exacte d'un membre, puis cliquer sur **Inviter**.
4. Partager l'adresse `/sign-up` avec cette personne. A son inscription avec la
   meme adresse e-mail, elle rejoint automatiquement le foyer. L'operation peut
   etre repetee pour les autres adultes qui doivent acceder aux finances.

Les enfants et autres personnes a charge peuvent etre renseignes sans creer de
compte applicatif dans **Parametres > Personnes a charge**.

L'administrateur peut regler chaque rubrique sur **Aucun**, **Voir** ou
**Modifier**, puis definir des exceptions pour un objectif, un projet ou une
boutique partagee. Un element marque **Personnel** reste visible uniquement par
son proprietaire, y compris face a l'administrateur.

## Scripts

- `npm run dev`: serveur de developpement
- `npm run build`: generation Prisma puis build Next.js
- `npm run start`: lancement Next.js en production locale
- `npm run lint`: analyse ESLint
- `npm test`: tests unitaires du moteur metier
- `npm run db:apply`: applique les migrations SQL sur `DATABASE_URL` ou Turso
- `npm run db:turso:apply`: applique les migrations SQL sur Turso
- `npm run db:studio`: ouvre Prisma Studio

## Production: Vercel + Turso

Architecture:

- GitHub heberge le code.
- Turso heberge la base libSQL.
- Vercel heberge l'application Next.js.

### 1. Creer La Base Turso

Installer et connecter la CLI Turso, puis:

```bash
turso db create lifeos
turso db show --url lifeos
turso db tokens create lifeos
```

Conserver l'URL et le token.

### 2. Appliquer Les Migrations Sur Turso

Dans ce projet:

```bash
$env:TURSO_DATABASE_URL="libsql://..."
$env:TURSO_AUTH_TOKEN="..."
npm run db:turso:apply
```

Sur macOS/Linux:

```bash
export TURSO_DATABASE_URL="libsql://..."
export TURSO_AUTH_TOKEN="..."
npm run db:turso:apply
```

Le script cree une table `_lifeos_migrations` pour eviter de rejouer une
migration deja appliquee.

### 3. Deployer Sur Vercel

Importer le repo GitHub dans Vercel, puis ajouter ces variables dans
**Settings > Environment Variables**:

```bash
DATABASE_URL="file:./prisma/dev.db"
TURSO_DATABASE_URL="libsql://..."
TURSO_AUTH_TOKEN="..."
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_live_..."
CLERK_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
```

Build command:

```bash
npm run build
```

Install command:

```bash
npm install
```

Au premier chargement, `/api/state` cree uniquement un profil administrateur et
des reglages financiers neutres si la base est vide. Aucun compte, revenu,
projet ou montant de demonstration n'est precharge. Le premier utilisateur
Clerk authentifie devient administrateur et recupere ce profil initial.

## Structure

```text
prisma/schema.prisma          Schema Prisma SQLite/libSQL
prisma/migrations/            Migrations SQL compatibles Turso
scripts/apply-turso-migrations.mjs
src/lib/db.ts                 Client Prisma avec adapter Turso
src/lib/lifeos/access.ts      Contexte d'acces et filtrage par couple
src/lib/lifeos/permissions.ts Regles de visibilite et permissions
src/lib/lifeos/engine.ts      Moteur financier pur
src/lib/lifeos/seed.ts        Initialisation locale minimale, sans donnees financieres
src/app/api/state             Etat applicatif complet
src/app/api/mutate            Mutations CRUD et actions metier
src/app/api/couple            Invitations et regles d'acces admin
src/app/api/simulate          Simulations sans modification des donnees
src/app/api/export            Export JSON
src/app/api/import            Import JSON
src/components/lifeos/        Vues principales de l'application
public/                       Assets PWA
tests/engine/                 Tests unitaires du moteur metier
tests/access/                 Tests de confidentialite du couple
```

## Notes De Securite

- Ne jamais commiter `.env`, `.env.local`, `TURSO_AUTH_TOKEN` ou une sauvegarde
  utilisateur.
- Regenerer le token Turso s'il est expose.
- Garder l'export JSON hors du depot.
- Ne jamais faire confiance a un controle masque dans l'interface : les routes
  API appliquent egalement les permissions et la confidentialite.
