const jwt = require("jsonwebtoken");
const { sendUnauthorized } = require("../utils/response");

const authMiddleware = (req, res, next) => {
  // 1. Extraire le token du header Authorization
  //    Format attendu : "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendUnauthorized(res, "Token manquant. Veuillez vous connecter.");
  }

  // 2. Extraire le token (enlever le préfixe "Bearer ")
  const token = authHeader.split(" ")[1];

  if (!token) {
    return sendUnauthorized(res, "Token invalide");
  }

  // 3. Vérifier et décoder le token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded contient : { id, email, role, iat (issued at), exp (expiration) }

    // 4. Attacher les infos de l'utilisateur à la requête
    //    Disponibles dans tous les contrôleurs suivants via req.user
    req.user = decoded;

    next(); // passer au contrôleur suivant
  } catch (err) {
    // jwt.verify lance une erreur si le token est invalide ou expiré
    if (err.name === "TokenExpiredError") {
      return sendUnauthorized(res, "Session expirée. Veuillez vous reconnecter.");
    }
    return sendUnauthorized(res, "Token invalide ou corrompu.");
  }
};

module.exports = authMiddleware;
