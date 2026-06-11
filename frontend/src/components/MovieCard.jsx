import { Clock } from "./icons";
import { Button } from "./Button";

// Carte film (reprise des maquettes) — les séances proviennent du backend
export function MovieCard({ movie, onSelectShowtime }) {
  const seances = movie.seances || [];

  return (
    <div className="bg-[#111827] rounded-xl overflow-hidden border border-[#374151] hover:border-[#F5A623] transition-all group">
      <div className="aspect-[2/3] overflow-hidden">
        <img
          src={movie.poster}
          alt={movie.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      <div className="p-4">
        <h3
          className="font-semibold text-lg text-[#F5F5F5] mb-2"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          {movie.title}
        </h3>

        <div className="flex items-center gap-3 mb-3">
          <span className="px-2 py-1 bg-[#F5A623]/20 text-[#F5A623] text-xs rounded font-medium">
            {movie.genre}
          </span>
          <div className="flex items-center gap-1 text-[#9CA3AF] text-sm">
            <Clock className="w-4 h-4" />
            <span>{movie.duration}</span>
          </div>
        </div>

        <div className="mb-3">
          <p className="text-xs text-[#9CA3AF] mb-2">Séances disponibles :</p>
          {seances.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {seances.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onSelectShowtime(s.id)}
                  className="px-3 py-1 bg-[#1F2937] text-[#F5F5F5] rounded-lg text-sm hover:bg-[#F5A623] hover:text-[#0D0D0D] transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#9CA3AF]">Aucune séance programmée</p>
          )}
        </div>

        <Button
          variant="primary"
          className="w-full"
          size="sm"
          onClick={() => seances[0] && onSelectShowtime(seances[0].id)}
          disabled={seances.length === 0}
        >
          Réserver
        </Button>
      </div>
    </div>
  );
}
