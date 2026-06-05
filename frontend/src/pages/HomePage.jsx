import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Search, Calendar, ChevronLeft, ChevronRight } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { MovieCard } from "../components/MovieCard";
import { Button } from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { movies, genres } from "../data/movies";

function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [selectedGenre, setSelectedGenre] = useState("Tous");
  const [selectedDate, setSelectedDate] = useState("2026-04-26");
  const [currentPage, setCurrentPage] = useState(1);
  const moviesPerPage = 6;

  const handleSelectShowtime = () => {
    if (!isAuthenticated()) {
      toast("Connectez-vous pour réserver une séance");
      navigate("/login");
      return;
    }
    toast("🎬 Réservation de séance — disponible au Sprint 2");
  };

  const filteredMovies =
    selectedGenre === "Tous" ? movies : movies.filter((m) => m.genre === selectedGenre);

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
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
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
        <p className="text-center text-[#9CA3AF] text-xs mb-6">
          Catalogue de démonstration — les films seront chargés depuis l'API au Sprint 2.
        </p>

        {displayedMovies.length > 0 ? (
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
            <div className="mb-4">
              <Search className="w-16 h-16 text-[#9CA3AF] mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-[#F5F5F5] mb-2">
              Aucune séance disponible pour cette date
            </h3>
            <p className="text-[#9CA3AF]">Essayez une autre date ou un autre genre</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;
