const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound } = require("../utils/response");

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

    const where = { actif: true };
    if (genre && genre !== "Tous") where.genre = genre;
    if (q) where.titre = { contains: q }; // recherche partielle sur le titre

    const films = await prisma.film.findMany({
      where,
      orderBy: { datesSortie: "desc" },
      include: {
        seances: {
          orderBy: { dateHeure: "asc" },
          include: { salle: true },
        },
      },
    });

    return sendSuccess(res, { films }, "Liste des films récupérée");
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

    const film = await prisma.film.findUnique({
      where: { id },
      include: {
        seances: {
          orderBy: { dateHeure: "asc" },
          include: { salle: true },
        },
      },
    });

    if (!film) return sendNotFound(res, "Film non trouvé");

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
    const { titre, description, duree, genre, affiche, langue, datesSortie, actif } = req.body;

    const film = await prisma.film.create({
      data: {
        titre,
        description,
        duree: Number(duree),
        genre,
        affiche,
        langue: langue || "VF",
        datesSortie: new Date(datesSortie),
        actif: actif !== undefined ? actif : true,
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

    const { titre, description, duree, genre, affiche, langue, datesSortie, actif } = req.body;

    // On ne met à jour que les champs réellement fournis
    const data = {};
    if (titre !== undefined) data.titre = titre;
    if (description !== undefined) data.description = description;
    if (duree !== undefined) data.duree = Number(duree);
    if (genre !== undefined) data.genre = genre;
    if (affiche !== undefined) data.affiche = affiche;
    if (langue !== undefined) data.langue = langue;
    if (datesSortie !== undefined) data.datesSortie = new Date(datesSortie);
    if (actif !== undefined) data.actif = actif;

    const film = await prisma.film.update({ where: { id }, data });

    return sendSuccess(res, { film }, "Film mis à jour");
  } catch (err) {
    next(err); // P2025 (film non trouvé) géré par errorHandler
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
