const express = require("express");
const router = express.Router();
const salleController = require("../controllers/salle.controller");
const authMiddleware = require("../middlewares/auth");
const { adminMiddleware } = require("../middlewares/admin");
const { createSalleValidation, handleValidationErrors } = require("../utils/validators");

// GET /api/salles — Liste des salles (ADMIN)
router.get("/", authMiddleware, adminMiddleware, salleController.getSalles);

// GET /api/salles/:id — Détail salle + sièges (ADMIN)
router.get("/:id", authMiddleware, adminMiddleware, salleController.getSalleById);

// POST /api/salles — Créer salle + générer sièges (ADMIN)
router.post("/", authMiddleware, adminMiddleware, createSalleValidation, handleValidationErrors, salleController.createSalle);

module.exports = router;
