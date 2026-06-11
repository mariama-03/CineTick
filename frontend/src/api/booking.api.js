import api from "./axiosConfig";

// Séances
export const getSeanceById = (id) => api.get(`/seances/${id}`);

// Réservations (utilisateur connecté)
export const createReservation = (data) => api.post("/reservations", data);
export const getReservationById = (id) => api.get(`/reservations/${id}`);

// Paiement
export const payer = (data) => api.post("/paiements", data);
