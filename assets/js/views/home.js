// MetaGest — vista de inicio (billboard rotatorio + bento en vivo + filas)
const apiBase = "https://yryfhofkzlqrsscjjxlp.supabase.co";
const pubHeaders = () => { const K = "sb_publishable_jpIsfI0oKCQzBbGw0r1QSg_g23LggWL"; return { apikey: K, Authorization: `Bearer ${K}` }; };
import { listTitle, estrenos, porGenero, porDecada, porKind, ensureTitle, proximosEstrenos, colecciones, coleccionPosters, coleccionLogo, rest } from "../api.js?v=26";
import { esc, titleCard, bindCards, rowSection, backdropCard, rankCard, addRowArrows, IMG, yearOf, scoreRing } from "../ui.js?v=26";

export async function renderHome(app, ctx) {
  app.innerHTML = `
    <section class="hero-dos">
      <aside class="hd-intro">
        <img src="/assets/img/logometa.png" alt="MetaGest" class="intro-logo">
        <h2>Bienvenido a <b>MetaGest</b></h2>
        <p class="intro-sub">La base de datos pública de películas y series en español de la red GestPlay:
        busca cualquier título y descubre su ficha completa para tu próxima maratón.</p>
        <div class="intro-feats">
          <span>✓ Fichas completas en español</span>
          <span>✓ Reparto y equipo</span>
          <span>✓ Tráilers</span>
          <span>✓ Colecciones y sagas</span>
          <span>✓ Categorías y géneros</span>
          <span>✓ Modo claro y oscuro</span>
        </div>
      </aside>
      <div id="hero" class="hero hd-hero">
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
    </section>
    <div class="mq-zone">
      <div class="mq-head"><img src="/assets/img/logometa.png" alt="" class="mq-mark"><span class="kicker">Películas — estrenos y novedades</span></div>
      <div class="mq" id="mqP"><div class="mq-track" id="mqTrackP"></div></div>
      <div class="mq-head"><img src="/assets/img/logometa.png" alt="" class="mq-mark"><span class="kicker">Series — lo último del catálogo</span></div>
      <div class="mq mq-rev" id="mqS"><div class="mq-track" id="mqTrackS"></div></div>
    </div>
    <div class="home-dos-col" id="dosCol">
      <div class="col-mitad" id="railsPelis"></div>
      <div class="col-mitad" id="railsSeries"></div>
    </div>`;

  // ---- datos en paralelo ----
  const [ratedTodas, estrenosPelis, votedM, accionM, randM, recentM, seriesTop, scifiS, recentS, randS] = await Promise.all([
    listTitle({ minVotes: 100, limit: 40 }),
    estrenos("movie", 14),
    listTitle({ kind: "movie", limit: 18 }),
    porGenero("Acción", "movie", 18),
    listTitle({ kind: "movie", minVotes: 20, limit: 200 }),
    listTitle({ order: "updated_at.desc.nullslast", kind: "movie", limit: 18 }),
    porKind("series", 10),
    porGenero("Ciencia ficción", "series", 12),
    listTitle({ order: "updated_at.desc.nullslast", kind: "series", limit: 20 }),
    listTitle({ kind: "series", minVotes: 20, limit: 200 }),
  ]);

  const ratedM = (ratedTodas ?? []).filter((r) => r.kind === "movie");
  const ratedS = (ratedTodas ?? []).filter((r) => r.kind === "series");
  const randMPool = (randM ?? []).filter((r) => r.kind === "movie");
  const randSPool = (randS ?? []).filter((r) => r.kind === "series");

  // ---- billboard rotatorio ----
  // 5 titulares aleatorios de un pool amplio: nunca se repite la misma tanda
  const pool = shuffle((ratedTodas ?? []).filter((r) => r.backdrop_path && r.poster_path)).slice(0, 5);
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
      // flechas para ver los otros titulares
      const arrows = document.createElement("div");
      arrows.className = "hero-arrows";
      arrows.innerHTML = `<button class="harrow harrow-prev" aria-label="Titular anterior">‹</button><button class="harrow harrow-next" aria-label="Titular siguiente">›</button>`;
      hero.appendChild(arrows);
      const paso = (dir) => heroApi.reset((actual + dir + pool.length) % pool.length);
      arrows.querySelector(".harrow-prev").addEventListener("click", (e) => { e.stopPropagation(); heroApi.para(); paso(-1); });
      arrows.querySelector(".harrow-next").addEventListener("click", (e) => { e.stopPropagation(); heroApi.para(); paso(1); });
    $("#hero").addEventListener("mouseenter", () => heroApi.para());
    $("#hero").addEventListener("mouseleave", () => heroApi.arranca());
    $("#heroExplora").onclick = () => { history.pushState({}, "", "/peliculas"); window.dispatchEvent(new PopStateEvent("popstate")); };
  } else {
    $("#heroDots").style.display = "none";
  }

  // ---- marquee automático (dos cintas en direcciones opuestas) ----
  const uniqConPoster = (arr) => {
    const vistos = new Set();
    return (arr ?? []).filter((r) => {
      const k = `${r.kind}:${r.tmdb_id}`;
      if (vistos.has(k) || !r.poster_path) return false;
      vistos.add(k);
      return true;
    });
  };
  const pelisMq = uniqConPoster([...(estrenosPelis ?? []), ...shuffle(randMPool).slice(0, 14)]).slice(0, 20);
  const seriesMq = uniqConPoster([...(recentS ?? []), ...(seriesTop ?? []), ...shuffle(randSPool).slice(0, 14)]).slice(0, 20);
  const htmlMqP = pelisMq.map(titleCard).join("");
  const htmlMqS = seriesMq.map(titleCard).join("");
  $("#mqTrackP").innerHTML = htmlMqP + htmlMqP;
  $("#mqTrackS").innerHTML = htmlMqS + htmlMqS;
  $$(".mq").forEach((m) => bindCards(m, ctx.goTitle, ctx.goPerson));

  // ---- filas ----
  const colPelis = [
    { t: "Top 10 películas", sub: "La elite según las notas", html: ratedM.slice(0, 10).map((r, i) => rankCard(r, i + 1)).join("") },
    { t: "Estrenos en cines", sub: "Lo último que ha llegado a las salas", html: (estrenosPelis ?? []).map(titleCard).join("") },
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

  // ---- próximos estrenos en España + colecciones y sagas ----
  try {
    const prox = await proximosEstrenos(18);
    if (prox.length) {
      app.insertAdjacentHTML("beforeend", rowSection("Próximos estrenos en España", "Fechas de estreno confirmadas en nuestro país", prox.map(titleCard).join("")));
      const sec = app.lastElementChild;
      bindCards(sec, ctx.goTitle, ctx.goPerson);
      addRowArrows(sec);
    }
  } catch {}
  try {
    const cols = await colecciones(14);
    if (cols.length) {
      const cardsHtml = cols.map((c) => `
        <article class="card colcard" data-col="${esc(c.collection_id)}">
          <div class="poster cover" data-cover="${esc(c.collection_id)}">
            <div class="cover-bg"></div>
            <div class="cover-fade"></div>
            <div class="col-brand" data-logo="${esc(c.collection_id)}">
              <div class="col-count">${esc(String(c.titulos))} <small>títulos</small></div>
            </div>
          </div>
          <div class="card-body">
            <div class="card-title">${esc(c.nombre.replace(/ - Colección$/i, ""))}</div>
            <div class="card-sub">${c.desde ? esc(String(c.desde)) : ""}${c.hasta && c.hasta !== c.desde ? " — " + esc(String(c.hasta)) : ""}${c.nota_media ? " · ★ " + esc(String(c.nota_media)) : ""}</div>
          </div>
        </article>`).join("");
      app.insertAdjacentHTML("beforeend", `
        <section class="row-section">
          <div class="row-head"><h2>Colecciones y sagas</h2><p class="muted" style="margin:2px 0 0;font-size:13px">Maratones por orden de estreno</p></div>
          <div class="cards scroll" id="colRow">${cardsHtml}</div>
        </section>`);
      const colRow = document.getElementById("colRow");
      colRow.querySelectorAll("[data-col]").forEach((el) => {
        el.addEventListener("click", () => ctx.go(`/coleccion/${el.dataset.col}`));
      });
      // portada (backdrop del título principal) + logo de la franquicia
      (async () => {
        for (const c of cols) {
          try {
            const sel = encodeURIComponent("backdrop_path,poster_path,kind,tmdb_id");
            const top = await (await fetch(`${apiBase}/rest/v1/metagest_public?select=${sel}&collection_id=eq.${c.collection_id}&order=vote_count.desc.nullslast&limit=1`, { headers: pubHeaders() })).json();
            const f = top?.[0];
            const card = colRow.querySelector(`[data-cover="${String(c.collection_id)}"]`);
            if (!card || !f) continue;
            const bg = IMG(f.backdrop_path, "w780") || IMG(f.poster_path, "w780");
            if (bg) card.querySelector(".cover-bg").style.backgroundImage = `url('${bg}')`;
            const logoRow = await (await fetch(`${apiBase}/rest/v1/metagest_titles_payload?select=payload->>logo&kind=eq.${f.kind}&tmdb_id=eq.${f.tmdb_id}&limit=1`, { headers: pubHeaders() })).json();
            const logo = logoRow?.[0]?.logo;
            const brand = card.querySelector(".col-brand");
            if (brand && logo) brand.innerHTML = `<img class="col-logo" src="https://image.tmdb.org/t/p/w300${logo}" alt="${esc(c.nombre)}">`;
          } catch {}
        }
      })();
    }
  } catch {}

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
