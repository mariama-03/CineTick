const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth");
const { registerValidation, loginValidation, updateProfilValidation, handleValidationErrors } = require("../utils/validators");

// POST /api/auth/register — Inscription
// Flux : validation → handleValidationErrors → contrôleur
router.post("/register", registerValidation, handleValidationErrors, authController.register);

// POST /api/auth/login — Connexion
router.post("/login", loginValidation, handleValidationErrors, authController.login);

// GET /api/auth/me — Profil de l'utilisateur connecté (route protégée)
// authMiddleware vérifie le JWT avant d'appeler le contrôleur
router.get("/me", authMiddleware, authController.getMe);

// PUT /api/auth/profil — Modifier son propre profil (route protégée)
router.put("/profil", authMiddleware, updateProfilValidation, handleValidationErrors, authController.updateProfil);

module.exports = router;
