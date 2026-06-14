import { useNavigate } from "react-router-dom";
import { Clock } from "../icons";
import { Button } from "../Button";
import { formatDuree } from "../../utils/formatDate";

export function FilmCard({ film }) {
  const navigate = useNavigate();

  return (
    <div className="bg-[#111827] rounded-xl overflow-hidden border border-[#374151] hover:border-[#F5A623] transition-all group">
      <div className="aspect-[2/3] overflow-hidden">
        <img
          src={film.affiche}
          alt={film.titre}
          onError={(e) => { e.target.onerror = null; e.target.src = "/placeholder-film.svg"; }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      <div className="p-4">
        <h3
          className="font-semibold text-lg text-[#F5F5F5] mb-2 line-clamp-2"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          {film.titre}
        </h3>

        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span className="px-2 py-1 bg-[#F5A623]/20 text-[#F5A623] text-xs rounded font-medium">
            {film.genre}
          </span>
          <div className="flex items-center gap-1 text-[#9CA3AF] text-sm">
            <Clock className="w-4 h-4" />
            <span>{formatDuree(film.duree)}</span>
          </div>
          {film.langue && (
            <span className="px-2 py-1 bg-[#1F2937] text-[#9CA3AF] text-xs rounded border border-[#374151]">
              {film.langue}
            </span>
          )}
        </div>

        <Button
          variant="primary"
          className="w-full"
          size="sm"
          onClick={() => navigate(`/films/${film.id}`)}
        >
          Voir les séances
        </Button>
      </div>
    </div>
  );
}
