// Catalogue de démonstration (repris des maquettes Figma).
// ⚠️ Sprint 2 : ces données seront remplacées par l'API backend (GET /api/films).
export const movies = [
  {
    id: "1",
    title: "Black Panther: Wakanda Forever",
    genre: "Action",
    duration: "2h 41min",
    poster:
      "https://images.unsplash.com/photo-1759211467953-fd11e5247c75?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    synopsis:
      "La reine Ramonda, Shuri, M'Baku, Okoye et les Dora Milaje luttent pour protéger leur nation des puissances mondiales.",
    showtimes: ["14h00", "17h30", "20h00"],
  },
  {
    id: "2",
    title: "The Batman",
    genre: "Action",
    duration: "2h 56min",
    poster:
      "https://images.unsplash.com/photo-1643677841226-d6427625f118?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    synopsis:
      "Batman s'aventure dans les bas-fonds de Gotham alors qu'une série de meurtres sadiques vise l'élite de la ville.",
    showtimes: ["14h30", "18h00", "21h00"],
  },
  {
    id: "3",
    title: "Avatar: La Voie de l'Eau",
    genre: "Science-Fiction",
    duration: "3h 12min",
    poster:
      "https://images.unsplash.com/photo-1765510296004-614b6cc204da?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    synopsis:
      "Jake Sully et Neytiri ont formé une famille et font tout pour rester ensemble dans les océans de Pandora.",
    showtimes: ["13h30", "17h00", "20h30"],
  },
  {
    id: "4",
    title: "Kandahar",
    genre: "Action",
    duration: "1h 59min",
    poster:
      "https://images.unsplash.com/photo-1762356121454-877acbd554bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    synopsis:
      "Un agent de la CIA en mission secrète en Afghanistan doit fuir vers Kandahar après que sa couverture soit révélée.",
    showtimes: ["15h00", "19h00", "21h30"],
  },
  {
    id: "5",
    title: "Toiles sous les étoiles",
    genre: "Drame",
    duration: "1h 45min",
    poster:
      "https://images.unsplash.com/photo-1769847780887-dc6f4380621e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    synopsis:
      "Un film sénégalais touchant sur une famille qui découvre l'amour du cinéma dans un village rural.",
    showtimes: ["16h00", "19h30", "22h00"],
  },
];

export const genres = ["Tous", "Action", "Science-Fiction", "Drame", "Comédie", "Horreur"];
