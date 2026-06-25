import api from "./axiosConfig";

// Contrôle d'accès QR (réservé AGENT + ADMIN côté backend)
// getInfoQR : consulter un billet SANS le valider (lecture seule)
// validerQR : valider un billet — le marque comme utilisé (anti-double-scan)
export const getInfoQR = (uuid)   => api.get(`/qr/info/${uuid}`);
export const validerQR = (qrCode) => api.post("/qr/valider", { qrCode });
