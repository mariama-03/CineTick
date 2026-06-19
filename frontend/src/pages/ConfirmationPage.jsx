import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { CheckCircle } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import Loader from "../components/common/Loader";
import QRDisplay from "../components/ticket/QRDisplay";
import { getStatutPaiement } from "../api/paiement.api";

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS  = 90_000; // 90 secondes max

function formatDateHeure(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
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
  const { reservationId } = useParams();

  const [statut, setStatut] = useState(null); // null | "EN_ATTENTE" | "CONFIRMEE" | "ECHEC"
  const [data, setData] = useState(null);     // payload de getStatutPaiement
  const [timeout, setTimedOut] = useState(false);

  const intervalRef = useRef(null);
  const timeoutRef  = useRef(null);

  useEffect(() => {
    if (!reservationId) {
      navigate("/");
      return;
    }

    const poll = async () => {
      try {
        const res = await getStatutPaiement(reservationId);
        const payload = res.data.data;
        setData(payload);
        setStatut(payload.statutReservation);

        if (payload.statutReservation === "CONFIRMEE" || payload.statutReservation === "ANNULEE") {
          clearInterval(intervalRef.current);
          clearTimeout(timeoutRef.current);
        }
      } catch {
        // erreur réseau : on continue à poller
      }
    };

    poll(); // appel immédiat
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);

    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current);
      setTimedOut(true);
    }, POLL_TIMEOUT_MS);

    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
    };
  }, [reservationId, navigate]);

  // ── Timeout ─────────────────────────────────────────────────────────────────
  if (timeout && statut !== "CONFIRMEE") {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[#F5A623] text-5xl mb-4">⏳</p>
          <h2 className="text-2xl font-bold text-[#F5F5F5] mb-2">Paiement en attente</h2>
          <p className="text-[#9CA3AF] mb-6">
            Le paiement n'a pas été confirmé dans les délais. Vérifiez vos emails ou consultez{" "}
            <Link to="/mes-billets" className="text-[#F5A623] hover:underline">Mes billets</Link>.
          </p>
          <Button onClick={() => navigate("/")}>Retour à l'accueil</Button>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Polling en cours ─────────────────────────────────────────────────────────
  if (statut !== "CONFIRMEE") {
    return (
      <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
        <Header />
        <main className="flex-1">
          <Loader message="Confirmation du paiement en cours..." />
          <p className="text-center text-[#9CA3AF] text-sm -mt-4">
            Ne fermez pas cette page.
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Confirmée ────────────────────────────────────────────────────────────────
  const billets = data?.billets || [];
  const ref = `CK-${String(reservationId).padStart(5, "0")}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">

        {/* En-tête succès */}
        <div className="text-center mb-8">
          <CheckCircle className="w-24 h-24 text-[#22C55E] mx-auto mb-4" />
          <h1
            className="text-4xl font-bold text-[#F5F5F5] mb-2"
            style={{ fontFamily: "Poppins, sans-serif" }}
          >
            Réservation confirmée !
          </h1>
          <p className="text-[#9CA3AF]">
            Un email de confirmation a été envoyé à votre adresse.
          </p>
        </div>

        {/* Carte billet */}
        <div className="bg-[#111827] rounded-xl overflow-hidden border border-[#374151] mb-6">
          <div className="h-1 bg-gradient-to-r from-[#F5A623] via-[#E50914] to-[#F5A623]" />
          <div className="p-8 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[#9CA3AF] mb-1">Film</p>
                <p className="text-[#F5F5F5] font-semibold">{data?.film || "—"}</p>
              </div>
              <div>
                <p className="text-[#9CA3AF] mb-1">Salle</p>
                <p className="text-[#F5F5F5]">{data?.salle || "—"}</p>
              </div>
              <div>
                <p className="text-[#9CA3AF] mb-1">Date & heure</p>
                <p className="text-[#F5F5F5]">
                  {data?.date ? formatDateHeure(data.date) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[#9CA3AF] mb-1">Référence</p>
                <p className="font-mono text-[#F5A623] font-bold">{ref}</p>
              </div>
            </div>

            {/* QR codes */}
            {billets.length > 0 && (
              <div className="border-t border-[#374151] pt-6">
                <p className="text-center text-sm text-[#9CA3AF] mb-4">
                  Présentez ces QR codes à l'entrée (un par siège)
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  {billets.map((b) => (
                    <QRDisplay
                      key={b.id}
                      value={b.qrCode}
                      siege={b.siege?.numero || "?"}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t-2 border-dashed border-[#374151]" />
          <div className="p-6 bg-[#1F2937]/30 flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="primary" onClick={() => navigate("/mes-billets")}>
              Voir tous mes billets
            </Button>
            <Button variant="ghost" onClick={() => navigate("/")}>
              Retour à l'accueil
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default ConfirmationPage;
