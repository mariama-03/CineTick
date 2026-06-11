const { body, validationResult } = require("express-validator");

// Règles de validation pour l'inscription
const registerValidation = [
  body("nom")
    .trim()
    .notEmpty().withMessage("Le nom est obligatoire")
    .isLength({ min: 2, max: 50 }).withMessage("Le nom doit faire entre 2 et 50 caractères"),

  body("prenom")
    .trim()
    .notEmpty().withMessage("Le prénom est obligatoire")
    .isLength({ min: 2, max: 50 }).withMessage("Le prénom doit faire entre 2 et 50 caractères"),

  body("email")
    .trim()
    .notEmpty().withMessage("L'email est obligatoire")
    .isEmail().withMessage("Format email invalide")
    .normalizeEmail(), // convertit en minuscules, supprime les espaces

  body("motDePasse")
    .notEmpty().withMessage("Le mot de passe est obligatoire")
    .isLength({ min: 8 }).withMessage("Le mot de passe doit faire au moins 8 caractères")
.matches(/[A-Z]/).withMessage("Le mot de passe doit contenir au moins une majuscule")
    .matches(/[0-9]/).withMessage("Le mot de passe doit contenir au moins un chiffre"),

  body("telephone")
    .optional()
    .matches(/^[+]?[0-9]{8,15}$/).withMessage("Format téléphone invalide"),
];

// Règles de validation pour la connexion
const loginValidation = [
  body("email")
    .trim().notEmpty().withMessage("L'email est obligatoire")
    .isEmail().withMessage("Format email invalide")
    .normalizeEmail(),

  body("motDePasse")
    .notEmpty().withMessage("Le mot de passe est obligatoire"),
];

// Middleware qui vérifie les résultats de validation
// À utiliser dans les routes APRÈS les règles de validation
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      error: "VALIDATION_ERROR",
      message: "Données invalides",
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Règles de validation pour la mise à jour du profil
const updateProfilValidation = [
  body("nom")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage("Le nom doit faire entre 2 et 50 caractères"),

  body("prenom")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage("Le prénom doit faire entre 2 et 50 caractères"),

  body("telephone")
    .optional({ nullable: true })
    .matches(/^[+]?[0-9]{8,15}$/).withMessage("Format téléphone invalide"),
];

module.exports = { registerValidation, loginValidation, updateProfilValidation, handleValidationErrors };
