// MetaGest — vista de inicio
import { listTitle } from "../api.js?v=4";
import { esc, titleCard, personCard, bindCards, rowSection, IMG, yearOf, scoreRing, scoreOf } from "../ui.js?v=4";

export async function renderHome(app, ctx) {
  app.innerHTML = `
    <div id="hero" class="hero"><div class="hero-fade"></div><div class="loading" style="position:relative;padding:60px">Cargando…</div></div>
    <div id="home-rows">
      <section class="row-section"><div class="row-head"><h2>Mejor valoradas</h2></div><div class="cards scroll"><div class="loading">Cargando…</div></div></section>
      <section class="row-section"><div class="row-head"><h2>Más votadas</h2></div><div class="cards scroll"><div class="loading">Cargando…</div></div></section>
      <section class="row-section"><div class="row-head"><h2>Al azar</h2></div><div class="cards scroll"><div class="loading">Cargando…</div></div></section>
      <section class="row-section"><div class="row-head"><h2>Últimas incorporadas</h2></div><div class="cards scroll"><div class="loading">Cargando…</div></div></section>
    </div>`;

  const rated = await listTitle({ minVotes: 100, limit: 40 });
  const pool = (rated ?? []).filter((r) => r.backdrop_path || r.poster_path);
  if (pool.length) renderHero(pool[Math.floor(Math.random() * Math.min(pool.length, 20))], ctx);
  fill("Mejor valoradas", (rated ?? []).slice(0, 18), ctx);

  const voted = await listTitle({ limit: 18 });
  fill("Más votadas", voted ?? [], ctx);

  const random = await listTitle({ minVotes: 20, limit: 200 });
  const shuffled = shuffle(random ?? []).slice(0, 18);
  fill("Al azar", shuffled, ctx);

  const recent = await listTitle({ order: "updated_at.desc.nullslast", limit: 18 });
  fill("Últimas incorporadas", recent ?? [], ctx);

  function fill(title, rows, ctx) {
    const sections = $$("#home-rows .row-section");
    for (const s of sections) {
      if ($("h2", s).textContent === title) {
        const holder = $(".cards", s);
        holder.innerHTML = rows.map(titleCard).join("") || `<div class="loading">Sin títulos.</div>`;
        bindCards(holder, ctx.goTitle, ctx.goPerson);
      }
    }
  }

  function renderHero(r, ctx) {
    const hero = $("#hero");
    const bg = IMG(r.backdrop_path, "w1280") || IMG(r.poster_path, "w780");
    const poster = IMG(r.poster_path, "w342");
    hero.innerHTML = `
      <div class="hero-bg" style="background-image:url('${esc(bg ?? "")}')"></div>
      <div class="hero-fade"></div>
      <div class="hero-inner">
        ${poster ? `<div class="hero-poster"><img src="${esc(poster)}" alt="${esc(r.title)}"></div>` : ""}
        <div class="hero-info">
          <h1>${esc(r.title)} ${yearOf(r.year) ? `<span class="muted" style="font-weight:400">(${esc(yearOf(r.year))})</span>` : ""}</h1>
          <div class="hero-meta">
            ${scoreRing(r.vote_average)}
            <span>${esc(KIND[r.kind] ?? "")}</span>
            ${Array.isArray(r.genres) && r.genres.length ? `<span class="dot"></span><span>${esc(r.genres.slice(0, 3).join(", "))}</span>` : ""}
          </div>
          <p class="hero-overview">${esc(r.overview_es || "")}</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-go>Ver ficha</button>
          </div>
        </div>
      </div>`;
    hero.querySelector("[data-go]").addEventListener("click", () => ctx.goTitle(r.kind, r.tmdb_id));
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
