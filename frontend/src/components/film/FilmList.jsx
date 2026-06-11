import Loader from "../common/Loader";
import { FilmCard } from "./FilmCard";
import { Search } from "../icons";

export function FilmList({ films, loading, erreur }) {
  if (loading) return <Loader message="Chargement des films..." />;

  if (erreur) {
    return (
      <div className="text-center py-16">
        <p className="text-[#E50914]">{erreur}</p>
      </div>
    );
  }

  if (films.length === 0) {
    return (
      <div className="text-center py-16">
        <Search className="w-16 h-16 text-[#9CA3AF] mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-[#F5F5F5] mb-2">Aucun film disponible</h3>
        <p className="text-[#9CA3AF]">Reviens plus tard ou change de genre.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {films.map((film) => (
        <FilmCard key={film.id} film={film} />
      ))}
    </div>
  );
}
