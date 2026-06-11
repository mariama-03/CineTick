import api from "./axiosConfig";

// Liste des films actifs — params optionnels : { genre, q }
export const getFilms = (params) => api.get("/films", { params });

// Détail d'un film (avec ses séances)
export const getFilmById = (id) => api.get(`/films/${id}`);
