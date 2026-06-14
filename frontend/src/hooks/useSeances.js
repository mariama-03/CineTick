import { useState, useEffect } from "react";
import { getSeances } from "../api/seance.api";

const useSeances = (filmId) => {
  const [seances, setSeances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (!filmId) {
      setLoading(false);
      return;
    }
    let annuler = false;
    setLoading(true);
    setErreur(null);

    const charger = async () => {
      try {
        const res = await getSeances({ filmId });
        if (!annuler) setSeances(res.data.data.seances || []);
      } catch {
        if (!annuler) setErreur("Impossible de charger les séances.");
      } finally {
        if (!annuler) setLoading(false);
      }
    };

    charger();
    return () => { annuler = true; };
  }, [filmId]);

  return { seances, loading, erreur };
};

export default useSeances;
