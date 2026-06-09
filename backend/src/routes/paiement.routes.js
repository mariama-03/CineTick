const express = require("express");
const router = express.Router();
const paiementController = require("../controllers/paiement.controller");
const authMiddleware = require("../middlewares/auth");
const { createPaiementValidation, handleValidationErrors } = require("../utils/validators");

// POST /api/paiements — Payer une réservation (confirme la réservation)
router.post("/", authMiddleware, createPaiementValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Paiements']
     #swagger.summary = 'Payer une réservation (Wave simulé) — passe la réservation en CONFIRMEE'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[201] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[409] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, paiementController.payerReservation);

module.exports = router;
