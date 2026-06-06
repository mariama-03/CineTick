import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Smartphone, CreditCard, Loader2 } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
// Le film sélectionné est lu depuis localStorage (données réelles via l'API)

const UNIT_PRICE = 3500; // FCFA

function PaymentPage() {
  const navigate = useNavigate();
  const selectedMovieData = JSON.parse(localStorage.getItem("selectedMovie") || "{}");
  const selectedSeats = JSON.parse(localStorage.getItem("selectedSeats") || "[]");
  const movie = selectedMovieData.movie;

  const [paymentMethod, setPaymentMethod] = useState(null); // 'mobile-money' | 'card'
  const [mobileProvider, setMobileProvider] = useState(null); // 'wave' | 'orange-money'
  const [phoneNumber, setPhoneNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const totalPrice = selectedSeats.length * UNIT_PRICE;

  // Paiement simulé (l'API Wave sera branchée plus tard, côté backend)
  const handlePayment = async () => {
    setError(null);
    setIsProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const shouldFail = Math.random() < 0.3;
    if (shouldFail) {
      setIsProcessing(false);
      setError("Paiement échoué. Vérifiez vos informations et réessayez.");
      return;
    }
    const bookingRef = `CK-2026-${Math.floor(Math.random() * 100000).toString().padStart(5, "0")}`;
    localStorage.setItem("bookingRef", bookingRef);
    setIsProcessing(false);
    navigate("/confirmation");
  };

  if (!movie) {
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

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[#F5A623] hover:text-[#F5A623]/80 mb-6"
        >
          <ArrowLeft className="w-5 h-5" /> Retour
        </button>

        {/* Récapitulatif */}
        <div className="bg-[#111827] rounded-xl p-6 border border-[#374151] mb-6">
          <h3 className="text-lg font-semibold text-[#F5F5F5] mb-4">Récapitulatif de la commande</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">Film :</span>
              <span className="text-[#F5F5F5]">{movie.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">Séance :</span>
              <span className="text-[#F5F5F5]">Samedi 26 Avril, {selectedMovieData.showtime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">Sièges :</span>
              <span className="text-[#F5F5F5]">{selectedSeats.join(", ")}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#374151] text-lg font-bold">
              <span className="text-[#F5F5F5]">Montant total :</span>
              <span className="text-[#F5A623]">{totalPrice.toLocaleString()} FCFA</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-[#E50914]/10 border border-[#E50914] rounded-xl p-4 mb-6">
            <p className="text-[#E50914] font-semibold mb-2">Paiement échoué</p>
            <p className="text-[#E50914] text-sm mb-3">{error}</p>
            <div className="flex gap-3">
              <Button variant="destructive" size="sm" onClick={() => setError(null)}>
                Réessayer
              </Button>
              <button
                onClick={() => {
                  setPaymentMethod(null);
                  setError(null);
                }}
                className="text-sm text-[#F5A623] hover:underline"
              >
                Choisir une autre méthode
              </button>
            </div>
          </div>
        )}

        {!paymentMethod ? (
          <div>
            <h2
              className="text-2xl font-bold text-[#F5F5F5] mb-6"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              Choisissez votre mode de paiement
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <button
                onClick={() => setPaymentMethod("mobile-money")}
                className="bg-[#111827] rounded-xl p-6 border-2 border-[#374151] hover:border-[#F5A623] transition-all"
              >
                <Smartphone className="w-12 h-12 text-[#F5A623] mb-4 mx-auto" />
                <h3 className="text-xl font-semibold text-[#F5F5F5] mb-2">Mobile Money</h3>
                <p className="text-sm text-[#9CA3AF]">Wave, Orange Money</p>
              </button>
              <button
                onClick={() => setPaymentMethod("card")}
                className="bg-[#111827] rounded-xl p-6 border-2 border-[#374151] hover:border-[#F5A623] transition-all"
              >
                <CreditCard className="w-12 h-12 text-[#F5A623] mb-4 mx-auto" />
                <h3 className="text-xl font-semibold text-[#F5F5F5] mb-2">Carte bancaire</h3>
                <p className="text-sm text-[#9CA3AF]">Visa, Mastercard</p>
              </button>
            </div>
          </div>
        ) : paymentMethod === "mobile-money" ? (
          <div className="bg-[#111827] rounded-xl p-6 border border-[#374151]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-[#F5F5F5]" style={{ fontFamily: "Poppins, sans-serif" }}>
                Paiement Mobile Money
              </h2>
              <button onClick={() => setPaymentMethod(null)} className="text-sm text-[#F5A623] hover:underline">
                Changer
              </button>
            </div>

            {!mobileProvider ? (
              <div className="space-y-4">
                <p className="text-[#9CA3AF] mb-4">Sélectionnez votre opérateur :</p>
                <button
                  onClick={() => setMobileProvider("wave")}
                  className="w-full bg-[#1F2937] rounded-lg p-4 border border-[#374151] hover:border-[#F5A623] transition-all flex items-center gap-3"
                >
                  <div className="w-12 h-12 bg-[#00D4AA] rounded-lg flex items-center justify-center font-bold text-white">
                    W
                  </div>
                  <span className="text-[#F5F5F5] font-semibold">Wave</span>
                </button>
                <button
                  onClick={() => setMobileProvider("orange-money")}
                  className="w-full bg-[#1F2937] rounded-lg p-4 border border-[#374151] hover:border-[#F5A623] transition-all flex items-center gap-3"
                >
                  <div className="w-12 h-12 bg-[#FF7900] rounded-lg flex items-center justify-center font-bold text-white">
                    OM
                  </div>
                  <span className="text-[#F5F5F5] font-semibold">Orange Money</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#1F2937] rounded-lg p-4 border border-[#374151] flex items-center gap-3 mb-4">
                  <div
                    className={`w-12 h-12 ${mobileProvider === "wave" ? "bg-[#00D4AA]" : "bg-[#FF7900]"} rounded-lg flex items-center justify-center font-bold text-white`}
                  >
                    {mobileProvider === "wave" ? "W" : "OM"}
                  </div>
                  <div className="flex-1">
                    <span className="text-[#F5F5F5] font-semibold">
                      {mobileProvider === "wave" ? "Wave" : "Orange Money"}
                    </span>
                  </div>
                  <button onClick={() => setMobileProvider(null)} className="text-sm text-[#F5A623] hover:underline">
                    Changer
                  </button>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-[#F5F5F5] mb-2">
                    Numéro de téléphone
                  </label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+221 77 000 00 00"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                  <p className="text-xs text-[#9CA3AF] mt-2">
                    Vous recevrez une demande de confirmation sur ce numéro.
                  </p>
                </div>

                <Button
                  variant="primary"
                  className="w-full mt-6"
                  size="lg"
                  onClick={handlePayment}
                  disabled={isProcessing || !phoneNumber}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Traitement en cours...
                    </>
                  ) : (
                    `Payer ${totalPrice.toLocaleString()} FCFA`
                  )}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#111827] rounded-xl p-6 border border-[#374151]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-[#F5F5F5]" style={{ fontFamily: "Poppins, sans-serif" }}>
                Paiement par carte bancaire
              </h2>
              <button onClick={() => setPaymentMethod(null)} className="text-sm text-[#F5A623] hover:underline">
                Changer
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="cardNumber" className="block text-sm font-medium text-[#F5F5F5] mb-2">
                  Numéro de carte
                </label>
                <Input
                  id="cardNumber"
                  type="text"
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\s/g, "");
                    const formatted = value.match(/.{1,4}/g)?.join(" ") || value;
                    setCardNumber(formatted);
                  }}
                  maxLength={19}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expiry" className="block text-sm font-medium text-[#F5F5F5] mb-2">
                    Date d'expiration
                  </label>
                  <Input
                    id="expiry"
                    type="text"
                    placeholder="MM/AA"
                    value={expiryDate}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\D/g, "");
                      if (value.length >= 2) value = value.slice(0, 2) + "/" + value.slice(2, 4);
                      setExpiryDate(value);
                    }}
                    maxLength={5}
                  />
                </div>
                <div>
                  <label htmlFor="cvv" className="block text-sm font-medium text-[#F5F5F5] mb-2">
                    CVV
                  </label>
                  <Input
                    id="cvv"
                    type="text"
                    placeholder="123"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ""))}
                    maxLength={3}
                  />
                </div>
              </div>

              <Button
                variant="primary"
                className="w-full mt-6"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessing || !cardNumber || !expiryDate || !cvv}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Traitement en cours...
                  </>
                ) : (
                  `Payer ${totalPrice.toLocaleString()} FCFA`
                )}
              </Button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default PaymentPage;
