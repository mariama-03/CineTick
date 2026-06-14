const request = require("supertest");
const app = require("../server");
const prisma = require("../src/config/db");

// ─── Helpers ────────────────────────────────────────────────────────────────

const ADMIN_EMAIL = "admin.films@test.sn";
const CLIENT_EMAIL = "client.films@test.sn";
const MDP = "Secure123";

const filmValide = {
  titre: "Film Test Sprint2",
  description: "Une description suffisamment longue pour passer la validation.",
  duree: 120,
  genre: "Action",
  affiche: "https://example.com/affiche.jpg",
  langue: "VF",
  datesSortie: "2026-01-01",
};

let tokenAdmin;
let tokenClient;
let filmId;

// ─── Setup / Teardown ────────────────────────────────────────────────────────

beforeAll(async () => {
  // Nettoyer les données de test précédentes
  await prisma.film.deleteMany({ where: { titre: { startsWith: "Film Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });

  // Créer un admin
  const bcrypt = require("bcryptjs");
  const hash = await bcrypt.hash(MDP, 10);
  await prisma.user.create({
    data: { nom: "Admin", prenom: "Test", email: ADMIN_EMAIL, motDePasse: hash, role: "ADMIN" },
  });
  await prisma.user.create({
    data: { nom: "Client", prenom: "Test", email: CLIENT_EMAIL, motDePasse: hash, role: "CLIENT" },
  });

  // Récupérer les tokens
  const resAdmin = await request(app).post("/api/auth/login").send({ email: ADMIN_EMAIL, motDePasse: MDP });
  tokenAdmin = resAdmin.body.data.token;

  const resClient = await request(app).post("/api/auth/login").send({ email: CLIENT_EMAIL, motDePasse: MDP });
  tokenClient = resClient.body.data.token;
});

afterAll(async () => {
  await prisma.film.deleteMany({ where: { titre: { startsWith: "Film Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });
  await prisma.$disconnect();
});

// ─── GET /api/films ──────────────────────────────────────────────────────────

describe("GET /api/films", () => {
  it("liste publique → 200 + pagination présente", async () => {
    const res = await request(app).get("/api/films");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.films).toBeInstanceOf(Array);
    expect(res.body.data.pagination).toBeDefined();
    expect(res.body.data.pagination).toHaveProperty("total");
    expect(res.body.data.pagination).toHaveProperty("page");
    expect(res.body.data.pagination).toHaveProperty("totalPages");
  });

  it("pagination ?page=1&limit=2 → max 2 films retournés", async () => {
    const res = await request(app).get("/api/films?page=1&limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data.films.length).toBeLessThanOrEqual(2);
    expect(res.body.data.pagination.limit).toBe(2);
  });

  it("ne retourne jamais les films inactifs", async () => {
    const res = await request(app).get("/api/films");
    expect(res.status).toBe(200);
    res.body.data.films.forEach((f) => {
      expect(f.actif).toBe(true);
    });
  });

  it("filtre ?genre=Action → tous les films retournés sont du genre Action", async () => {
    const res = await request(app).get("/api/films?genre=Action");
    expect(res.status).toBe(200);
    res.body.data.films.forEach((f) => {
      expect(f.genre).toBe("Action");
    });
  });
});

// ─── POST /api/films ─────────────────────────────────────────────────────────

describe("POST /api/films", () => {
  it("admin valide → 201 + film créé avec actif=true", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send(filmValide);

    expect(res.status).toBe(201);
    expect(res.body.data.film.titre).toBe(filmValide.titre);
    expect(res.body.data.film.actif).toBe(true);
    filmId = res.body.data.film.id;
  });

  it("actif forcé à true même si le client envoie actif=false", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Actif Override", actif: false });

    expect(res.status).toBe(201);
    expect(res.body.data.film.actif).toBe(true);
  });

  it("sans token → 401", async () => {
    const res = await request(app).post("/api/films").send(filmValide);
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send(filmValide);
    expect(res.status).toBe(403);
  });

  it("affiche non-URL → 422", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Bad URL", affiche: "pas-une-url" });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("durée hors bornes (< 30) → 422", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Duree", duree: 10 });
    expect(res.status).toBe(422);
  });

  it("durée hors bornes (> 300) → 422", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Duree Max", duree: 400 });
    expect(res.status).toBe(422);
  });

  it("genre non autorisé → 422", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Genre", genre: "GenreInexistant" });
    expect(res.status).toBe(422);
  });

  it("description trop courte (< 20 chars) → 422", async () => {
    const res = await request(app)
      .post("/api/films")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...filmValide, titre: "Film Test Desc", description: "Trop court" });
    expect(res.status).toBe(422);
  });
});

// ─── GET /api/films/:id ───────────────────────────────────────────────────────

describe("GET /api/films/:id", () => {
  it("film existant → 200 + séances futures uniquement", async () => {
    const res = await request(app).get(`/api/films/${filmId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.film.id).toBe(filmId);
    // Toutes les séances retournées doivent être dans le futur
    res.body.data.film.seances.forEach((s) => {
      expect(new Date(s.dateHeure).getTime()).toBeGreaterThan(Date.now());
    });
  });

  it("film inexistant → 404", async () => {
    const res = await request(app).get("/api/films/99999999");
    expect(res.status).toBe(404);
  });

  it("id non-entier → 400", async () => {
    const res = await request(app).get("/api/films/abc");
    expect(res.status).toBe(400);
  });
});

// ─── PUT /api/films/:id ───────────────────────────────────────────────────────

describe("PUT /api/films/:id", () => {
  it("admin peut modifier le titre uniquement", async () => {
    const res = await request(app)
      .put(`/api/films/${filmId}`)
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ titre: "Film Test Modifié" });

    expect(res.status).toBe(200);
    expect(res.body.data.film.titre).toBe("Film Test Modifié");
  });

  it("sans token → 401", async () => {
    const res = await request(app).put(`/api/films/${filmId}`).send({ titre: "X" });
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .put(`/api/films/${filmId}`)
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ titre: "X" });
    expect(res.status).toBe(403);
  });
});

// ─── PATCH /api/films/:id/toggle ─────────────────────────────────────────────

describe("PATCH /api/films/:id/toggle", () => {
  it("bascule actif → false puis → true", async () => {
    const res1 = await request(app)
      .patch(`/api/films/${filmId}/toggle`)
      .set("Authorization", `Bearer ${tokenAdmin}`);

    expect(res1.status).toBe(200);
    const apresToggle1 = res1.body.data.film.actif;

    const res2 = await request(app)
      .patch(`/api/films/${filmId}/toggle`)
      .set("Authorization", `Bearer ${tokenAdmin}`);

    expect(res2.status).toBe(200);
    expect(res2.body.data.film.actif).toBe(!apresToggle1);
  });

  it("film inexistant → 404", async () => {
    const res = await request(app)
      .patch("/api/films/99999999/toggle")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(404);
  });

  it("sans token → 401", async () => {
    const res = await request(app).patch(`/api/films/${filmId}/toggle`);
    expect(res.status).toBe(401);
  });
});
