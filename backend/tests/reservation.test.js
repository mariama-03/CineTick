const request = require("supertest");
const app = require("../server");
const prisma = require("../src/config/db");
const { expirerReservations } = require("../src/jobs/expiration.job");

const ADMIN_EMAIL = "admin.resa@test.sn";
const CLIENT1_EMAIL = "client1.resa@test.sn";
const CLIENT2_EMAIL = "client2.resa@test.sn";
const MDP = "Secure123";

let tokenAdmin;
let tokenClient1;
let tokenClient2;
let filmId;
let salleId;
let siegeIds;
let seanceId;
let reservationId;

// ─── Setup / Teardown ────────────────────────────────────────────────────────

beforeAll(async () => {
  // Nettoyage complet dans l'ordre FK
  const seances = await prisma.seance.findMany({ where: { salle: { nom: "Salle Resa Test" } } });
  const seanceIdsToClean = seances.map((s) => s.id);
  if (seanceIdsToClean.length) {
    const reservations = await prisma.reservation.findMany({ where: { seanceId: { in: seanceIdsToClean } } });
    const resaIds = reservations.map((r) => r.id);
    if (resaIds.length) {
      await prisma.billet.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.paiement.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.reservation.deleteMany({ where: { id: { in: resaIds } } });
    }
    await prisma.seance.deleteMany({ where: { id: { in: seanceIdsToClean } } });
  }
  await prisma.siege.deleteMany({ where: { salle: { nom: "Salle Resa Test" } } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Resa Test" } });
  await prisma.film.deleteMany({ where: { titre: "Film Resa Test" } });
  await prisma.user.deleteMany({
    where: { email: { in: [ADMIN_EMAIL, CLIENT1_EMAIL, CLIENT2_EMAIL] } },
  });

  const bcrypt = require("bcryptjs");
  const hash = await bcrypt.hash(MDP, 10);
  await prisma.user.createMany({
    data: [
      { nom: "Admin", prenom: "Resa", email: ADMIN_EMAIL, motDePasse: hash, role: "ADMIN" },
      { nom: "Client1", prenom: "Resa", email: CLIENT1_EMAIL, motDePasse: hash, role: "CLIENT" },
      { nom: "Client2", prenom: "Resa", email: CLIENT2_EMAIL, motDePasse: hash, role: "CLIENT" },
    ],
  });

  const film = await prisma.film.create({
    data: {
      titre: "Film Resa Test",
      description: "Description suffisamment longue pour le film de test des réservations.",
      duree: 90,
      genre: "Action",
      affiche: "https://example.com/affiche.jpg",
      langue: "VF",
      datesSortie: new Date("2026-01-01"),
      actif: true,
    },
  });
  filmId = film.id;

  const salle = await prisma.salle.create({ data: { nom: "Salle Resa Test", capacite: 6 } });
  salleId = salle.id;

  const siegesData = ["A1", "A2", "A3", "B1", "B2", "B3"].map((numero) => ({
    numero,
    rangee: numero[0],
    salleId: salle.id,
  }));
  await prisma.siege.createMany({ data: siegesData });
  const sieges = await prisma.siege.findMany({ where: { salleId }, orderBy: { numero: "asc" } });
  siegeIds = sieges.map((s) => s.id);

  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(21, 0, 0, 0);
  const seance = await prisma.seance.create({
    data: { filmId, salleId, dateHeure: d, prix: 3000 },
  });
  seanceId = seance.id;

  const resAdmin = await request(app).post("/api/auth/login").send({ email: ADMIN_EMAIL, motDePasse: MDP });
  tokenAdmin = resAdmin.body.data.token;
  const resClient1 = await request(app).post("/api/auth/login").send({ email: CLIENT1_EMAIL, motDePasse: MDP });
  tokenClient1 = resClient1.body.data.token;
  const resClient2 = await request(app).post("/api/auth/login").send({ email: CLIENT2_EMAIL, motDePasse: MDP });
  tokenClient2 = resClient2.body.data.token;
});

afterAll(async () => {
  const seances = await prisma.seance.findMany({ where: { salleId } });
  const ids = seances.map((s) => s.id);
  if (ids.length) {
    const resas = await prisma.reservation.findMany({ where: { seanceId: { in: ids } } });
    const resaIds = resas.map((r) => r.id);
    if (resaIds.length) {
      await prisma.billet.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.paiement.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.reservation.deleteMany({ where: { id: { in: resaIds } } });
    }
    await prisma.seance.deleteMany({ where: { id: { in: ids } } });
  }
  await prisma.siege.deleteMany({ where: { salleId } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Resa Test" } });
  await prisma.film.deleteMany({ where: { titre: "Film Resa Test" } });
  await prisma.user.deleteMany({
    where: { email: { in: [ADMIN_EMAIL, CLIENT1_EMAIL, CLIENT2_EMAIL] } },
  });
  await prisma.$disconnect();
});

// ─── POST /api/reservations ───────────────────────────────────────────────────

describe("POST /api/reservations", () => {
  it("réservation valide → 201 + billets créés + montant calculé", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: [siegeIds[0]] });

    expect(res.status).toBe(201);
    expect(res.body.data.reservation.billets.length).toBe(1);
    expect(res.body.data.montant).toBe(3000);
    reservationId = res.body.data.reservation.id;
  });

  it("siège déjà réservé → 409 SEAT_TAKEN", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient2}`)
      .send({ seanceId, siegeIds: [siegeIds[0]] });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("SEAT_TAKEN");
  });

  it("SEC-2 : siegeIds dupliqués → dédupliqués, 1 seul billet créé", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: [siegeIds[1], siegeIds[1], siegeIds[1]] });

    expect(res.status).toBe(201);
    // Après déduplication, 1 seul siège
    expect(res.body.data.reservation.billets.length).toBe(1);
    expect(res.body.data.montant).toBe(3000); // prix × 1 (pas × 3)
  });

  it("SEC-3 : plus de 10 sièges → 422", async () => {
    // Créer une salle avec plus de 10 sièges pour ce test
    const siegesSpam = Array.from({ length: 11 }, (_, i) => i + 1);
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: siegesSpam });

    expect(res.status).toBe(422);
  });

  it("siège hors salle → 400 BAD_REQUEST", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: [99999999] });

    expect(res.status).toBe(400);
  });

  it("sans token → 401", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .send({ seanceId, siegeIds: [siegeIds[2]] });
    expect(res.status).toBe(401);
  });

  it("body vide → 422", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({});
    expect(res.status).toBe(422);
  });
});

// ─── GET /api/reservations/:id ────────────────────────────────────────────────

describe("GET /api/reservations/:id", () => {
  it("propriétaire peut voir sa réservation", async () => {
    const res = await request(app)
      .get(`/api/reservations/${reservationId}`)
      .set("Authorization", `Bearer ${tokenClient1}`);
    expect(res.status).toBe(200);
    expect(res.body.data.reservation.id).toBe(reservationId);
  });

  it("autre client ne peut pas voir la réservation → 403", async () => {
    const res = await request(app)
      .get(`/api/reservations/${reservationId}`)
      .set("Authorization", `Bearer ${tokenClient2}`);
    expect(res.status).toBe(403);
  });

  it("admin peut voir n'importe quelle réservation", async () => {
    const res = await request(app)
      .get(`/api/reservations/${reservationId}`)
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(200);
  });
});

// ─── PATCH /api/reservations/:id/annuler ──────────────────────────────────────

describe("PATCH /api/reservations/:id/annuler", () => {
  let resaAnnulerID;

  beforeAll(async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: [siegeIds[3]] });
    resaAnnulerID = res.body.data.reservation.id;
  });

  it("propriétaire peut annuler sa réservation", async () => {
    const res = await request(app)
      .patch(`/api/reservations/${resaAnnulerID}/annuler`)
      .set("Authorization", `Bearer ${tokenClient1}`);
    expect(res.status).toBe(200);
    expect(res.body.data.reservation.statut).toBe("ANNULEE");
  });

  it("annuler une réservation déjà annulée → 409", async () => {
    const res = await request(app)
      .patch(`/api/reservations/${resaAnnulerID}/annuler`)
      .set("Authorization", `Bearer ${tokenClient1}`);
    expect(res.status).toBe(409);
  });

  it("autre client ne peut pas annuler → 403", async () => {
    // Créer une nouvelle réservation pour client1
    const resCreate = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient1}`)
      .send({ seanceId, siegeIds: [siegeIds[4]] });
    const idNouvelle = resCreate.body.data.reservation.id;

    const res = await request(app)
      .patch(`/api/reservations/${idNouvelle}/annuler`)
      .set("Authorization", `Bearer ${tokenClient2}`);
    expect(res.status).toBe(403);
  });
});

