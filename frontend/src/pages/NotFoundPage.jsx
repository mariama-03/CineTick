import { Link } from "react-router-dom";
import { Film } from "../components/icons";

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0D0D0D] px-4 text-center">
      <Film className="w-16 h-16 text-[#F5A623] mb-4" />
      <h1
        className="text-6xl font-bold text-[#F5A623] mb-2"
        style={{ fontFamily: "Poppins, sans-serif" }}
      >
        404
      </h1>
      <p className="text-[#F5F5F5] text-xl mb-1">Page introuvable</p>
      <p className="text-[#9CA3AF] mb-6">Cette page n'existe pas (ou pas encore).</p>
      <Link
        to="/"
        className="px-6 py-3 bg-[#F5A623] text-[#0D0D0D] rounded-lg font-semibold hover:bg-[#F5A623]/90 transition-colors"
      >
        Retour à l'accueil
      </Link>
    </div>
  );
}

export default NotFoundPage;
