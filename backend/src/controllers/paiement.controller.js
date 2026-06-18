const crypto = require("crypto");
const prisma = require("../config/db");
const paiementService = require("../services/paiement.service");
const emailService = require("../services/email.service");
const { sendSuccess, sendError, sendNotFound, sendForbidden } = require("../utils/response");

// ── Vérification signature webhook ────────────────────────────────────────────
// PayDunya inclut un champ "hash" dans chaque notification IPN.
// Ce hash est sha512(MASTER_KEY) — pas un HMAC du payload.
// → Pas besoin de capturer le corps brut (raw body).
// → Pas besoin d'un secret webhook séparé : PAYDUNYA_MASTER_KEY fait office de secret.
// Ref : doc PayDunya / section "IPN Hash verification"
function verifierSignature(hashRecu) {
  if (!process.env.PAYDUNYA_MASTER_KEY) {
    console.error("[WEBHOOK] PAYDUNYA_MASTER_KEY manquant — vérification impossible");
    return false; // échouer fermement, pas de bypass silencieux
  }
  if (!hashRecu) return false;

  const hashAttendu = crypto
    .createHash("sha512")
    .update(process.env.PAYDUNYA_MASTER_KEY)
    .digest("hex");

  const bufA = Buffer.from(hashAttendu);
  const bufB = Buffer.from(hashRecu);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// ── POST /api/paiements/initier ───────────────────────────────────────────────
// Appelle PayDunya AVANT d'écrire en DB : si PayDunya échoue, rien n'est orphelin.
// Un seul upsert après la réponse PayDunya écrit referenceLocale + transactionId atomiquement.
exports.initier = async (req, res, next) => {
  let referenceLocale; // déclaré hors du try pour le log de récupération manuelle si DB échoue
  try {
    const reservationId = Number(req.body.reservationId);

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        seance:  { include: { film: true } },
        billets: true,
        user:    { select: { id: true, email: true, prenom: true } },
      },
    });

    if (!reservation) return sendNotFound(res, "Réservation introuvable");
    if (reservation.userId !== req.user.id)
      return sendForbidden(res, "Cette réservation ne vous appartient pas");
    if (reservation.statut !== "EN_ATTENTE")
      return sendError(res, `Impossible de payer une réservation ${reservation.statut}`, 400);

    const montant = reservation.billets.length * parseFloat(reservation.seance.prix);
    referenceLocale = `CINETICK-${reservationId}-${Date.now()}`;

    // Appel PayDunya d'abord — aucun état orphelin en DB si ça échoue
    const { urlPaiement, transactionId } = await paiementService.initierTransaction({
      montant,
      referenceLocale,
      reservationId,
      description: `CinéTick — ${reservation.seance.film.titre}`,
      clientEmail: reservation.user.email,
    });

    // Upsert unique post-PayDunya : referenceLocale + transactionId écrits en même temps
    await prisma.paiement.upsert({
      where:  { reservationId },
      update: { statut: "EN_ATTENTE", referenceLocale, montant, transactionId },
      create: { reservationId, montant, referenceLocale, statut: "EN_ATTENTE", transactionId },
    });

    return sendSuccess(res, { urlPaiement }, "Paiement initié");
  } catch (err) {
    if (referenceLocale) {
      console.error(`[INIT] Erreur post-PayDunya — referenceLocale: ${referenceLocale} (récupération manuelle possible)`);
    }
    next(err);
  }
};

