import { createContext, useContext, useState, useEffect } from "react";
import { getMe } from "../api/auth.api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // utilisateur connecté
  const [token, setToken] = useState(null); // token JWT
  const [loading, setLoading] = useState(true); // vérification initiale en cours

  // Au démarrage : restaurer la session si un token est stocké
  useEffect(() => {
    const restaurerSession = async () => {
      const tokenSauvegarde = localStorage.getItem("cinetick_token");
      const userSauvegarde = localStorage.getItem("cinetick_user");

      if (tokenSauvegarde && userSauvegarde) {
        try {
          setToken(tokenSauvegarde);
          setUser(JSON.parse(userSauvegarde)); // affichage immédiat
          // Revalider le token auprès du backend et rafraîchir les données
          const response = await getMe();
          setUser(response.data.data.user);
        } catch {
          // Token expiré / invalide : nettoyer
          localStorage.removeItem("cinetick_token");
          localStorage.removeItem("cinetick_user");
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    restaurerSession();
  }, []);

  // Connexion : stocker token + user
  const loginContext = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("cinetick_token", newToken);
    localStorage.setItem("cinetick_user", JSON.stringify(newUser));
  };

  // Déconnexion : tout effacer
  const logoutContext = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("cinetick_token");
    localStorage.removeItem("cinetick_user");
  };

  // Mise à jour du profil (après PUT /auth/profil) : maj state + localStorage
  const updateUser = (newUser) => {
    setUser(newUser);
    localStorage.setItem("cinetick_user", JSON.stringify(newUser));
  };

  const isAuthenticated = () => !!token && !!user;
  const isAdmin = () => user?.role === "ADMIN";
  const isAgent = () => user?.role === "AGENT" || user?.role === "ADMIN";

  const value = {
    user,
    token,
    loading,
    login: loginContext,
    logout: logoutContext,
    updateUser,
    isAuthenticated,
    isAdmin,
    isAgent,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook pratique : const { user, login, logout } = useAuth();
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider");
  }
  return context;
};
