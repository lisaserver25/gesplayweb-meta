// MetaGest — vista de ficha completa (página completa, sin modales)
import { getTitle, getPayload, ensureTitle } from "../api.js?v=23";
import { esc, IMG, yearOf, scoreRing, scoreOf, bindCards } from "../ui.js?v=23";
import { renderPersonStrip } from "./parts.js?v=23";

const KIND_ES = { movie: "Película", series: "Serie" };
const $ = (sel, root = document) => root.querySelector(sel);

export async function renderDetail(app, ctx, kind, id) {
  app.innerHTML = `<div class="loading" style="padding:60px">Cargando ficha…</div>`;
  let base = null, payloadRes = null;
  try {
    // ensureTitle: sirve de caché, RE-ENRIQUECE payloads viejos desde TMDB
    // es-ES y cachea los títulos que aún no están en GestMeta.
    const j = await ensureTitle(kind, id);
    if (j?.base) { base = [j.base]; payloadRes = [{ payload: j.payload }]; }
  } catch { /* sin conexión con TMDB: caché local */ }
  if (!base?.[0]) {
    [base, payloadRes] = await Promise.all([
      getTitle(kind, id),
      getPayload(kind, id).catch(() => []),
    ]);
  }
  const b = base?.[0];
  if (!b) { app.innerHTML = `<div class="loading">Ficha no encontrada.</div>`; return; }
  const p = payloadRes?.[0]?.payload ?? {};

  const backdrop = IMG(p.backdrop ?? b.backdrop_path, "w1280");
  const poster = IMG(b.poster_path, "w342");
  const votes = Number(b.vote_count ?? 0);
  const people = [...(p.director ?? []).map((d) => ({ ...d, label: kind === "movie" ? "Dirección" : "Creador" })), ...(p.crew ?? []).filter((c) => c.job !== "Director").slice(0, 4).map((c) => ({ ...c, label: c.job }))];

  app.innerHTML = `
    <section class="detail-hero">
      ${backdrop ? `<div class="dh-bg" style="background-image:url('${esc(backdrop)}')"></div><div class="dh-fade"></div>` : ""}
      <div class="dh-inner">
        <div class="dh-poster">${poster ? `<img src="${esc(poster)}" alt="${esc(b.title)}">` : `<div class="noimg" style="display:flex;align-items:center;justify-content:center;height:100%;color:#3b5a80;font-size:40px">🎬</div>`}</div>
        <div class="dh-info">
          <div class="crumbs"><a href="/" data-link>Inicio</a> › <a href="/${kind === "movie" ? "peliculas" : "series"}" data-link>${esc(KIND_ES[kind])}s</a></div>
          <h1 class="dh-title">${esc(b.title)} ${yearOf(b.year) ? `<span class="year">(${esc(yearOf(b.year))})</span>` : ""}</h1>
          <div class="dh-sub">
            ${scoreRing(b.vote_average, "score-big-wrapper") || ""}
            ${scoreOf(b.vote_average) !== null ? `<span class="muted" style="font-size:12px">${votes.toLocaleString("es-ES")} votos</span>` : ""}
            ${b.cert ? `<span class="cert-badge">${esc(b.cert)}</span>` : ""}
            ${p.runtime ? `<span>${p.runtime} min</span>` : ""}
            <span>${esc(KIND_ES[kind])}</span>
            ${p.status && p.status !== "Released" && p.status !== "Returning Series" ? `<span class="muted">· ${esc(statusEs(p.status))}</span>` : ""}
          </div>
          ${Array.isArray(b.genres) && b.genres.length ? `<div class="dh-chips">${b.genres.map((g) => `<span class="chip">${esc(g)}</span>`).join("")}</div>` : ""}
          ${p.tagline ? `<p class="tagline">${esc(p.tagline)}</p>` : ""}
          ${p.trailer ? `<div class="dh-actions"><button class="btn btn-primary btn-trailer" id="playTrailer"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Tráiler</button></div>` : ""}
        </div>
      </div>
    </section>
    <section class="detail-body">
      <div class="detail-main">
        <h3>Sinopsis</h3>
        <p class="overview ${b.overview_es || p.overview ? "" : "missing"}">${esc(b.overview_es || p.overview || "Todavía no tenemos sinopsis en español para este título.")}</p>
        ${people.length ? `<h3>Ficha técnica</h3><div class="crew-grid">${people.map((c) => `
          <div class="crew-item"><div class="lbl">${esc(c.label)}</div><div class="val">${c.id ? `<a href="/person/${esc(c.id)}" data-link>${esc(c.name)}</a>` : esc(c.name)}</div></div>`).join("")}</div>` : ""}
        ${(p.cast ?? []).length ? `<h3>Reparto principal</h3><div class="cast-strip" id="castStrip">${p.cast.map((c) => `
          <div class="person-card" data-person="${esc(c.id)}">
            <div class="pimg">${IMG(c.profile, "w185") ? `<img loading="lazy" src="${esc(IMG(c.profile, "w185"))}" alt="${esc(c.name)}">` : `<div class="noimg">👤</div>`}</div>
            <div class="pbody"><div class="pname">${esc(c.name)}</div><div class="pchar">${esc(c.character ?? "")}</div></div>
          </div>`).join("")}</div>` : ""}
        ${(p.recommendations ?? []).length ? `<h3>Recomendaciones</h3><div class="cards scroll" id="recs">${p.recommendations.map((r) => titleCardMini(r)).join("")}</div>` : ""}
        ${(p.seasons ?? []).length ? `<h3>Temporadas</h3><div class="seasons-grid">${p.seasons.map((s) => `
          <div class="season-card">
            <div class="sp">${IMG(s.poster, "w185") ? `<img loading="lazy" src="${esc(IMG(s.poster, "w185"))}" alt="T${esc(s.n)}">` : `<div class="noimg">📺</div>`}</div>
            <div class="sbody"><div class="sname">${esc(s.name ?? `Temporada ${s.n}`)}</div><div class="sinfo">${s.episodes ?? "?"} episodios${s.year ? ` · ${esc(String(s.year))}` : ""}</div></div>
          </div>`).join("")}</div>` : ""}
      </div>
      <aside class="detail-side">
        ${p.trailer ? `<div class="side-trailer"><h4>Tráiler</h4><div class="trailer-box"><iframe src="https://www.youtube.com/embed/${esc(p.trailer)}" title="Tráiler" allowfullscreen loading="lazy"></iframe></div></div>` : ""}
        <div class="facts">
          <div class="fact"><h4>Título original</h4><div>${esc(p.original_title || b.title)}</div></div>
          ${p.status ? `<div class="fact"><h4>Estado</h4><div>${esc(statusEs(p.status))}</div></div>` : ""}
          ${Array.isArray(b.genres) && b.genres.length ? `<div class="fact"><h4>Géneros</h4><div>${esc(b.genres.join(", "))}</div></div>` : ""}
          ${Array.isArray(p.countries_names) && p.countries_names.length ? `<div class="fact"><h4>País</h4><div>${esc(p.countries_names.join(", "))}</div></div>` : ""}
        ${b.fecha_estreno_es ? `<div class="fact"><h4>Estreno en España</h4><div>${esc(fmtFecha(b.fecha_estreno_es))}</div></div>` : ""}
        ${p.budget ? `<div class="fact"><h4>Presupuesto</h4><div>${esc(fmtDinero(p.budget))}</div></div>` : ""}
        ${p.revenue ? `<div class="fact"><h4>Recaudación</h4><div>${esc(fmtDinero(p.revenue))}</div></div>` : ""}
        ${p.original_language ? `<div class="fact"><h4>Idioma original</h4><div>${esc(idiomaEs(p.original_language))}</div></div>` : ""}
        ${p.num_episodes != null ? `<div class="fact"><h4>Episodios</h4><div>${esc(String(p.num_episodes))}${p.num_seasons != null ? ` en ${esc(String(p.num_seasons))} temporada${p.num_seasons === 1 ? "" : "s"}` : ""}</div></div>` : ""}
        ${p.next_ep ? `<div class="fact"><h4>Próximo episodio</h4><div>${esc(p.next_ep.name || `Episodio ${p.next_ep.n ?? ""}`)}${p.next_ep.air ? `<br><span class="muted">${esc(fmtFecha(p.next_ep.air))}</span>` : ""}</div></div>` : ""}
        ${p.homepage ? `<div class="fact"><h4>Página web</h4><div><a href="${esc(p.homepage)}" target="_blank" rel="noopener">Web oficial</a></div></div>` : ""}
        ${b.collection_id ? `<div class="fact"><h4>Colección</h4><div><a href="/coleccion/${esc(b.collection_id)}" data-link>${esc(b.collection_name ?? "Ver colección")}</a></div></div>` : ""}
        <div class="fact"><h4>Fuente</h4><div>MetaGest · <a href="https://www.themoviedb.org/${kind === "movie" ? "movie/" : "tv/"}${esc(id)}" target="_blank" rel="noopener">TMDB</a></div></div>
        </div>
      </aside>
    </section>`;

  const trailerBtn = $("#playTrailer");
  if (trailerBtn) trailerBtn.addEventListener("click", () => window.__mgTrailer && window.__mgTrailer(p.trailer));
  bindCards($("#recs"), ctx.goTitle, ctx.goPerson);
  renderPersonStrip($("#castStrip"), p.cast ?? [], ctx);

  document.title = `${b.title}${yearOf(b.year) ? ` (${yearOf(b.year)})` : ""} — MetaGest`;

  // Logo de la franquicia/estudio en lugar del título de texto
  if (p.logo) {
    const tEl = $(".dh-title");
    if (tEl) {
      tEl.insertAdjacentHTML("beforebegin", `<img class="col-head-logo dh-logo" src="https://image.tmdb.org/t/p/w500${esc(p.logo)}" alt="${esc(b.title)}">`);
      tEl.style.display = "none";
    }
  }
}

