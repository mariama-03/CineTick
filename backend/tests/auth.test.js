const request = require("supertest");
const app = require("../server");
const prisma = require("../src/config/db");

// Domaine réservé aux tests — nettoyé avant et après
const TEST_DOMAIN = "@test.sn";

const userValide = {
  nom: "Diallo",
  prenom: "Fatou",
  email: `fatou.diallo${TEST_DOMAIN}`,
  motDePasse: "Secure123",
};

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: TEST_DOMAIN } } });
  await prisma.$disconnect();
});

// ──────────────────────────────────────────────
// POST /api/auth/register
// ──────────────────────────────────────────────
describe("POST /api/auth/register", () => {
  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: TEST_DOMAIN } } });
  });

  it("inscription valide → 201 + token présent + motDePasse absent", async () => {
    const res = await request(app).post("/api/auth/register").send(userValide);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.motDePasse).toBeUndefined();
  });

  it("email déjà utilisé → 409 + error: DUPLICATE_ENTRY", async () => {
    // userValide a été créé dans le test précédent
    const res = await request(app).post("/api/auth/register").send(userValide);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    // NOTE : l'API retourne DUPLICATE_ENTRY (code Prisma P2002), non EMAIL_TAKEN
    expect(res.body.error).toBe("DUPLICATE_ENTRY");
  });

  it("mot de passe trop faible (< 8 chars) → 422", async () => {
    const res = await request(app).post("/api/auth/register").send({
      ...userValide,
      email: `court${TEST_DOMAIN}`,
      motDePasse: "Ab1",
    });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("email invalide → 422", async () => {
    const res = await request(app).post("/api/auth/register").send({
      ...userValide,
      email: "pas-un-email",
    });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("champ obligatoire manquant (nom absent) → 422", async () => {
    const { nom, ...sansMom } = userValide;
    const res = await request(app).post("/api/auth/register").send({
      ...sansMom,
      email: `sansmom${TEST_DOMAIN}`,
    });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });
});

// ──────────────────────────────────────────────
// POST /api/auth/login
// ──────────────────────────────────────────────
describe("POST /api/auth/login", () => {
  it("connexion valide → 200 + token présent", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: userValide.email,
      motDePasse: userValide.motDePasse,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
  });

  it("mauvais mot de passe → 401 + message générique", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: userValide.email,
      motDePasse: "MauvaisPass999",
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Email ou mot de passe incorrect");
  });

  it("email inexistant → 401 + même message générique", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: `inexistant${TEST_DOMAIN}`,
      motDePasse: "Secure123",
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Email ou mot de passe incorrect");
  });

  it("body vide → 422", async () => {
    const res = await request(app).post("/api/auth/login").send({});

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });
});

// ──────────────────────────────────────────────
// GET /api/auth/me
// ──────────────────────────────────────────────
describe("GET /api/auth/me", () => {
  let token;

  beforeAll(async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: userValide.email,
      motDePasse: userValide.motDePasse,
    });
    token = res.body.data.token;
  });

  it("avec token valide → 200 + profil retourné + motDePasse absent", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe(userValide.email);
    expect(res.body.data.user.motDePasse).toBeUndefined();
  });

  it("sans token → 401", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
  });

  it("token forgé → 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token.forge.invalide");

    expect(res.status).toBe(401);
  });

  it("préfixe Bearer manquant → 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", token); // sans "Bearer "

    expect(res.status).toBe(401);
  });
});
