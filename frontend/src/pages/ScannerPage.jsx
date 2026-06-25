import { useState } from "react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import QRScanner from "../components/scanner/QRScanner";
import { validerQR } from "../api/qr.api";

function formatHeure(d) {
  return new Date(d).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// ScannerPage — poste de contrôle d'accès (réservé AGENT + ADMIN).
// Flux : caméra (QRScanner) → détection → POST /qr/valider →
//        panneau résultat vert/rouge + historique des 5 derniers scans.
// Une saisie manuelle d'UUID sert de fallback caméra et d'outil de test.
function ScannerPage() {
  const [resultat, setResultat] = useState(null);     // { valide, message, billet }
  const [historique, setHistorique] = useState([]);
  const [scanning, setScanning] = useState(true);
  const [saisieManuelle, setSaisieManuelle] = useState("");

  const handleScan = async (qrCode) => {
    setScanning(false); // pause pendant le traitement de la requête
    try {
      const res = await validerQR(qrCode);
      const data = { valide: true, ...res.data.data, timestamp: new Date() };
      setResultat(data);
      setHistorique((prev) => [data, ...prev].slice(0, 5));
    } catch (err) {
      const message = err.response?.data?.message || "Erreur de validation";
      const data = { valide: false, message, timestamp: new Date() };
      setResultat(data);
      setHistorique((prev) => [data, ...prev].slice(0, 5));
    } finally {
      setTimeout(() => setScanning(true), 1500); // reprendre le scan après affichage
    }
  };

  // Champ de saisie manuelle — fallback caméra et outil de test
  const handleSaisieManuelle = (e) => {
    e.preventDefault();
    if (saisieManuelle.trim()) {
      handleScan(saisieManuelle.trim());
      setSaisieManuelle("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <h1
          className="text-3xl font-bold text-[#F5F5F5] mb-1"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          Contrôle d'accès
        </h1>
        <p className="text-[#9CA3AF] mb-6">
          Scannez le QR code d'un billet pour valider l'entrée.
        </p>

        {/* Caméra */}
        <div className="bg-[#111827] border border-[#374151] rounded-xl p-4">
          <div className="relative overflow-hidden rounded-lg">
            <QRScanner onScan={handleScan} actif={scanning} />
            {/* Viseur décoratif */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-[#F5A623]/70 rounded-lg" />
            </div>
          </div>
          <p className="text-center text-xs text-[#9CA3AF] mt-3">
            {scanning ? "Visez le QR code du billet…" : "Traitement en cours…"}
          </p>
        </div>

        {/* Panneau résultat */}
        {resultat && (
          <div
            className={`rounded-lg p-4 mt-4 ${
              resultat.valide
                ? "bg-green-500/15 border border-green-500/40"
                : "bg-red-500/15 border border-red-500/40"
            }`}
          >
            <p
              className={`text-lg font-bold ${
                resultat.valide ? "text-green-400" : "text-red-400"
              }`}
            >
              {resultat.valide ? "✅ Accès autorisé" : "❌ Accès refusé"}
            </p>
            {resultat.valide ? (
              <div className="text-sm text-slate-300 mt-2">
                <p>
                  {resultat.billet.film} — Siège {resultat.billet.numero}
                </p>
                <p>{resultat.billet.client}</p>
              </div>
            ) : (
              <p className="text-sm text-slate-300 mt-2">{resultat.message}</p>
            )}
          </div>
        )}

        {/* Saisie manuelle (fallback + test) */}
        <form onSubmit={handleSaisieManuelle} className="mt-6">
          <label className="block text-sm text-[#9CA3AF] mb-2">
            Saisie manuelle (UUID du billet)
          </label>
          <div className="flex gap-2">
            <input
              value={saisieManuelle}
              onChange={(e) => setSaisieManuelle(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="flex-1 px-4 py-2 bg-[#1F2937] text-[#F5F5F5] rounded-lg border border-[#374151] focus:outline-none focus:ring-2 focus:ring-[#F5A623] font-mono text-sm"
            />
            <Button type="submit" variant="primary">
              Valider
            </Button>
          </div>
        </form>

        {/* Historique des 5 derniers scans */}
        {historique.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-[#F5F5F5] mb-3">
              Derniers scans
            </h2>
            <div className="space-y-2">
              {historique.map((h, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm border ${
                    h.valide
                      ? "bg-green-500/10 border-green-500/30"
                      : "bg-red-500/10 border-red-500/30"
                  }`}
                >
                  <span className={h.valide ? "text-green-400" : "text-red-400"}>
                    {h.valide
                      ? `✅ ${h.billet.film} — Siège ${h.billet.numero}`
                      : `❌ ${h.message}`}
                  </span>
                  <span className="text-[#9CA3AF] text-xs whitespace-nowrap ml-3">
                    {formatHeure(h.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default ScannerPage;
