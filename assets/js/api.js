// MetaGest — acceso a datos (PostgREST público, solo lectura)
const SUPABASE_URL = "https://yryfhofkzlqrsscjjxlp.supabase.co";
const KEY = "sb_publishable_jpIsfI0oKCQzBbGw0r1QSg_g23LggWL";
const HEADERS = { apikey: KEY, Authorization: `Bearer ${KEY}` };

export async function rest(path, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}${qs ? "?" + qs : ""}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function listTitle({ order = "vote_count.desc.nullslast,vote_average.desc.nullslast", kind, minVotes, limit = 18 }) {
  const p = { select: "*", order, limit: String(limit) };
  if (kind) p.kind = `eq.${kind}`;
  if (minVotes) p["vote_count"] = `gte.${minVotes}`;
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
