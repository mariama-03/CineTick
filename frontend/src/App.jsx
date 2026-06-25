import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./context/AuthContext";
import HomePage from "./pages/HomePage";
import FilmDetailPage from "./pages/FilmDetailPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import MonComptePage from "./pages/MonComptePage";
import MesBilletsPage from "./pages/MesBilletsPage";
import ReservationPage from "./pages/ReservationPage";
import PaymentPage from "./pages/PaymentPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import ScannerPage from "./pages/ScannerPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProtectedRoute from "./components/common/ProtectedRoute";
import Loader from "./components/common/Loader";

function App() {
  const { loading } = useAuth();

  // Pendant la vérification de session au démarrage, afficher un loader
  // (évite un flash "non connecté" avant de savoir si l'utilisateur l'est)
  if (loading) return <Loader fullscreen message="Chargement..." />;

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#1F2937", color: "#F5F5F5", border: "1px solid #374151" },
        }}
      />
      <Routes>
        {/* Routes publiques */}
        <Route path="/" element={<HomePage />} />
        <Route path="/films/:id" element={<FilmDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Routes protégées — redirigent vers /login si non connecté */}
        <Route element={<ProtectedRoute />}>
          <Route path="/mon-compte" element={<MonComptePage />} />
          <Route path="/mes-billets" element={<MesBilletsPage />} />
          {/* Parcours de réservation */}
          <Route path="/reservation/:seanceId" element={<ReservationPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/confirmation" element={<ConfirmationPage />} />
        </Route>

        {/* Contrôle d'accès — réservé AGENT + ADMIN (Sprint 5) */}
        <Route element={<ProtectedRoute rolesAutorises={["AGENT", "ADMIN"]} />}>
          <Route path="/scanner" element={<ScannerPage />} />
        </Route>

        {/* URL inconnue → page 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
