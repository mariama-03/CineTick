const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound } = require("../utils/response");
const { STATUTS_OCCUPANTS } = require("../utils/constants");

// ── Utilitaire : valider l'id de l'URL (entier positif) ──────
const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// ══════════════════════════════════════════════════════════════
// GET /api/films — Liste publique des films actifs
// Filtres optionnels : ?genre=Action  &  ?q=batman (recherche titre)
// ══════════════════════════════════════════════════════════════
exports.getFilms = async (req, res, next) => {
  try {
    const { genre, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const where = { actif: true };
    if (genre && genre !== "Tous") where.genre = genre;
    if (q) where.titre = { contains: q };

    const now = new Date();

    const [films, total] = await prisma.$transaction([
      prisma.film.findMany({
        where,
        skip,
        take: limit,
        orderBy: { datesSortie: "desc" },
        include: {
          seances: {
            where: { dateHeure: { gt: now } },
            orderBy: { dateHeure: "asc" },
            include: { salle: { select: { nom: true, capacite: true } } },
          },
          _count: {
            select: { seances: { where: { dateHeure: { gt: now } } } },
          },
        },
      }),
      prisma.film.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return sendSuccess(
      res,
      { films, pagination: { total, page, limit, totalPages } },
      "Liste des films récupérée"
    );
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/films/:id — Détail d'un film (avec ses séances)
// ══════════════════════════════════════════════════════════════
exports.getFilmById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de film invalide", 400, "BAD_REQUEST");

    const film = await prisma.film.findFirst({
      where: { id, actif: true },
      include: {
        seances: {
          where: { dateHeure: { gt: new Date() } },
          orderBy: { dateHeure: "asc" },
          include: { salle: { select: { nom: true, capacite: true } } },
        },
      },
    });

    if (!film) return sendNotFound(res, "Film non trouvé");

    // Taux d'occupation par séance : nombre de billets liés à une réservation
    // active (EN_ATTENTE ou CONFIRMEE) — alimente les badges de disponibilité
    // du frontend (SeanceSelector : vert / orange / rouge)
    const seanceIds = film.seances.map((s) => s.id);
    const occupees = {};
    if (seanceIds.length) {
      const billets = await prisma.billet.findMany({
        where: {
          reservation: { seanceId: { in: seanceIds }, statut: { in: STATUTS_OCCUPANTS } },
        },
        select: { reservation: { select: { seanceId: true } } },
      });
      for (const b of billets) {
        const sid = b.reservation.seanceId;
        occupees[sid] = (occupees[sid] || 0) + 1;
      }
    }
    film.seances = film.seances.map((s) => ({ ...s, placesOccupees: occupees[s.id] || 0 }));

    return sendSuccess(res, { film }, "Film récupéré");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// POST /api/films — Créer un film (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.createFilm = async (req, res, next) => {
  try {
    const { titre, description, duree, genre, affiche, langue, datesSortie } = req.body;

    const film = await prisma.film.create({
      data: {
        titre,
        description,
        duree: Number(duree),
        genre,
        affiche,
        langue: langue || "VF",
        datesSortie: new Date(datesSortie),
        actif: true, // toujours actif à la création
      },
    });

    return sendSuccess(res, { film }, "Film créé", 201);
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// PUT /api/films/:id — Modifier un film (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.updateFilm = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de film invalide", 400, "BAD_REQUEST");

    const { titre, description, duree, genre, affiche, langue, datesSortie } = req.body;

    // On ne met à jour que les champs réellement fournis (actif géré exclusivement par PATCH /toggle)
    const data = {};
    if (titre !== undefined) data.titre = titre;
    if (description !== undefined) data.description = description;
    if (duree !== undefined) data.duree = Number(duree);
    if (genre !== undefined) data.genre = genre;
    if (affiche !== undefined) data.affiche = affiche;
    if (langue !== undefined) data.langue = langue;
    if (datesSortie !== undefined) data.datesSortie = new Date(datesSortie);

    const film = await prisma.film.update({ where: { id }, data });

    return sendSuccess(res, { film }, "Film mis à jour");
  } catch (err) {
    next(err); // P2025 (film non trouvé) géré par errorHandler
  }
};

// ══════════════════════════════════════════════════════════════
// PATCH /api/films/:id/toggle — Activer / désactiver (soft delete, ADMIN)
// ══════════════════════════════════════════════════════════════
exports.toggleFilm = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de film invalide", 400, "BAD_REQUEST");

    const existing = await prisma.film.findUnique({ where: { id } });
    if (!existing) return sendNotFound(res, "Film non trouvé");

    const film = await prisma.film.update({
      where: { id },
      data: { actif: !existing.actif },
    });

    const etat = film.actif ? "activé" : "désactivé";
    return sendSuccess(res, { film }, `Film ${etat} avec succès`);
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// DELETE /api/films/:id — Supprimer un film (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.deleteFilm = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de film invalide", 400, "BAD_REQUEST");

    // Intégrité : un film rattaché à des séances ne peut pas être supprimé
    const seancesCount = await prisma.seance.count({ where: { filmId: id } });
    if (seancesCount > 0) {
      return sendError(
        res,
        "Ce film a des séances : désactivez-le (actif=false) au lieu de le supprimer.",
        409,
        "CONFLICT"
      );
    }

    await prisma.film.delete({ where: { id } });

    return sendSuccess(res, null, "Film supprimé");
  } catch (err) {
    next(err); // P2025 (film non trouvé) géré par errorHandler
  }
};
