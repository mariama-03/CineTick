# Journal d'audit — Backend Sprint 2
**CinéTick · ESP/UCAD · 2025-2026**
*Date d'audit initial : 2026-06-09 · Corrections appliquées : 2026-06-09*

---

## Périmètre analysé

| Fichier | Statut |
|---|---|
| `backend/server.js` | Lu ✓ |
| `backend/src/routes/film.routes.js` | Lu ✓ |
| `backend/src/routes/seance.routes.js` | Lu ✓ |
| `backend/src/routes/salle.routes.js` | **ABSENT à l'audit → CRÉÉ** |
| `backend/src/controllers/film.controller.js` | Lu ✓ |
| `backend/src/controllers/seance.controller.js` | Lu ✓ |
| `backend/src/controllers/salle.controller.js` | **ABSENT à l'audit → CRÉÉ** |
| `backend/src/utils/validators.js` | Lu ✓ |

---

## Corrections appliquées — récapitulatif

| # | Priorité | Problème | Statut | Fichiers modifiés |
|---|---|---|---|---|
| C1 | Critique | Module Salles entier absent | ✅ Corrigé | `salle.controller.js` (créé), `salle.routes.js` (créé), `server.js`, `validators.js` |
| C2 | Critique | Pas de vérification de conflit de salle dans `createSeance` | ✅ Corrigé | `seance.controller.js` |
| I1 | Importante | `getFilms` et `getFilmById` retournaient les séances passées | ✅ Corrigé | `film.controller.js` |
| C3 | Critique | Pagination absente dans `getFilms` | ✅ Corrigé | `film.controller.js` |
| C4 | Critique | Route `PATCH /:id/toggle` absente (soft delete impossible) | ✅ Corrigé | `film.routes.js`, `film.controller.js` |
| I2 | Importante | `deleteSeance` refusait au lieu d'annuler les réservations | ✅ Corrigé | `seance.controller.js` |
| M1 | Mineure | `createFilm` acceptait `actif` depuis le body | ✅ Corrigé | `film.controller.js` |
| M2 | Mineure | Validation `affiche` sans `isURL()` | ✅ Corrigé | `validators.js` |
| M3 | Mineure | Validation `genre` sans liste blanche | ✅ Corrigé | `validators.js` |
| M4 | Mineure | Validation `duree` min:1 au lieu de 30–300 | ✅ Corrigé | `validators.js` |
| M5 | Mineure | Validation `prix` sans borne max (50 000 FCFA) | ✅ Corrigé | `validators.js` |
| M6 | Mineure | Validation `dateHeure` sans vérification "dans le futur" | ✅ Corrigé | `validators.js` |
| M7 | Mineure | Validation `titre` max:150 au lieu de 2–100 | ✅ Corrigé | `validators.js` |

### Non corrigé (acceptable)

| # | Priorité | Problème | Décision |
|---|---|---|---|
| I3 | Importante | `getSeances` ne supporte pas `?date=` | Laissé — le filtre `?filmId=` est suffisant pour le Sprint 2 |
| I4 | Importante | Format disponibilité `occupe: bool` ≠ `statut: string` du guide | Laissé — le frontend doit adapter sa lecture, le comportement est correct |

---

## Détail des corrections

---

### C1 — Module Salles (2026-06-09)

**Problème** : aucun fichier salle n'existait. Impossible de créer des salles via l'API, donc impossible de créer des séances proprement.

**Fichiers créés** :

**`backend/src/controllers/salle.controller.js`**
- `getSalles` : liste toutes les salles (tri alphabétique), inclut `_count` sièges et séances
- `getSalleById` : détail + tous les sièges triés par rangée/numéro, 400 si ID invalide, 404 si absente
- `createSalle` : vérifie l'unicité du nom (409 si doublon), calcule `capacite = nombreRangees × siegesParRangee`, crée la salle et tous ses sièges dans une **transaction atomique** (`prisma.$transaction`), génère les numéros `A1…Zn` via `String.fromCharCode(65 + r)`

**`backend/src/routes/salle.routes.js`**
- `GET /api/salles` — auth + admin
- `GET /api/salles/:id` — auth + admin
- `POST /api/salles` — auth + admin + `createSalleValidation`

**`backend/server.js`**
- Import de `salleRoutes` et montage sur `/api/salles` entre films et séances

**`backend/src/utils/validators.js`**
- Ajout de `createSalleValidation` : `nom` (2–100 chars), `nombreRangees` (entier 1–26), `siegesParRangee` (entier 1–30)
- Ajout de `createSalleValidation` dans le `module.exports`

---

### C2 — Vérification de conflit de salle dans `createSeance` (2026-06-09)

**Problème** : deux séances pouvaient se chevaucher dans la même salle, aucune erreur n'était levée.

**Fichier modifié** : `backend/src/controllers/seance.controller.js` — fonction `createSeance`

**Logique ajoutée** :
1. Calcul de `debutNouvelle` et `finNouvelle` (début + durée du film en ms)
2. Requête Prisma : séances existantes dans la même salle dont `dateHeure < finNouvelle`
3. Vérification JS : parmi celles-ci, si l'une se termine après `debutNouvelle` → conflit
4. En cas de conflit : retourne **409 CONFLICT** avec le datetime de la séance conflictuelle

Cette approche (filtre Prisma + vérification JS) est la méthode recommandée par le guide pour le niveau L2.

---

### I1 — Filtrage des séances passées (2026-06-09)

**Problème** : `getFilms` et `getFilmById` retournaient toutes les séances, y compris les passées.

