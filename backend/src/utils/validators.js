const { body, validationResult } = require("express-validator");

// Lettres (accents inclus), espaces, tirets et apostrophes uniquement
const REGEX_NOM = /^[\p{L}\s'’-]+$/u;

// Règles de validation pour l'inscription
const registerValidation = [
  body("nom")
    .trim()
    .notEmpty().withMessage("Le nom est obligatoire")
    .isLength({ min: 2, max: 50 }).withMessage("Le nom doit faire entre 2 et 50 caractères")
    .matches(REGEX_NOM).withMessage("Le nom ne peut contenir que des lettres, espaces, tirets et apostrophes"),

  body("prenom")
    .trim()
    .notEmpty().withMessage("Le prénom est obligatoire")
    .isLength({ min: 2, max: 50 }).withMessage("Le prénom doit faire entre 2 et 50 caractères")
    .matches(REGEX_NOM).withMessage("Le prénom ne peut contenir que des lettres, espaces, tirets et apostrophes"),

  body("email")
    .trim()
    .notEmpty().withMessage("L'email est obligatoire")
    .isEmail().withMessage("Format email invalide")
    // La colonne MySQL est VARCHAR(191) — sans ce plafond, un email RFC-valide
    // trop long provoquerait une erreur SQL brute (500) au lieu d'un 422
    .isLength({ max: 191 }).withMessage("L'email est trop long (191 caractères maximum)")
    .normalizeEmail(), // convertit en minuscules, supprime les espaces

  body("motDePasse")
    .notEmpty().withMessage("Le mot de passe est obligatoire")
    // max 72 : bcrypt tronque silencieusement au-delà de 72 octets —
    // les caractères suivants ne seraient pas pris en compte à la connexion
    .isLength({ min: 8, max: 72 }).withMessage("Le mot de passe doit faire entre 8 et 72 caractères")
    .matches(/[A-Z]/).withMessage("Le mot de passe doit contenir au moins une majuscule")
    .matches(/[0-9]/).withMessage("Le mot de passe doit contenir au moins un chiffre"),

  body("telephone")
    // values: "falsy" (syntaxe express-validator v7) — skip aussi null et ""
    .optional({ values: "falsy" })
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
    .isLength({ min: 2, max: 50 }).withMessage("Le nom doit faire entre 2 et 50 caractères")
    .matches(REGEX_NOM).withMessage("Le nom ne peut contenir que des lettres, espaces, tirets et apostrophes"),

  body("prenom")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage("Le prénom doit faire entre 2 et 50 caractères")
    .matches(REGEX_NOM).withMessage("Le prénom ne peut contenir que des lettres, espaces, tirets et apostrophes"),

  body("telephone")
    // ⚠️ { nullable: true } est une syntaxe v6 supprimée en express-validator v7
    // (option ignorée → null échouait la regex → 422 pour tout profil sans téléphone).
    // values: "falsy" skip undefined, null et "" — le contrôleur convertit en null.
    .optional({ values: "falsy" })
    .matches(/^\+[1-9][0-9]{7,14}$/).withMessage("Format invalide. Exemple : +221770000000"),
];

const GENRES_AUTORISES = [
  "Action", "Comédie", "Drame", "Horreur", "Science-Fiction",
  "Thriller", "Romance", "Animation", "Documentaire", "Aventure",
  "Fantasy", "Historique", "Policier", "Biopic", "Musical",
];

// Règles de validation pour la création d'un film (ADMIN)
const createFilmValidation = [
  body("titre")
    .trim()
    .notEmpty().withMessage("Le titre est obligatoire")
    .isLength({ min: 2, max: 100 }).withMessage("Le titre doit faire entre 2 et 100 caractères"),

  body("description")
    .trim()
    .notEmpty().withMessage("La description est obligatoire")
    .isLength({ min: 20 }).withMessage("La description doit faire au moins 20 caractères"),

  body("duree")
    .notEmpty().withMessage("La durée est obligatoire")
    .isInt({ min: 30, max: 300 }).withMessage("La durée doit être entre 30 et 300 minutes"),

  body("genre")
    .trim()
    .notEmpty().withMessage("Le genre est obligatoire")
    .isIn(GENRES_AUTORISES).withMessage(`Genre invalide. Valeurs acceptées : ${GENRES_AUTORISES.join(", ")}`),

  body("affiche")
    .trim()
    .notEmpty().withMessage("L'URL de l'affiche est obligatoire")
    .isURL().withMessage("L'affiche doit être une URL valide"),

  body("langue").optional().trim(),

  body("datesSortie")
    .notEmpty().withMessage("La date de sortie est obligatoire")
    .isISO8601().withMessage("Date invalide (format ISO, ex: 2026-04-26)"),
];

// Règles de validation pour la mise à jour d'un film (tous les champs optionnels)
const updateFilmValidation = [
  body("titre").optional().trim().isLength({ min: 2, max: 100 }).withMessage("Le titre doit faire entre 2 et 100 caractères"),
  body("description").optional().trim().isLength({ min: 20 }).withMessage("La description doit faire au moins 20 caractères"),
  body("duree").optional().isInt({ min: 30, max: 300 }).withMessage("La durée doit être entre 30 et 300 minutes"),
  body("genre").optional().trim().isIn(GENRES_AUTORISES).withMessage(`Genre invalide. Valeurs acceptées : ${GENRES_AUTORISES.join(", ")}`),
  body("affiche").optional().trim().isURL().withMessage("L'affiche doit être une URL valide"),
  body("langue").optional().trim(),
  body("datesSortie").optional().isISO8601().withMessage("Date invalide (format ISO)"),
];

// Règles de validation pour la création d'une salle (ADMIN)
const createSalleValidation = [
  body("nom")
    .trim()
    .notEmpty().withMessage("Le nom de la salle est obligatoire")
    .isLength({ min: 2, max: 100 }).withMessage("Le nom doit faire entre 2 et 100 caractères"),

  body("nombreRangees")
    .notEmpty().withMessage("Le nombre de rangées est obligatoire")
    .isInt({ min: 1, max: 26 }).withMessage("Le nombre de rangées doit être entre 1 et 26"),

  body("siegesParRangee")
    .notEmpty().withMessage("Le nombre de sièges par rangée est obligatoire")
    .isInt({ min: 1, max: 30 }).withMessage("Le nombre de sièges par rangée doit être entre 1 et 30"),
];

// Règles de validation pour la création d'une séance (ADMIN)
const createSeanceValidation = [
  body("filmId").notEmpty().withMessage("Le film est obligatoire").isInt({ min: 1 }).withMessage("filmId invalide"),
  body("salleId").notEmpty().withMessage("La salle est obligatoire").isInt({ min: 1 }).withMessage("salleId invalide"),
  body("dateHeure")
    .notEmpty().withMessage("La date/heure est obligatoire")
    .isISO8601().withMessage("Date/heure invalide (format ISO)")
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error("La date/heure de la séance doit être dans le futur");
      }
      return true;
    }),
  body("prix")
    .notEmpty().withMessage("Le prix est obligatoire")
    .isFloat({ min: 500, max: 50000 }).withMessage("Le prix doit être entre 500 et 50 000 FCFA"),
];

