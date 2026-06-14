const express = require("express");
const router = express.Router();
const seanceController = require("../controllers/seance.controller");
const authMiddleware = require("../middlewares/auth");
const { adminMiddleware } = require("../middlewares/admin");
const { createSeanceValidation, updateSeanceValidation, handleValidationErrors } = require("../utils/validators");

// GET /api/seances — Liste publique des séances (filtre ?filmId=)
router.get("/", (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Liste des séances (filtre optionnel : filmId)'
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, seanceController.getSeances);

// GET /api/seances/:id — Détail léger d'une séance (film, salle, prix)
router.get("/:id", (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Détail d\'une séance (film, salle, prix, dateHeure)'
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[404] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, seanceController.getSeanceById);

// GET /api/seances/:id/disponibilite — Plan de sièges avec statuts libre/occupé
router.get("/:id/disponibilite", (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Disponibilité des sièges d\'une séance (polling-friendly)'
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[404] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, seanceController.getDisponibilite);

// POST /api/seances — Créer une séance (ADMIN)
router.post("/", authMiddleware, adminMiddleware, createSeanceValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Créer une séance (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[201] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, seanceController.createSeance);

// PUT /api/seances/:id — Modifier une séance (ADMIN)
router.put("/:id", authMiddleware, adminMiddleware, updateSeanceValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Modifier une séance (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, seanceController.updateSeance);

// DELETE /api/seances/:id — Supprimer une séance (ADMIN)
router.delete("/:id", authMiddleware, adminMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Séances']
     #swagger.summary = 'Supprimer une séance (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[409] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, seanceController.deleteSeance);

module.exports = router;
