const request = require("supertest");
const crypto  = require("crypto");
const bcrypt  = require("bcryptjs");

// ── Mocks des services externes (hoistés avant tout require) ──────────────────
jest.mock("../src/services/paiement.service");
jest.mock("../src/services/email.service");

const app            = require("../server");
const prisma         = require("../src/config/db");
const paiementService = require("../src/services/paiement.service");
const emailService    = require("../src/services/email.service");

// ── Constantes de test ────────────────────────────────────────────────────────

// Clé bidon utilisée pour générer des hashes valides dans les tests webhook.
// Assignée à process.env.PAYDUNYA_MASTER_KEY dans beforeAll.
const TEST_MASTER_KEY = "test_master_key_cinetick_sprint4";
const HASH_VALIDE     = crypto.createHash("sha512").update(TEST_MASTER_KEY).digest("hex");
const HASH_INVALIDE   = "a".repeat(128); // bonne longueur, mauvaise valeur

const CLIENT_EMAIL  = "client.paiement@test.sn";
const CLIENT2_EMAIL = "client2.paiement@test.sn";
const MDP = "Secure123";

// ── Variables partagées ───────────────────────────────────────────────────────
let tokenClient, tokenClient2;
let filmId, salleId, seanceId;
let reservationId;   // réservation principale (initier + webhook)
let reservation2Id;  // réservation secondaire (getStatut)

// ─── Setup global ─────────────────────────────────────────────────────────────

