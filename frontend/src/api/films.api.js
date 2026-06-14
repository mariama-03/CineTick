import api from "./axiosConfig";

export const getFilms = (params) => api.get("/films", { params });
export const getFilmById = (id) => api.get(`/films/${id}`);

// Admin only
export const createFilm = (data) => api.post("/films", data);
export const updateFilm = (id, data) => api.put(`/films/${id}`, data);
export const toggleFilm = (id) => api.patch(`/films/${id}/toggle`);
