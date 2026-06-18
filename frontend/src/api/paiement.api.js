import api from "./axiosConfig";

// POST /paiements/initier — crée une session PayDunya, retourne { urlPaiement }
// Le frontend redirige vers urlPaiement (page de paiement hébergée par PayDunya)
export const initierPaiement = (reservationId) =>
  api.post("/paiements/initier", { reservationId });

// GET /paiements/statut/:reservationId — utilisé en polling post-paiement
// Retourne { statutReservation, statutPaiement, billets[], film, salle, date }
export const getStatutPaiement = (reservationId) =>
  api.get(`/paiements/statut/${reservationId}`);
