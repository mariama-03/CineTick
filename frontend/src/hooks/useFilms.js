import { useState, useEffect } from "react";
import { getFilms } from "../api/films.api";

const useFilms = ({ page = 1, limit = 12 } = {}) => {
  const [films, setFilms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    let annuler = false;
    setLoading(true);
    setErreur(null);

    const charger = async () => {
      try {
        const res = await getFilms({ page, limit });
        if (!annuler) {
          const data = res.data.data;
          setFilms(data.films || []);
          if (data.total !== undefined) {
            setPagination({ total: data.total, page: data.page, totalPages: data.totalPages });
          }
        }
      } catch {
        if (!annuler) setErreur("Impossible de charger les films. Le backend est-il bien lancé ?");
      } finally {
        if (!annuler) setLoading(false);
      }
    };

    charger();
    return () => { annuler = true; };
  }, [page, limit]);

  return { films, loading, erreur, pagination };
};

export default useFilms;
