import api from "./axiosConfig";

export const getSeances = (params) => api.get("/seances", { params });
export const getSeanceById = (id) => api.get(`/seances/${id}`);
export const getDisponibilite = (seanceId) => api.get(`/seances/${seanceId}/disponibilite`);
