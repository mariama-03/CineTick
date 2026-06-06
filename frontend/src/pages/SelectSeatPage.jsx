import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
// Le film sélectionné est lu depuis localStorage (données réelles via l'API)

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const UNIT_PRICE = 3500; // FCFA

// Génère un plan de salle (statuts aléatoires) — mock en attendant l'API séances/sièges
function genSeats() {
  const arr = [];
  ROWS.forEach((row) => {
    for (let i = 1; i <= 10; i++) {
      const r = Math.random();
      let status = "disponible";
      if (r < 0.3) status = "occupé";
      if (r > 0.95) status = "hors-service";
      arr.push({ id: `${row}${i}`, row, number: i, status });
    }
  });
  return arr;
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-6 h-6 rounded-lg" style={{ backgroundColor: color }} />
      <span className="text-[#9CA3AF]">{label}</span>
    </div>
  );
}

function SelectSeatPage() {
  const navigate = useNavigate();
  const selectedMovieData = JSON.parse(localStorage.getItem("selectedMovie") || "{}");
  const movie = selectedMovieData.movie;
  const [seats, setSeats] = useState(genSeats);

  const handleSeatClick = (seatId) => {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat) return;
    if (seat.status === "occupé") {
      toast.error("Ce siège vient d'être pris. Choisissez-en un autre.");
      return;
    }
    if (seat.status === "hors-service") return;
    setSeats(
      seats.map((s) =>
        s.id === seatId
          ? { ...s, status: s.status === "sélectionné" ? "disponible" : "sélectionné" }
          : s
      )
    );
  };

  const selectedSeats = seats.filter((s) => s.status === "sélectionné");
  const totalPrice = selectedSeats.length * UNIT_PRICE;

  const handleConfirm = () => {
    if (selectedSeats.length === 0) {
      toast.error("Veuillez sélectionner au moins un siège.");
      return;
    }
    localStorage.setItem("selectedSeats", JSON.stringify(selectedSeats.map((s) => s.id)));
    navigate("/payment");
  };

  const getSeatColor = (status) => {
    switch (status) {
      case "disponible":
        return "bg-[#22C55E] hover:bg-[#22C55E]/80 cursor-pointer";
      case "occupé":
        return "bg-[#E50914] cursor-not-allowed";
      case "sélectionné":
        return "bg-[#F5A623] cursor-pointer";
      case "hors-service":
        return "bg-[#6B7280] cursor-not-allowed";
      default:
        return "bg-[#22C55E]";
    }
  };

  if (!movie) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[#F5F5F5] text-xl mb-4">Aucune séance sélectionnée.</p>
          <Button onClick={() => navigate("/")}>Voir les films</Button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[#F5A623] hover:text-[#F5A623]/80 mb-6"
        >
          <ArrowLeft className="w-5 h-5" /> Retour
        </button>

        <div className="bg-[#111827] rounded-xl p-6 border border-[#374151] mb-6">
          <h2
            className="text-2xl font-bold text-[#F5F5F5] mb-2"
            style={{ fontFamily: "Poppins, sans-serif" }}
          >
            {movie.title}
          </h2>
          <p className="text-[#9CA3AF]">
            Salle 1 • Samedi 26 Avril, {selectedMovieData.showtime}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Plan de salle */}
          <div className="lg:col-span-2">
            <div className="bg-[#111827] rounded-xl p-8 border border-[#374151]">
              <div className="mb-8">
                <div className="h-3 bg-gradient-to-b from-[#F5A623] to-[#F5A623]/50 rounded-full mb-2" />
                <p className="text-center text-[#9CA3AF] text-sm">ÉCRAN</p>
              </div>

              <div className="space-y-3 mb-8">
                {ROWS.map((row) => (
                  <div key={row} className="flex items-center gap-2">
                    <span className="w-6 text-[#9CA3AF] font-semibold text-sm">{row}</span>
                    <div className="flex gap-2 flex-1 justify-center">
                      {seats
                        .filter((s) => s.row === row)
                        .map((seat) => (
                          <button
                            key={seat.id}
                            onClick={() => handleSeatClick(seat.id)}
                            title={seat.id}
                            disabled={seat.status === "occupé" || seat.status === "hors-service"}
                            className={`w-8 h-8 rounded-lg transition-all ${getSeatColor(seat.status)}`}
                          />
                        ))}
                    </div>
                    <span className="w-6 text-[#9CA3AF] font-semibold text-sm">{row}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
                <Legend color="#22C55E" label="Disponible" />
                <Legend color="#E50914" label="Occupé" />
                <Legend color="#F5A623" label="Sélectionné" />
                <Legend color="#6B7280" label="Hors service" />
              </div>
            </div>
          </div>

          {/* Récapitulatif */}
          <div className="lg:col-span-1">
            <div className="bg-[#111827] rounded-xl p-6 border border-[#374151] sticky top-24">
              <h3
                className="text-xl font-semibold text-[#F5F5F5] mb-4"
                style={{ fontFamily: "Poppins, sans-serif" }}
              >
                Récapitulatif
              </h3>

              {selectedSeats.length > 0 ? (
                <div className="space-y-3 mb-6">
                  <div>
                    <p className="text-sm text-[#9CA3AF] mb-2">Sièges sélectionnés :</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedSeats.map((seat) => (
                        <span
                          key={seat.id}
                          className="px-3 py-1 bg-[#F5A623]/20 text-[#F5A623] rounded-lg text-sm font-semibold"
                        >
                          {seat.id}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#374151] pt-3">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-[#9CA3AF]">Prix unitaire :</span>
                      <span className="text-[#F5F5F5]">{UNIT_PRICE.toLocaleString()} FCFA</span>
                    </div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-[#9CA3AF]">Nombre de places :</span>
                      <span className="text-[#F5F5F5]">{selectedSeats.length}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t border-[#374151] pt-3">
                      <span className="text-[#F5F5F5]">Total :</span>
                      <span className="text-[#F5A623]">{totalPrice.toLocaleString()} FCFA</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[#9CA3AF] text-sm mb-6">Aucun siège sélectionné</p>
              )}

              <Button
                variant="primary"
                className="w-full"
                size="lg"
                onClick={handleConfirm}
                disabled={selectedSeats.length === 0}
              >
                Confirmer et payer
              </Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default SelectSeatPage;
