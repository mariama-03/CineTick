const express = require("express");
const router = express.Router();
const reservationController = require("../controllers/reservation.controller");
const authMiddleware = require("../middlewares/auth");
const { createReservationValidation, handleValidationErrors } = require("../utils/validators");

// Toutes les routes de réservation nécessitent d'être connecté

// POST /api/reservations — Créer une réservation (+ billets QR)
router.post("/", authMiddleware, createReservationValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Réservations']
     #swagger.summary = 'Créer une réservation et générer les billets (QR)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[201] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[409] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, reservationController.createReservation);

// GET /api/reservations — Mes réservations
router.get("/", authMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Réservations']
     #swagger.summary = 'Lister mes réservations'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, reservationController.getMesReservations);

// GET /api/reservations/:id — Détail d'une réservation
router.get("/:id", authMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Réservations']
     #swagger.summary = 'Détail d\'une réservation (propriétaire ou admin)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[403] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, reservationController.getReservationById);

// PATCH /api/reservations/:id/annuler — Annuler une réservation
router.patch("/:id/annuler", authMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Réservations']
     #swagger.summary = 'Annuler une réservation (libère les sièges)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, reservationController.annulerReservation);

module.exports = router;
