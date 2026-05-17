# CineTick - Journal de Projet

## Phase 1 : Initialisation du projet

**Date :** 17 mai 2026

### Ce qui a été fait

- Mise en place du backend Node.js avec Express
- Configuration de Prisma comme ORM avec MySQL
- Définition du schéma de base de données (User, Film, Salle, Siege, Seance, Reservation, Billet, Paiement)
- Création du fichier seed avec données initiales (admin, salle test, film test)
- Exécution des migrations et du seed avec succès

### Difficultés rencontrées

#### 1. Incompatibilité Prisma 7 avec MySQL local

**Problème :** Prisma 7 utilise par défaut le "client engine" qui nécessite obligatoirement un driver adapter (`@prisma/adapter-*`) ou une URL Accelerate. Il n'existe pas d'adapter officiel `@prisma/adapter-mysql` pour MySQL natif.

**Erreur :**
```
PrismaClientInitializationError: `PrismaClient` needs to be constructed with a non-empty, valid `PrismaClientOptions`
```

Puis après tentative avec `datasourceUrl` :
```
PrismaClientConstructorValidationError: Unknown property datasourceUrl provided to PrismaClient constructor.
```

**Solution :** Downgrade de Prisma 7 vers Prisma 6 (`@prisma/client@6` + `prisma@6`). Prisma 6 permet de spécifier `url = env("DATABASE_URL")` directement dans le `datasource` du schema sans nécessiter d'adapter externe.

#### 2. Extension VS Code Prisma en version 7

**Problème :** L'extension Prisma de VS Code (version 7.x) affichait une fausse erreur sur `url = env("DATABASE_URL")` car elle appliquait les règles de Prisma 7 au schema.

**Solution :** Downgrader l'extension VS Code Prisma vers la version 5.22.0 via Extensions > Prisma > Install Another Version.

### Stack technique retenue

| Composant   | Technologie        | Version  |
|-------------|--------------------|----------|
| Runtime     | Node.js            | v24.15.0 |
| Framework   | Express            | v5.2.1   |
| ORM         | Prisma             | v6.19.3  |
| Base de données | MySQL          | -        |
| Auth        | JWT + bcryptjs     | -        |
| Paiement    | Wave (prévu)       | -        |
