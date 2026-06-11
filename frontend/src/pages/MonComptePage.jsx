import { useState } from "react";
import toast from "react-hot-toast";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { useAuth } from "../context/AuthContext";
import { updateProfil } from "../api/auth.api";

function MonComptePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    nom: user?.nom || "",
    prenom: user?.prenom || "",
    telephone: user?.telephone || "",
  });
  const [erreurs, setErreurs] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (erreurs[field]) setErreurs((p) => ({ ...p, [field]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreurs({});

    // Validation téléphone (optionnel, format souple) — alignée sur le backend
    if (form.telephone.trim()) {
      const tel = form.telephone.replace(/\s/g, "");
      if (!/^[+]?[0-9]{8,15}$/.test(tel)) {
        setErreurs({ telephone: "Format : +221 77 000 00 00" });
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        nom: form.nom,
        prenom: form.prenom,
        telephone: form.telephone.trim() ? form.telephone.replace(/\s/g, "") : null,
      };
      const res = await updateProfil(payload);
      updateUser(res.data.data.user); // maj contexte + localStorage
      toast.success("Profil mis à jour");
    } catch (err) {
      if (err.response?.data?.errors) {
        const s = {};
        err.response.data.errors.forEach((x) => {
          s[x.field] = x.message;
        });
        setErreurs(s);
      } else {
        toast.error(err.response?.data?.message || "Erreur lors de la mise à jour");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D]">
      <Header />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-10">
        <h1
          className="text-3xl font-bold text-[#F5F5F5] mb-6"
          style={{ fontFamily: "Poppins, sans-serif" }}
        >
          Mon compte
        </h1>

        <div className="bg-[#111827] border border-[#374151] rounded-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#F5F5F5] mb-1.5">Nom</label>
                <Input
                  value={form.nom}
                  onChange={(e) => handleChange("nom", e.target.value)}
                  error={!!erreurs.nom}
                />
                {erreurs.nom && <p className="mt-1 text-sm text-[#E50914]">{erreurs.nom}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#F5F5F5] mb-1.5">Prénom</label>
                <Input
                  value={form.prenom}
                  onChange={(e) => handleChange("prenom", e.target.value)}
                  error={!!erreurs.prenom}
                />
                {erreurs.prenom && <p className="mt-1 text-sm text-[#E50914]">{erreurs.prenom}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#F5F5F5] mb-1.5">Email</label>
              <Input value={user?.email || ""} disabled className="opacity-60 cursor-not-allowed" />
              <p className="mt-1 text-xs text-[#9CA3AF]">L'email ne peut pas être modifié.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#F5F5F5] mb-1.5">Téléphone</label>
              <Input
                value={form.telephone}
                onChange={(e) => handleChange("telephone", e.target.value)}
                placeholder="+221 77 000 00 00"
                error={!!erreurs.telephone}
              />
              {erreurs.telephone && (
                <p className="mt-1 text-sm text-[#E50914]">{erreurs.telephone}</p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="text-xs text-[#9CA3AF]">
                Rôle : <span className="text-[#F5A623] font-medium">{user?.role}</span>
              </span>
              <Button type="submit" className="ml-auto" disabled={loading}>
                {loading ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default MonComptePage;