function titleCardMini(r) {
  const poster = IMG(r.poster, "w342");
  return `
    <article class="card" data-kind="${esc(r.kind)}" data-id="${esc(r.id)}">
      <div class="poster">
        ${poster ? `<img loading="lazy" src="${esc(poster)}" alt="${esc(r.title)}">` : `<div class="noimg">🎬</div>`}
        <div class="shade"></div>
        <div class="card-meta">
          <div class="card-title">${esc(r.title)}</div>
          <div class="card-sub">${esc(yearOf(r.year))}</div>
        </div>
      </div>
    </article>`;
}

function statusEs(s) {
  return {
    Released: "Estrenada", "Post Production": "Posproducción", "In Production": "En producción",
    Planned: "Planificada", Rumored: "Rumoreada", Canceled: "Cancelada",
    "Returning Series": "En emisión", Ended: "Finalizada",
  }[s] ?? s;
}

function fmtFecha(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

function fmtDinero(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return "";
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)} mil millones`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)} millones`;
  return `$${v.toLocaleString("es-ES")}`;
}

function idiomaEs(cod) {
  return { en: "Inglés", es: "Español", ja: "Japonés", fr: "Francés", de: "Alemán", it: "Italiano", ko: "Coreano", zh: "Chino", pt: "Portugués", ru: "Ruso", hi: "Hindi", sv: "Sueco", no: "Noruego", da: "Danés", fi: "Finés", nl: "Neerlandés", pl: "Polaco", th: "Tailandés", tr: "Turco", ar: "Árabe", he: "Hebreo", ko: "Coreano" }[cod] ?? cod.toUpperCase();
}
