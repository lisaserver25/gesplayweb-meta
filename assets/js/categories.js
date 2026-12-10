// MetaGest — categorías del catálogo (mapeadas a géneros TMDB del cache)
export const CATEGORIES = [
  { slug: "peliculas", label: "Películas", kind: "movie" },
  { slug: "series", label: "Series", kind: "series" },
  { slug: "documentales", label: "Documentales", genres: ["Documental", "Documentary"] },
  { slug: "infantiles", label: "Infantiles", genres: ["Familia", "Infantil", "Kids", "Family"] },
  { slug: "anime", label: "Anime y Animación", genres: ["Animación", "Animation"] },
  { slug: "programas-tv", label: "Programas TV", kind: "series", genres: ["Conversación", "Talk", "Noticias", "News", "Reality", "Reality Show"] },
  { slug: "accion", label: "Acción y Aventura", genres: ["Acción", "Action", "Aventura", "Adventure", "Acción y aventura"] },
  { slug: "comedia", label: "Comedia", genres: ["Comedia", "Comedy"] },
  { slug: "terror", label: "Terror", kind: "movie", genres: ["Terror", "Horror"] },
  { slug: "romance", label: "Romance", genres: ["Romance"] },
  { slug: "ciencia-ficcion", label: "Ciencia ficción", genres: ["Ciencia ficción", "Science Fiction", "Ciencia ficción y fantasía", "Fantasía", "Fantasy"] },
  { slug: "drama", label: "Drama", genres: ["Drama"] },
  { slug: "misterio", label: "Misterio y Suspense", genres: ["Suspense", "Misterio", "Mystery", "Thriller"] },
  { slug: "fantasia", label: "Fantasía", genres: ["Fantasía", "Fantasy"] },
];

export const catBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug) ?? null;
