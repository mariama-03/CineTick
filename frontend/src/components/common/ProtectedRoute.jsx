import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Protège les routes : non connecté → /login. Rôle insuffisant → accueil.
// Utilise <Outlet /> pour afficher la page enfant si l'accès est autorisé.
//   roleRequis      : string — un rôle exact (usage existant, rétrocompatible)
//   rolesAutorises  : string[] — liste de rôles autorisés (Sprint 5, ex. scanner)
const ProtectedRoute = ({ roleRequis, rolesAutorises }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  // Usage existant — un rôle exact
  if (roleRequis && user?.role !== roleRequis) {
    return <Navigate to="/" replace />;
  }

  // Nouvel usage (Sprint 5) — liste de rôles autorisés
  if (rolesAutorises && !rolesAutorises.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
