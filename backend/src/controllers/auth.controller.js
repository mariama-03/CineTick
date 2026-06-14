const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../config/db");
const { sendSuccess, sendError, sendUnauthorized } = require("../utils/response");

// ── FONCTION UTILITAIRE : générer un JWT ─────────────────────
const genererToken = (user) => {
  return jwt.sign(
    {
      id: user.id,        // identifiant en base
      email: user.email,  // email
      role: user.role,    // CLIENT, AGENT ou ADMIN
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

// ── FONCTION UTILITAIRE : nettoyer les données user ──────────
// Retirer le mot de passe avant d'envoyer les données au client
const nettoyerUser = (user) => {
  const { motDePasse, ...userSansMdp } = user;
  return userSansMdp;
};

// ══════════════════════════════════════════════════════════════
// POST /api/auth/register — Inscription
// ══════════════════════════════════════════════════════════════
exports.register = async (req, res, next) => {
  try {
    const { nom, prenom, email, motDePasse, telephone } = req.body;

    // 1. Hacher le mot de passe (saltRounds: 10 = bon compromis sécurité/performance)
    //    bcrypt.hash est ASYNCHRONE — toujours utiliser await
    const motDePasseHache = await bcrypt.hash(motDePasse, 10);

    // 2. Créer l'utilisateur en base de données
    //    Prisma lève P2002 si l'email est déjà utilisé (géré par errorHandler)
    const nouvelUser = await prisma.user.create({
      data: {
        nom,
        prenom,
        email,
        motDePasse: motDePasseHache, // jamais le mot de passe en clair !
        telephone: telephone || null,
        role: "CLIENT", // rôle par défaut
      },
    });

    // 3. Générer le JWT
    const token = genererToken(nouvelUser);

    // 4. Renvoyer la réponse (SANS le mot de passe)
    return sendSuccess(
      res,
      { token, user: nettoyerUser(nouvelUser) },
      "Inscription réussie",
      201 // 201 Created (pas 200 OK)
    );
  } catch (err) {
    next(err); // transmet l'erreur au errorHandler global
  }
};

// ══════════════════════════════════════════════════════════════
// POST /api/auth/login — Connexion
// ══════════════════════════════════════════════════════════════
exports.login = async (req, res, next) => {
  try {
    const { email, motDePasse } = req.body;

    // 1. Chercher l'utilisateur par email
    const user = await prisma.user.findUnique({ where: { email } });

    // 2. Vérifier que l'utilisateur existe ET que le mot de passe est correct
    //    IMPORTANT : un seul message d'erreur pour les deux cas
    //    (ne pas dire "email incorrect" ou "mot de passe incorrect" séparément)
    if (!user || !(await bcrypt.compare(motDePasse, user.motDePasse))) {
      return sendUnauthorized(res, "Email ou mot de passe incorrect");
    }

    // 3. Générer le JWT
    const token = genererToken(user);

    // 4. Renvoyer token + profil (sans mot de passe)
    return sendSuccess(res, { token, user: nettoyerUser(user) }, "Connexion réussie");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// GET /api/auth/me — Profil de l'utilisateur connecté
// ══════════════════════════════════════════════════════════════
exports.getMe = async (req, res, next) => {
  try {
    // req.user est attaché par le middleware auth.js
    // On récupère les données fraîches depuis la base (pas depuis le JWT)
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, nom: true, prenom: true,
        email: true, telephone: true,
        role: true, createdAt: true,
        // motDePasse: false — JAMAIS sélectionner le mot de passe
      },
    });

    if (!user) {
      return sendError(res, "Utilisateur non trouvé", 404, "NOT_FOUND");
    }

    return sendSuccess(res, { user }, "Profil récupéré");
  } catch (err) {
    next(err);
  }
};

// ══════════════════════════════════════════════════════════════
// PUT /api/auth/profil — Modifier son profil
// ══════════════════════════════════════════════════════════════
exports.updateProfil = async (req, res, next) => {
  try {
    const { nom, prenom, telephone } = req.body;

    // Mise à jour — l'utilisateur ne peut modifier que son propre profil
    const userMisAJour = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(nom && { nom }),
        ...(prenom && { prenom }),
        // telephone: null ou "" = demande explicite d'effacement (champ vidé côté front)
        ...(telephone !== undefined && { telephone: telephone || null }),
      },
      select: { id:true, nom:true, prenom:true, email:true, telephone:true, role:true },
    });

    return sendSuccess(res, { user: userMisAJour }, "Profil mis à jour");
  } catch (err) {
    next(err);
  }
};
