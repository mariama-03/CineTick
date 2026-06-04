import { Link, useNavigate } from "react-router-dom";
import { Film } from "./icons";
import { useAuth } from "../context/AuthContext";

// En-tête / Navbar (repris des maquettes Figma), branché sur AuthContext.
export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const Logo = (
    <Link to="/" className="flex items-center gap-2">
      <Film className="w-8 h-8 text-[#F5A623]" />
      <span
        className="text-2xl font-bold text-[#F5A623]"
        style={{ fontFamily: "Poppins, sans-serif" }}
      >
        CinéTick
      </span>
    </Link>
  );

  // ── Visiteur non connecté ──────────────────────────────
  if (!isAuthenticated()) {
    return (
      <header className="bg-[#111827] border-b border-[#374151]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {Logo}
            <nav className="flex items-center gap-6">
              <Link to="/" className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors">
                Accueil
              </Link>
              <Link to="/login" className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors">
                Connexion
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 bg-[#F5A623] text-[#0D0D0D] rounded-lg hover:bg-[#F5A623]/90 transition-colors font-medium"
              >
                Inscription
              </Link>
            </nav>
          </div>
        </div>
      </header>
    );
  }

  // ── Utilisateur connecté ───────────────────────────────
  const initials = `${user?.prenom?.[0] ?? ""}${user?.nom?.[0] ?? ""}`.toUpperCase();

  return (
    <header className="bg-[#111827] border-b border-[#374151]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {Logo}
          <nav className="flex items-center gap-6">
            <Link to="/" className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors">
              Accueil
            </Link>
            {user?.role === "CLIENT" && (
              <>
                <Link to="/mes-billets" className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors">
                  Mes billets
                </Link>
                <Link to="/mon-compte" className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors">
                  Mon compte
                </Link>
              </>
            )}
            {/* Nom de l'utilisateur connecté (exigé par la checklist Sprint 1) */}
            <span className="text-sm text-[#9CA3AF] hidden sm:block">
              Bonjour, <span className="text-[#F5F5F5] font-medium">{user?.prenom}</span>
            </span>
            <button
              onClick={handleLogout}
              className="text-[#F5F5F5] hover:text-[#F5A623] transition-colors"
            >
              Déconnexion
            </button>
            <div className="w-10 h-10 rounded-full bg-[#F5A623] text-[#0D0D0D] flex items-center justify-center font-semibold">
              {initials || "?"}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
