const request = require("supertest");
const app = require("../server");
const prisma = require("../src/config/db");

const ADMIN_EMAIL = "admin.salles@test.sn";
const CLIENT_EMAIL = "client.salles@test.sn";
const MDP = "Secure123";

const salleValide = {
  nom: "Salle Test Sprint2",
  nombreRangees: 3,
  siegesParRangee: 4,
};

let tokenAdmin;
let tokenClient;
let salleId;

// ─── Setup / Teardown ────────────────────────────────────────────────────────

beforeAll(async () => {
  await prisma.siege.deleteMany({ where: { salle: { nom: { startsWith: "Salle Test" } } } });
  await prisma.salle.deleteMany({ where: { nom: { startsWith: "Salle Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });

  const bcrypt = require("bcryptjs");
  const hash = await bcrypt.hash(MDP, 10);
  await prisma.user.create({
    data: { nom: "Admin", prenom: "Salle", email: ADMIN_EMAIL, motDePasse: hash, role: "ADMIN" },
  });
  await prisma.user.create({
    data: { nom: "Client", prenom: "Salle", email: CLIENT_EMAIL, motDePasse: hash, role: "CLIENT" },
  });

  const resAdmin = await request(app).post("/api/auth/login").send({ email: ADMIN_EMAIL, motDePasse: MDP });
  tokenAdmin = resAdmin.body.data.token;

  const resClient = await request(app).post("/api/auth/login").send({ email: CLIENT_EMAIL, motDePasse: MDP });
  tokenClient = resClient.body.data.token;
});

afterAll(async () => {
  await prisma.siege.deleteMany({ where: { salle: { nom: { startsWith: "Salle Test" } } } });
  await prisma.salle.deleteMany({ where: { nom: { startsWith: "Salle Test" } } });
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, CLIENT_EMAIL] } } });
  await prisma.$disconnect();
});

// ─── POST /api/salles ────────────────────────────────────────────────────────

describe("POST /api/salles", () => {
  it("admin valide → 201 + sièges générés (rangées × colonnes)", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send(salleValide);

    expect(res.status).toBe(201);
    const salle = res.body.data.salle;
    expect(salle.nom).toBe(salleValide.nom);
    // capacité = 3 × 4 = 12
    expect(salle.capacite).toBe(salleValide.nombreRangees * salleValide.siegesParRangee);
    // sièges générés : A1, A2, A3, A4, B1...C4
    expect(salle.sieges.length).toBe(salleValide.nombreRangees * salleValide.siegesParRangee);
    // Vérifier le premier et dernier siège
    const numeros = salle.sieges.map((s) => s.numero);
    expect(numeros).toContain("A1");
    expect(numeros).toContain("C4");
    salleId = salle.id;
  });

  it("génération correcte des rangées (A, B, C...)", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...salleValide, nom: "Salle Test Rangees" });

    expect(res.status).toBe(201);
    const rangees = [...new Set(res.body.data.salle.sieges.map((s) => s.rangee))];
    expect(rangees).toEqual(["A", "B", "C"]);
  });

  it("nom dupliqué → 409 CONFLICT", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send(salleValide);
    expect(res.status).toBe(409);
  });

  it("sans token → 401", async () => {
    const res = await request(app).post("/api/salles").send(salleValide);
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send(salleValide);
    expect(res.status).toBe(403);
  });

  it("nombreRangees > 26 → 422", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...salleValide, nom: "Salle Test Over26", nombreRangees: 27 });
    expect(res.status).toBe(422);
  });

  it("siegesParRangee > 30 → 422", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...salleValide, nom: "Salle Test Over30", siegesParRangee: 31 });
    expect(res.status).toBe(422);
  });

  it("nombreRangees = 0 → 422", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ ...salleValide, nom: "Salle Test Zero", nombreRangees: 0 });
    expect(res.status).toBe(422);
  });

  it("nom manquant → 422", async () => {
    const res = await request(app)
      .post("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ nombreRangees: 3, siegesParRangee: 4 });
    expect(res.status).toBe(422);
  });
});

// ─── GET /api/salles ─────────────────────────────────────────────────────────

describe("GET /api/salles", () => {
  it("admin → 200 + liste des salles", async () => {
    const res = await request(app)
      .get("/api/salles")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.salles).toBeInstanceOf(Array);
  });

  it("sans token → 401", async () => {
    const res = await request(app).get("/api/salles");
    expect(res.status).toBe(401);
  });

  it("token CLIENT → 403", async () => {
    const res = await request(app)
      .get("/api/salles")
      .set("Authorization", `Bearer ${tokenClient}`);
    expect(res.status).toBe(403);
  });
});

// ─── GET /api/salles/:id ──────────────────────────────────────────────────────

describe("GET /api/salles/:id", () => {
  it("salle existante → 200 + sièges inclus", async () => {
    const res = await request(app)
      .get(`/api/salles/${salleId}`)
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.salle.id).toBe(salleId);
    expect(res.body.data.salle.sieges).toBeInstanceOf(Array);
    expect(res.body.data.salle.sieges.length).toBeGreaterThan(0);
  });

  it("salle inexistante → 404", async () => {
    const res = await request(app)
      .get("/api/salles/99999999")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(404);
  });

  it("id non-entier → 400", async () => {
    const res = await request(app)
      .get("/api/salles/abc")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(400);
  });
});
