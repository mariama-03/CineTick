const express = require("express");
const router = express.Router();
const paiementController = require("../controllers/paiement.controller");
const authMiddleware = require("../middlewares/auth");
const { paiementValidation, handleValidationErrors } = require("../utils/validators");

// POST /api/paiements/initier — initie le paiement PayDunya, retourne urlPaiement
router.post(
  "/initier",
  authMiddleware,
  paiementValidation,
  handleValidationErrors,
  paiementController.initier
);

// POST /api/paiements/webhook — notification IPN PayDunya (pas d'auth JWT)
// ⚠️ Ne pas ajouter authMiddleware ici — PayDunya n'envoie pas de token Bearer
router.post("/webhook", paiementController.webhook);

// GET /api/paiements/statut/:reservationId — polling frontend post-paiement
router.get("/statut/:reservationId", authMiddleware, paiementController.getStatut);

module.exports = router;
