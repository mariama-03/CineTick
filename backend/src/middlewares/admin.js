const { sendForbidden } = require("../utils/response");

// Ce middleware doit TOUJOURS être utilisé APRÈS authMiddleware
// car il a besoin de req.user (attaché par authMiddleware)
const adminMiddleware = (req, res, next) => {
  if (!req.user) {
    return sendForbidden(res, "Accès refusé : non authentifié");
  }

  if (req.user.role !== "ADMIN") {
    return sendForbidden(res, "Accès refusé : réservé aux administrateurs");
  }

  next();
};

// Middleware pour ADMIN ou AGENT (utile pour le contrôle d'accès QR)
const agentMiddleware = (req, res, next) => {
  if (!req.user) {
    return sendForbidden(res, "Accès refusé : non authentifié");
  }

  const rolesAutorises = ["ADMIN", "AGENT"];
  if (!rolesAutorises.includes(req.user.role)) {
    return sendForbidden(res, "Accès refusé : réservé aux agents et administrateurs");
  }

  next();
};

module.exports = { adminMiddleware, agentMiddleware };
