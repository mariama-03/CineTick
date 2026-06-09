const express = require("express");
const router = express.Router();
const filmController = require("../controllers/film.controller");
const authMiddleware = require("../middlewares/auth");
const { adminMiddleware } = require("../middlewares/admin");
const { createFilmValidation, updateFilmValidation, handleValidationErrors } = require("../utils/validators");

// GET /api/films — Liste publique des films (filtres ?genre= et ?q=)
router.get("/", (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Liste des films actifs (filtres optionnels : genre, q)'
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, filmController.getFilms);

// GET /api/films/:id — Détail d'un film + ses séances
router.get("/:id", (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Détail d\'un film et de ses séances'
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[404] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, filmController.getFilmById);

// POST /api/films — Créer un film (ADMIN)
router.post("/", authMiddleware, adminMiddleware, createFilmValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Créer un film (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.requestBody = { required: true, schema: { $ref: '#/definitions/FilmBody' } }
     #swagger.responses[201] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[422] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, filmController.createFilm);

// PUT /api/films/:id — Modifier un film (ADMIN)
router.put("/:id", authMiddleware, adminMiddleware, updateFilmValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Modifier un film (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.requestBody = { required: true, schema: { $ref: '#/definitions/FilmBody' } }
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
  */
  next();
}, filmController.updateFilm);

// PATCH /api/films/:id/toggle — Activer / désactiver un film (soft delete, ADMIN)
router.patch("/:id/toggle", authMiddleware, adminMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Activer ou désactiver un film (soft delete, réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[404] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, filmController.toggleFilm);

// DELETE /api/films/:id — Supprimer un film (ADMIN)
router.delete("/:id", authMiddleware, adminMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Films']
     #swagger.summary = 'Supprimer un film (réservé ADMIN)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[409] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, filmController.deleteFilm);

module.exports = router;
