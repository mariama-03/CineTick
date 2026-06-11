export const formatDuree = (minutes) => {
  const h = Math.floor(minutes / 60);
  const min = minutes % 60;
  return h > 0 ? `${h}h${min > 0 ? ` ${min}min` : ""}` : `${min}min`;
};

export const formatHeure = (iso) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
};

export const formatDateLong = (iso) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
