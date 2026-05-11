require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  // Admin par défaut
  await prisma.user.create({
    data: {
      nom: "Admin", prenom: "CinéTick",
      email: "admin@cinetick.sn",
      motDePasse: await bcrypt.hash("Admin1234!", 10),
      role: "ADMIN"
    }
  });

  // Salle test
  const salle = await prisma.salle.create({
    data: { nom: "Salle 1", capacite: 100 }
  });

  // Film test
  await prisma.film.create({
    data: {
      titre: "Black Panther: Wakanda Forever",
      description: "Film test pour le développement.",
      duree: 161, genre: "Action", affiche: "https://...",
      langue: "VF", datesSortie: new Date("2022-11-11")
    }
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