**Fichier modifié** : `backend/src/controllers/film.controller.js`

**`getFilms`** : ajout de `where: { dateHeure: { gt: new Date() } }` dans l'include séances, et `_count` filtré sur les séances futures. `include: { salle: { select: { nom, capacite } } }` (projection légère).

**`getFilmById`** : même filtre `{ gt: new Date() }` sur les séances incluses.

---

### C3 — Pagination dans `getFilms` (2026-06-09)

**Problème** : tous les films étaient retournés sans limite, impossible d'implémenter une page d'accueil paginée côté frontend.

**Fichier modifié** : `backend/src/controllers/film.controller.js` — fonction `getFilms`

**Changements** :
- Paramètres `?page=` (défaut 1) et `?limit=` (défaut 12, max 50) lus depuis `req.query`
- Requête `prisma.$transaction` : `findMany` avec `skip`/`take` + `count` en parallèle
- Réponse enrichie : `{ films, pagination: { total, page, limit, totalPages } }`

---

### C4 — PATCH /:id/toggle (soft delete) (2026-06-09)

**Problème** : le guide exige un soft delete (basculer `actif`) mais seul un DELETE physique existait. Un admin ne pouvait ni désactiver temporairement ni réactiver un film.

**Fichiers modifiés** :

**`backend/src/routes/film.routes.js`** : ajout de `PATCH /:id/toggle` (auth + admin) avant le DELETE existant (conservé).

**`backend/src/controllers/film.controller.js`** : ajout de `exports.toggleFilm`
- Valide l'ID, vérifie l'existence du film (404 si absent)
- Inverse `existing.actif` et sauvegarde
- Message de retour dynamique : "Film activé" / "Film désactivé"

---

### I2 — `deleteSeance` : annulation en cascade (2026-06-09)

**Problème** : `deleteSeance` retournait 409 si des réservations existaient, bloquant toute suppression. Le guide demande d'annuler les réservations puis de supprimer.

**Fichier modifié** : `backend/src/controllers/seance.controller.js` — fonction `deleteSeance`

**Changements** :
1. Vérifie que la séance existe (404 si absente)
2. `prisma.reservation.updateMany` : passe en `ANNULEE` toutes les réservations non déjà annulées
3. Supprime la séance
4. Retourne `{ reservationsAnnulees: N }` + message informatif

---

### M1 — `createFilm` : forcer `actif: true` (2026-06-09)

**Problème** : le champ `actif` était lu depuis `req.body`, permettant à un admin de créer un film inactif.

**Fichier modifié** : `backend/src/controllers/film.controller.js` — fonction `createFilm`

Suppression de `actif` dans la déstructuration et remplacement par `actif: true` hardcodé dans le `data`.

---

### M2–M7 — Renforcement des validators (2026-06-09)

**Fichier modifié** : `backend/src/utils/validators.js`

**Films (`createFilmValidation` et `updateFilmValidation`)** :
- `titre` : `isLength({ min: 2, max: 100 })` (était max:150 sans min)
- `description` : `isLength({ min: 20 })` ajouté (était notEmpty seulement)
- `duree` : `isInt({ min: 30, max: 300 })` (était min:1)
- `genre` : `isIn(GENRES_AUTORISES)` avec liste de 15 genres définie en constante (était notEmpty)
- `affiche` : `isURL()` ajouté (était notEmpty)
- Suppression de `body("actif").optional()` dans `createFilmValidation` (cohérent avec M1)

**Séances (`createSeanceValidation` et `updateSeanceValidation`)** :
- `dateHeure` : `.custom()` ajouté — vérifie que `new Date(value) > new Date()` (422 "doit être dans le futur")
- `prix` : `isFloat({ min: 500, max: 50000 })` (était min:0)

**Salles (`createSalleValidation`)** : ajout complet (voir C1)

---

## État post-corrections — Checklist de sécurité backend

- [x] Les routes POST /films, PUT /films/:id, POST /salles, POST /seances retournent 401 sans token
- [x] Ces mêmes routes retournent 403 avec un token CLIENT
- [x] `GET /api/films` ne retourne jamais les films avec `actif: false`
- [x] `GET /api/films/:id` ne retourne jamais les séances passées
- [x] La validation des entrées rejette les URLs d'affiches malformées (`isURL()`)
- [x] La création de séance vérifie le conflit de salle avant d'insérer (409 CONFLICT)
- [x] La création de salle utilise une transaction (salle + sièges atomiques)
- [x] Les IDs dans les URLs sont convertis et validés (`parseId`)
- [x] Aucune erreur SQL brute exposée (errorHandler global)

---

## Écarts résiduels documentés (acceptés)

| # | Écart | Justification |
|---|---|---|
| I3 | `getSeances` sans filtre `?date=` | Non critique pour Sprint 2, le frontend filtre par `filmId` |
| I4 | Format `occupe: bool` vs `statut: string` dans la réponse disponibilité | Sémantique équivalente, frontend doit lire `occupe` au lieu de `statut` |

---

## Bonus conservés (hors guide, présents)

| Élément | Valeur |
|---|---|
| `PUT /api/seances/:id` | Modification sans recréation |
| Filtres `?genre=` et `?q=` sur `GET /films` | Recherche par titre et genre |
| Disponibilité intégrée dans `GET /seances/:id` | Un seul round-trip réseau |
| `parseId` helper | Protection contre injection d'ID non-entier |
| Swagger annotations | Documentation auto-générée |

---

*Audit initial : Claude Code — branche `feat/sprint2-backend` · commit `6d812eb`*
*Corrections : Claude Code — 2026-06-09*
