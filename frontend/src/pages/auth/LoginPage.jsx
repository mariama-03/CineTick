import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Film, Eye, EyeOff } from "../../components/icons";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { useAuth } from "../../context/AuthContext";
import { login as loginApi } from "../../api/auth.api";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !motDePasse) {
      setError("Veuillez renseigner votre email et votre mot de passe.");
      return;
    }

    setLoading(true);
    try {
      const response = await loginApi({ email, motDePasse });
      const { token, user } = response.data.data;
      login(token, user); // stocke token + user (contexte + localStorage)
      toast.success(`Bienvenue, ${user.prenom} !`);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Email ou mot de passe incorrect. Veuillez réessayer."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D0D0D] px-4">
      <div className="w-full max-w-md bg-[#111827] rounded-xl p-8 border border-[#374151]">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Film className="w-10 h-10 text-[#F5A623]" />
            <span
              className="text-3xl font-bold text-[#F5A623]"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              CinéTick
            </span>
          </div>
          <p className="text-[#9CA3AF] text-center">Connectez-vous à votre compte</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[#E50914]/10 border border-[#E50914] rounded-lg text-[#E50914] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="votre@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!error}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                error={!!error}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F5F5F5]"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Connexion en cours..." : "Se connecter"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-[#9CA3AF]">
            Pas encore de compte ?{" "}
            <Link to="/register" className="text-[#F5A623] hover:underline">
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
