const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound } = require("../utils/response");

const parseId = (v) => {
  const id = Number(v);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Statuts de réservation qui "occupent" un siège
const STATUTS_OCCUPANTS = ["EN_ATTENTE", "CONFIRMEE"];

// ══════════════════════════════════════════════════════════════
// GET /api/seances — Liste publique (filtre optionnel ?filmId=)
// ══════════════════════════════════════════════════════════════
exports.getSeances = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.filmId) {
      const fid = parseId(req.query.filmId);
      if (fid) where.filmId = fid;
    }
    const seances = await prisma.seance.findMany({
      where,
      orderBy: { dateHeure: "asc" },
      include: { film: true, salle: true },
    });
    return sendSuccess(res, { seances }, "Liste des séances récupérée");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/seances/:id — Détail + plan de sièges (avec disponibilité)
// ══════════════════════════════════════════════════════════════
exports.getSeanceById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de séance invalide", 400, "BAD_REQUEST");

    const seance = await prisma.seance.findUnique({
      where: { id },
      include: {
        film: true,
        salle: {
          include: {
            sieges: { orderBy: [{ rangee: "asc" }, { numero: "asc" }] },
          },
        },
      },
    });
    if (!seance) return sendNotFound(res, "Séance non trouvée");

    // Sièges déjà pris : billets liés à une réservation active de cette séance
    const billetsPris = await prisma.billet.findMany({
      where: { reservation: { seanceId: id, statut: { in: STATUTS_OCCUPANTS } } },
      select: { siegeId: true },
    });
    const prisIds = new Set(billetsPris.map((b) => b.siegeId));

    const sieges = seance.salle.sieges.map((s) => ({
      id: s.id,
      numero: s.numero,
      rangee: s.rangee,
      occupe: prisIds.has(s.id),
    }));

    return sendSuccess(
      res,
      {
        seance: {
          id: seance.id,
          dateHeure: seance.dateHeure,
          prix: seance.prix,
          film: seance.film,
          salle: { id: seance.salle.id, nom: seance.salle.nom, capacite: seance.salle.capacite },
          sieges,
        },
      },
      "Séance récupérée"
    );
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// POST /api/seances — Créer (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.createSeance = async (req, res, next) => {
  try {
    const { filmId, salleId, dateHeure, prix } = req.body;

    // Vérifier l'existence du film et de la salle (évite une erreur de clé étrangère)
    const film = await prisma.film.findUnique({ where: { id: Number(filmId) } });
    if (!film) return sendError(res, "Film introuvable", 404, "NOT_FOUND");
    const salle = await prisma.salle.findUnique({ where: { id: Number(salleId) } });
    if (!salle) return sendError(res, "Salle introuvable", 404, "NOT_FOUND");

    const seance = await prisma.seance.create({
      data: {
        filmId: Number(filmId),
        salleId: Number(salleId),
        dateHeure: new Date(dateHeure),
        prix,
      },
      include: { film: true, salle: true },
    });
    return sendSuccess(res, { seance }, "Séance créée", 201);
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// PUT /api/seances/:id — Modifier (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.updateSeance = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de séance invalide", 400, "BAD_REQUEST");

    const { filmId, salleId, dateHeure, prix } = req.body;
    const data = {};
    if (filmId !== undefined) data.filmId = Number(filmId);
    if (salleId !== undefined) data.salleId = Number(salleId);
    if (dateHeure !== undefined) data.dateHeure = new Date(dateHeure);
    if (prix !== undefined) data.prix = prix;

    const seance = await prisma.seance.update({
      where: { id },
      data,
      include: { film: true, salle: true },
    });
    return sendSuccess(res, { seance }, "Séance mise à jour");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// DELETE /api/seances/:id — Supprimer (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.deleteSeance = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de séance invalide", 400, "BAD_REQUEST");

    const resaCount = await prisma.reservation.count({ where: { seanceId: id } });
    if (resaCount > 0) {
      return sendError(res, "Cette séance a des réservations et ne peut pas être supprimée.", 409, "CONFLICT");
    }
    await prisma.seance.delete({ where: { id } });
    return sendSuccess(res, null, "Séance supprimée");
  } catch (err) {
    next(err);
  }
};
