import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import { getMesReservations, annulerReservation } from "../api/reservation.api";

function formatDateHeure(iso) {
  const d = new Date(iso);
  return d.toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUT_STYLE = {
  CONFIRMEE: "bg-[#22C55E]/15 text-[#22C55E]",
  EN_ATTENTE: "bg-[#F5A623]/15 text-[#F5A623]",
  ANNULEE: "bg-[#E50914]/15 text-[#E50914]",
  EXPIREE: "bg-[#6B7280]/20 text-[#9CA3AF]",
};

function MesBilletsPage() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [annulationId, setAnnulationId] = useState(null);

  // Chargement avec flag annuler (pattern standard)
  useEffect(() => {
    let annuler = false;
    getMesReservations()
      .then((res) => {
        if (!annuler) setReservations(res.data.data.reservations);
      })
      .catch(() => {
        if (!annuler) setError("Impossible de charger tes réservations.");
      })
      .finally(() => {
        if (!annuler) setLoading(false);
      });
    return () => {
      annuler = true;
    };
  }, []);

  const handleAnnuler = async (id) => {
    setAnnulationId(id);
    try {
      await annulerReservation(id);
      toast.success("Réservation annulée");
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, statut: "ANNULEE" } : r))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Annulation impossible");
    } finally {
      setAnnulationId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10">
        <h1
          className="text-3xl font-bold text-[#F5F5F5] mb-6"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          Mes billets
        </h1>

        {loading ? (
          <Loader message="Chargement de tes billets..." />
        ) : error ? (
          <p className="text-[#E50914] text-center py-10">{error}</p>
        ) : reservations.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-[#9CA3AF] mb-4">Tu n'as pas encore de réservation.</p>
            <Link to="/">
              <Button>Voir les films</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((r) => {
              const film = r.seance?.film || {};
              const billets = r.billets || [];
              const statutClass = STATUT_STYLE[r.statut] || STATUT_STYLE.EXPIREE;
              return (
                <div key={r.id} className="bg-[#111827] border border-[#374151] rounded-xl p-5">
                  <div className="flex gap-4">
                    {film.affiche && (
                      <img
                        src={film.affiche}
                        alt={film.titre}
                        className="w-16 h-24 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg font-semibold text-[#F5F5F5]">{film.titre}</h3>
                        <span className={`text-xs px-2 py-1 rounded font-medium ${statutClass}`}>
                          {r.statut}
                        </span>
                      </div>
                      <p className="text-sm text-[#9CA3AF] mt-1">
                        {r.seance?.salle?.nom}
                        {r.seance?.dateHeure ? ` • ${formatDateHeure(r.seance.dateHeure)}` : ""}
                      </p>
                      <p className="text-sm text-[#9CA3AF] mt-1">
                        Sièges :{" "}
                        <span className="text-[#F5F5F5]">
                          {billets.map((b) => b.siege?.numero).join(", ")}
                        </span>
                      </p>
                      <p className="text-xs text-[#9CA3AF] mt-1">
                        Réf :{" "}
                        <span className="font-mono text-[#F5A623]">
                          CK-{String(r.id).padStart(5, "0")}
                        </span>
                      </p>

                      {r.statut === "EN_ATTENTE" && (
                        <button
                          onClick={() => handleAnnuler(r.id)}
                          disabled={annulationId === r.id}
                          className="mt-3 text-sm text-[#E50914] border border-[#E50914]/40 hover:bg-[#E50914]/10 px-3 py-1 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {annulationId === r.id ? "Annulation..." : "Annuler"}
                        </button>
                      )}
                    </div>
                  </div>

                  {r.statut === "CONFIRMEE" && billets.length > 0 && (
                    <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-[#374151]">
                      {billets.map((b) => (
                        <div key={b.id} className="text-center">
                          <div className={`bg-white p-2 rounded-lg ${b.utilise ? "opacity-40" : ""}`}>
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
                                b.qrCode
                              )}`}
                              alt={`QR siège ${b.siege?.numero}`}
                              className="w-24 h-24"
                            />
                          </div>
                          <p className="text-xs text-[#F5A623] mt-1">{b.siege?.numero}</p>
                          {b.utilise ? (
                            <span className="inline-block mt-1 text-[10px] bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded">
                              Utilisé le {new Date(b.utiliseAt).toLocaleString("fr-FR")}
                            </span>
                          ) : (
                            <span className="inline-block mt-1 text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded">
                              Valide — non utilisé
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default MesBilletsPage;
