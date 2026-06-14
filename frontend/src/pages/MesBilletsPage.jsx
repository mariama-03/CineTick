import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

function MesBilletsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-16 text-center flex flex-col justify-center">
        <h1
          className="text-3xl font-bold text-[#F5F5F5] mb-3"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          Mes billets
        </h1>
        <p className="text-[#9CA3AF]">
          Tes billets et QR codes s'afficheront ici après chaque réservation confirmée.
        </p>
      </main>
      <Footer />
    </div>
  );
}

export default MesBilletsPage;
