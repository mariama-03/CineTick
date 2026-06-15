# CineTick - Système de Billetterie en Ligne

Projet académique réalisé dans le cadre du cours **MSI (Méthodes et Systèmes d'Information)**  
École Supérieure Polytechnique - Université Cheikh Anta Diop (ESP/UCAD)  
Année universitaire 2025-2026 · Superviseur : Dr. Samba Diaw

**Équipe :** Mahuna Olympe ATCHATIN · Mohamed Aboubacar AW · Mariama Diallo · Manzidath Eniayeou

---

## Table des matières

- [Présentation du projet](#présentation-du-projet)
- [Stack technique](#stack-technique)
- [Prérequis](#prérequis)
- [Installation et lancement](#installation-et-lancement)
- [Variables d'environnement](#variables-denvironnement)
- [Routes API](#routes-api)
- [Commandes utiles](#commandes-utiles)
- [Conventions Git](#conventions-git)
- [Structure du projet](#structure-du-projet)

---

## Présentation du projet

CinéTick est une application web de réservation et de billetterie cinéma. Elle s'intègre de façon complémentaire à un système existant (Hypothèse H2 - intégration progressive) et couvre le parcours complet :

**Recherche de films → Sélection de siège → Paiement Mobile Money (Wave) → Génération de ticket QR code → Contrôle d'accès par QR code**

---

## Stack technique

| Couche | Technologie |
|---|---|
| Frontend | React 19 + Tailwind CSS v3 + Vite |
| Backend | Node.js + Express 5 |
| ORM | Prisma v6 + MySQL |
| Auth | JWT (jsonwebtoken) |
| Notifications | react-hot-toast |
| Paiement | Wave API (simulé - Sprint 4) |
| QR Code | qrcode.react / jsQR / react-webcam |
| HTTP client | Axios |
| Déploiement | Vercel (frontend) + Railway (backend + DB) |

---

## Prérequis

Avant de cloner le projet, assure-toi d'avoir installé :

- [Node.js](https://nodejs.org/) v18 ou supérieur
- [MySQL](https://www.mysql.com/) en local (v8 recommandé)
- [Git](https://git-scm.com/)
- Un client MySQL (MySQL Workbench, DBeaver, ou CLI)

Vérifie tes versions :

```bash
node -v
npm -v
mysql --version
git --version
```

---

## Installation et lancement

### 1. Cloner le dépôt

```bash
git clone https://github.com/Olympe976/CineTick.git
cd CineTick
```

### 2. Installer les dépendances

Le projet est organisé en deux dossiers séparés : `backend/` et `frontend/`.

```bash
# Backend
cd backend
npm install

# Frontend (dans un autre terminal)
cd frontend
npm install
```

### 3. Configurer les variables d'environnement

```bash
# Dans backend/
cp .env.example .env
```

Édite le fichier `.env` avec tes valeurs locales (voir section [Variables d'environnement](#variables-denvironnement)).

### 4. Créer la base de données MySQL

Connecte-toi à MySQL et crée la base :

```sql
CREATE DATABASE cinetick;
```

### 5. Appliquer les migrations Prisma

```bash
cd backend
npx prisma migrate dev
```

Cette commande crée toutes les tables à partir du schéma `prisma/schema.prisma`.

### 6. Alimenter la base avec les données initiales (seed)

```bash
cd backend
npm run db:seed
```

> ⚠️ Les séances sont générées à J+1…J+14 à partir de la date d'exécution du seed. **Relancer `npm run db:seed` avant chaque démo** pour avoir des séances futures.

### 7. Lancer les serveurs

```bash
# Backend (depuis backend/)
npm run dev
# → API disponible sur http://localhost:5000

# Frontend (depuis frontend/)
npm run dev
# → App disponible sur http://localhost:5173
```

---

## Variables d'environnement

Copie `backend/.env.example` en `backend/.env` et renseigne ces valeurs :

```env
# Base de données
DATABASE_URL="mysql://root:<ton_mot_de_passe>@localhost:3306/cinetick"

# JWT
JWT_SECRET="une_chaine_secrete_longue_et_aleatoire"
JWT_EXPIRES_IN="7d"

# Serveur
PORT=5000
NODE_ENV=development

# CORS - URL du frontend (ne pas changer en développement local)
FRONTEND_URL=http://localhost:5173

# Expiration des réservations non payées (en minutes, défaut : 15)
RESERVATION_TTL_MINUTES=15

# Wave API (paiement - Sprint 4)
WAVE_API_KEY="ta_cle_wave"
WAVE_API_URL="https://api.wave.com/v1"
```

> ⚠️ Ne commite **jamais** le fichier `.env`. Il est déjà dans le `.gitignore`.

---

## Routes API

Toutes les routes sont préfixées par `/api`. La documentation interactive Swagger est disponible sur `http://localhost:5000/api/docs` (générer d'abord avec `npm run swagger`).

Les réponses suivent le format standard : `{ success, message, data }` (succès) ou `{ success, error, message }` (erreur).

### Authentification - `/api/auth` (Sprint 1)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public (rate limit 10/15min) | Inscription - retourne token JWT + profil |
| `POST` | `/auth/login` | Public (rate limit 10/15min) | Connexion - retourne token JWT + profil |
| `GET` | `/auth/me` | Connecté | Profil de l'utilisateur courant |
| `PUT` | `/auth/profil` | Connecté | Modifier nom, prénom, téléphone |

### Films - `/api/films` (Sprint 2)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `GET` | `/films` | Public | Films actifs, paginés (`?page=&limit=`), filtres `?genre=` et `?q=` |
| `GET` | `/films/:id` | Public | Détail + séances futures (avec `placesOccupees` par séance) |
| `POST` | `/films` | ADMIN | Créer un film |
| `PUT` | `/films/:id` | ADMIN | Modifier un film (champs partiels) |
| `PATCH` | `/films/:id/toggle` | ADMIN | Activer / désactiver (soft delete) |
| `DELETE` | `/films/:id` | ADMIN | Supprimer (refusé en 409 si des séances existent) |

### Salles - `/api/salles` (Sprint 2)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `GET` | `/salles` | ADMIN | Liste des salles |
| `GET` | `/salles/:id` | ADMIN | Détail + sièges |
| `POST` | `/salles` | ADMIN | Créer une salle - les sièges (A1 vers Xn) sont générés automatiquement en transaction |

### Séances - `/api/seances` (Sprint 2)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `GET` | `/seances` | Public | Liste (filtre `?filmId=`) |
| `GET` | `/seances/:id` | Public | Détail léger (film, salle, prix, dateHeure) |
| `GET` | `/seances/:id/disponibilite` | Public | Plan de sièges avec statuts libre/occupé |
| `POST` | `/seances` | ADMIN | Créer (409 si conflit de créneau dans la salle) |
| `PUT` | `/seances/:id` | ADMIN | Modifier (vérification de conflit incluse) |
| `DELETE` | `/seances/:id` | ADMIN | Supprimer (annule les réservations liées) |

### Réservations - `/api/reservations` (Sprint 2)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `POST` | `/reservations` | Connecté | Créer (body : `{ seanceId, siegeIds[] }`) - billets QR générés, verrou anti double-réservation |
| `GET` | `/reservations` | Connecté | Mes réservations |
| `GET` | `/reservations/:id` | Propriétaire ou ADMIN | Détail d'une réservation |
| `PATCH` | `/reservations/:id/annuler` | Propriétaire ou ADMIN | Annuler une réservation EN_ATTENTE (libère les sièges) |

### Paiements - `/api/paiements` (Sprint 2)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `POST` | `/paiements` | Connecté | Payer une réservation (body : `{ reservationId, methode? }`) - paiement **simulé** pour l'instant |

---

## Commandes utiles

### Backend - npm

| Commande | Description |
|---|---|
| `npm run dev` | Lance le serveur en mode développement (nodemon) |
| `npm start` | Lance le serveur en mode production |
| `npm test` | Lance tous les tests d'intégration (Jest + Supertest) |
| `npm run test:watch` | Lance les tests en mode watch (re-run automatique) |
| `npm run test:coverage` | Lance les tests et génère le rapport de couverture |
| `npm run swagger` | Génère `swagger_output.json` (doc API) |
| `npm run swagger:dev` | Génère la doc puis lance le serveur (nodemon) |
| `npm run db:seed` | Alimente la base avec les données initiales |
| `npm run db:migrate` | Crée et applique une nouvelle migration Prisma |
| `npm run db:generate` | Régénère le Prisma Client |
| `npm run db:studio` | Ouvre Prisma Studio (interface graphique de la base) |

### Prisma (commandes directes)

| Commande | Description |
|---|---|
| `npx prisma migrate dev` | Crée et applique une nouvelle migration |
| `npx prisma migrate dev --name nom_migration` | Migration avec un nom explicite |
| `npx prisma migrate reset` | ⚠️ Réinitialise complètement la base (supprime tout et repart de zéro) |
| `npx prisma migrate deploy` | Applique les migrations en production |
| `npx prisma db push` | Synchronise le schéma sans créer de fichier de migration (prototypage) |
| `npx prisma studio` | Ouvre une interface graphique pour explorer la base de données |
| `npx prisma generate` | Régénère le Prisma Client (après modification de `schema.prisma`) |
| `npx prisma validate` | Vérifie la validité du fichier `schema.prisma` |
| `npx prisma format` | Formate le fichier `schema.prisma` |

### Frontend - npm

| Commande | Description |
|---|---|
| `npm run dev` | Lance le serveur de développement Vite |
| `npm run build` | Compile l'app pour la production (dossier `dist/`) |
| `npm run preview` | Prévisualise le build de production en local |
| `npm run lint` | Vérifie le code avec ESLint |

### Node / Divers

| Commande | Description |
|---|---|
| `node -e "require('crypto').randomBytes(64).toString('hex')"` | Génère un JWT_SECRET sécurisé |
| `npx kill-port 5000` | Libère le port 5000 si bloqué |

---

## Conventions Git

### Branches

Le projet suit le modèle **Git Flow simplifié** :

| Branche | Rôle |
|---|---|
| `main` | Code stable, prêt pour la démo / production |
| `develop` | Branche d'intégration - **c'est ici qu'on merge les features** |
| `feature/<nom>` | Développement d'une fonctionnalité |
| `fix/<nom>` | Correction d'un bug |
| `hotfix/<nom>` | Correction urgente directement sur `main` |

> ✅ **Règle principale : on ne commite jamais directement sur `main`.**  
> Tout passe par `develop` via une branche `feature/` ou `fix/`.

### Format des noms de branches

```
feature/auth-jwt
feature/seat-selection
feature/wave-payment
fix/login-redirect
hotfix/qr-scan-crash
```

Noms en **kebab-case**, en anglais ou français, courts et descriptifs.

### Workflow standard

```bash
# 1. Partir toujours de develop à jour
git checkout develop
git pull origin develop

# 2. Créer ta branche de feature
git checkout -b feature/nom-de-la-feature

# 3. Coder, commiter régulièrement
git add .
git commit -m "feat: description courte de ce qui a été fait"

# 4. Pousser ta branche
git push origin feature/nom-de-la-feature

# 5. Ouvrir une Pull Request vers develop sur GitHub
# 6. Un autre membre relit et approuve avant le merge
```

### Format des messages de commit

On suit la convention **Conventional Commits** :

```
<type>: <description courte en minuscules>
```

La description doit être courte (max ~72 caractères), au présent, sans majuscule au début, sans point final.

---

#### Types autorisés

##### `feat` - Nouvelle fonctionnalité

Utilisé quand tu ajoutes quelque chose qui n'existait pas encore : une nouvelle route, un nouveau composant, une nouvelle page, un nouveau comportement.

```bash
git commit -m "feat: ajout de la route POST /api/reservations"
git commit -m "feat: création du composant PlanSalle interactif"
git commit -m "feat: intégration du paiement Wave avec redirect"
git commit -m "feat: génération du QR code après confirmation de paiement"
git commit -m "feat: ajout de la page de sélection de siège"
```

---

##### `fix` - Correction de bug

Utilisé quand tu corriges quelque chose qui ne fonctionnait pas comme prévu : erreur serveur, comportement inattendu, crash, mauvaise valeur retournée.

```bash
git commit -m "fix: correction de l'expiration du token JWT"
git commit -m "fix: le middleware auth bloquait les routes publiques"
git commit -m "fix: les sièges déjà réservés restaient sélectionnables"
git commit -m "fix: le QR code ne se génère plus en double lors du refresh"
git commit -m "fix: erreur 500 sur POST /paiements/webhook"
```

---

##### `chore` - Maintenance et configuration

Utilisé pour tout ce qui ne touche pas au code métier : installation de packages, modification de config, mise à jour de dépendances, ajout de scripts npm, configuration Git.

```bash
git commit -m "chore: ajout de nodemon en dépendance de développement"
git commit -m "chore: mise à jour de prisma vers 6.19"
git commit -m "chore: ajout du script db:seed dans package.json"
git commit -m "chore: configuration de .gitignore"
git commit -m "chore: initialisation du projet Vite + React"
```

---

##### `docs` - Documentation

Utilisé uniquement pour les modifications de fichiers de documentation : README, commentaires de code, fichiers `.md`, JSDoc.

```bash
git commit -m "docs: mise à jour du README avec les commandes Prisma"
git commit -m "docs: ajout des commentaires sur le middleware JWT"
git commit -m "docs: documentation des endpoints dans README"
git commit -m "docs: ajout du .env.example"
```

---

##### `style` - Mise en forme (sans logique)

Utilisé pour les changements purement visuels ou de formatage qui ne modifient pas le comportement du code : indentation, espaces, virgules, ordre des imports, renommage de variables CSS.

> ⚠️ `style` ne concerne **pas** le CSS ou le design de l'interface - pour ça, utilise `feat` ou `refactor`.

```bash
git commit -m "style: reformatage du fichier controllers/auth.js"
git commit -m "style: correction de l'indentation dans seed.js"
git commit -m "style: suppression des espaces en fin de ligne"
git commit -m "style: réorganisation des imports dans App.jsx"
```

---

##### `refactor` - Refactorisation

Utilisé quand tu restructures ou réécris du code existant **sans changer son comportement** : découper une fonction trop longue, extraire un composant réutilisable, renommer une variable pour plus de clarté, simplifier une logique.

```bash
git commit -m "refactor: extraction de la logique JWT dans un service dédié"
git commit -m "refactor: découpage du composant Reservation en sous-composants"
git commit -m "refactor: remplacement des callbacks par async/await dans userController"
git commit -m "refactor: centralisation des appels API dans le dossier api/"
```

---

##### `test` - Tests

Utilisé quand tu ajoutes, modifies ou corrige des tests unitaires ou d'intégration, ou des fichiers de collection Postman.

```bash
git commit -m "test: ajout des tests sur la route POST /auth/login"
git commit -m "test: collection Postman Sprint 1 complète"
git commit -m "test: cas d'erreur sur la réservation avec siège déjà pris"
git commit -m "test: vérification du comportement du middleware auth sur routes protégées"
```

---

#### Récapitulatif rapide

| Type | Question à se poser |
|---|---|
| `feat` | Est-ce que j'ajoute quelque chose de nouveau ? |
| `fix` | Est-ce que je corrige un bug ou une erreur ? |
| `chore` | Est-ce que je touche à la config, aux deps, aux scripts ? |
| `docs` | Est-ce que je modifie uniquement de la documentation ? |
| `style` | Est-ce que je reformate du code sans changer son comportement ? |
| `refactor` | Est-ce que je restructure du code sans ajouter ni corriger ? |
| `test` | Est-ce que j'écris ou modifie des tests ? |

### Règles supplémentaires

- Ne jamais pusher le fichier `.env`
- Ne jamais pusher le dossier `node_modules/`
- Toujours faire un `git pull` avant de commencer à travailler
- Un commit = une modification logique (ne pas mélanger feature et fix dans le même commit)
- En cas de conflit, résoudre localement avant de pusher

---

## Structure du projet

```
CineTick/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Schéma de la base de données
│   │   ├── seed.js              # Données initiales
│   │   └── migrations/          # Historique des migrations
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # Instance Prisma Client partagée
│   │   │   └── swagger-autogen.js
│   │   ├── controllers/         # Logique métier des routes
│   │   │   ├── auth.controller.js
│   │   │   ├── film.controller.js
│   │   │   ├── paiement.controller.js
│   │   │   ├── reservation.controller.js
│   │   │   ├── salle.controller.js
│   │   │   └── seance.controller.js
│   │   ├── jobs/
│   │   │   └── expiration.job.js  # Expire les réservations EN_ATTENTE non payées (TTL 15 min)
│   │   ├── middlewares/
│   │   │   ├── admin.js         # Vérification du rôle ADMIN
│   │   │   ├── auth.js          # Vérification du token JWT
│   │   │   └── errorHandler.js  # Gestionnaire d'erreurs global
│   │   ├── routes/              # Définition des endpoints API
│   │   │   ├── auth.routes.js
│   │   │   ├── film.routes.js
│   │   │   ├── paiement.routes.js
│   │   │   ├── reservation.routes.js
│   │   │   ├── salle.routes.js
│   │   │   └── seance.routes.js
│   │   └── utils/
│   │       ├── constants.js     # Constantes partagées (STATUTS_OCCUPANTS)
│   │       ├── response.js      # Helpers sendSuccess / sendError
│   │       └── validators.js    # Règles de validation express-validator
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── films.test.js
│   │   ├── salles.test.js
│   │   ├── seances.test.js
│   │   └── reservation.test.js
│   ├── server.js                # Point d'entrée Express
│   ├── .env                     # Variables d'environnement (non commité)
│   ├── .env.example             # Template des variables d'environnement
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── placeholder-film.svg # Fallback affiché si une affiche de film est introuvable
│   ├── src/
│   │   ├── api/                 # Couche d'appels HTTP (Axios)
│   │   │   ├── auth.api.js
│   │   │   ├── axiosConfig.js   # Instance Axios + intercepteur token
│   │   │   ├── booking.api.js   # Réservation et paiement
│   │   │   ├── films.api.js
│   │   │   └── seance.api.js
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Loader.jsx
│   │   │   │   ├── PasswordChecklist.jsx
│   │   │   │   └── ProtectedRoute.jsx
│   │   │   ├── film/
│   │   │   │   ├── FilmCard.jsx
│   │   │   │   └── FilmList.jsx
│   │   │   └── seance/
│   │   │       └── SeanceSelector.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # État global d'authentification
│   │   ├── hooks/
│   │   │   ├── useFilms.js
│   │   │   └── useSeances.js
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   └── RegisterPage.jsx
│   │   │   ├── ConfirmationPage.jsx
│   │   │   ├── FilmDetailPage.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── MesBilletsPage.jsx
│   │   │   ├── MonComptePage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── PaymentPage.jsx
│   │   │   └── SelectSeatPage.jsx
│   │   ├── utils/
│   │   │   └── formatDate.js    # formatDuree, formatHeure, formatDateLong
│   │   ├── App.jsx              # Routage principal
│   │   └── main.jsx             # Point d'entrée React
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

---

> **Note Prisma :** Ce projet utilise **Prisma v6** (et non v7) pour assurer la compatibilité avec MySQL sans adapter supplémentaire. Ne pas upgrader vers Prisma v7 sans concertation de l'équipe.

> **Note Tailwind :** Ce projet utilise **Tailwind CSS v3** (et non v4). Ne pas upgrader sans concertation de l'équipe.

> **Note Express :** Ce projet utilise **Express 5**. La gestion des erreurs async est native (plus besoin de try/catch systématique dans les middlewares). Ne pas rétrograder vers Express 4.
