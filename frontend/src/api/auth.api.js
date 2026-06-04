import api from "./axiosConfig";

// Inscription — body : { nom, prenom, email, motDePasse, telephone? }
export const register = (data) => api.post("/auth/register", data);

// Connexion — body : { email, motDePasse }
export const login = (data) => api.post("/auth/login", data);

// Profil de l'utilisateur connecté (route protégée)
export const getMe = () => api.get("/auth/me");

// Mise à jour de son propre profil (route protégée)
export const updateProfil = (data) => api.put("/auth/profil", data);
