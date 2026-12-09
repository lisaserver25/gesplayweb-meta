// MetaGest — vista de inicio (billboard rotatorio + filas del catálogo)
import { listTitle, estrenos, porGenero, porDecada, porKind } from "../api.js?v=6";
import { esc, titleCard, bindCards, rowSection, backdropCard, rankCard, addRowArrows, IMG, yearOf, scoreRing } from "../ui.js?v=6";

export async function renderHome(app, ctx) {
  app.innerHTML = `
    <div id="hero" class="hero">
      <div class="hero-bg" data-cap="a"></div>
      <div class="hero-bg" data-cap="b"></div>
      <div class="hero-fade"></div>
      <div class="hero-inner">
        <div class="hero-info">
          <span class="kicker">Tendencia ahora en MetaGest</span>
          <h1 id="heroTitle"></h1>
          <div class="hero-meta" id="heroMeta"></div>
          <p class="hero-overview" id="heroOverview"></p>
          <div class="hero-actions">
            <button class="btn btn-primary" id="heroGo">Ver ficha completa</button>
            <button class="btn btn-ghost" id="heroExplora">Explorar el catálogo</button>
          </div>
        </div>
        <div class="hero-poster" id="heroPoster"></div>
      </div>
      <div class="hero-dots" id="heroDots"></div>
    </div>
    <div id="home-rows"></div>`;

  const rated = await listTitle({ minVotes: 100, limit: 40 });
  const pool = (rated ?? []).filter((r) => r.backdrop_path && r.poster_path).slice(0, 8);
  const heroBg = $$__capas();

  function $$__capas() {
    const capas = $$("#hero .hero-bg");
    let activa = 0;
    let actual = 0;
    let timer = null;
    const api = {
      capas,
      pinta(r, idx) {
        const sig = capas[1 - activa];
        sig.style.backgroundImage = `url('${IMG(r.backdrop_path, "original") || IMG(r.poster_path, "w780")}')`;
        sig.classList.add("activa");
        capas[activa].classList.remove("activa");
        activa = 1 - activa;
        actual = idx;
        $("#heroTitle").innerHTML = `${esc(r.title)} ${yearOf(r.year) ? `<span class="muted">(${esc(yearOf(r.year))})</span>` : ""}`;
        $("#heroMeta").innerHTML = `
          ${scoreRing(r.vote_average, "hero-score")}
          <span>${esc(KIND[r.kind] ?? "")}</span>
          ${Array.isArray(r.genres) && r.genres.length ? `<span class="dot"></span><span>${esc(r.genres.slice(0, 3).join(", "))}</span>` : ""}
          ${r.vote_count ? `<span class="dot"></span><span>${esc(Number(r.vote_count).toLocaleString("es-ES"))} votos</span>` : ""}`;
        $("#heroOverview").textContent = r.overview_es || "";
        $("#heroPoster").innerHTML = IMG(r.poster_path, "w342") ? `<img src="${esc(IMG(r.poster_path, "w342"))}" alt="${esc(r.title)}">` : "";
        $("#heroGo").onclick = () => ctx.goTitle(r.kind, r.tmdb_id);
        $$("#heroDots .hdot").forEach((d2, i2) => d2.classList.toggle("activa", i2 === idx));
      },
      arranca() {
        if (pool.length > 1 && !timer) timer = setInterval(() => api.pinta(pool[(actual + 1) % pool.length], (actual + 1) % pool.length), 9000);
      },
      para() { clearInterval(timer); timer = null; },
      reset(idx) { api.para(); api.pinta(pool[idx], idx); api.arranca(); },
    };
    return api;
  }

  if (pool.length) {
    const heroApi = heroBg;
    heroApi.pinta(pool[0], 0);
    const dotsCont = $("#heroDots");
    pool.forEach((_, i) => {
      const d = document.createElement("button");
      d.className = "hdot" + (i === 0 ? " activa" : "");
      d.setAttribute("aria-label", "Titular " + (i + 1));
      d.addEventListener("click", () => heroApi.reset(i));
      dotsCont.appendChild(d);
    });
    heroApi.arranca();
    $("#hero").addEventListener("mouseenter", () => heroApi.para());
    $("#hero").addEventListener("mouseleave", () => heroApi.arranca());
    $("#heroExplora").onclick = () => { history.pushState({}, "", "/peliculas"); window.dispatchEvent(new PopStateEvent("popstate")); };
  } else {
    $("#heroDots").style.display = "none";
  }

  const estrenosRows = await estrenos(18);
  const top10 = (rated ?? []).slice(0, 10);
  const voted = await listTitle({ limit: 18 });
  const scifi = await porGenero("Ciencia ficción");
  const accion = await porGenero("Acción");
  const series = await porKind("series");
  const noventa = await porDecada(1990, 1999);
  const random = await listTitle({ minVotes: 20, limit: 200 });
  const shuffled = shuffle(random ?? []).slice(0, 18);
  const recent = await listTitle({ order: "updated_at.desc.nullslast", limit: 18 });

  const secciones = [
    { t: "Top 10 en MetaGest hoy", sub: "Lo más caliente del catálogo ahora mismo", html: top10.map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Estrenos del momento", sub: "Lo último que ha estrenado TMDB", html: (estrenosRows ?? []).map(backdropCard).join("") },
    { t: "Ciencia ficción y fantasía", sub: "Viajes imposibles, mundos alternos y futuros cercanos", html: (scifi ?? []).map(titleCard).join("") },
    { t: "Acción y aventura", sub: "Adrenalina de principio a fin", html: (accion ?? []).map(titleCard).join("") },
    { t: "Series del catálogo", sub: "Maratones garantizados", html: (series ?? []).map(titleCard).join("") },
    { t: "Clásicos de los 90", sub: "La década que nos hizo cinéfilos", html: (noventa ?? []).map(titleCard).join("") },
    { t: "Últimas incorporadas", sub: "Acabadas de entrar en la caché de GestMeta", html: (recent ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria que cambia en cada visita", html: shuffled.map(titleCard).join("") },
  ];
  const contenedor = $("#home-rows");
  contenedor.innerHTML = secciones.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $$("#home-rows .row-section").forEach((sec) => {
    bindCards(sec, ctx.goTitle, ctx.goPerson);
    addRowArrows(sec);
  });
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
