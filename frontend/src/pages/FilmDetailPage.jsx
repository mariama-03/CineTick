import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft, Clock, Calendar } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import Loader from "../components/common/Loader";
import { SeanceSelector } from "../components/seance/SeanceSelector";
import { getFilmById } from "../api/films.api";
import { formatDuree } from "../utils/formatDate";

function FilmDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [film, setFilm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seanceSelectionnee, setSeanceSelectionnee] = useState(null);

  useEffect(() => {
    let annuler = false;
    setLoading(true);

    getFilmById(id)
      .then((res) => {
        if (!annuler) setFilm(res.data.data.film);
      })
      .catch(() => {
        toast.error("Film introuvable.");
        navigate("/");
      })
      .finally(() => {
        if (!annuler) setLoading(false);
      });

    return () => { annuler = true; };
  }, [id, navigate]);

  const handleSelectSeance = (seance) => {
    if (!isAuthenticated()) {
      toast("Connectez-vous pour réserver une séance");
      navigate("/login");
      return;
    }
    setSeanceSelectionnee(seance.id);
    navigate(`/reservation/${seance.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1"><Loader message="Chargement du film..." /></main>
        <Footer />
      </div>
    );
  }

  if (!film) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[#F5A623] hover:text-[#F5A623]/80 mb-8"
        >
          <ArrowLeft className="w-5 h-5" /> Retour
        </button>

        {/* Hero film */}
        <div className="flex flex-col md:flex-row gap-8 mb-12">
          <div className="w-full md:w-64 flex-shrink-0">
            <img
              src={film.affiche}
              alt={film.titre}
              onError={(e) => { e.target.onerror = null; e.target.src = "/placeholder-film.svg"; }}
              className="w-full rounded-xl shadow-2xl object-cover aspect-[2/3]"
            />
          </div>

          <div className="flex-1">
            <h1
              className="text-3xl md:text-4xl font-bold text-[#F5F5F5] mb-4"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              {film.titre}
            </h1>

            <div className="flex flex-wrap gap-3 mb-6">
              <span className="px-3 py-1 bg-[#F5A623]/20 text-[#F5A623] rounded-lg font-medium">
                {film.genre}
              </span>
              <div className="flex items-center gap-1 text-[#9CA3AF]">
                <Clock className="w-4 h-4" />
                <span>{formatDuree(film.duree)}</span>
              </div>
              {film.langue && (
                <span className="px-3 py-1 bg-[#1F2937] text-[#9CA3AF] rounded-lg border border-[#374151]">
                  {film.langue}
                </span>
              )}
              {film.datesSortie && (
                <div className="flex items-center gap-1 text-[#9CA3AF]">
                  <Calendar className="w-4 h-4" />
                  <span>{new Date(film.datesSortie).toLocaleDateString("fr-FR")}</span>
                </div>
              )}
            </div>

            {film.description && (
              <div>
                <h2 className="text-lg font-semibold text-[#F5F5F5] mb-2">Synopsis</h2>
                <p className="text-[#9CA3AF] leading-relaxed">{film.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Séances */}
        <div>
          <h2
            className="text-2xl font-bold text-[#F5F5F5] mb-6"
            style={{ fontFamily: "Poppins, sans-serif" }}
          >
            Séances disponibles
          </h2>
          <SeanceSelector
            seances={film.seances || []}
            seanceSelectionnee={seanceSelectionnee}
            onSelect={handleSelectSeance}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default FilmDetailPage;
