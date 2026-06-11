const swaggerAutogen = require("swagger-autogen")();

const path = require("path");
const outputFile = path.join(__dirname, "../../swagger_output.json");
const routes = ["../routes/auth.routes.js"];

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
