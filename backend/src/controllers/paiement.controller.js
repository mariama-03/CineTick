const crypto = require("crypto");
const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound, sendForbidden } = require("../utils/response");

// ══════════════════════════════════════════════════════════════
// POST /api/paiements — Payer une réservation (utilisateur connecté)
// body : { reservationId, methode? }  (methode : WAVE | ORANGE_MONEY | CARTE)
// ⚠️ Paiement SIMULÉ — à remplacer par un vrai appel à l'API Wave (WAVE_API_KEY)
// ══════════════════════════════════════════════════════════════
exports.payerReservation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const reservationId = Number(req.body.reservationId);
    const methode = req.body.methode || "WAVE";

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { billets: true, seance: true, paiement: true },
    });
    if (!reservation) return sendNotFound(res, "Réservation non trouvée");
    if (reservation.userId !== userId && req.user.role !== "ADMIN") {
      return sendForbidden(res, "Accès refusé à cette réservation");
    }
    if (reservation.statut === "ANNULEE") {
      return sendError(res, "Cette réservation est annulée.", 409, "CONFLICT");
    }
    if (reservation.statut === "EXPIREE") {
      return sendError(res, "Cette réservation a expiré. Veuillez effectuer une nouvelle réservation.", 409, "CONFLICT");
    }
    if (reservation.statut === "CONFIRMEE" || reservation.paiement?.statut === "SUCCES") {
      return sendError(res, "Cette réservation est déjà payée.", 409, "CONFLICT");
    }

    const montant = Number(reservation.seance.prix) * reservation.billets.length;

    // --- Simulation du paiement Wave ---
    // TODO: appeler la vraie API Wave (process.env.WAVE_API_KEY) et vérifier le statut.
    const waveTransactionId = `SIMU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    // Enregistrer le paiement + confirmer la réservation (atomique)
    const result = await prisma.$transaction(async (tx) => {
      const paiement = await tx.paiement.upsert({
        where: { reservationId },
        update: { montant, methode, statut: "SUCCES", waveTransactionId },
        create: { reservationId, montant, methode, statut: "SUCCES", waveTransactionId },
      });
      await tx.reservation.update({
        where: { id: reservationId },
        data: { statut: "CONFIRMEE" },
      });
      return paiement;
    });

    return sendSuccess(
      res,
      { paiement: result, reservationId, statut: "CONFIRMEE" },
      "Paiement effectué avec succès",
      201
    );
  } catch (err) {
    next(err);
  }
};
