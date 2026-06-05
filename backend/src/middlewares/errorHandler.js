const errorHandler = (err, req, res, next) => {
  // Afficher l'erreur dans le terminal (uniquement visible côté serveur)
  console.error(`[ERREUR] ${err.message}`);
  if (process.env.NODE_ENV === "development") {
    console.error(err.stack); // stack trace seulement en développement
  }

  // Erreur Prisma : violation de contrainte unique (ex: email déjà utilisé)
  if (err.code === "P2002") {
    return res.status(409).json({
      success: false,
      error: "DUPLICATE_ENTRY",
      message: `Le champ ${err.meta?.target} est déjà utilisé`,
    });
  }

  // Erreur Prisma : enregistrement non trouvé
  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      error: "NOT_FOUND",
      message: "Enregistrement non trouvé",
    });
  }

  // Erreur JWT : token invalide ou expiré
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      error: "INVALID_TOKEN",
      message: "Token invalide",
    });
  }
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      error: "TOKEN_EXPIRED",
      message: "Session expirée, veuillez vous reconnecter",
    });
  }

  // Erreur générique : ne jamais exposer les détails en production
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === "production"
    ? "Une erreur interne est survenue"
    : err.message;

  res.status(statusCode).json({ success: false, error: "SERVER_ERROR", message });
};

module.exports = errorHandler;
