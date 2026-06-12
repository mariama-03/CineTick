import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Film, Eye, EyeOff } from "../../components/icons";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { PasswordChecklist } from "../../components/common/PasswordChecklist";
import { useAuth } from "../../context/AuthContext";
import { register as registerApi } from "../../api/auth.api";

function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState("");
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    motDePasse: "",
    confirmation: "",
  });
  const [erreurs, setErreurs] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (erreurs[field]) setErreurs((prev) => ({ ...prev, [field]: "" }));
    setErreurGlobale("");
  };

  // Lettres (accents inclus), espaces, tirets, apostrophes — même regex que le backend
  const REGEX_NOM = /^[\p{L}\s'’-]+$/u;

  // Validation côté client, alignée sur le backend (mdp 8-72, 1 maj, 1 chiffre)
  const valider = () => {
    const e = {};
    if (!formData.nom.trim()) e.nom = "Obligatoire";
    else if (formData.nom.trim().length < 2) e.nom = "Minimum 2 caractères";
    else if (!REGEX_NOM.test(formData.nom.trim())) e.nom = "Lettres uniquement";
    if (!formData.prenom.trim()) e.prenom = "Obligatoire";
    else if (formData.prenom.trim().length < 2) e.prenom = "Minimum 2 caractères";
    else if (!REGEX_NOM.test(formData.prenom.trim())) e.prenom = "Lettres uniquement";
    if (!formData.email.trim()) e.email = "Obligatoire";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) e.email = "Email invalide";

    if (!formData.motDePasse) e.motDePasse = "Obligatoire";
    else if (formData.motDePasse.length < 8) e.motDePasse = "Minimum 8 caractères";
    else if (formData.motDePasse.length > 72) e.motDePasse = "Maximum 72 caractères";
    else if (!/[A-Z]/.test(formData.motDePasse)) e.motDePasse = "Au moins 1 majuscule";
    else if (!/[0-9]/.test(formData.motDePasse)) e.motDePasse = "Au moins 1 chiffre";

    if (formData.motDePasse !== formData.confirmation)
      e.confirmation = "Les mots de passe ne correspondent pas";

    if (formData.telephone.trim()) {
      const tel = formData.telephone.replace(/\s/g, "");
      if (!tel.startsWith("+"))
        e.telephone = "Le numéro doit commencer par + suivi de l'indicatif pays (ex : +221)";
      else if (/^\+0/.test(tel))
        e.telephone = "L'indicatif pays ne peut pas commencer par 0";
      else if (!/^\+[1-9][0-9]{7,14}$/.test(tel))
        e.telephone = "Numéro trop court ou trop long. Ex : +221 77 123 45 67";
    }

    setErreurs(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreurGlobale("");
    if (!valider()) return;

    setLoading(true);
    try {
      const payload = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        motDePasse: formData.motDePasse,
      };
      if (formData.telephone.trim()) {
        payload.telephone = formData.telephone.replace(/\s/g, "");
      }

      const response = await registerApi(payload);
      const { token, user } = response.data.data;
      login(token, user);
      toast.success("Compte créé avec succès !");
      navigate("/");
    } catch (err) {
      // 422 : erreurs de validation par champ renvoyées par le backend
      if (err.response?.data?.errors) {
        const serveur = {};
        err.response.data.errors.forEach((er) => {
          serveur[er.field] = er.message;
        });
        setErreurs(serveur);
      } else if (err.response?.status === 409) {
        setErreurs({ email: "Cet email est déjà utilisé" });
      } else {
        setErreurGlobale(err.response?.data?.message || "Erreur lors de l'inscription.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D0D0D] px-4 py-8">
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
          <p className="text-[#9CA3AF] text-center">Créez votre compte</p>
        </div>

        {erreurGlobale && (
          <div className="mb-4 p-3 bg-[#E50914]/10 border border-[#E50914] rounded-lg text-[#E50914] text-sm">
            {erreurGlobale}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="nom" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
                Nom
              </label>
              <Input
                id="nom"
                type="text"
                placeholder="Diallo"
                value={formData.nom}
                onChange={(e) => handleChange("nom", e.target.value)}
                error={!!erreurs.nom}
                required
              />
              {erreurs.nom && <p className="mt-1 text-sm text-[#E50914]">{erreurs.nom}</p>}
            </div>

            <div>
              <label htmlFor="prenom" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
                Prénom
              </label>
              <Input
                id="prenom"
                type="text"
                placeholder="Mariama"
                value={formData.prenom}
                onChange={(e) => handleChange("prenom", e.target.value)}
                error={!!erreurs.prenom}
                required
              />
              {erreurs.prenom && <p className="mt-1 text-sm text-[#E50914]">{erreurs.prenom}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="votre@email.com"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              error={!!erreurs.email}
              required
            />
            {erreurs.email && <p className="mt-1 text-sm text-[#E50914]">{erreurs.email}</p>}
          </div>

          <div>
            <label htmlFor="telephone" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Téléphone <span className="text-[#9CA3AF]">(optionnel)</span>
            </label>
            <Input
              id="telephone"
              type="tel"
              placeholder="+221 77 000 00 00"
              value={formData.telephone}
              onChange={(e) => handleChange("telephone", e.target.value)}
              error={!!erreurs.telephone}
            />
            {erreurs.telephone && <p className="mt-1 text-sm text-[#E50914]">{erreurs.telephone}</p>}
          </div>

          <div>
            <label htmlFor="motDePasse" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <Input
                id="motDePasse"
                type={showPassword ? "text" : "password"}
                placeholder="Min. 8 caractères, 1 majuscule, 1 chiffre"
                value={formData.motDePasse}
                onChange={(e) => handleChange("motDePasse", e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                error={!!erreurs.motDePasse}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F5F5F5]"
                aria-label={showPassword ? "Masquer" : "Afficher"}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {erreurs.motDePasse && <p className="mt-1 text-sm text-[#E50914]">{erreurs.motDePasse}</p>}
          </div>

          <div>
            <label htmlFor="confirmation" className="block text-sm font-medium text-[#F5F5F5] mb-1.5">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Input
                id="confirmation"
                type={showConfirm ? "text" : "password"}
                placeholder="••••••••"
                value={formData.confirmation}
                onChange={(e) => handleChange("confirmation", e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                error={!!erreurs.confirmation}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F5F5F5]"
                aria-label={showConfirm ? "Masquer" : "Afficher"}
              >
                {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {erreurs.confirmation && (
              <p className="mt-1 text-sm text-[#E50914]">{erreurs.confirmation}</p>
            )}
          </div>

          {passwordFocused && (
            <PasswordChecklist
              value={formData.motDePasse}
              confirmation={formData.confirmation}
              showMatch={formData.confirmation.length > 0}
            />
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Inscription en cours..." : "S'inscrire"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-[#9CA3AF]">
            Vous avez déjà un compte ?{" "}
            <Link to="/login" className="text-[#F5A623] hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
