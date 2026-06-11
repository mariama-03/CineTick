import axios from "axios";

// URL de base de l'API backend.
// Dév : http://localhost:5000 — Prod : URL Railway (via VITE_API_URL).
// ⚠️ Le backend écoute sur le PORT de son .env (5000 par défaut dans server.js,
//    mais .env.example indique 3000). Aligne les deux, ou définis VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// ── Intercepteur de requête : ajoute le token JWT ──────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("cinetick_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Intercepteur de réponse : gère les 401 ─────────────────────
// On ne déconnecte/redirige QUE pour une session expirée sur une route
// protégée — pas pour un échec de login/register (qui renvoie aussi 401/409).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const estTentativeAuth = url.includes("/auth/login") || url.includes("/auth/register");

    if (status === 401 && !estTentativeAuth) {
      localStorage.removeItem("cinetick_token");
      localStorage.removeItem("cinetick_user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
