import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2 } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import { getReservationById } from "../api/reservation.api";
import { initierPaiement } from "../api/paiement.api";

function PaiementPage() {
  const navigate = useNavigate();
  const stored = JSON.parse(localStorage.getItem("reservation") || "null");

  const [reservation, setReservation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!stored?.id) {
      setLoading(false);
      return;
    }
    getReservationById(stored.id)
      .then((res) => setReservation(res.data.data.reservation))
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePayer = async () => {
    setPaying(true);
    try {
      const res = await initierPaiement(stored.id);
      const { urlPaiement } = res.data.data;
      // Redirection vers la page de paiement hébergée par PayDunya
      window.location.href = urlPaiement;
    } catch (err) {
      toast.error(err.response?.data?.message || "Impossible d'initier le paiement. Réessayez.");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1"><Loader message="Chargement de votre réservation..." /></main>
        <Footer />
      </div>
    );
  }

  if (!stored?.id) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[#F5F5F5] text-xl mb-4">Aucune réservation en cours.</p>
          <Button onClick={() => navigate("/")}>Voir les films</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const seance = reservation?.seance || {};
  const film = seance.film || {};
  const billets = reservation?.billets || [];
  const montant = stored.montant || (billets.length * Number(seance.prix || 0));
  const sieges = billets.map((b) => b.siege?.numero).filter(Boolean).join(", ");

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[#F5A623] hover:text-[#F5A623]/80 mb-6"
        >
          <ArrowLeft className="w-5 h-5" /> Retour
        </button>

        <h1
          className="text-3xl font-bold text-[#F5F5F5] mb-6"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          Paiement
        </h1>

        {/* Récapitulatif */}
        <div className="bg-[#111827] rounded-xl border border-[#374151] overflow-hidden mb-6">
          <div className="h-1 bg-gradient-to-r from-[#F5A623] via-[#E50914] to-[#F5A623]" />
          <div className="p-6 space-y-3">
            <h3 className="text-lg font-semibold text-[#F5F5F5] mb-4">Récapitulatif</h3>
            {film.titre && (
              <div className="flex justify-between text-sm">
                <span className="text-[#9CA3AF]">Film :</span>
                <span className="text-[#F5F5F5] font-medium">{film.titre}</span>
              </div>
            )}
            {seance.salle?.nom && (
              <div className="flex justify-between text-sm">
                <span className="text-[#9CA3AF]">Salle :</span>
                <span className="text-[#F5F5F5]">{seance.salle.nom}</span>
              </div>
            )}
            {sieges && (
              <div className="flex justify-between text-sm">
                <span className="text-[#9CA3AF]">Sièges :</span>
                <span className="text-[#F5F5F5]">{sieges}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-[#9CA3AF]">Réservation :</span>
              <span className="text-[#F5F5F5]">#{stored.id}</span>
            </div>
            <div className="border-t border-[#374151] pt-3 flex justify-between text-lg font-bold">
              <span className="text-[#F5F5F5]">Total :</span>
              <span className="text-[#F5A623]">{Number(montant).toLocaleString()} FCFA</span>
            </div>
          </div>
        </div>

        {/* Bouton PayDunya */}
        <div className="bg-[#111827] rounded-xl border border-[#374151] p-6 text-center">
          <p className="text-[#9CA3AF] text-sm mb-6">
            Vous allez être redirigé vers la page de paiement sécurisée PayDunya.
            Choisissez votre moyen de paiement (Wave, Orange Money, carte...) directement sur cette page.
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={handlePayer}
            disabled={paying}
          >
            {paying ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin inline" />
                Connexion à PayDunya...
              </>
            ) : (
              `Payer ${Number(montant).toLocaleString()} FCFA avec PayDunya`
            )}
          </Button>
          <p className="text-xs text-[#6B7280] mt-4">
            Paiement sécurisé — vous reviendrez automatiquement sur CinéTick après paiement.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default PaiementPage;