beforeAll(async () => {
  // Remplacer la vraie clé PayDunya par une clé de test contrôlée
  process.env.PAYDUNYA_MASTER_KEY = TEST_MASTER_KEY;

  // Configurer les mocks par défaut
  paiementService.initierTransaction.mockResolvedValue({
    urlPaiement:   "https://paydunya.com/test/fake-payment-url",
    transactionId: "PAYDUNYA-TEST-TOKEN-ABC",
  });
  paiementService.verifierTransaction.mockResolvedValue("completed");
  emailService.envoyerConfirmation.mockResolvedValue(undefined);

  // ── Nettoyage des données de test précédentes ──
  const users = await prisma.user.findMany({
    where: { email: { in: [CLIENT_EMAIL, CLIENT2_EMAIL] } },
  });
  const userIds = users.map((u) => u.id);
  if (userIds.length) {
    const resas = await prisma.reservation.findMany({ where: { userId: { in: userIds } } });
    const resaIds = resas.map((r) => r.id);
    if (resaIds.length) {
      await prisma.billet.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.paiement.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.reservation.deleteMany({ where: { id: { in: resaIds } } });
    }
  }
  await prisma.seance.deleteMany({ where: { salle: { nom: "Salle Paiement Test" } } });
  await prisma.siege.deleteMany({ where: { salle: { nom: "Salle Paiement Test" } } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Paiement Test" } });
  await prisma.film.deleteMany({ where: { titre: "Film Paiement Test" } });
  await prisma.user.deleteMany({ where: { email: { in: [CLIENT_EMAIL, CLIENT2_EMAIL] } } });

  // ── Création des données de test ──
  const hash = await bcrypt.hash(MDP, 10);
  await prisma.user.createMany({
    data: [
      { nom: "Client",  prenom: "Paiement", email: CLIENT_EMAIL,  motDePasse: hash, role: "CLIENT" },
      { nom: "Client2", prenom: "Paiement", email: CLIENT2_EMAIL, motDePasse: hash, role: "CLIENT" },
    ],
  });

  const film = await prisma.film.create({
    data: {
      titre: "Film Paiement Test",
      description: "Description suffisamment longue pour le film de test paiement.",
      duree: 90, genre: "Action",
      affiche: "https://example.com/affiche.jpg",
      langue: "VF",
      datesSortie: new Date("2026-01-01"),
      actif: true,
    },
  });
  filmId = film.id;

  const salle = await prisma.salle.create({ data: { nom: "Salle Paiement Test", capacite: 4 } });
  salleId = salle.id;

  await prisma.siege.createMany({
    data: ["A1", "A2", "A3", "A4"].map((n) => ({ numero: n, rangee: "A", salleId })),
  });
  const sieges = await prisma.siege.findMany({ where: { salleId }, orderBy: { numero: "asc" } });

  const dateSeance = new Date();
  dateSeance.setDate(dateSeance.getDate() + 7);
  dateSeance.setHours(20, 0, 0, 0);
  const seance = await prisma.seance.create({
    data: { filmId, salleId, dateHeure: dateSeance, prix: 3000 },
  });
  seanceId = seance.id;

  // ── Tokens ──
  const r1 = await request(app).post("/api/auth/login").send({ email: CLIENT_EMAIL,  motDePasse: MDP });
  const r2 = await request(app).post("/api/auth/login").send({ email: CLIENT2_EMAIL, motDePasse: MDP });
  tokenClient  = r1.body.data.token;
  tokenClient2 = r2.body.data.token;

  // ── Réservation principale (sieges[0]) pour les tests initier / webhook ──
  const resaRes = await request(app)
    .post("/api/reservations")
    .set("Authorization", `Bearer ${tokenClient}`)
    .send({ seanceId, siegeIds: [sieges[0].id] });
  reservationId = resaRes.body.data.reservation.id;

  // ── Réservation secondaire (sieges[1]) pour les tests getStatut ──
  const resaRes2 = await request(app)
    .post("/api/reservations")
    .set("Authorization", `Bearer ${tokenClient}`)
    .send({ seanceId, siegeIds: [sieges[1].id] });
  reservation2Id = resaRes2.body.data.reservation.id;
});

afterAll(async () => {
  delete process.env.PAYDUNYA_MASTER_KEY;

  const users = await prisma.user.findMany({
    where: { email: { in: [CLIENT_EMAIL, CLIENT2_EMAIL] } },
  });
  const userIds = users.map((u) => u.id);
  if (userIds.length) {
    const resas = await prisma.reservation.findMany({ where: { userId: { in: userIds } } });
    const resaIds = resas.map((r) => r.id);
    if (resaIds.length) {
      await prisma.billet.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.paiement.deleteMany({ where: { reservationId: { in: resaIds } } });
      await prisma.reservation.deleteMany({ where: { id: { in: resaIds } } });
    }
  }
  await prisma.seance.deleteMany({ where: { salleId } });
  await prisma.siege.deleteMany({ where: { salleId } });
  await prisma.salle.deleteMany({ where: { nom: "Salle Paiement Test" } });
  await prisma.film.deleteMany({ where: { titre: "Film Paiement Test" } });
  await prisma.user.deleteMany({ where: { email: { in: [CLIENT_EMAIL, CLIENT2_EMAIL] } } });
  await prisma.$disconnect();
});

// ─── POST /api/paiements/initier ──────────────────────────────────────────────

describe("POST /api/paiements/initier", () => {
  beforeEach(async () => {
    // Remettre la réservation en EN_ATTENTE avant chaque test
    await prisma.reservation.update({
      where: { id: reservationId },
      data:  { statut: "EN_ATTENTE" },
    });
    await prisma.paiement.deleteMany({ where: { reservationId } });
    paiementService.initierTransaction.mockResolvedValue({
      urlPaiement:   "https://paydunya.com/test/fake-payment-url",
      transactionId: "PAYDUNYA-TEST-TOKEN-ABC",
    });
  });

  it("réservation valide → 200 + urlPaiement retourné", async () => {
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.urlPaiement).toBe("https://paydunya.com/test/fake-payment-url");
    expect(paiementService.initierTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ reservationId, montant: 3000 })
    );
  });

  it("paiement DB créé avec referenceLocale + transactionId après succès PayDunya", async () => {
    await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId });

    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement).not.toBeNull();
    expect(paiement.referenceLocale).toMatch(/^CINETICK-\d+-\d+$/);
    expect(paiement.transactionId).toBe("PAYDUNYA-TEST-TOKEN-ABC");
    expect(paiement.statut).toBe("EN_ATTENTE");
  });

  it("PayDunya indisponible → 500, aucun enregistrement créé en DB", async () => {
    paiementService.initierTransaction.mockRejectedValueOnce(
      new Error("PayDunya network error")
    );
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId });

    expect(res.status).toBe(500);
    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement).toBeNull();
  });

  it("sans token → 401", async () => {
    const res = await request(app)
      .post("/api/paiements/initier")
      .send({ reservationId });
    expect(res.status).toBe(401);
  });

  it("autre client → 403", async () => {
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient2}`)
      .send({ reservationId });
    expect(res.status).toBe(403);
  });

  it("reservationId invalide → 422", async () => {
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId: "abc" });
    expect(res.status).toBe(422);
  });

  it("réservation inexistante → 404", async () => {
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId: 9999999 });
    expect(res.status).toBe(404);
  });

  it("réservation déjà CONFIRMEE → 400", async () => {
    await prisma.reservation.update({
      where: { id: reservationId },
      data:  { statut: "CONFIRMEE" },
    });
    const res = await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId });
    expect(res.status).toBe(400);
  });
});

// ─── POST /api/paiements/webhook ──────────────────────────────────────────────

describe("POST /api/paiements/webhook", () => {
  let referenceLocale;

  // Créer un Paiement EN_ATTENTE via l'API avant chaque test webhook
  beforeEach(async () => {
    await prisma.reservation.update({
      where: { id: reservationId },
      data:  { statut: "EN_ATTENTE" },
    });
    await prisma.paiement.deleteMany({ where: { reservationId } });

    paiementService.initierTransaction.mockResolvedValueOnce({
      urlPaiement:   "https://paydunya.com/test/fake",
      transactionId: "PAYDUNYA-WEBHOOK-TOKEN",
    });

    await request(app)
      .post("/api/paiements/initier")
      .set("Authorization", `Bearer ${tokenClient}`)
      .send({ reservationId });

    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    referenceLocale = paiement.referenceLocale;

    emailService.envoyerConfirmation.mockClear();
  });

  const buildPayload = (overrides = {}) => ({
    hash:        HASH_VALIDE,
    custom_data: { reference: referenceLocale },
    data:        { status: "completed", amount: 3000, token: "PAYDUNYA-WEBHOOK-TOKEN" },
    ...overrides,
  });

  it("statut completed → 200 + paiement SUCCES + réservation CONFIRMEE", async () => {
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(buildPayload());

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement.statut).toBe("SUCCES");

    const resa = await prisma.reservation.findUnique({ where: { id: reservationId } });
    expect(resa.statut).toBe("CONFIRMEE");

    expect(emailService.envoyerConfirmation).toHaveBeenCalledTimes(1);
  });

  it("idempotence — second webhook identique → 200, email non renvoyé", async () => {
    await request(app).post("/api/paiements/webhook").send(buildPayload());
    emailService.envoyerConfirmation.mockClear();

    const res = await request(app).post("/api/paiements/webhook").send(buildPayload());

    expect(res.status).toBe(200);
    expect(emailService.envoyerConfirmation).not.toHaveBeenCalled();
    // Paiement toujours SUCCES, pas d'erreur
    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement.statut).toBe("SUCCES");
  });

  it("statut failed → 200 + paiement ECHEC, réservation reste EN_ATTENTE", async () => {
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(buildPayload({ data: { status: "failed", amount: 3000, token: "T" } }));

    expect(res.status).toBe(200);

    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement.statut).toBe("ECHEC");

    const resa = await prisma.reservation.findUnique({ where: { id: reservationId } });
    expect(resa.statut).toBe("EN_ATTENTE");

    expect(emailService.envoyerConfirmation).not.toHaveBeenCalled();
  });

  it("signature invalide → 200 { success: false } — pas de traitement", async () => {
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(buildPayload({ hash: HASH_INVALIDE }));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe("signature_invalide");

    // Aucun changement en DB
    const paiement = await prisma.paiement.findUnique({ where: { reservationId } });
    expect(paiement.statut).toBe("EN_ATTENTE");
  });

  it("référence inconnue → 200 sans erreur", async () => {
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(buildPayload({ custom_data: { reference: "CINETICK-0-INEXISTANT" } }));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("montant incohérent → 200, réservation non confirmée", async () => {
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(buildPayload({ data: { status: "completed", amount: 1, token: "T" } }));

    expect(res.status).toBe(200);
    const resa = await prisma.reservation.findUnique({ where: { id: reservationId } });
    expect(resa.statut).toBe("EN_ATTENTE");
  });

  it("payload sans hash → 200 { success: false } (signature invalide)", async () => {
    const { hash: _, ...payloadSansHash } = buildPayload();
    const res = await request(app)
      .post("/api/paiements/webhook")
      .send(payloadSansHash);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(false);
  });
});

// ─── GET /api/paiements/statut/:reservationId ─────────────────────────────────

describe("GET /api/paiements/statut/:reservationId", () => {
  beforeEach(async () => {
    // Remettre reservation2 en EN_ATTENTE sans paiement
    await prisma.paiement.deleteMany({ where: { reservationId: reservation2Id } });
    await prisma.reservation.update({
      where: { id: reservation2Id },
      data:  { statut: "EN_ATTENTE" },
    });
  });

  it("EN_ATTENTE → 200 + statutReservation EN_ATTENTE + billets vides", async () => {
    const res = await request(app)
      .get(`/api/paiements/statut/${reservation2Id}`)
      .set("Authorization", `Bearer ${tokenClient}`);

    expect(res.status).toBe(200);
    expect(res.body.data.statutReservation).toBe("EN_ATTENTE");
    expect(res.body.data.billets).toHaveLength(0);
    expect(res.body.data.film).toBeDefined();
    expect(res.body.data.salle).toBeDefined();
  });

  it("CONFIRMEE → 200 + billets inclus avec qrCode", async () => {
    // Mettre la réservation en CONFIRMEE directement
    await prisma.reservation.update({
      where: { id: reservation2Id },
      data:  { statut: "CONFIRMEE" },
    });

    const res = await request(app)
      .get(`/api/paiements/statut/${reservation2Id}`)
      .set("Authorization", `Bearer ${tokenClient}`);

    expect(res.status).toBe(200);
    expect(res.body.data.statutReservation).toBe("CONFIRMEE");
    expect(res.body.data.billets.length).toBeGreaterThan(0);
    expect(res.body.data.billets[0].qrCode).toBeDefined();
  });

  it("autre client → 403", async () => {
    const res = await request(app)
      .get(`/api/paiements/statut/${reservation2Id}`)
      .set("Authorization", `Bearer ${tokenClient2}`);
    expect(res.status).toBe(403);
  });

  it("sans token → 401", async () => {
    const res = await request(app).get(`/api/paiements/statut/${reservation2Id}`);
    expect(res.status).toBe(401);
  });

  it("reservationId invalide (non numérique) → 400", async () => {
    const res = await request(app)
      .get("/api/paiements/statut/abc")
      .set("Authorization", `Bearer ${tokenClient}`);
    expect(res.status).toBe(400);
  });

  it("réservation inexistante → 404", async () => {
    const res = await request(app)
      .get("/api/paiements/statut/9999999")
      .set("Authorization", `Bearer ${tokenClient}`);
    expect(res.status).toBe(404);
  });
});