// ── POST /api/paiements/webhook ───────────────────────────────────────────────
// Notification PayDunya après paiement (IPN).
// ⚠️ NE PAS protéger par authMiddleware — PayDunya n'envoie pas de JWT.
// ⚠️ Toujours répondre 200 — même en cas d'erreur ou de signature invalide.
// ⚠️ Les noms de champs du payload sont à confirmer sur la doc PayDunya sandbox.
exports.webhook = async (req, res) => {
  try {
    // ── 1. Vérification de signature ─────────────────────────────────────────
    if (!verifierSignature(req.body.hash)) {
      console.warn("[WEBHOOK] Signature invalide — requête ignorée");
      return res.status(200).json({ success: false, error: "signature_invalide" }); // toujours 200
    }

    // ── 2. Extraction du payload PayDunya ────────────────────────────────────
    // À affiner selon les logs du premier appel sandbox réel.
    const reference     = req.body.custom_data?.reference;
    const status        = req.body.data?.status      || req.body.status;
    const amount        = req.body.data?.amount      || req.body.invoice?.total_amount;
    const transactionId = req.body.data?.token       || req.body.invoice?.token;
    const methode       = req.body.data?.payment_method || null;

    if (!reference) {
      console.warn("[WEBHOOK] Champ reference manquant dans le payload PayDunya");
      return res.status(200).json({ success: true });
    }

    // ── 3. Retrouver le paiement via referenceLocale ─────────────────────────
    const paiement = await prisma.paiement.findUnique({
      where: { referenceLocale: reference },
      include: {
        reservation: {
          include: {
            billets: { include: { siege: true } },
            user:    { select: { id: true, email: true, prenom: true } }, // pas de motDePasse
            seance:  { include: { film: true, salle: true } },
          },
        },
      },
    });

    if (!paiement) {
      console.warn(`[WEBHOOK] Référence inconnue : ${reference}`);
      return res.status(200).json({ success: true });
    }

    // ── 4. Vérification du montant — anti-falsification ──────────────────────
    if (amount && parseFloat(amount) !== parseFloat(paiement.montant)) {
      console.error(
        `[WEBHOOK] Montant incohérent pour ${reference} — reçu: ${amount}, attendu: ${paiement.montant}`
      );
      return res.status(200).json({ success: true });
    }

    // ── 5. Traitement selon le statut ─────────────────────────────────────────
    if (status === "completed" || status === "success") {
      // Optimistic lock : updateMany WHERE statut != SUCCES — si count === 0,
      // un webhook concurrent a déjà traité cette notification → pas de double email.
      const emailNeeded = await prisma.$transaction(async (tx) => {
        const { count } = await tx.paiement.updateMany({
          where: { id: paiement.id, statut: { not: "SUCCES" } },
          data:  { statut: "SUCCES", transactionId, methode },
        });
        if (count === 0) return false;
        await tx.reservation.update({
          where: { id: paiement.reservationId },
          data:  { statut: "CONFIRMEE" },
        });
        return true;
      });

      if (emailNeeded) {
        try {
          await emailService.envoyerConfirmation({ ...paiement.reservation, paiement });
        } catch (err) {
          console.error("[EMAIL] Échec d'envoi :", err.message);
        }
      }
    } else {
      // Échec ou annulation : ne jamais écraser un SUCCES déjà enregistré
      await prisma.paiement.updateMany({
        where: { id: paiement.id, statut: { not: "SUCCES" } },
        data:  { statut: "ECHEC" },
      });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("[WEBHOOK] Erreur interne :", err.message);
    return res.status(200).json({ success: false });
  }
};

// ── GET /api/paiements/statut/:reservationId ─────────────────────────────────
// Polling frontend post-paiement : retourne statut + billets si CONFIRMEE.
// Protégé par authMiddleware.
exports.getStatut = async (req, res, next) => {
  try {
    const reservationId = parseInt(req.params.reservationId);
    if (isNaN(reservationId)) return sendError(res, "reservationId invalide", 400);

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        paiement: true,
        billets:  { include: { siege: true } },
        seance:   { include: { film: true, salle: true } },
      },
    });

    if (!reservation) return sendNotFound(res, "Réservation introuvable");
    if (reservation.userId !== req.user.id)
      return sendForbidden(res, "Accès refusé");

    return sendSuccess(res, {
      statutReservation: reservation.statut,
      statutPaiement:    reservation.paiement?.statut || "EN_ATTENTE",
      billets: reservation.statut === "CONFIRMEE" ? reservation.billets : [],
      film:    reservation.seance.film.titre,
      salle:   reservation.seance.salle?.nom ?? "—",
      date:    reservation.seance.dateHeure,
    });
  } catch (err) { next(err); }
};
