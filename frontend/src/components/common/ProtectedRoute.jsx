import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Protège les routes : non connecté → /login. Rôle insuffisant → accueil.
// Utilise <Outlet /> pour afficher la page enfant si l'accès est autorisé.
const ProtectedRoute = ({ roleRequis }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (roleRequis && user?.role !== roleRequis) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
