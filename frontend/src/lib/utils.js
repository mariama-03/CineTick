// Petit utilitaire pour composer des classes CSS conditionnelles,
// sans dépendance externe (équivalent minimal de clsx).
// Accepte des chaînes et des objets { "classe": booléen }.
export function cn(...inputs) {
  const classes = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string") {
      classes.push(input);
    } else if (typeof input === "object") {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }
  return classes.join(" ");
}
