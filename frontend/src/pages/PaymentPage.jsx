import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Smartphone, CreditCard, Loader2 } from "../components/icons";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { payer } from "../api/booking.api";

function PaymentPage() {
  const navigate = useNavigate();
  const reservation = JSON.parse(localStorage.getItem("reservation") || "null");

  const [paymentMethod, setPaymentMethod] = useState(null); // 'mobile-money' | 'card'
  const [mobileProvider, setMobileProvider] = useState(null); // 'wave' | 'orange-money'
  const [phoneNumber, setPhoneNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const total = reservation ? Number(reservation.montant) : 0;

  const handlePayment = async () => {
    setError(null);
    setIsProcessing(true);
    const methode =
      paymentMethod === "card" ? "CARTE" : mobileProvider === "orange-money" ? "ORANGE_MONEY" : "WAVE";
    try {
      await payer({ reservationId: reservation.id, methode });
      navigate("/confirmation");
    } catch (err) {
      setError(err.response?.data?.message || "Paiement échoué. Vérifiez vos informations et réessayez.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!reservation) {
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
          <h3 className="text-lg font-semibold text-[#F5F5F5] mb-4">Récapitulatif</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">Réservation :</span>
              <span className="text-[#F5F5F5]">#{reservation.id}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#374151] text-lg font-bold">
              <span className="text-[#F5F5F5]">Montant total :</span>
              <span className="text-[#F5A623]">{total.toLocaleString()} FCFA</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-[#E50914]/10 border border-[#E50914] rounded-xl p-4 mb-6">
            <p className="text-[#E50914] font-semibold mb-2">Paiement échoué</p>
            <p className="text-[#E50914] text-sm mb-3">{error}</p>
            <Button variant="destructive" size="sm" onClick={() => setError(null)}>
              Réessayer
            </Button>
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
                  <div className="w-12 h-12 bg-[#00D4AA] rounded-lg flex items-center justify-center font-bold text-white">W</div>
                  <span className="text-[#F5F5F5] font-semibold">Wave</span>
                </button>
                <button
                  onClick={() => setMobileProvider("orange-money")}
                  className="w-full bg-[#1F2937] rounded-lg p-4 border border-[#374151] hover:border-[#F5A623] transition-all flex items-center gap-3"
                >
                  <div className="w-12 h-12 bg-[#FF7900] rounded-lg flex items-center justify-center font-bold text-white">OM</div>
                  <span className="text-[#F5F5F5] font-semibold">Orange Money</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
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
                    Opérateur : {mobileProvider === "wave" ? "Wave" : "Orange Money"} — une demande de confirmation sera envoyée.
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
                    `Payer ${total.toLocaleString()} FCFA`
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
                    const v = e.target.value.replace(/\s/g, "");
                    setCardNumber(v.match(/.{1,4}/g)?.join(" ") || v);
                  }}
                  maxLength={19}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expiry" className="block text-sm font-medium text-[#F5F5F5] mb-2">
                    Expiration
                  </label>
                  <Input
                    id="expiry"
                    type="text"
                    placeholder="MM/AA"
                    value={expiryDate}
                    onChange={(e) => {
                      let v = e.target.value.replace(/\D/g, "");
                      if (v.length >= 2) v = v.slice(0, 2) + "/" + v.slice(2, 4);
                      setExpiryDate(v);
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
                  `Payer ${total.toLocaleString()} FCFA`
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
