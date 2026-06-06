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
    .matches(/^\+[1-9][0-9]{7,14}$/).withMessage("Format invalide. Exemple : +221770000000"),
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
    .matches(/^\+[1-9][0-9]{7,14}$/).withMessage("Format invalide. Exemple : +221770000000"),
];

// Règles de validation pour la création d'un film (ADMIN)
const createFilmValidation = [
  body("titre")
    .trim()
    .notEmpty().withMessage("Le titre est obligatoire")
    .isLength({ max: 150 }).withMessage("Titre trop long (max 150 caractères)"),

  body("description")
    .trim()
    .notEmpty().withMessage("La description est obligatoire"),

  body("duree")
    .notEmpty().withMessage("La durée est obligatoire")
    .isInt({ min: 1 }).withMessage("La durée doit être un entier (minutes) supérieur à 0"),

  body("genre")
    .trim()
    .notEmpty().withMessage("Le genre est obligatoire"),

  body("affiche")
    .trim()
    .notEmpty().withMessage("L'URL de l'affiche est obligatoire"),

  body("langue").optional().trim(),

  body("datesSortie")
    .notEmpty().withMessage("La date de sortie est obligatoire")
    .isISO8601().withMessage("Date invalide (format ISO, ex: 2026-04-26)"),

  body("actif").optional().isBoolean().withMessage("actif doit être un booléen"),
];

// Règles de validation pour la mise à jour d'un film (tous les champs optionnels)
const updateFilmValidation = [
  body("titre").optional().trim().notEmpty().isLength({ max: 150 }),
  body("description").optional().trim().notEmpty(),
  body("duree").optional().isInt({ min: 1 }).withMessage("La durée doit être un entier (minutes) supérieur à 0"),
  body("genre").optional().trim().notEmpty(),
  body("affiche").optional().trim().notEmpty(),
  body("langue").optional().trim(),
  body("datesSortie").optional().isISO8601().withMessage("Date invalide (format ISO)"),
  body("actif").optional().isBoolean(),
];

module.exports = { registerValidation, loginValidation, updateProfilValidation, createFilmValidation, updateFilmValidation, handleValidationErrors };
