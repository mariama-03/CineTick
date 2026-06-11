const swaggerAutogen = require("swagger-autogen")();

const path = require("path");
const outputFile = path.join(__dirname, "../../swagger_output.json");
const routes = ["../routes/auth.routes.js", "../routes/film.routes.js", "../routes/seance.routes.js", "../routes/reservation.routes.js", "../routes/paiement.routes.js"];

const doc = {
  info: {
    title: "CinéTick API",
    version: "1.0.0",
    description: "Documentation automatique de l'API CinéTick — billetterie cinéma",
  },
  host: "localhost:5000",
  basePath: "/api",
  schemes: ["http"],
  securityDefinitions: {
    bearerAuth: {
      type: "apiKey",
      in: "header",
      name: "Authorization",
      description: "JWT Bearer token. Exemple : Bearer <token>",
    },
  },
  definitions: {
    RegisterBody: {
      $nom: "Jean Dupont",
      $email: "jean@example.com",
      $mot_de_passe: "MotDePasse123!",
      telephone: "+33612345678",
    },
    LoginBody: {
      $email: "jean@example.com",
      $mot_de_passe: "MotDePasse123!",
    },
    FilmBody: {
      $titre: "The Batman",
      $description: "Batman enquête dans les bas-fonds de Gotham.",
      $duree: 176,
      $genre: "Action",
      $affiche: "https://exemple.com/affiche.jpg",
      langue: "VF",
      $datesSortie: "2026-04-26",
      actif: true,
    },
    SuccessResponse: {
      success: true,
      message: "Opération réussie",
      data: {},
    },
    ErrorResponse: {
      success: false,
      error: "CODE_ERREUR",
      message: "Description de l'erreur",
    },
  },
};

swaggerAutogen(outputFile, routes, doc);