// ─── Job d'expiration (SEC-3) ─────────────────────────────────────────────────

describe("Job d'expiration des réservations EN_ATTENTE", () => {
  it("expire les réservations EN_ATTENTE créées il y a plus de TTL", async () => {
    // Insérer une réservation EN_ATTENTE avec createdAt dans le passé (il y a 20 min)
    const vieille = new Date(Date.now() - 20 * 60 * 1000);
    const resa = await prisma.reservation.create({
      data: {
        userId: (await prisma.user.findFirst({ where: { email: CLIENT2_EMAIL } })).id,
        seanceId,
        statut: "EN_ATTENTE",
        createdAt: vieille,
      },
    });

    await expirerReservations();

    const apres = await prisma.reservation.findUnique({ where: { id: resa.id } });
    expect(apres.statut).toBe("EXPIREE");
  });

  it("ne touche pas les réservations récentes EN_ATTENTE", async () => {
    const resCreate = await request(app)
      .post("/api/reservations")
      .set("Authorization", `Bearer ${tokenClient2}`)
      .send({ seanceId, siegeIds: [siegeIds[5]] });
    const idRecent = resCreate.body.data.reservation.id;

    await expirerReservations();

    const apres = await prisma.reservation.findUnique({ where: { id: idRecent } });
    expect(apres.statut).toBe("EN_ATTENTE");
  });

  it("ne touche pas les réservations CONFIRMEE", async () => {
    const resa = await prisma.reservation.create({
      data: {
        userId: (await prisma.user.findFirst({ where: { email: CLIENT2_EMAIL } })).id,
        seanceId,
        statut: "CONFIRMEE",
        createdAt: new Date(Date.now() - 60 * 60 * 1000),
      },
    });

    await expirerReservations();

    const apres = await prisma.reservation.findUnique({ where: { id: resa.id } });
    expect(apres.statut).toBe("CONFIRMEE");
  });
});
