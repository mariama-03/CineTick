/** @type {import('tailwindcss').Config} */
export default {
  // Indiquer à Tailwind où chercher les classes utilisées
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      // Palette CinéTick (reprise des maquettes Figma)
      colors: {
        cinema: {
          black: "#0D0D0D", // fond de page
          card: "#111827", // cartes / header
          input: "#1F2937", // champs de saisie
          border: "#374151", // bordures
          gold: "#F5A623", // accent principal (or)
          red: "#E50914", // erreurs / destructif
          light: "#F5F5F5", // texte clair
          muted: "#9CA3AF", // texte secondaire
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Poppins", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
