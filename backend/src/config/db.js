const { PrismaClient } = require("@prisma/client");

// On crée une seule instance Prisma pour toute l'application
// Créer une instance par requête serait une erreur de performance
const prisma = new PrismaClient({
  log: ["query", "error", "warn"], // affiche les requêtes SQL dans le terminal (mode dev)
});

module.exports = prisma;
