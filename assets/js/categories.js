// MetaGest — categorías y estructura de menús del catálogo
// (los géneros son any-of sobre la columna genres del catálogo público)
export const CATS = [
  // — grupo PELÍCULAS —
  { slug: "peliculas", label: "Todas las películas", kind: "movie", grupo: "peliculas" },
  { slug: "peliculas-documentales", label: "Documentales", kind: "movie", genres: ["Documental", "Documentary"], grupo: "peliculas" },
  { slug: "peliculas-infantiles", label: "Infantiles y Familia", kind: "movie", genres: ["Familia", "Family", "Infantil", "Kids"], grupo: "peliculas" },
  { slug: "peliculas-accion", label: "Acción y Aventura", kind: "movie", genres: ["Acción", "Action", "Aventura", "Adventure"], grupo: "peliculas" },
  { slug: "peliculas-comedia", label: "Comedia", kind: "movie", genres: ["Comedia", "Comedy"], grupo: "peliculas" },
  { slug: "peliculas-terror", label: "Terror", kind: "movie", genres: ["Terror", "Horror"], grupo: "peliculas" },
  { slug: "peliculas-romance", label: "Romance", kind: "movie", genres: ["Romance"], grupo: "peliculas" },
  { slug: "peliculas-ciencia-ficcion", label: "Ciencia ficción y Fantasía", kind: "movie", genres: ["Ciencia ficción", "Science Fiction", "Fantasía", "Fantasy"], grupo: "peliculas" },
  { slug: "peliculas-drama", label: "Drama", kind: "movie", genres: ["Drama"], grupo: "peliculas" },
  { slug: "peliculas-misterio", label: "Misterio y Suspense", kind: "movie", genres: ["Suspense", "Misterio", "Mystery", "Thriller"], grupo: "peliculas" },
  // — grupo SERIES —
  { slug: "series", label: "Todas las series", kind: "series", grupo: "series" },
  { slug: "series-documentales", label: "Documentales", kind: "series", genres: ["Documental", "Documentary"], grupo: "series" },
  { slug: "series-infantiles", label: "Infantiles y Familia", kind: "series", genres: ["Familia", "Family", "Infantil", "Kids"], grupo: "series" },
  { slug: "series-animacion", label: "Animación y Anime", kind: "series", genres: ["Animación", "Animation"], grupo: "series" },
  { slug: "series-comedia", label: "Comedia", kind: "series", genres: ["Comedia", "Comedy"], grupo: "series" },
  { slug: "series-drama", label: "Drama", kind: "series", genres: ["Drama"], grupo: "series" },
  { slug: "series-misterio", label: "Misterio y Suspense", kind: "series", genres: ["Suspense", "Misterio", "Mystery", "Thriller"], grupo: "series" },
  { slug: "series-ciencia-ficcion", label: "Ciencia ficción y Fantasía", kind: "series", genres: ["Ciencia ficción", "Science Fiction", "Ciencia ficción y fantasía", "Fantasía", "Fantasy"], grupo: "series" },
  // — menú principal directo —
  { slug: "programas-tv", label: "Programas TV", kind: "series", genres: ["Conversación", "Talk", "Noticias", "News", "Reality", "Reality Show"] },
];

export const catBySlug = (slug) => CATS.find((c) => c.slug === slug) ?? null;

// Menú principal del header: Películas ▾ (con subcategorías), Series ▾
// (con subcategorías) y Programas TV como entrada directa.
export const MENU = [
  { label: "Inicio", href: "/" },
  { label: "Películas", slug: "peliculas", items: CATS.filter((c) => c.grupo === "peliculas") },
  { label: "Series", slug: "series", items: CATS.filter((c) => c.grupo === "series") },
  { label: "Programas TV", slug: "programas-tv", direct: true },
];

// Redirecciones de slugs antiguos (compatibilidad con enlaces ya compartidos)
export const LEGACY = {
  documentales: "peliculas-documentales",
  infantiles: "peliculas-infantiles",
  anime: "series-animacion",
  accion: "peliculas-accion",
  comedia: "peliculas-comedia",
  terror: "peliculas-terror",
  romance: "peliculas-romance",
  "ciencia-ficcion": "peliculas-ciencia-ficcion",
  drama: "peliculas-drama",
  misterio: "peliculas-misterio",
  fantasia: "peliculas-fantasia",
};
