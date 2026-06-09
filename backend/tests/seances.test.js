const request = require("supertest");
const app = require("../server");
const prisma = require("../src/config/db");

const ADMIN_EMAIL = "admin.seances@test.sn";
const CLIENT_EMAIL = "client.seances@test.sn";
const MDP = "Secure123";

let tokenAdmin;
let tokenClient;
let filmId;
let salleId;
let siegeIds;
let seanceId;

// Date future utilisée dans tous les tests (dans 7 jours)
const dateFuture = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(20, 0, 0, 0);
  return d.toISOString();
};

// ─── Setup / Teardown ────────────────────────────────────────────────────────

beforeAll(async () => {
  // Nettoyage
  await prisma.seance.deleteMany({ where: { salle: { nom: "Salle Seances Test" } } });
  await prisma.siege.deleteMany({ where: { salle: { nom: "Salle Seances Test" } } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Seances Test" } });
  await prisma.film.deleteMany({ where: { titre: { startsWith: "Film Seances Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });

  const bcrypt = require("bcryptjs");
  const hash = await bcrypt.hash(MDP, 10);
  await prisma.user.createMany({
    data: [
      { nom: "Admin", prenom: "Seance", email: ADMIN_EMAIL, motDePasse: hash, role: "ADMIN" },
      { nom: "Client", prenom: "Seance", email: CLIENT_EMAIL, motDePasse: hash, role: "CLIENT" },
    ],
  });

  // Créer un film et une salle en base directement
  const film = await prisma.film.create({
    data: {
      titre: "Film Seances Test",
      description: "Description longue pour le film de test des séances.",
      duree: 90,
      genre: "Action",
      affiche: "https://example.com/affiche.jpg",
      langue: "VF",
      datesSortie: new Date("2026-01-01"),
      actif: true,
    },
  });
  filmId = film.id;

  const salle = await prisma.salle.create({ data: { nom: "Salle Seances Test", capacite: 4 } });
  salleId = salle.id;

  const siegesData = ["A1", "A2", "B1", "B2"].map((numero) => ({
    numero,
    rangee: numero[0],
    salleId: salle.id,
  }));
  await prisma.siege.createMany({ data: siegesData });
  const sieges = await prisma.siege.findMany({ where: { salleId } });
  siegeIds = sieges.map((s) => s.id);

  // Tokens
  const resAdmin = await request(app).post("/api/auth/login").send({ email: ADMIN_EMAIL, motDePasse: MDP });
  tokenAdmin = resAdmin.body.data.token;
  const resClient = await request(app).post("/api/auth/login").send({ email: CLIENT_EMAIL, motDePasse: MDP });
  tokenClient = resClient.body.data.token;
});

afterAll(async () => {
  await prisma.seance.deleteMany({ where: { salleId } });
  await prisma.siege.deleteMany({ where: { salleId } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Seances Test" } });
  await prisma.film.deleteMany({ where: { titre: { startsWith: "Film Seances Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });
  await prisma.$disconnect();
});

// ─── POST /api/seances ────────────────────────────────────────────────────────

describe("POST /api/seances", () => {
  it("admin valide → 201 + séance créée", async () => {
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 3000 });

    expect(res.status).toBe(201);
    expect(res.body.data.seance.filmId).toBe(filmId);
    seanceId = res.body.data.seance.id;
  });

  it("conflit de salle (même créneau) → 409 CONFLICT", async () => {
    // Même créneau que la séance créée au test précédent
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 3000 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("CONFLICT");
  });

  it("date dans le passé → 422", async () => {
    const hier = new Date();
    hier.setDate(hier.getDate() - 1);
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId, dateHeure: hier.toISOString(), prix: 3000 });
    expect(res.status).toBe(422);
  });

  it("prix < 500 FCFA → 422", async () => {
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 100 });
    expect(res.status).toBe(422);
  });

  it("prix > 50000 FCFA → 422", async () => {
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 99999 });
    expect(res.status).toBe(422);
  });

  it("film inexistant → 404", async () => {
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId: 99999999, salleId, dateHeure: dateFuture(), prix: 3000 });
    expect(res.status).toBe(404);
  });

  it("sans token → 401", async () => {
    const res = await request(app)
      .post("/api/seances")
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 3000 });
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ filmId, salleId, dateHeure: dateFuture(), prix: 3000 });
    expect(res.status).toBe(403);
  });
});

