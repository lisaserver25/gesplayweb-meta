// MetaGest — vista de inicio (billboard rotatorio + bento en vivo + filas)
import { listTitle, estrenos, porGenero, porDecada, porKind, stats, ensureTitle } from "../api.js?v=10";
import { esc, titleCard, bindCards, rowSection, backdropCard, rankCard, addRowArrows, IMG, yearOf, scoreRing } from "../ui.js?v=10";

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
            <button class="btn btn-ghost" id="heroTrailer">Ver tráiler</button>
            <button class="btn btn-ghost" id="heroExplora">Explorar el catálogo</button>
          </div>
        </div>
        <div class="hero-poster" id="heroPoster"></div>
      </div>
      <div class="hero-dots" id="heroDots"></div>
    </div>
    <div class="bento wrap" id="bento">
      <div class="bento-item b-grande" id="bentoDestacado"></div>
      <div class="bento-item b-stats">
        <span class="kicker">GestMeta en vivo</span>
        <div class="stats-grid">
          <div class="stat"><b id="stPelis">—</b><span>películas</span></div>
          <div class="stat"><b id="stSeries">—</b><span>series</span></div>
          <div class="stat"><b id="stPlataformas">—</b><span>plataformas</span></div>
        </div>
        <p class="muted" id="stActualizado">Consultando la caché…</p>
      </div>
      <div class="bento-item b-scifi" id="bentoScifi"></div>
      <div class="bento-item b-estreno" id="bentoEstreno"></div>
    </div>
    <div class="home-dos-col" id="dosCol">
      <div class="col-mitad" id="railsPelis"></div>
      <div class="col-mitad" id="railsSeries"></div>
    </div>`;

  // ---- datos en paralelo ----
  const [ratedTodas, estrenosPelis, votedM, accionM, randM, recentM, seriesTop, scifiS, recentS, randS, st] = await Promise.all([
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
    stats().catch(() => null),
  ]);

  const ratedM = (ratedTodas ?? []).filter((r) => r.kind === "movie");
  const ratedS = (ratedTodas ?? []).filter((r) => r.kind === "series");
  const randMPool = (randM ?? []).filter((r) => r.kind === "movie");
  const randSPool = (randS ?? []).filter((r) => r.kind === "series");

  // ---- billboard rotatorio ----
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
    overviewEsDe(r).then((ov) => { if (actual === idx && ov) $("#heroOverview").textContent = ov; });
    $("#heroPoster").innerHTML = IMG(r.poster_path, "w342") ? `<img src="${esc(IMG(r.poster_path, "w342"))}" alt="${esc(r.title)}">` : "";
    $("#heroGo").onclick = () => ctx.goTitle(r.kind, r.tmdb_id);
    $("#heroTrailer").onclick = async () => {
      const res = await fetch(`https://yryfhofkzlqrsscjjxlp.supabase.co/functions/v1/metagest-api/trailer/${r.kind === "series" ? "series" : "movie"}/${r.tmdb_id}`);
      const j = res.ok ? await res.json() : null;
      if (window.__mgTrailer && j?.key) window.__mgTrailer(j.key);
    };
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

  // ---- bento en vivo ----
  if (st) {
    $("#stPelis").textContent = Number(st.peliculas ?? 0).toLocaleString("es-ES");
    $("#stSeries").textContent = Number(st.series ?? 0).toLocaleString("es-ES");
    $("#stPlataformas").textContent = st.plataformas ?? 0;
    $("#stActualizado").textContent = st.actualizado ? "Caché actualizada: " + new Date(st.actualizado).toLocaleString("es-ES") : "";
  } else {
    $("#stActualizado").textContent = "Estadísticas no disponibles en este momento.";
  }
  const destacado = ratedM[0] ?? ratedS[0] ?? null;
  if (destacado) {
    $("#bentoDestacado").innerHTML = `
      <span class="kicker">Destacado en GestMeta</span>
      ${backdropCard(destacado)}
      <p class="bento-pie">${esc(destacado.title ?? "")} · ${esc(destacado.year ? String(destacado.year) : "")}</p>`;
    bindCards($("#bentoDestacado"), ctx.goTitle, ctx.goPerson);
  }
  const estreno0 = (estrenosPelis ?? [])[0];
  if (estreno0) {
    $("#bentoEstreno").innerHTML = `
      <span class="kicker">Estreno destacado</span>
      ${backdropCard(estreno0)}
      <p class="bento-pie">${esc(estreno0.title ?? "")} · ${esc(String(estreno0.fecha_estreno_es ?? "").split("-").reverse().join("/"))}</p>`;
    bindCards($("#bentoEstreno"), ctx.goTitle, ctx.goPerson);
  }
  const scifi0 = (scifiS ?? [])[0];
  if (scifi0) {
    $("#bentoScifi").innerHTML = `
      <span class="kicker">Ciencia ficción</span>
      ${titleCard(scifi0)}
      <p class="bento-pie">Explora todo el género en el catálogo</p>`;
    bindCards($("#bentoScifi"), ctx.goTitle, ctx.goPerson);
  }

  // ---- filas ----
  const colPelis = [
    { t: "Top 10 películas", sub: "La elite según las notas", html: ratedM.slice(0, 10).map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Estrenos en cines", sub: "Lo último que ha llegado a las salas", html: (estrenosPelis ?? []).map(backdropCard).join("") },
    { t: "Mejor valoradas", sub: "Las notas más altas del catálogo", html: ratedM.slice(10, 28).map(titleCard).join("") },
    { t: "Acción y aventura", sub: "Adrenalina de principio a fin", html: (accionM ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria en cada visita", html: shuffle(randMPool).slice(0, 18).map(titleCard).join("") },
  ];
  const colSeries = [
    { t: "Top 10 series", sub: "Las más valoradas del catálogo", html: ratedS.slice(0, 10).map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Series del catálogo", sub: "Maratones garantizados", html: (seriesTop ?? []).map(titleCard).join("") },
    { t: "Ciencia ficción", sub: "Futuros cercanos y mundos otros", html: (scifiS ?? []).slice(1).map(titleCard).join("") },
    { t: "Últimas incorporadas", sub: "Recién llegadas a GestMeta", html: (recentS ?? []).map(titleCard).join("") },
    { t: "Para descubrir", sub: "Una selección aleatoria en cada visita", html: shuffle(randSPool).slice(0, 18).map(titleCard).join("") },
  ];
  $("#railsPelis").innerHTML = colPelis.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $("#railsSeries").innerHTML = colSeries.map((s) => rowSection(s.t, s.sub, s.html)).join("");
  $$("#dosCol .row-section").forEach((sec) => {
    bindCards(sec, ctx.goTitle, ctx.goPerson);
    addRowArrows(sec);
  });

  // ---- cabeceras con tráiler aleatorio (no bloquea el render de las filas) ----
  montaTrailerCol("railsPelis", "Películas", (randMPool.length ? randMPool : ratedM).filter((r) => r.backdrop_path || r.poster_path));
  montaTrailerCol("railsSeries", "Series", (randSPool.length ? randSPool : ratedS).filter((r) => r.backdrop_path || r.poster_path));
}

const ovHeroCache = new Map();
async function overviewEsDe(r) {
  const key = `${r.kind}:${r.tmdb_id}`;
  if (ovHeroCache.has(key)) return ovHeroCache.get(key);
  let ov = String(r.overview_es ?? "").trim();
  try {
    const j = await ensureTitle(r.kind, r.tmdb_id);
    const cand = String(j?.payload?.overview ?? "").trim();
    if (cand) ov = cand;
  } catch {}
  ovHeroCache.set(key, ov);
  return ov;
}

function montaTrailerCol(colId, titulo, candidatos) {  const col = document.getElementById(colId);
  if (!col) return;
  col.insertAdjacentHTML("afterbegin", `
    <div class="col-header">
      <div class="col-titulo">${esc(titulo)}</div>
      <div id="${colId}-trailer"><span class="muted">Buscando tráiler…</span></div>
    </div>`);
  (async () => {
    const slot = document.getElementById(colId + "-trailer");
    for (let i = 0; i < 6; i++) {
      const r = candidatos[Math.floor(Math.random() * candidatos.length)];
      if (!r) break;
      try {
        const res = await fetch(`https://yryfhofkzlqrsscjjxlp.supabase.co/functions/v1/metagest-api/trailer/${r.kind === "series" ? "series" : "movie"}/${r.tmdb_id}`);
        if (res.ok) {
          const j = await res.json();
          if (j?.key) {
            if (!slot) return;
            slot.innerHTML = `
              <div class="trailer-embed"><iframe src="https://www.youtube-nocookie.com/embed/${esc(j.key)}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&loop=1&playlist=${esc(j.key)}" title="Tráiler: ${esc(r.title)}" allow="autoplay; encrypted-media" loading="lazy"></iframe></div>
              <div class="trailer-pie" role="button" tabindex="0">Tráiler: ${esc(r.title)}${yearOf(r.year) ? " (" + esc(yearOf(r.year)) + ")" : ""}</div>`;
            slot.querySelector(".trailer-pie").addEventListener("click", () => window.__mgTrailer && window.__mgTrailer(j.key));
            return;
          }
        }
      } catch {}
    }
    if (slot) slot.remove();
  })();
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
