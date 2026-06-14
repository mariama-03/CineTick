const prisma = require("../config/db");
const { sendSuccess, sendError, sendNotFound } = require("../utils/response");

const parseId = (v) => {
  const id = Number(v);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// ══════════════════════════════════════════════════════════════
// GET /api/salles — Liste toutes les salles (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.getSalles = async (req, res, next) => {
  try {
    const salles = await prisma.salle.findMany({
      orderBy: { nom: "asc" },
      include: {
        _count: { select: { sieges: true, seances: true } },
      },
    });
    return sendSuccess(res, { salles }, "Liste des salles récupérée");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/salles/:id — Détail salle + liste des sièges (ADMIN)
// ══════════════════════════════════════════════════════════════
exports.getSalleById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, "Identifiant de salle invalide", 400, "BAD_REQUEST");

    const salle = await prisma.salle.findUnique({
      where: { id },
      include: {
        sieges: { orderBy: [{ rangee: "asc" }, { numero: "asc" }] },
        _count: { select: { seances: true } },
      },
    });
    if (!salle) return sendNotFound(res, "Salle non trouvée");

    return sendSuccess(res, { salle }, "Salle récupérée");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// POST /api/salles — Créer une salle + générer les sièges (ADMIN)
// Transaction atomique : si createMany échoue, la salle n'est pas créée
// ══════════════════════════════════════════════════════════════
exports.createSalle = async (req, res, next) => {
  try {
    const { nom, nombreRangees, siegesParRangee } = req.body;

    // Unicité du nom (vérification métier, pas dans le validator)
    const existing = await prisma.salle.findFirst({ where: { nom } });
    if (existing) {
      return sendError(res, "Une salle avec ce nom existe déjà", 409, "CONFLICT");
    }

    const capacite = nombreRangees * siegesParRangee;

    const salle = await prisma.$transaction(async (tx) => {
      const nouvelleSalle = await tx.salle.create({
        data: { nom, capacite },
      });

      const siegesData = [];
      for (let r = 0; r < nombreRangees; r++) {
        const rangee = String.fromCharCode(65 + r); // 65 = 'A'
        for (let c = 1; c <= siegesParRangee; c++) {
          siegesData.push({
            numero: `${rangee}${c}`,
            rangee,
            salleId: nouvelleSalle.id,
          });
        }
      }

      await tx.siege.createMany({ data: siegesData });
      return nouvelleSalle;
    });

    // Recharger avec les sièges pour la réponse
    const salleComplete = await prisma.salle.findUnique({
      where: { id: salle.id },
      include: { sieges: { orderBy: [{ rangee: "asc" }, { numero: "asc" }] } },
    });

    return sendSuccess(res, { salle: salleComplete }, "Salle créée avec ses sièges", 201);
  } catch (err) {
    next(err);
  }
};
