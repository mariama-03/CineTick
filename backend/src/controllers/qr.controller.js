const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound } = require("../utils/response");

// ══════════════════════════════════════════════════════════════
// GET /api/qr/info/:uuid — Consulter un billet SANS le valider
// Lecture seule : aucun effet de bord, sert à pré-afficher les infos
// à l'agent avant qu'il ne confirme la validation.
// Réservé AGENT + ADMIN (agentMiddleware).
// ══════════════════════════════════════════════════════════════
exports.getInfo = async (req, res, next) => {
  try {
    const { uuid } = req.params;

    const billet = await prisma.billet.findUnique({
      where: { qrCode: uuid },
      include: {
        siege: true,
        reservation: {
          include: {
            user:   { select: { nom: true, prenom: true } },
            seance: { include: { film: true, salle: true } },
          },
        },
      },
    });

    if (!billet) return sendNotFound(res, "Billet introuvable");

    return sendSuccess(res, {
      billet: {
        numero:    billet.siege.numero,
        utilise:   billet.utilise,
        utiliseAt: billet.utiliseAt,
        statutReservation: billet.reservation.statut,
        film:    billet.reservation.seance.film.titre,
        salle:   billet.reservation.seance.salle.nom,
        date:    billet.reservation.seance.dateHeure,
        client:  `${billet.reservation.user.prenom} ${billet.reservation.user.nom}`,
      },
    });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════════════
// POST /api/qr/valider — Valider un billet (le marque comme utilisé)
// body : { qrCode }
// Règles, dans l'ordre :
//   1. Le billet existe (par qrCode) sinon 404
//   2. La réservation est STRICTEMENT CONFIRMEE sinon 409
//   3. Le billet n'est pas déjà utilisé sinon 409
//   4. Marquage atomique anti-double-scan (updateMany conditionnel)
// Réservé AGENT + ADMIN (agentMiddleware).
// ══════════════════════════════════════════════════════════════
exports.valider = async (req, res, next) => {
  try {
    const { qrCode } = req.body;

    const billet = await prisma.billet.findUnique({
      where: { qrCode },
      include: {
        siege: true,
        reservation: {
          include: {
            user:   { select: { nom: true, prenom: true } },
            seance: { include: { film: true, salle: true } },
          },
        },
      },
    });

    if (!billet) {
      return sendError(res, "Billet introuvable — QR code invalide", 404, "BILLET_INTROUVABLE");
    }

    // Vérification stricte CONFIRMEE — un billet EN_ATTENTE ne doit jamais passer
    if (billet.reservation.statut !== "CONFIRMEE") {
      return sendError(
        res,
        `Réservation non valide (statut : ${billet.reservation.statut})`,
        409,
        "RESERVATION_INVALIDE"
      );
    }

    if (billet.utilise) {
      return sendError(
        res,
        `Billet déjà utilisé le ${billet.utiliseAt.toLocaleString("fr-FR")}`,
        409,
        "BILLET_DEJA_UTILISE"
      );
    }

    // Marquage atomique : la condition utilise:false dans le where empêche
    // un double scan simultané de passer deux fois (même logique de fond
    // que la protection anti-concurrence du Sprint 3, version allégée
    // car ici une seule ligne est concernée).
    const resultat = await prisma.billet.updateMany({
      where: { id: billet.id, utilise: false },
      data:  { utilise: true, utiliseAt: new Date() },
    });

    if (resultat.count === 0) {
      // Quelqu'un d'autre a validé ce billet entre la lecture et l'écriture
      return sendError(res, "Billet déjà utilisé (scan concurrent)", 409, "BILLET_DEJA_UTILISE");
    }

    return sendSuccess(res, {
      valide: true,
      billet: {
        numero: billet.siege.numero,
        film:   billet.reservation.seance.film.titre,
        salle:  billet.reservation.seance.salle.nom,
        date:   billet.reservation.seance.dateHeure,
        client: `${billet.reservation.user.prenom} ${billet.reservation.user.nom}`,
      },
    }, "Accès autorisé");

  } catch (err) { next(err); }
};
