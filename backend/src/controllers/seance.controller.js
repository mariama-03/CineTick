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
// GET /api/seances/:id — Détail léger (film, salle, prix, dateHeure)
// Appelé une fois à l'affichage de la page séance — pas de calcul sièges
// ══════════════════════════════════════════════════════════════
exports.getSeanceById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de séance invalide", 400, "BAD_REQUEST");

    const seance = await prisma.seance.findUnique({
      where: { id },
      include: {
        film: true,
        salle: { select: { id: true, nom: true, capacite: true } },
      },
    });
    if (!seance) return sendNotFound(res, "Séance non trouvée");

    return sendSuccess(res, { seance }, "Séance récupérée");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/seances/:id/disponibilite — Plan de sièges avec statuts
// Appelable en polling (Sprint 3) — ne retourne que les sièges
// ══════════════════════════════════════════════════════════════
exports.getDisponibilite = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de séance invalide", 400, "BAD_REQUEST");

    const seance = await prisma.seance.findUnique({
      where: { id },
      include: {
        film: { select: { titre: true } },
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
    const prises = new Set(billetsPris.map((b) => b.siegeId));

    const sieges = seance.salle.sieges.map((s) => ({
      id: s.id,
      numero: s.numero,
      rangee: s.rangee,
      statut: prises.has(s.id) ? "occupé" : "libre",
    }));

    const placesOccupees = prises.size;
    const placesLibres = seance.salle.sieges.length - placesOccupees;

    return sendSuccess(
      res,
      {
        seanceId: seance.id,
        film: seance.film.titre,
        dateHeure: seance.dateHeure,
        salle: seance.salle.nom,
        sieges,
        placesLibres,
        placesOccupees,
      },
      "Disponibilité récupérée"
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

    // Vérification de conflit : une salle ne peut pas avoir deux séances qui se chevauchent
    const debutNouvelle = new Date(dateHeure);
    const finNouvelle = new Date(debutNouvelle.getTime() + film.duree * 60 * 1000);

    // Récupérer les séances existantes dans la même salle qui commencent avant la fin de la nouvelle
    const seancesExistantes = await prisma.seance.findMany({
      where: {
        salleId: Number(salleId),
        dateHeure: { lt: finNouvelle },
      },
      include: { film: { select: { duree: true } } },
    });

    // Vérifier en JS si l'une d'elles se termine après le début de la nouvelle
    const conflit = seancesExistantes.find((s) => {
      const finExistante = new Date(s.dateHeure.getTime() + s.film.duree * 60 * 1000);
      return finExistante > debutNouvelle;
    });

    if (conflit) {
      return sendError(
        res,
        `Conflit de salle : une séance occupe déjà ce créneau (début : ${conflit.dateHeure.toISOString()})`,
        409,
        "CONFLICT"
      );
    }

    const seance = await prisma.seance.create({
      data: {
        filmId: Number(filmId),
        salleId: Number(salleId),
        dateHeure: debutNouvelle,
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

    const seance = await prisma.seance.findUnique({ where: { id } });
    if (!seance) return sendNotFound(res, "Séance non trouvée");

    // Annuler toutes les réservations liées avant de supprimer la séance
    const { count: reservationsAnnulees } = await prisma.reservation.updateMany({
      where: { seanceId: id, statut: { not: "ANNULEE" } },
      data: { statut: "ANNULEE" },
    });

    await prisma.seance.delete({ where: { id } });

    return sendSuccess(
      res,
      { reservationsAnnulees },
      `Séance supprimée. ${reservationsAnnulees} réservation(s) annulée(s).`
    );
  } catch (err) {
    next(err);
  }
};
