// MetaGest — vista de inicio (billboard rotatorio + dos columnas: Películas | Series)
import { listTitle, estrenos, porGenero, porKind, porDecada } from "../api.js?v=6";
import { esc, titleCard, bindCards, rowSection, backdropCard, rankCard, addRowArrows, IMG, yearOf, scoreRing } from "../ui.js?v=6";

const API_BASE = "https://yryfhofkzlqrsscjjxlp.supabase.co/functions/v1/metagest-api";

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
    <div class="home-dos-col" id="dosCol">
      <section class="col-mitad" id="colPelis">
        <div class="col-header">
          <h2 class="col-titulo">Películas</h2>
          <div class="trailer-embed" id="trailerPelis"><div class="loading">Buscando tráiler…</div></div>
        </div>
        <div id="railsPelis"></div>
      </section>
      <section class="col-mitad" id="colSeries">
        <div class="col-header">
          <h2 class="col-titulo">Series</h2>
          <div class="trailer-embed" id="trailerSeries"><div class="loading">Buscando tráiler…</div></div>
        </div>
        <div id="railsSeries"></div>
      </section>
    </div>`;

  // ---- datos (películas y series por separado, en paralelo) ----
  const [ratedTodas, estrenosPelis, votedM, accionM, randM, recentM, seriesTop, scifiS, recentS, randS] = await Promise.all([
    listTitle({ minVotes: 100, limit: 40 }),
    estrenos("movie", 12),
    listTitle({ kind: "movie", limit: 18 }),
    porGenero("Acción", "movie", 18),
    listTitle({ kind: "movie", minVotes: 20, limit: 200 }),
    listTitle({ order: "updated_at.desc.nullslast", kind: "movie", limit: 18 }),
    porKind("series", 10),
    porGenero("Ciencia ficción", "series", 12),
    listTitle({ order: "updated_at.desc.nullslast", kind: "series", limit: 18 }),
    listTitle({ kind: "series", minVotes: 20, limit: 200 }),
  ]);

  const ratedM = (ratedTodas ?? []).filter((r) => r.kind === "movie");
  const ratedS = (ratedTodas ?? []).filter((r) => r.kind === "series");
  const randMPool = (randM ?? []).filter((r) => r.kind === "movie");
  const randSPool = (randS ?? []).filter((r) => r.kind === "series");

  // ---- billboard rotatorio (8 titulares mezclando pelis y series) ----
  const pool = (ratedTodas ?? []).filter((r) => r.backdrop_path && r.poster_path).slice(0, 8);
  const capas = $$("#hero .hero-bg");
  let capaActiva = 0, actual = 0, timer = null;

  function pintaHero(r, idx) {
    const sig = capas[1 - capaActiva];
    sig.style.backgroundImage = `url('${IMG(r.backdrop_path, "original") || IMG(r.poster_path, "w780")}')`;
    sig.classList.add("activa");
    capas[capaActiva].classList.remove("activa");
    capaActiva = 1 - capaActiva;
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
  }

  if (pool.length) {
    const heroApi = {
      pinta: pintaHero,
      arranca() { if (pool.length > 1 && !timer) timer = setInterval(() => { actual = (actual + 1) % pool.length; pintaHero(pool[actual], actual); }, 9000); },
      para() { clearInterval(timer); timer = null; },
      reset(idx) { this.para(); this.pinta(pool[idx], idx); this.arranca(); },
    };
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

  // ---- columnas: Películas | Series ----
  const colPelis = [
    { t: "Top 10 películas", sub: "La elite según las notas", html: ratedM.slice(0, 10).map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Estrenos en cines", sub: "Lo último que ha llegado a las salas", html: (estrenosPelis ?? []).map(backdropCard).join("") },
    { t: "Mejor valoradas", sub: "", html: votedM.slice(0, 18).map(titleCard).join("") },
    { t: "Acción y aventura", sub: "Adrenalina de principio a fin", html: (accionM ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria en cada visita", html: shuffle(randMPool).slice(0, 18).map(titleCard).join("") },
  ];
  const colSeries = [
    { t: "Top 10 series", sub: "Las más valoradas del catálogo", html: ratedS.slice(0, 10).map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Series del catálogo", sub: "Maratones garantizados", html: (seriesTop ?? []).map(titleCard).join("") },
    { t: "Ciencia ficción", sub: "Futuros cercanos y mundos otros", html: (scifiS ?? []).map(titleCard).join("") },
    { t: "Últimas incorporadas", sub: "Recién llegadas a GestMeta", html: (recentS ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria en cada visita", html: shuffle(randSPool).slice(0, 18).map(titleCard).join("") },
  ];
  $("#railsPelis").innerHTML = colPelis.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $("#railsSeries").innerHTML = colSeries.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $$("#dosCol .row-section").forEach((sec) => {
    bindCards(sec, ctx.goTitle, ctx.goPerson);
    addRowArrows(sec);
  });

  // ---- tráilers aleatorios en las cabeceras de columna ----
  async function trailerCabecera(el, tituloBase, kind, candidatos) {
    try {
      const c = candidatos[Math.floor(Math.random() * candidatos.length)];
      const res = await fetch(`${API_BASE}/trailer/${kind === "series" ? "series" : "movie"}/${c.tmdb_id}`);
      if (!res.ok) throw new Error("sin tráiler");
      const j = await res.json();
      if (!j.key) throw new Error("sin key");
      el.innerHTML = `<div class="trailer-box"><iframe src="https://www.youtube.com/embed/${esc(j.key)}?autoplay=1&mute=1&loop=1&playlist=${esc(j.key)}&controls=0&modestbranding=1&rel=0" title="Tráiler de ${esc(c.title ?? tituloBase)}" allow="autoplay; encrypted-media" loading="lazy"></iframe></div><p class="trailer-pie">${esc(c.title ?? "")}</p>`;
    } catch {
      el.innerHTML = "";
    }
  }
  if (estrenosPelis && estrenosPelis.length) trailerCabecera($("#trailerPelis"), "Películas", "movie", estrenosPelis);
  const topSeries = (seriesTop ?? []).slice(0, 10);
  if (topSeries.length) trailerCabecera($("#trailerSeries"), "Series", "series", topSeries);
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
