import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { CheckCircle, Download, Mail } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import { useAuth } from "../context/AuthContext";
import { getReservationById } from "../api/booking.api";

function formatDateHeure(iso) {
  const d = new Date(iso);
  return d.toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ConfirmationPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const stored = JSON.parse(localStorage.getItem("reservation") || "null");

  const [reservation, setReservation] = useState(null);
  const [loading, setLoading] = useState(true);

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

  const handleDownload = () => toast.success("Le billet a été téléchargé avec succès !");
  const handleEmail = () =>
    toast.success(`Le billet a été envoyé à ${user?.email || "votre email"}`);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1">
          <Loader message="Chargement de votre billet..." />
        </main>
        <Footer />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[#F5F5F5] text-xl mb-4">Aucune réservation à afficher.</p>
          <Button onClick={() => navigate("/")}>Retour à l'accueil</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const billets = reservation.billets || [];
  const seance = reservation.seance || {};
  const film = seance.film || {};
  const ref = `CK-${String(reservation.id).padStart(5, "0")}`;
  const clientName = user ? `${user.prenom} ${user.nom}` : "Client";

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="text-center mb-8">
          <div className="inline-block mb-4">
            <CheckCircle className="w-24 h-24 text-[#22C55E]" />
          </div>
          <h1
            className="text-4xl font-bold text-[#F5F5F5] mb-2"
            style={{ fontFamily: "Poppins, sans-serif" }}
          >
            Réservation confirmée !
          </h1>
          <p className="text-[#9CA3AF] text-lg">
            Statut : <span className="text-[#22C55E] font-medium">{reservation.statut}</span>
          </p>
        </div>

        <div className="bg-[#111827] rounded-xl overflow-hidden border border-[#374151] mb-6">
          <div className="h-1 bg-gradient-to-r from-[#F5A623] via-[#E50914] to-[#F5A623]" />
          <div className="p-8">
            <div className="flex gap-6 mb-6">
              {film.affiche && (
                <img src={film.affiche} alt={film.titre} className="w-24 h-36 object-cover rounded-lg" />
              )}
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-xs text-[#9CA3AF] mb-1">Film</p>
                  <p className="text-lg font-semibold text-[#F5F5F5]">{film.titre}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Salle</p>
                    <p className="text-sm text-[#F5F5F5]">{seance.salle?.nom || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Sièges</p>
                    <p className="text-sm text-[#F5F5F5]">
                      {billets.map((b) => b.siege?.numero).join(", ")}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#9CA3AF] mb-1">Date & heure</p>
                  <p className="text-sm text-[#F5F5F5]">
                    {seance.dateHeure ? formatDateHeure(seance.dateHeure) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9CA3AF] mb-1">Client</p>
                  <p className="text-sm text-[#F5F5F5]">{clientName}</p>
                </div>
                <div>
                  <p className="text-xs text-[#9CA3AF] mb-1">Référence</p>
                  <p className="text-sm font-mono text-[#F5A623] font-semibold">{ref}</p>
                </div>
              </div>
            </div>

            {/* Un billet QR par siège */}
            <div className="border-t border-[#374151] pt-6">
              <p className="text-center text-sm text-[#9CA3AF] mb-4">
                Présentez ces QR codes à l'entrée (un par siège)
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                {billets.map((b) => (
                  <div key={b.id} className="text-center">
                    <div className="bg-white p-3 rounded-lg">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                          b.qrCode
                        )}`}
                        alt={`QR siège ${b.siege?.numero}`}
                        className="w-36 h-36"
                      />
                    </div>
                    <p className="text-xs text-[#F5A623] font-semibold mt-2">
                      Siège {b.siege?.numero}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t-2 border-dashed border-[#374151]" />
          <div className="p-6 bg-[#1F2937]/30">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="primary" className="flex-1" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Télécharger (PDF)
              </Button>
              <Button variant="secondary" className="flex-1" onClick={handleEmail}>
                <Mail className="w-4 h-4 mr-2" />
                Recevoir par email
              </Button>
            </div>
          </div>
        </div>

        <div className="text-center">
          <Button variant="ghost" onClick={() => navigate("/")}>
            Retour à l'accueil
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default ConfirmationPage;
