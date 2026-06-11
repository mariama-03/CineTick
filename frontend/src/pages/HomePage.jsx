import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Search, Calendar, ChevronLeft, ChevronRight } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { MovieCard } from "../components/MovieCard";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import { getFilms } from "../api/films.api";

// minutes -> "2h 41min"
function formatDuree(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${String(m).padStart(2, "0")}min` : `${h}h`;
}

// date ISO -> "20h00"
function formatHeure(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}

// Film backend -> objet attendu par MovieCard (on garde l'id de chaque séance)
function normaliser(f) {
  return {
    id: String(f.id),
    title: f.titre,
    genre: f.genre,
    duration: formatDuree(f.duree),
    poster: f.affiche,
    synopsis: f.description,
    seances: (f.seances || []).map((s) => ({ id: s.id, label: formatHeure(s.dateHeure) })),
  };
}

function HomePage() {
  const navigate = useNavigate();
  const [films, setFilms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
import { useAuth } from "../context/AuthContext";
import { movies, genres } from "../data/movies";

function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [selectedGenre, setSelectedGenre] = useState("Tous");
  const [selectedDate, setSelectedDate] = useState("2026-04-26");
  const [currentPage, setCurrentPage] = useState(1);
  const moviesPerPage = 6;

  useEffect(() => {
    getFilms()
      .then((res) => setFilms(res.data.data.films.map(normaliser)))
      .catch(() => setError("Impossible de charger les films. Le backend est-il bien lancé ?"))
      .finally(() => setLoading(false));
  }, []);

  const genres = ["Tous", ...Array.from(new Set(films.map((f) => f.genre)))];

  // On stocke l'id de la séance choisie, puis on va au choix des sièges
  const handleSelectShowtime = (seanceId) => {
    localStorage.setItem("selectedSeance", JSON.stringify({ seanceId }));
    navigate("/select-seat");
  const handleSelectShowtime = () => {
    if (!isAuthenticated()) {
      toast("Connectez-vous pour réserver une séance");
      navigate("/login");
      return;
    }
    toast("🎬 Réservation de séance — disponible au Sprint 2");
  };

  const filteredMovies =
    selectedGenre === "Tous" ? films : films.filter((m) => m.genre === selectedGenre);
  const totalPages = Math.ceil(filteredMovies.length / moviesPerPage);
  const startIndex = (currentPage - 1) * moviesPerPage;
  const displayedMovies = filteredMovies.slice(startIndex, startIndex + moviesPerPage);

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />

      {/* Bannière héro */}
      <div
        className="relative h-80 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(rgba(13, 13, 13, 0.7), rgba(13, 13, 13, 0.9)), url('https://images.unsplash.com/photo-1761502479994-3a5e07ec243e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1920')",
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center px-4">
            <h1
              className="text-4xl md:text-5xl font-bold text-[#F5F5F5] mb-4"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              Réservez votre expérience cinéma
            </h1>
            <p className="text-xl text-[#9CA3AF]">Découvrez les films à l'affiche</p>
          </div>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="bg-[#111827] border-y border-[#374151] sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#F5A623]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 bg-[#1F2937] text-[#F5F5F5] rounded-lg border border-[#374151] focus:outline-none focus:ring-2 focus:ring-[#F5A623]"
              />
            </div>

            <select
              value={selectedGenre}
              onChange={(e) => {
                setSelectedGenre(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 bg-[#1F2937] text-[#F5F5F5] rounded-lg border border-[#374151] focus:outline-none focus:ring-2 focus:ring-[#F5A623]"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <Button variant="primary" size="sm" className="ml-auto">
              <Search className="w-4 h-4 mr-2" />
              Rechercher
            </Button>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {loading ? (
          <Loader message="Chargement des films..." />
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-[#E50914]">{error}</p>
          </div>
        ) : displayedMovies.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {displayedMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} onSelectShowtime={handleSelectShowtime} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>

                <span className="text-[#F5F5F5]">
                  Page {currentPage} sur {totalPages}
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            <Search className="w-16 h-16 text-[#9CA3AF] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[#F5F5F5] mb-2">Aucun film disponible</h3>
            <p className="text-[#9CA3AF]">Reviens plus tard ou change de genre.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;
