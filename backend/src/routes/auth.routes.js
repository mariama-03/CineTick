const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth");
const { registerValidation, loginValidation, updateProfilValidation, handleValidationErrors } = require("../utils/validators");

// POST /api/auth/register — Inscription
router.post("/register", registerValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Auth']
     #swagger.summary = 'Inscription d\'un nouvel utilisateur'
     #swagger.requestBody = {
       required: true,
       schema: { $ref: '#/definitions/RegisterBody' }
     }
     #swagger.responses[201] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[400] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, authController.register);

// POST /api/auth/login — Connexion
router.post("/login", loginValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Auth']
     #swagger.summary = 'Connexion et obtention du token JWT'
     #swagger.requestBody = {
       required: true,
       schema: { $ref: '#/definitions/LoginBody' }
     }
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[401] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, authController.login);

// GET /api/auth/me — Profil de l'utilisateur connecté (route protégée)
router.get("/me", authMiddleware, (req, res, next) => {
  /* #swagger.tags = ['Auth']
     #swagger.summary = 'Récupérer le profil de l\'utilisateur connecté'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[401] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, authController.getMe);

// PUT /api/auth/profil — Modifier son propre profil (route protégée)
router.put("/profil", authMiddleware, updateProfilValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['Auth']
     #swagger.summary = 'Mettre à jour le profil de l\'utilisateur connecté'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.requestBody = {
       required: true,
       schema: { $ref: '#/definitions/RegisterBody' }
     }
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[400] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, authController.updateProfil);

module.exports = router;
