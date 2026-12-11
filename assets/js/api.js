// MetaGest — acceso a datos (PostgREST público, solo lectura)
const SUPABASE_URL = "https://yryfhofkzlqrsscjjxlp.supabase.co";
const KEY = "sb_publishable_jpIsfI0oKCQzBbGw0r1QSg_g23LggWL";
const HEADERS = { apikey: KEY, Authorization: `Bearer ${KEY}` };

export async function rest(path, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}${qs ? "?" + qs : ""}`, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function listTitle({ order = "vote_count.desc.nullslast,vote_average.desc.nullslast", kind, minVotes, limit = 18 }) {
  const p = { select: "*", order, limit: String(limit) };
  if (kind) p.kind = `eq.${kind}`;
  if (minVotes) p["vote_count"] = `gte.${minVotes}`;
  return rest("metagest_public", p);
}

export async function restQs(pathWithQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathWithQuery}`, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function stats() {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/metagest-api/stats`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function porGenero(genero, kind = null, limit = 18) {
  const k = kind ? `&kind=eq.${kind}` : "";
  return restQs(`metagest_public?select=kind,tmdb_id,title,year,poster_path,vote_average,vote_count&genres=cs.{${encodeURIComponent(genero)}}${k}&order=vote_count.desc.nullslast&limit=${limit}`);
}

export function porDecada(desde, hasta, limit = 18) {
  return restQs(`metagest_public?select=kind,tmdb_id,title,year,poster_path,vote_average,vote_count&year=gte.${desde}&year=lte.${hasta}&order=vote_count.desc.nullslast&limit=${limit}`);
}

export function porKind(kind, limit = 18) {
  return restQs(`metagest_public?select=kind,tmdb_id,title,year,poster_path,vote_average,vote_count&kind=eq.${kind}&order=vote_count.desc.nullslast&limit=${limit}`);
}

// Categoría = preset de géneros (any-of con or=) + tipo opcional + paginación.
export function listCategory(cat, page = 0, limit = 48) {
  const params = [`select=*`, `order=vote_count.desc.nullslast,vote_average.desc.nullslast`, `limit=${limit}`, `offset=${page * limit}`, `poster_path=not.is.null`];
  if (cat.kind) params.push(`kind=eq.${cat.kind}`);
  const names = (cat.genres ?? []).map((g) => encodeURIComponent(g));
  if (names.length === 1) params.push(`genres=cs.{${names[0]}}`);
  else if (names.length > 1) params.push(`or=(${names.map((n) => `genres.cs.{${n}}`).join(",")})`);
  return restQs(`metagest_public?${params.join("&")}`);
}

export function estrenos(kind = null, limit = 18) {
  const p = {
    select: "kind, tmdb_id, title, year, poster_path, backdrop_path, vote_average, vote_count, fecha_estreno_es",
    order: "fecha_estreno_es.desc.nullslast",
    limit: String(limit),
    fecha_estreno_es: "not.is.null",
    vote_count: "gte.5",
  };
  if (kind) p.kind = `eq.${kind}`;
  return rest("metagest_public", p);
}

export function searchTitle(q, kind, page = 0, limit = 24) {
  const p = {
    select: "*",
    or: `(normalized_title.ilike.*${encodeURIComponent(q)}*,title.ilike.*${encodeURIComponent(q)}*)`,
    order: "vote_count.desc.nullslast,vote_average.desc.nullslast",
    limit: String(limit),
    offset: String(page * limit),
  };
  if (kind) p.kind = `eq.${kind}`;
  return rest("metagest_public", p);
}

export function getTitle(kind, id) {
  return rest("metagest_public", { select: "*", kind: `eq.${kind}`, tmdb_id: `eq.${id}`, limit: "1" });
}

export function getPayload(kind, id) {
  return rest("metagest_titles_payload", { select: "payload,fetched_at", kind: `eq.${kind}`, tmdb_id: `eq.${id}`, limit: "1" });
}

export function getPerson(id) {
  return rest("metagest_persons_v", { select: "*", id: `eq.${id}`, limit: "1" });
}

// Descarga bajo demanda: si el título no está en GestMeta, el edge lo trae de
// TMDB es-ES, lo cachea (repromax_tmdb_cache + metagest_details) y lo devuelve.
export async function ensureTitle(kind, id) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/metagest-api/ensure/title/${kind}/${id}`);
  if (!res.ok) return null;
  const j = await res.json();
  return { base: j.base ?? null, payload: j.payload ?? {} };
}

// Búsqueda en los agentes (TMDB) cuando MetaGest no tiene el título:
// incorpora los resultados a la caché y los devuelve.
export async function ensureSearch(q, kind = null) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/metagest-api/ensure/search?q=${encodeURIComponent(q)}${kind ? "&kind=" + kind : ""}`);
  if (!res.ok) return [];
  const j = await res.json();
  return (j.results ?? []).map((r) => ({
    kind: r.kind, tmdb_id: r.id, title: r.title, year: r.year,
    poster_path: r.poster_path, vote_average: r.vote_average,
    vote_count: r.vote_count, overview_es: r.overview_es,
  }));
}

export async function ensurePerson(id) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/metagest-api/ensure/person/${id}`);
  if (!res.ok) return null;
  const j = await res.json();
  return { persona: j.persona ?? null };
}

// Colecciones/sagas agregadas (vista metagest_collections)
export function colecciones(limit = 18) {
  return restQs(`metagest_collections?select=collection_id,nombre,titulos,nota_media,votos,desde,hasta&order=votos.desc.nullslast&limit=${limit}`);
}

export function coleccionTitulos(collectionId) {
  return restQs(`metagest_public?select=*&collection_id=eq.${collectionId}&order=year.asc.nullslast`);
}

// Portadas (hasta 4) de una colección para el collage de la tarjeta
export function coleccionPosters(collectionId, limit = 4) {
  return restQs(`metagest_public?select=poster_path,title&collection_id=eq.${collectionId}&poster_path=not.is.null&order=vote_count.desc.nullslast&limit=${limit}`);
}

// Logo de la ficha principal de la colección (payload->logo)
export async function coleccionLogo(flagshipKind, flagshipId) {
  const rows = await rest("metagest_titles_payload", { select: "payload->>logo", kind: `eq.${flagshipKind}`, tmdb_id: `eq.${flagshipId}`, limit: "1" });
  return rows?.[0]?.logo ?? null;
}

// Próximos estrenos en España (fecha de estreno ES futura)
export function proximosEstrenos(limit = 18) {
  const hoy = new Date().toISOString().slice(0, 10);
  return rest("metagest_public", {
    select: "*",
    fecha_estreno_es: `gte.${hoy}`,
    poster_path: "not.is.null",
    order: "fecha_estreno_es.asc.nullslast",
    limit: String(limit),
  });
}

// En cines ahora (estreno ES reciente)
export function enCines(limit = 18) {
  const hoy = new Date().toISOString().slice(0, 10);
  const hace90 = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  return rest("metagest_public", {
    select: "*",
    and: `(fecha_estreno_es.gte.${hace90},fecha_estreno_es.lte.${hoy})`,
    poster_path: "not.is.null",
    order: "fecha_estreno_es.desc.nullslast",
    limit: String(limit),
  });
}
