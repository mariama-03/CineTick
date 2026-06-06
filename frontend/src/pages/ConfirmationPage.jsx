import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { CheckCircle, Download, Mail } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import { useAuth } from "../context/AuthContext";
// Le film sélectionné est lu depuis localStorage (données réelles via l'API)

function ConfirmationPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const selectedMovieData = JSON.parse(localStorage.getItem("selectedMovie") || "{}");
  const selectedSeats = JSON.parse(localStorage.getItem("selectedSeats") || "[]");
  const bookingRef = localStorage.getItem("bookingRef") || "";
  const movie = selectedMovieData.movie;

  const clientName = user ? `${user.prenom} ${user.nom}` : "Client";

  const handleDownload = () => toast.success("Le billet a été téléchargé avec succès !");
  const handleEmail = () => toast.success(`Le billet a été envoyé à ${user?.email || "votre email"}`);

  if (!movie || !bookingRef) {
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

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
    bookingRef
  )}`;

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
          <p className="text-[#9CA3AF] text-lg">Votre billet est prêt</p>
        </div>

        <div className="bg-[#111827] rounded-xl overflow-hidden border border-[#374151] mb-6">
          <div className="relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#F5A623] via-[#E50914] to-[#F5A623]" />

            <div className="p-8">
              <div className="flex gap-6 mb-6">
                <img src={movie.poster} alt={movie.title} className="w-24 h-36 object-cover rounded-lg" />

                <div className="flex-1 space-y-3">
                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Film</p>
                    <p className="text-lg font-semibold text-[#F5F5F5]">{movie.title}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#9CA3AF] mb-1">Salle</p>
                      <p className="text-sm text-[#F5F5F5]">Salle 1</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#9CA3AF] mb-1">Siège(s)</p>
                      <p className="text-sm text-[#F5F5F5]">{selectedSeats.join(", ")}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Date & heure</p>
                    <p className="text-sm text-[#F5F5F5]">
                      Samedi 26 Avril 2026 | {selectedMovieData.showtime}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Client</p>
                    <p className="text-sm text-[#F5F5F5]">{clientName}</p>
                  </div>

                  <div>
                    <p className="text-xs text-[#9CA3AF] mb-1">Référence</p>
                    <p className="text-sm font-mono text-[#F5A623] font-semibold">{bookingRef}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#374151] pt-6">
                <div className="flex justify-center mb-4">
                  <div className="bg-white p-4 rounded-lg">
                    <img src={qrCodeUrl} alt="QR Code du billet" className="w-48 h-48" />
                  </div>
                </div>
                <p className="text-center text-sm text-[#9CA3AF]">
                  Présentez ce QR code à l'entrée de la salle
                </p>
              </div>
            </div>

            <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#0D0D0D] rounded-full" />
            <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#0D0D0D] rounded-full" />
            <div className="border-t-2 border-dashed border-[#374151]" />

            <div className="p-6 bg-[#1F2937]/30">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="primary" className="flex-1" onClick={handleDownload}>
                  <Download className="w-4 h-4 mr-2" />
                  Télécharger le billet (PDF)
                </Button>
                <Button variant="secondary" className="flex-1" onClick={handleEmail}>
                  <Mail className="w-4 h-4 mr-2" />
                  Recevoir par email
                </Button>
              </div>
              <p className="text-xs text-center text-[#9CA3AF] mt-4">
                Ce billet vous sera aussi envoyé par SMS au {user?.telephone || "+221 77 XXX XX XX"}
              </p>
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
