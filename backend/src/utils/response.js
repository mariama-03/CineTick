// Fonctions utilitaires pour standardiser toutes les réponses API

// Réponse succès : { success: true, data: {...}, message: "..." }
const sendSuccess = (res, data, message = "Succès", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

// Réponse erreur : { success: false, error: "CODE", message: "..." }
const sendError = (res, message, statusCode = 400, error = "BAD_REQUEST") => {
  return res.status(statusCode).json({ success: false, error, message });
};

// Réponse non autorisé (401)
const sendUnauthorized = (res, message = "Non authentifié") => {
  return sendError(res, message, 401, "UNAUTHORIZED");
};

// Réponse interdit (403)
const sendForbidden = (res, message = "Accès refusé") => {
  return sendError(res, message, 403, "FORBIDDEN");
};

// Réponse non trouvé (404)
const sendNotFound = (res, message = "Ressource non trouvée") => {
  return sendError(res, message, 404, "NOT_FOUND");
};

module.exports = { sendSuccess, sendError, sendUnauthorized, sendForbidden, sendNotFound };
