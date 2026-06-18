require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const prisma = new PrismaClient();

// ══════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════

/** Génère les données de sièges pour une salle (ex: rangées A-H, 10 sièges chacune) */
function genSiegesData(rangees, siegesParRangee, salleId) {
  const data = [];
  for (const r of rangees) {
    for (let i = 1; i <= siegesParRangee; i++) {
      data.push({ numero: `${r}${i}`, rangee: r, salleId });
    }
  }
  return data;
}

/** Upsert Film par titre (titre non unique dans le schéma → findFirst + create) */
async function upsertFilm(data) {
  const existing = await prisma.film.findFirst({ where: { titre: data.titre } });
  if (existing) return existing;
  return prisma.film.create({ data });
}

/** Upsert Salle par nom */
async function upsertSalle(data) {
  const existing = await prisma.salle.findFirst({ where: { nom: data.nom } });
  if (existing) return existing;
  return prisma.salle.create({ data });
}

/** Crée les sièges d'une salle seulement si elle n'en a pas encore */
async function seedSieges(salleId, rangees, siegesParRangee) {
  const count = await prisma.siege.count({ where: { salleId } });
  if (count > 0) {
    return prisma.siege.findMany({ where: { salleId } });
  }
  await prisma.siege.createMany({
    data: genSiegesData(rangees, siegesParRangee, salleId),
  });
  return prisma.siege.findMany({ where: { salleId } });
}

/** Upsert Séance par (filmId + salleId + dateHeure) */
async function upsertSeance(data) {
  const existing = await prisma.seance.findFirst({
    where: { filmId: data.filmId, salleId: data.salleId, dateHeure: data.dateHeure },
  });
  if (existing) return existing;
  return prisma.seance.create({ data });
}

