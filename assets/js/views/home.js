// MetaGest — vista de inicio
import { listTitle, estrenos } from "../api.js?v=4";
import { esc, titleCard, bindCards, rowSection, backdropCard, rankCard, addRowArrows, IMG, yearOf, scoreRing } from "../ui.js?v=4";

export async function renderHome(app, ctx) {
  app.innerHTML = `
    <div id="hero" class="hero"><div class="hero-bg"></div><div class="hero-fade"></div><div class="loading" style="position:relative;padding:60px">Cargando…</div></div>
    <div id="home-rows"></div>`;

  const rated = await listTitle({ minVotes: 100, limit: 40 });
  const pool = (rated ?? []).filter((r) => r.backdrop_path || r.poster_path);
  if (pool.length) renderHero(pool[Math.floor(Math.random() * Math.min(pool.length, 12))], ctx);

  const estrenosRows = await estrenos(18);
  const top10 = (rated ?? []).slice(0, 10);
  const voted = await listTitle({ limit: 18 });
  const random = await listTitle({ minVotes: 20, limit: 200 });
  const shuffled = shuffle(random ?? []).slice(0, 18);
  const recent = await listTitle({ order: "updated_at.desc.nullslast", limit: 18 });

  const secciones = [
    { t: "Top 10 en MetaGest hoy", sub: "Lo más caliente del catálogo ahora mismo", html: top10.map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Estrenos del momento", sub: "Lo último que ha estrenado TMDB", html: (estrenosRows ?? []).map(backdropCard).join("") },
    { t: "Mejor valoradas", sub: "La elite del catálogo, según las notas", html: (rated ?? []).slice(0, 18).map(titleCard).join("") },
    { t: "Más votadas", sub: "Las que todo el mundo ha puntuado", html: (voted ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria que cambia en cada visita", html: shuffled.map(titleCard).join("") },
    { t: "Últimas incorporadas", sub: "Acabadas de entrar en la caché de GestMeta", html: (recent ?? []).map(titleCard).join("") },
  ];
  const contenedor = $("#home-rows");
  contenedor.innerHTML = secciones.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $$("#home-rows .row-section").forEach((sec) => {
    bindCards(sec, ctx.goTitle, ctx.goPerson);
    addRowArrows(sec);
  });

  function renderHero(r, ctx) {
    const hero = $("#hero");
    const bg = IMG(r.backdrop_path, "original") || IMG(r.poster_path, "w780");
    const poster = IMG(r.poster_path, "w342");
    hero.innerHTML = `
      <div class="hero-bg" style="background-image:url('${esc(bg ?? "")}')"></div>
      <div class="hero-fade"></div>
      <div class="hero-inner">
        ${poster ? `<div class="hero-poster"><img src="${esc(poster)}" alt="${esc(r.title)}"></div>` : ""}
        <div class="hero-info">
          <span class="kicker">Tendencia ahora en MetaGest</span>
          <h1>${esc(r.title)} ${yearOf(r.year) ? `<span class="muted">(${esc(yearOf(r.year))})</span>` : ""}</h1>
          <div class="hero-meta">
            ${scoreRing(r.vote_average, "hero-score")}
            <span>${esc(KIND[r.kind] ?? "")}</span>
            ${Array.isArray(r.genres) && r.genres.length ? `<span class="dot"></span><span>${esc(r.genres.slice(0, 3).join(", "))}</span>` : ""}
            ${r.vote_count ? `<span class="dot"></span><span>${esc(Number(r.vote_count).toLocaleString("es-ES"))} votos</span>` : ""}
          </div>
          <p class="hero-overview">${esc(r.overview_es || "")}</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-go>Ver ficha completa</button>
            <button class="btn btn-ghost" data-explorar>Explorar el catálogo</button>
          </div>
        </div>
      </div>`;
    hero.querySelector("[data-go]").addEventListener("click", () => ctx.goTitle(r.kind, r.tmdb_id));
    const ex = hero.querySelector("[data-explorar]");
    if (ex) ex.addEventListener("click", () => { history.pushState({}, "", "/peliculas"); window.dispatchEvent(new PopStateEvent("popstate")); });
    hero.style.cursor = "pointer";
    hero.addEventListener("click", (e) => { if (!e.target.closest("button")) ctx.goTitle(r.kind, r.tmdb_id); });
  }
}

const KIND = { movie: "Película", series: "Serie" };
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