// Règles de validation pour la mise à jour d'une séance (champs optionnels)
const updateSeanceValidation = [
  body("filmId").optional().isInt({ min: 1 }),
  body("salleId").optional().isInt({ min: 1 }),
  body("dateHeure")
    .optional()
    .isISO8601().withMessage("Date/heure invalide (format ISO)")
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error("La date/heure de la séance doit être dans le futur");
      }
      return true;
    }),
  body("prix").optional().isFloat({ min: 500, max: 50000 }).withMessage("Le prix doit être entre 500 et 50 000 FCFA"),
];

// Règles de validation pour la création d'une réservation
const createReservationValidation = [
  body("seanceId").notEmpty().withMessage("La séance est obligatoire").isInt({ min: 1 }).withMessage("seanceId invalide"),
  body("siegeIds").isArray({ min: 1, max: 10 }).withMessage("Sélectionnez entre 1 et 10 sièges par réservation"),
  body("siegeIds.*").isInt({ min: 1 }).withMessage("Identifiant de siège invalide"),
];

// Règles de validation pour un paiement
const createPaiementValidation = [
  body("reservationId").notEmpty().withMessage("reservationId est obligatoire").isInt({ min: 1 }).withMessage("reservationId invalide"),
  body("methode").optional().isIn(["WAVE", "ORANGE_MONEY", "CARTE"]).withMessage("Méthode de paiement invalide"),
];

// Règles de validation pour la validation d'un QR code (Sprint 5)
// Le qrCode est un UUID v4 généré par crypto.randomUUID() à la création du billet.
const qrValidation = [
  body("qrCode")
    .trim()
    .notEmpty().withMessage("Le code QR est obligatoire")
    .isUUID().withMessage("Format de code QR invalide"),
];

module.exports = { registerValidation, loginValidation, updateProfilValidation, createFilmValidation, updateFilmValidation, createSalleValidation, createSeanceValidation, updateSeanceValidation, createReservationValidation, createPaiementValidation, qrValidation, handleValidationErrors };