/** Date relative à aujourd'hui */
function daysFromNow(days, hours = 14, minutes = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// ══════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════
async function main() {
  console.log("\n🌱 Démarrage du seed CinéTick...\n");

  // ─────────────────────────────
  // USERS
  // ─────────────────────────────
  const adminHash = await bcrypt.hash("Admin1234!", 10);
  const commonHash = await bcrypt.hash("Test1234!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@cinetick.sn" },
    update: {},
    create: {
      nom: "Diop", prenom: "Admin",
      email: "admin@cinetick.sn",
      telephone: "+221771000001",
      motDePasse: adminHash,
      role: "ADMIN",
    },
  });

  const agent1 = await prisma.user.upsert({
    where: { email: "agent.ndiaye@cinetick.sn" },
    update: {},
    create: {
      nom: "Ndiaye", prenom: "Ibrahima",
      email: "agent.ndiaye@cinetick.sn",
      telephone: "+221771000002",
      motDePasse: commonHash,
      role: "AGENT",
    },
  });

  const agent2 = await prisma.user.upsert({
    where: { email: "agent.fall@cinetick.sn" },
    update: {},
    create: {
      nom: "Fall", prenom: "Aminata",
      email: "agent.fall@cinetick.sn",
      telephone: "+221771000003",
      motDePasse: commonHash,
      role: "AGENT",
    },
  });

  const [c1, c2, c3, c4, c5, c6] = await Promise.all([
    prisma.user.upsert({
      where: { email: "moussa.sarr@gmail.com" }, update: {},
      create: { nom: "Sarr", prenom: "Moussa", email: "moussa.sarr@gmail.com", telephone: "+221771111001", motDePasse: commonHash, role: "CLIENT" },
    }),
    prisma.user.upsert({
      where: { email: "fatou.diallo@gmail.com" }, update: {},
      create: { nom: "Diallo", prenom: "Fatou", email: "fatou.diallo@gmail.com", telephone: "+221771111002", motDePasse: commonHash, role: "CLIENT" },
    }),
    prisma.user.upsert({
      where: { email: "abdou.ba@gmail.com" }, update: {},
      create: { nom: "Ba", prenom: "Abdou", email: "abdou.ba@gmail.com", telephone: "+221771111003", motDePasse: commonHash, role: "CLIENT" },
    }),
    prisma.user.upsert({
      where: { email: "aissatou.mbaye@gmail.com" }, update: {},
      create: { nom: "Mbaye", prenom: "Aïssatou", email: "aissatou.mbaye@gmail.com", telephone: "+221771111004", motDePasse: commonHash, role: "CLIENT" },
    }),
    prisma.user.upsert({
      where: { email: "omar.diagne@gmail.com" }, update: {},
      create: { nom: "Diagne", prenom: "Omar", email: "omar.diagne@gmail.com", telephone: "+221771111005", motDePasse: commonHash, role: "CLIENT" },
    }),
    prisma.user.upsert({
      where: { email: "rokhaya.sy@gmail.com" }, update: {},
      create: { nom: "Sy", prenom: "Rokhaya", email: "rokhaya.sy@gmail.com", telephone: "+221771111006", motDePasse: commonHash, role: "CLIENT" },
    }),
  ]);

  console.log("✅ Users  : 1 admin, 2 agents, 6 clients");

  // ─────────────────────────────
  // FILMS
  // ─────────────────────────────
  const films = await Promise.all([
    upsertFilm({
      titre: "Black Panther: Wakanda Forever",
      description: "La reine Ramonda, Shuri, M'Baku, Okoye et les Dora Milaje luttent pour protéger leur nation après la mort du roi T'Challa.",
      duree: 161, genre: "Action / Super-héros",
      affiche: "https://image.tmdb.org/t/p/w500/sv1xJUazXeYqALzczSZ3O6nkH75.jpg",
      langue: "VF", datesSortie: new Date("2022-11-11"), actif: true,
    }),
    upsertFilm({
      titre: "Top Gun: Maverick",
      description: "Après plus de trente ans de service, Pete Mitchell est toujours là où il doit être, repoussant les limites en tant que courageux pilote d'essai.",
      duree: 130, genre: "Action / Drame",
      affiche: "https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg",
      langue: "VF", datesSortie: new Date("2022-05-25"), actif: true,
    }),
    upsertFilm({
      titre: "Avengers: Endgame",
      description: "Après les événements dévastateurs d'Avengers: Infinity War, les Avengers survivants tentent de réparer les dommages causés par Thanos.",
      duree: 181, genre: "Action / Super-héros",
      affiche: "https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg",
      langue: "VOSTFR", datesSortie: new Date("2019-04-24"), actif: true,
    }),
    upsertFilm({
      titre: "Tirailleurs",
      description: "Bakary Diallo s'enrôle dans l'armée française pour suivre son fils Thierno, incorporé de force dans les troupes coloniales pendant la Première Guerre mondiale.",
      duree: 88, genre: "Drame / Guerre",
      affiche: "https://image.tmdb.org/t/p/w500/vUmCHJf8FKumDNKb7pJi1bB4RhI.jpg",
      langue: "VF", datesSortie: new Date("2022-11-09"), actif: true,
    }),
    upsertFilm({
      titre: "Everything Everywhere All at Once",
      description: "Une immigrante sino-américaine est entraînée dans une aventure extraordinaire où elle seule peut sauver le monde en explorant d'autres univers.",
      duree: 139, genre: "Science-Fiction / Comédie",
      affiche: "https://image.tmdb.org/t/p/w500/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg",
      langue: "VOSTFR", datesSortie: new Date("2022-03-25"), actif: true,
    }),
    upsertFilm({
      titre: "The Batman",
      description: "Dans sa deuxième année de lutte contre le crime, Batman démêle la corruption dans la ville de Gotham City, alors qu'une série de meurtres sadiques met en lumière.",
      duree: 176, genre: "Action / Thriller",
      affiche: "https://image.tmdb.org/t/p/w500/74xTpUZjv1ZkCKalHZqHW9ItZCn.jpg",
      langue: "VOSTFR", datesSortie: new Date("2022-03-04"), actif: true,
    }),
    upsertFilm({
      titre: "Spider-Man: No Way Home",
      description: "Peter Parker demande à Doctor Strange de faire oublier à tous qu'il est Spider-Man, mais ce sort ouvre une brèche dans le multivers.",
      duree: 148, genre: "Action / Super-héros",
      affiche: "https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg",
      langue: "VF", datesSortie: new Date("2021-12-15"), actif: true,
    }),
    upsertFilm({
      titre: "Le Lion",
      description: "Un homme d'affaires parisien en voyage au Sénégal se lie d'amitié avec un lion sacré et découvre que le destin du pays repose entre ses mains.",
      duree: 103, genre: "Comédie / Aventure",
      affiche: "https://image.tmdb.org/t/p/w500/placeholder.jpg",
      langue: "VF", datesSortie: new Date("2020-01-08"), actif: false,
    }),
    upsertFilm({
      titre: "Dune: Part Two",
      description: "Paul Atréides s'unit à Chani et aux Fremen pour mener la guerre sainte contre ceux qui ont détruit sa famille.",
      duree: 166, genre: "Science-Fiction / Épopée",
      affiche: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
      langue: "VF", datesSortie: new Date("2024-03-01"), actif: true,
    }),
    upsertFilm({
      titre: "Oppenheimer",
      description: "L'histoire du physicien J. Robert Oppenheimer et de son rôle dans le développement de la bombe atomique pendant la Seconde Guerre mondiale.",
      duree: 180, genre: "Drame / Histoire",
      affiche: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
      langue: "VOSTFR", datesSortie: new Date("2023-07-19"), actif: true,
    }),
  ]);

  console.log(`✅ Films  : ${films.length} films (9 actifs, 1 inactif)`);

  // ─────────────────────────────
  // SALLES + SIÈGES
  // ─────────────────────────────
  // Salle Lumière : 8 rangées × 10 = 80 places
  const salleLumiere = await upsertSalle({ nom: "Salle Lumière", capacite: 80 });
  const siegesLumiere = await seedSieges(
    salleLumiere.id,
    ["A", "B", "C", "D", "E", "F", "G", "H"],
    10
  );

  // Salle Étoile : 10 rangées × 12 = 120 places
  const salleEtoile = await upsertSalle({ nom: "Salle Étoile", capacite: 120 });
  const siegesEtoile = await seedSieges(
    salleEtoile.id,
    ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"],
    12
  );

  // Salle VIP : 3 rangées × 10 = 30 places
  const salleVIP = await upsertSalle({ nom: "Salle VIP", capacite: 30 });
  const siegesVIP = await seedSieges(
    salleVIP.id,
    ["A", "B", "C"],
    10
  );

  console.log(`✅ Salles : 3 salles (80 + 120 + 30 = ${siegesLumiere.length + siegesEtoile.length + siegesVIP.length} sièges)`);

  // ─────────────────────────────
  // SÉANCES
  // ─────────────────────────────
  // Séances passées (J-7 à J-1) pour avoir des données de réservations de test
  // Séances futures (J+1 à J+14) pour les tests d'achat
  const [
    f_bp, f_tg, f_av, f_ti, f_ee, f_ba, f_sp, f_li, f_du, f_op
  ] = films;

  const seances = await Promise.all([
    // ── Salle Lumière ──
    // Passées
    upsertSeance({ filmId: f_bp.id, salleId: salleLumiere.id, dateHeure: daysFromNow(-6, 14), prix: 3500 }),
    upsertSeance({ filmId: f_tg.id, salleId: salleLumiere.id, dateHeure: daysFromNow(-4, 17), prix: 3500 }),
    upsertSeance({ filmId: f_sp.id, salleId: salleLumiere.id, dateHeure: daysFromNow(-2, 20), prix: 3500 }),
    upsertSeance({ filmId: f_ti.id, salleId: salleLumiere.id, dateHeure: daysFromNow(-1, 15), prix: 2500 }),
    // Futures
    upsertSeance({ filmId: f_bp.id, salleId: salleLumiere.id, dateHeure: daysFromNow(1, 14), prix: 3500 }),
    upsertSeance({ filmId: f_bp.id, salleId: salleLumiere.id, dateHeure: daysFromNow(1, 20), prix: 3500 }),
    upsertSeance({ filmId: f_du.id, salleId: salleLumiere.id, dateHeure: daysFromNow(2, 16), prix: 4000 }),
    upsertSeance({ filmId: f_du.id, salleId: salleLumiere.id, dateHeure: daysFromNow(3, 20), prix: 4000 }),
    upsertSeance({ filmId: f_tg.id, salleId: salleLumiere.id, dateHeure: daysFromNow(4, 14), prix: 3500 }),
    upsertSeance({ filmId: f_op.id, salleId: salleLumiere.id, dateHeure: daysFromNow(5, 17, 30), prix: 3500 }),
    upsertSeance({ filmId: f_ti.id, salleId: salleLumiere.id, dateHeure: daysFromNow(6, 15), prix: 2500 }),
    upsertSeance({ filmId: f_sp.id, salleId: salleLumiere.id, dateHeure: daysFromNow(7, 20), prix: 3500 }),

    // ── Salle Étoile ──
    // Passées
    upsertSeance({ filmId: f_av.id, salleId: salleEtoile.id, dateHeure: daysFromNow(-5, 18), prix: 3000 }),
    upsertSeance({ filmId: f_ee.id, salleId: salleEtoile.id, dateHeure: daysFromNow(-3, 20), prix: 3000 }),
    upsertSeance({ filmId: f_ba.id, salleId: salleEtoile.id, dateHeure: daysFromNow(-1, 21), prix: 3000 }),
    // Futures
    upsertSeance({ filmId: f_av.id, salleId: salleEtoile.id, dateHeure: daysFromNow(1, 15), prix: 3000 }),
    upsertSeance({ filmId: f_ee.id, salleId: salleEtoile.id, dateHeure: daysFromNow(2, 18), prix: 3000 }),
    upsertSeance({ filmId: f_ba.id, salleId: salleEtoile.id, dateHeure: daysFromNow(3, 21), prix: 3000 }),
    upsertSeance({ filmId: f_du.id, salleId: salleEtoile.id, dateHeure: daysFromNow(4, 16), prix: 4000 }),
    upsertSeance({ filmId: f_op.id, salleId: salleEtoile.id, dateHeure: daysFromNow(5, 14), prix: 3500 }),
    upsertSeance({ filmId: f_tg.id, salleId: salleEtoile.id, dateHeure: daysFromNow(6, 20), prix: 3500 }),
    upsertSeance({ filmId: f_sp.id, salleId: salleEtoile.id, dateHeure: daysFromNow(8, 17, 30), prix: 3000 }),
    upsertSeance({ filmId: f_av.id, salleId: salleEtoile.id, dateHeure: daysFromNow(10, 15), prix: 3000 }),
    upsertSeance({ filmId: f_ee.id, salleId: salleEtoile.id, dateHeure: daysFromNow(12, 18), prix: 3000 }),

    // ── Salle VIP ──
    // Passée
    upsertSeance({ filmId: f_op.id, salleId: salleVIP.id, dateHeure: daysFromNow(-3, 19), prix: 7500 }),
    // Futures
    upsertSeance({ filmId: f_op.id, salleId: salleVIP.id, dateHeure: daysFromNow(2, 19), prix: 7500 }),
    upsertSeance({ filmId: f_du.id, salleId: salleVIP.id, dateHeure: daysFromNow(4, 20), prix: 8000 }),
    upsertSeance({ filmId: f_ba.id, salleId: salleVIP.id, dateHeure: daysFromNow(6, 19), prix: 7500 }),
    upsertSeance({ filmId: f_bp.id, salleId: salleVIP.id, dateHeure: daysFromNow(9, 17), prix: 7500 }),
    upsertSeance({ filmId: f_av.id, salleId: salleVIP.id, dateHeure: daysFromNow(11, 20), prix: 7500 }),
  ]);

  console.log(`✅ Séances : ${seances.length} séances (passées + futures)`);

  // ─────────────────────────────
  // RÉSERVATIONS + BILLETS + PAIEMENTS
  // (créées seulement si aucune réservation n'existe)
  // ─────────────────────────────
  const existingReservations = await prisma.reservation.count();
  if (existingReservations > 0) {
    console.log("⏭️  Réservations : déjà présentes, skip.");
  } else {
    // Séances passées utilisées pour les réservations de test
    const [s_bp_passee, s_tg_passee, s_sp_passee, s_av_passee, s_ee_passee, s_vip_passee] = [
      seances[0],  // Black Panther - Lumière J-6
      seances[1],  // Top Gun - Lumière J-4
      seances[2],  // Spider-Man - Lumière J-2
      seances[12], // Avengers - Étoile J-5
      seances[13], // Everything - Étoile J-3
      seances[24], // Oppenheimer - VIP J-3
    ];

    // Helper pour créer une réservation complète
    async function creerReservation({ userId, seanceId, sieges, statut, montant, transactionId }) {
      const resa = await prisma.reservation.create({
        data: { userId, seanceId, statut },
      });

      const billets = await Promise.all(
        sieges.map((s) =>
          prisma.billet.create({
            data: {
              reservationId: resa.id,
              siegeId: s.id,
              qrCode: crypto.randomUUID(),
              utilise: statut === "CONFIRMEE" && Math.random() > 0.5,
            },
          })
        )
      );

      if (statut === "CONFIRMEE" || statut === "ANNULEE") {
        await prisma.paiement.create({
          data: {
            reservationId: resa.id,
            montant,
            methode: "WAVE",
            statut: statut === "CONFIRMEE" ? "SUCCES" : "REMBOURSE",
            transactionId: transactionId || `SEED-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            referenceLocale: `CINETICK-${resa.id}-SEED`,
          },
        });
      }

      return resa;
    }

    // ── Réservations CONFIRMÉES (avec paiement SUCCES) ──
    await creerReservation({
      userId: c1.id, seanceId: s_bp_passee.id,
      sieges: [siegesLumiere[0], siegesLumiere[1]], // A1, A2
      statut: "CONFIRMEE", montant: 7000,
      transactionId: "WAVE-A1B2C3D4",
    });

    await creerReservation({
      userId: c2.id, seanceId: s_bp_passee.id,
      sieges: [siegesLumiere[10], siegesLumiere[11]], // B1, B2
      statut: "CONFIRMEE", montant: 7000,
      transactionId: "WAVE-E5F6G7H8",
    });

    await creerReservation({
      userId: c3.id, seanceId: s_tg_passee.id,
      sieges: [siegesLumiere[5], siegesLumiere[6], siegesLumiere[7]], // A6, A7, A8
      statut: "CONFIRMEE", montant: 10500,
      transactionId: "WAVE-I9J0K1L2",
    });

    await creerReservation({
      userId: c4.id, seanceId: s_av_passee.id,
      sieges: [siegesEtoile[20], siegesEtoile[21]], // C9, C10
      statut: "CONFIRMEE", montant: 6000,
      transactionId: "WAVE-M3N4O5P6",
    });

    await creerReservation({
      userId: c5.id, seanceId: s_ee_passee.id,
      sieges: [siegesEtoile[0], siegesEtoile[1], siegesEtoile[2]], // A1, A2, A3
      statut: "CONFIRMEE", montant: 9000,
      transactionId: "WAVE-Q7R8S9T0",
    });

    await creerReservation({
      userId: c1.id, seanceId: s_vip_passee.id,
      sieges: [siegesVIP[0], siegesVIP[1]], // VIP A1, A2
      statut: "CONFIRMEE", montant: 15000,
      transactionId: "WAVE-U1V2W3X4",
    });

    await creerReservation({
      userId: c6.id, seanceId: s_sp_passee.id,
      sieges: [siegesLumiere[30], siegesLumiere[31]], // D1, D2
      statut: "CONFIRMEE", montant: 7000,
      transactionId: "WAVE-Y5Z6A7B8",
    });

    // ── Réservation ANNULÉE (avec paiement REMBOURSE) ──
    await creerReservation({
      userId: c2.id, seanceId: s_tg_passee.id,
      sieges: [siegesLumiere[20]], // C1
      statut: "ANNULEE", montant: 3500,
      transactionId: "WAVE-C9D0E1F2",
    });

    // ── Réservations EN_ATTENTE (sans paiement, séances futures) ──
    const s_bp_futur = seances[4];  // Black Panther J+1 14h
    const s_du_futur = seances[6];  // Dune J+2 16h
    const s_vip_futur = seances[25]; // Oppenheimer VIP J+2

    await creerReservation({
      userId: c3.id, seanceId: s_bp_futur.id,
      sieges: [siegesLumiere[40], siegesLumiere[41]], // E1, E2
      statut: "EN_ATTENTE", montant: 7000,
    });

    await creerReservation({
      userId: c4.id, seanceId: s_du_futur.id,
      sieges: [siegesLumiere[50]], // F1
      statut: "EN_ATTENTE", montant: 4000,
    });

    await creerReservation({
      userId: c5.id, seanceId: s_vip_futur.id,
      sieges: [siegesVIP[15], siegesVIP[16]], // VIP B6, B7
      statut: "EN_ATTENTE", montant: 15000,
    });

    console.log("✅ Réservations : 7 confirmées, 1 annulée, 3 en attente");
  }

  // ─────────────────────────────
  // RÉSUMÉ FINAL
  // ─────────────────────────────
  const counts = await Promise.all([
    prisma.user.count(),
    prisma.film.count(),
    prisma.salle.count(),
    prisma.siege.count(),
    prisma.seance.count(),
    prisma.reservation.count(),
    prisma.billet.count(),
    prisma.paiement.count(),
  ]);

  console.log("\n📊 État de la base de données :");
  console.log(`   👤 Users         : ${counts[0]}`);
  console.log(`   🎬 Films         : ${counts[1]}`);
  console.log(`   🏛️  Salles        : ${counts[2]}`);
  console.log(`   💺 Sièges        : ${counts[3]}`);
  console.log(`   📅 Séances       : ${counts[4]}`);
  console.log(`   🎟️  Réservations  : ${counts[5]}`);
  console.log(`   🔖 Billets       : ${counts[6]}`);
  console.log(`   💳 Paiements     : ${counts[7]}`);
  console.log("\n✅ Seed terminé avec succès !\n");
  console.log("Comptes de test :");
  console.log("  Admin  → admin@cinetick.sn        / Admin1234!");
  console.log("  Agent  → agent.ndiaye@cinetick.sn / Test1234!");
  console.log("  Client → moussa.sarr@gmail.com    / Test1234!");
}

main()
  .catch((e) => {
    console.error("❌ Erreur seed :", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());