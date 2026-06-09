const crypto = require("crypto");
const { Prisma } = require("@prisma/client");
const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound, sendForbidden } = require("../utils/response");
const { STATUTS_OCCUPANTS } = require("../utils/constants");

const parseId = (v) => {
  const id = Number(v);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// ══════════════════════════════════════════════════════════════
// POST /api/reservations — Créer une réservation (utilisateur connecté)
// body : { seanceId, siegeIds: [int] }
// ══════════════════════════════════════════════════════════════
exports.createReservation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const sid = Number(req.body.seanceId);
    const demandes = [...new Set((req.body.siegeIds || []).map(Number))];

    // 1. La séance existe ? (projection légère — pas besoin de charger les sièges)
    const seance = await prisma.seance.findUnique({
      where: { id: sid },
      select: { id: true, prix: true, salleId: true },
    });
    if (!seance) return sendNotFound(res, "Séance non trouvée");

    // 2. Les sièges appartiennent-ils à la salle de la séance ? (COUNT côté DB, évite 780 rows)
    const appartenant = await prisma.siege.count({
      where: { id: { in: demandes }, salleId: seance.salleId },
    });
    if (appartenant !== demandes.length) {
      return sendError(res, "Certains sièges n'appartiennent pas à cette salle.", 400, "BAD_REQUEST");
    }

    // 3 + 4. Vérification disponibilité + création dans la MÊME transaction avec verrou
    // SELECT FOR UPDATE verrouille les lignes Siege concernées jusqu'au commit,
    // empêchant deux requêtes concurrentes de passer la vérification simultanément.
    const reservation = await prisma.$transaction(async (tx) => {
      // Verrouiller les sièges demandés pour éviter le TOCTOU (double-réservation)
      await tx.$queryRaw`SELECT id FROM \`Siege\` WHERE id IN (${Prisma.join(demandes)}) FOR UPDATE`;

      // Vérifier la disponibilité à l'intérieur du verrou
      const dejaPris = await tx.billet.findMany({
        where: {
          siegeId: { in: demandes },
          reservation: { seanceId: sid, statut: { in: STATUTS_OCCUPANTS } },
        },
        select: { siegeId: true },
      });
      if (dejaPris.length) {
        const ids = dejaPris.map((b) => b.siegeId).join(", ");
        throw Object.assign(new Error(`Sièges déjà réservés : ${ids}`), {
          code: "SEAT_TAKEN",
          status: 409,
        });
      }

      // Créer la réservation + les billets (QR) de façon atomique
      const r = await tx.reservation.create({
        data: { userId, seanceId: sid, statut: "EN_ATTENTE" },
      });
      await tx.billet.createMany({
        data: demandes.map((siegeId) => ({
          reservationId: r.id,
          siegeId,
          qrCode: crypto.randomUUID(),
        })),
      });
      return r;
    });

    // 5. Recharger la réservation complète
    const full = await prisma.reservation.findUnique({
      where: { id: reservation.id },
      include: {
        seance: { include: { film: true, salle: true } },
        billets: { include: { siege: true } },
      },
    });

    const montant = Number(seance.prix) * demandes.length;
    return sendSuccess(res, { reservation: full, montant }, "Réservation créée", 201);
  } catch (err) {
    // Erreur métier levée depuis la transaction (siège déjà pris)
    if (err.code === "SEAT_TAKEN") {
      return sendError(res, err.message, err.status, "SEAT_TAKEN");
    }
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/reservations — Mes réservations
// ══════════════════════════════════════════════════════════════
exports.getMesReservations = async (req, res, next) => {
  try {
    const reservations = await prisma.reservation.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        seance: { include: { film: true, salle: true } },
        billets: { include: { siege: true } },
        paiement: true,
      },
    });
    return sendSuccess(res, { reservations }, "Vos réservations");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/reservations/:id — Détail (propriétaire ou ADMIN)
// ══════════════════════════════════════════════════════════════
exports.getReservationById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant invalide", 400, "BAD_REQUEST");

    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: {
        seance: { include: { film: true, salle: true } },
        billets: { include: { siege: true } },
        paiement: true,
        user: { select: { id: true, nom: true, prenom: true, email: true } },
      },
    });
    if (!reservation) return sendNotFound(res, "Réservation non trouvée");
    if (reservation.userId !== req.user.id && req.user.role !== "ADMIN") {
      return sendForbidden(res, "Accès refusé à cette réservation");
    }
    return sendSuccess(res, { reservation }, "Réservation récupérée");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// PATCH /api/reservations/:id/annuler — Annuler (propriétaire ou ADMIN)
// Les sièges sont automatiquement libérés (statut ANNULEE n'occupe plus)
// ══════════════════════════════════════════════════════════════
exports.annulerReservation = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant invalide", 400, "BAD_REQUEST");

    const reservation = await prisma.reservation.findUnique({ where: { id } });
    if (!reservation) return sendNotFound(res, "Réservation non trouvée");
    if (reservation.userId !== req.user.id && req.user.role !== "ADMIN") {
      return sendForbidden(res, "Accès refusé à cette réservation");
    }
    if (reservation.statut === "ANNULEE") {
      return sendError(res, "Cette réservation est déjà annulée.", 409, "CONFLICT");
    }
    if (reservation.statut === "EXPIREE") {
      return sendError(res, "Cette réservation a expiré et ne peut plus être annulée.", 409, "CONFLICT");
    }
    if (reservation.statut === "CONFIRMEE") {
      return sendError(res, "Cette réservation est déjà confirmée (payée). Contactez le support pour un remboursement.", 409, "CONFLICT");
    }

    const maj = await prisma.reservation.update({
      where: { id },
      data: { statut: "ANNULEE" },
    });
    return sendSuccess(res, { reservation: maj }, "Réservation annulée");
  } catch (err) {
    next(err);
  }
};
