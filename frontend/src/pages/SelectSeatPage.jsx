import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import { getSeanceById, createReservation } from "../api/reservation.api";
import { getDisponibilite } from "../api/seance.api";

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
  const { seanceId } = useParams();

  const [seance, setSeance] = useState(null);
  const [sieges, setSieges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState([]); // ids des sièges choisis
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!seanceId) {
      setLoading(false);
      return;
    }
    // getSeanceById → métadonnées (film, salle, prix, dateHeure)
    // getDisponibilite → plan de sièges avec statuts libre/occupé
    Promise.all([getSeanceById(seanceId), getDisponibilite(seanceId)])
      .then(([seanceRes, dispoRes]) => {
        setSeance(seanceRes.data.data.seance);
        setSieges(
          (dispoRes.data.data.sieges || []).map((s) => ({
            ...s,
            occupe: s.statut === "occupé",
          }))
        );
      })
      .catch(() => setError("Impossible de charger la séance."))
      .finally(() => setLoading(false));
  }, [seanceId]);

  const toggle = (siege) => {
    if (siege.occupe) {
      toast.error("Ce siège est déjà pris.");
      return;
    }
    setSelected((prev) =>
      prev.includes(siege.id) ? prev.filter((id) => id !== siege.id) : [...prev, siege.id]
    );
  };

  const prix = seance ? Number(seance.prix) : 0;
  const total = selected.length * prix;
  const selectedNumeros = sieges
    .filter((s) => selected.includes(s.id))
    .map((s) => s.numero);

  const handleConfirm = async () => {
    if (selected.length === 0) {
      toast.error("Sélectionnez au moins un siège.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createReservation({ seanceId: Number(seanceId), siegeIds: selected });
      const { reservation, montant } = res.data.data;
      localStorage.setItem("reservation", JSON.stringify({ id: reservation.id, montant }));
      navigate("/paiement");
    } catch (err) {
      toast.error(err.response?.data?.message || "Impossible de créer la réservation.");
    } finally {
      setSubmitting(false);
    }
  };

  const getColor = (s) =>
    s.occupe
      ? "bg-[#E50914] cursor-not-allowed"
      : selected.includes(s.id)
      ? "bg-[#F5A623] cursor-pointer"
      : "bg-[#22C55E] hover:bg-[#22C55E]/80 cursor-pointer";

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1">
          <Loader message="Chargement de la séance..." />
        </main>
        <Footer />
      </div>
    );
  }

  if (!seanceId || !seance || sieges.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[#F5F5F5] text-xl mb-4">{error || "Aucune séance sélectionnée."}</p>
          <Button onClick={() => navigate("/")}>Voir les films</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const rows = [...new Set(sieges.map((s) => s.rangee))];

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
            {seance.film?.titre}
          </h2>
          <p className="text-[#9CA3AF]">
            {seance.salle?.nom} • {formatDateHeure(seance.dateHeure)}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-[#111827] rounded-xl p-8 border border-[#374151]">
              <div className="mb-8">
                <div className="h-3 bg-gradient-to-b from-[#F5A623] to-[#F5A623]/50 rounded-full mb-2" />
                <p className="text-center text-[#9CA3AF] text-sm">ÉCRAN</p>
              </div>

              <div className="space-y-3 mb-8">
                {rows.map((row) => (
                  <div key={row} className="flex items-center gap-2">
                    <span className="w-6 text-[#9CA3AF] font-semibold text-sm">{row}</span>
                    <div className="flex gap-2 flex-1 justify-center flex-wrap">
                      {sieges
                        .filter((s) => s.rangee === row)
                        .map((s) => (
                          <button
                            key={s.id}
                            onClick={() => toggle(s)}
                            title={s.numero}
                            disabled={s.occupe}
                            className={`w-8 h-8 rounded-lg transition-all ${getColor(s)}`}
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
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-[#111827] rounded-xl p-6 border border-[#374151] sticky top-24">
              <h3
                className="text-xl font-semibold text-[#F5F5F5] mb-4"
                style={{ fontFamily: "Poppins, sans-serif" }}
              >
                Récapitulatif
              </h3>

              {selected.length > 0 ? (
                <div className="space-y-3 mb-6">
                  <div>
                    <p className="text-sm text-[#9CA3AF] mb-2">Sièges sélectionnés :</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedNumeros.map((n) => (
                        <span
                          key={n}
                          className="px-3 py-1 bg-[#F5A623]/20 text-[#F5A623] rounded-lg text-sm font-semibold"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-[#374151] pt-3">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-[#9CA3AF]">Prix unitaire :</span>
                      <span className="text-[#F5F5F5]">{prix.toLocaleString()} FCFA</span>
                    </div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-[#9CA3AF]">Places :</span>
                      <span className="text-[#F5F5F5]">{selected.length}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t border-[#374151] pt-3">
                      <span className="text-[#F5F5F5]">Total :</span>
                      <span className="text-[#F5A623]">{total.toLocaleString()} FCFA</span>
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
                disabled={selected.length === 0 || submitting}
              >
                {submitting ? "Création..." : "Confirmer et payer"}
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
