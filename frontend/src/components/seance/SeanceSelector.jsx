import { formatHeure, formatDateLong } from "../../utils/formatDate";

function getBadge(seance) {
  const capacite = seance.salle?.capacite;
  const occupees = seance._count?.billets ?? seance.placesOccupees ?? 0;

  if (!capacite) return { label: "Disponible", cls: "bg-[#22C55E]/20 text-[#22C55E]" };

  const taux = (occupees / capacite) * 100;
  if (taux > 90) return { label: "Presque complet", cls: "bg-[#E50914]/20 text-[#E50914]" };
  if (taux > 70) return { label: "Places limitées", cls: "bg-[#F5A623]/20 text-[#F5A623]" };
  return { label: "Disponible", cls: "bg-[#22C55E]/20 text-[#22C55E]" };
}

export function SeanceSelector({ seances, seanceSelectionnee, onSelect }) {
  if (!seances || seances.length === 0) {
    return (
      <p className="text-[#9CA3AF] py-4">Aucune séance disponible pour ce film.</p>
    );
  }

  const seancesParDate = seances.reduce((acc, seance) => {
    const date = formatDateLong(seance.dateHeure);
    if (!acc[date]) acc[date] = [];
    acc[date].push(seance);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      {Object.entries(seancesParDate).map(([date, seancesDate]) => (
        <div key={date}>
          <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wider mb-3 capitalize">
            {date}
          </h3>
          <div className="flex flex-wrap gap-3">
            {seancesDate.map((seance) => {
              const badge = getBadge(seance);
              const estSelectionne = seanceSelectionnee === seance.id;
              return (
                <button
                  key={seance.id}
                  onClick={() => onSelect(seance)}
                  className={`px-4 py-3 rounded-xl border-2 transition-all text-left min-w-[120px] ${
                    estSelectionne
                      ? "border-[#F5A623] bg-[#F5A623]/10"
                      : "border-[#374151] bg-[#1F2937] hover:border-[#F5A623]/50"
                  }`}
                >
                  <p className="text-[#F5F5F5] font-semibold text-lg">
                    {formatHeure(seance.dateHeure)}
                  </p>
                  {seance.salle && (
                    <p className="text-xs text-[#9CA3AF] mt-1">{seance.salle.nom}</p>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded mt-1 inline-block ${badge.cls}`}>
                    {badge.label}
                  </span>
                  {seance.prix && (
                    <p className="text-xs text-[#F5A623] mt-1 font-medium">
                      {Number(seance.prix).toLocaleString()} FCFA
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