// ─── GET /api/seances ────────────────────────────────────────────────────────

describe("GET /api/seances", () => {
  it("liste publique → 200", async () => {
    const res = await request(app).get("/api/seances");
    expect(res.status).toBe(200);
    expect(res.body.data.seances).toBeInstanceOf(Array);
  });

  it("filtre ?filmId= → retourne uniquement les séances du film", async () => {
    const res = await request(app).get(`/api/seances?filmId=${filmId}`);
    expect(res.status).toBe(200);
    res.body.data.seances.forEach((s) => {
      expect(s.filmId).toBe(filmId);
    });
  });
});

// ─── GET /api/seances/:id ─────────────────────────────────────────────────────

describe("GET /api/seances/:id", () => {
  it("séance existante → 200 + film et salle inclus", async () => {
    const res = await request(app).get(`/api/seances/${seanceId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.seance.film).toBeDefined();
    expect(res.body.data.seance.salle).toBeDefined();
    // Ne doit PAS contenir les sièges (route légère)
    expect(res.body.data.seance.salle.sieges).toBeUndefined();
  });

  it("séance inexistante → 404", async () => {
    const res = await request(app).get("/api/seances/99999999");
    expect(res.status).toBe(404);
  });
});

// ─── GET /api/seances/:id/disponibilite ──────────────────────────────────────

describe("GET /api/seances/:id/disponibilite", () => {
  it("retourne les sièges avec statut libre/occupé", async () => {
    const res = await request(app).get(`/api/seances/${seanceId}/disponibilite`);
    expect(res.status).toBe(200);
    expect(res.body.data.sieges).toBeInstanceOf(Array);
    expect(res.body.data.placesLibres).toBeDefined();
    expect(res.body.data.placesOccupees).toBeDefined();
    // Tous les sièges sont libres (aucune réservation)
    res.body.data.sieges.forEach((s) => {
      expect(s.statut).toBe("libre");
    });
  });

  it("champs requis présents dans la réponse", async () => {
    const res = await request(app).get(`/api/seances/${seanceId}/disponibilite`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("seanceId");
    expect(res.body.data).toHaveProperty("film");
    expect(res.body.data).toHaveProperty("salle");
    expect(res.body.data).toHaveProperty("dateHeure");
  });

  it("séance inexistante → 404", async () => {
    const res = await request(app).get("/api/seances/99999999/disponibilite");
    expect(res.status).toBe(404);
  });
});

// ─── DELETE /api/seances/:id ──────────────────────────────────────────────────

describe("DELETE /api/seances/:id", () => {
  it("admin peut supprimer une séance sans réservations", async () => {
    // Créer une séance temporaire à supprimer
    const d = new Date();
    d.setDate(d.getDate() + 30);
    d.setHours(14, 0, 0, 0);
    const resCreate = await request(app)
      .post("/api/seances")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ filmId, salleId: salleId, dateHeure: d.toISOString(), prix: 2000 });
    const idASupprimer = resCreate.body.data.seance.id;

    const res = await request(app)
      .delete(`/api/seances/${idASupprimer}`)
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(200);
  });

  it("sans token → 401", async () => {
    const res = await request(app).delete(`/api/seances/${seanceId}`);
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .delete(`/api/seances/${seanceId}`)
      .set("Authorization", `Bearer ${tokenClient}`);
    expect(res.status).toBe(403);
  });
});
