require("dotenv").config();     // Charger les variables depuis .env

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");

// Import des routes
const authRoutes = require("./src/routes/auth.routes");
const filmRoutes = require("./src/routes/film.routes");
const salleRoutes = require("./src/routes/salle.routes");
const seanceRoutes = require("./src/routes/seance.routes");
const reservationRoutes = require("./src/routes/reservation.routes");
const paiementRoutes = require("./src/routes/paiement.routes");
const qrRoutes = require("./src/routes/qr.routes");

// Import du gestionnaire d'erreurs (toujours le dernier middleware)
const errorHandler = require("./src/middlewares/errorHandler");

// Job d'expiration des réservations EN_ATTENTE non payées
const { demarrerJobExpiration } = require("./src/jobs/expiration.job");

// swagger_output.json est généré par `npm run swagger` — absent au premier lancement
let swaggerDocument;
try {
  swaggerDocument = require("./swagger_output.json");
} catch {
  swaggerDocument = null;
}

const app = express();


// =================== RATE LIMIT ===================

// Limiter les routes auth : max 10 tentatives par fenêtre de 15 minutes par IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: {
    success: false,
    error: "TOO_MANY_REQUESTS",
    message: "Trop de tentatives. Réessayez dans 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Appliquer uniquement sur les routes d'authentification
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);



// ====================================MIDDLEWARES DE SÉCURITÉ ====================================================
// helmet() ajoute automatiquement des headers HTTP de sécurité
// Ex: X-Content-Type-Options, X-Frame-Options, etc.
app.use(helmet());

// cors() autorise uniquement votre frontend à appeler ce backend
// En production, remplacez par l'URL Vercel de votre frontend
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
}));


// ============================= MIDDLEWARES UTILITAIRES ===============================================
// express.json() permet de lire le corps (body) des requêtes POST/PUT
app.use(express.json({ limit: "50kb" }));
app.use(express.urlencoded({ extended: true }));

// morgan affiche les logs des requêtes dans le terminal (utile pour déboguer)
// "dev" = format coloré : GET /api/auth/login 200 45ms
app.use(morgan("dev"));



// ============================== ROUTE DE SANTÉ (health check) ========================================
// Permet de vérifier que le serveur fonctionne
app.get("/", (req, res) => {
  res.json({ message: "API CinéTick fonctionne ✓", version: "1.0.0" });
});


// =========================== DOCUMENTATION SWAGGER =============================
// Accessible sur /api/docs — générer d'abord avec `npm run swagger`
if (swaggerDocument) {
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// =========================== ROUTES MÉTIER =====================================
// Toutes les routes auth sont préfixées /api/auth
// Ex: POST /api/auth/register, POST /api/auth/login
app.use("/api/auth", authRoutes);

// Catalogue : /api/films (consultation publique + CRUD admin)
app.use("/api/films", filmRoutes);

// Salles : /api/salles (CRUD admin uniquement)
app.use("/api/salles", salleRoutes);

// Séances : /api/seances (consultation publique + CRUD admin)
app.use("/api/seances", seanceRoutes);

// Réservations : /api/reservations (utilisateur connecté)
app.use("/api/reservations", reservationRoutes);

// Paiements : /api/paiements (utilisateur connecté)
app.use("/api/paiements", paiementRoutes);

// QR / Contrôle d'accès : /api/qr (agent + admin) — Sprint 5
app.use("/api/qr", qrRoutes);



// ========================= ROUTE 404 ================================
// Si aucune route ne correspond, renvoyer 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route non trouvée" });
});



// ==========================================GESTIONNAIRE D'ERREURS GLOBAL ===========================================
// DOIT être le DERNIER middleware (après toutes les routes)
app.use(errorHandler);



// ======================================== DÉMARRAGE DU SERVEUR ==============================================
const PORT = process.env.PORT || 5000;

// Démarrer seulement quand le fichier est exécuté directement (pas via require dans les tests)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
    demarrerJobExpiration();
  });
}

module.exports = app;
