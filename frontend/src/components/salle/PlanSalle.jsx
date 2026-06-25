// PlanSalle — grille interactive des sièges (composant purement présentatif)
// Props :
//   sieges    : [{ id, numero, rangee, statut }]  statut = "libre" | "occupé"
//               Les sièges arrivent déjà triés par rangée depuis le backend
//   selection : sièges sélectionnés (ReservationContext.siegesChoisis)
//   onSelect  : function(siege) — appelée au clic

const classesSiege = {
  libre: "bg-green-600 hover:bg-green-500 cursor-pointer",
  occupé: "bg-red-600 cursor-not-allowed opacity-80",
  sélectionné: "bg-cinema-gold cursor-pointer ring-2 ring-white",
  limite: "bg-green-900 cursor-not-allowed opacity-40",
};

export function PlanSalle({ sieges, selection, onSelect }) {
  // Groupement par rangée — sièges déjà triés depuis le backend
  const siegesParRangee = sieges.reduce((acc, siege) => {
    if (!acc[siege.rangee]) acc[siege.rangee] = [];
    acc[siege.rangee].push(siege);
    return acc;
  }, {});
  const rangees = Object.keys(siegesParRangee).sort();

  // Statut visuel d'un siège
  const getStatutVisuel = (siege) => {
    if (siege.statut === "occupé") return "occupé";
    if (selection.find((s) => s.id === siege.id)) return "sélectionné";
    if (siege.statut === "libre" && selection.length >= 10) return "limite";
    return "libre";
  };

  return (
    <div>
      {/* Écran */}
      <div className="mb-8">
        <div className="h-2 bg-gradient-to-b from-[#F5A623] to-[#F5A623]/40 rounded-full mb-2" />
        <p className="text-center text-[#9CA3AF] text-xs tracking-widest">ÉCRAN</p>
      </div>

      {/* Grille */}
      <div className="space-y-1.5">
        {rangees.map((rangee) => (
          <div key={rangee} className="flex items-center gap-1.5 mb-1.5 justify-center">
            <span className="w-5 text-slate-400 text-xs">{rangee}</span>
            {siegesParRangee[rangee].map((siege) => (
              <button
                key={siege.id}
                title={siege.numero}
                disabled={["occupé", "limite"].includes(getStatutVisuel(siege))}
                onClick={() => onSelect(siege)}
                className={`min-w-[28px] h-7 rounded text-xs font-bold transition-all ${classesSiege[getStatutVisuel(siege)]}`}
              >
                {siege.numero.replace(rangee, "")}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Légende */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs mt-8 text-[#9CA3AF]">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded bg-green-600 inline-block" /> Libre
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded bg-cinema-gold inline-block" /> Sélectionné
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded bg-red-600 opacity-80 inline-block" /> Occupé
        </span>
      </div>
    </div>
  );
}
