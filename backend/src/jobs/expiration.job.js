const prisma = require("../config/db");

// Durée avant expiration d'une réservation EN_ATTENTE non payée (15 minutes)
const EXPIRATION_MS = (parseInt(process.env.RESERVATION_TTL_MINUTES) || 15) * 60 * 1000;

// Intervalle d'exécution du job (toutes les 2 minutes)
const INTERVALLE_MS = 2 * 60 * 1000;

async function expirerReservations() {
  try {
    const limite = new Date(Date.now() - EXPIRATION_MS);

    const { count } = await prisma.reservation.updateMany({
      where: {
        statut: "EN_ATTENTE",
        createdAt: { lt: limite },
      },
      data: { statut: "EXPIREE" },
    });

    if (count > 0) {
      console.log(`[expiration.job] ${count} réservation(s) expirée(s)`);
    }
  } catch (err) {
    console.error("[expiration.job] Erreur :", err.message);
  }
}

function demarrerJobExpiration() {
  // Exécution immédiate au démarrage, puis toutes les INTERVALLE_MS
  expirerReservations();
  const timer = setInterval(expirerReservations, INTERVALLE_MS);

  // Permet à Node.js de s'arrêter proprement sans que le timer bloque le processus
  timer.unref();

  console.log(
    `[expiration.job] Démarré — TTL ${EXPIRATION_MS / 60000} min, intervalle ${INTERVALLE_MS / 60000} min`
  );
}

module.exports = { demarrerJobExpiration, expirerReservations };
