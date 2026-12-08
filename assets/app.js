/* MetaGest — meta.gestplay.pro */
(() => {
  "use strict";

  const API = "https://yryfhofkzlqrsscjjxlp.supabase.co/functions/v1/metagest-api";
  const POSTER = (p, size = "w342") =>
    p ? `https://image.tmdb.org/t/p/${size}${p}` : null;
  const YEAR = (y) => (y ? String(y) : "—");
  const RATING = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v).toFixed(1) : null);
  const KIND_ES = { movie: "Película", series: "Serie" };
  const KIND_TAG = { movie: "Película", series: "Serie" };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    view: "home",
    search: { q: "", kind: "all", page: 1, hasMore: false, loading: false },
  };

  async function api(path) {
    const res = await fetch(`${API}${path}`);
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).detail || (await res.json()).error || ""; } catch { /* sin cuerpo */ }
      throw new Error(detail || `HTTP ${res.status}`);
    }
    return res.json();
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------- tarjetas ---------- */
  function cardHtml(r) {
    const poster = POSTER(r.poster_path, "w342");
    const rating = RATING(r.vote_average);
    return `
      <article class="card" data-kind-ref="${esc(r.kind)}" data-id="${esc(r.tmdb_id)}">
        <div class="poster">
          ${poster ? `<img loading="lazy" src="${esc(poster)}" alt="Póster de ${esc(r.title)}">` : `<div class="noimg">🎬</div>`}
          ${rating ? `<span class="rating">${esc(rating)}</span>` : ""}
          <span class="kindtag ${esc(r.kind)}">${esc(KIND_TAG[r.kind] ?? "")}</span>
        </div>
        <div class="card-body">
          <div class="card-title">${esc(r.title)}</div>
          <div class="card-year">${esc(YEAR(r.year))}</div>
        </div>
      </article>`;
  }

  function bindCards(root) {
    $$(".card", root).forEach((el) => {
      el.addEventListener("click", () => openDetail(el.dataset.kindRef, el.dataset.id));
    });
  }

  function fillRow(bucket, rows) {
    const holder = $(`[data-cards="${bucket}"]`);
    if (!holder) return;
    holder.innerHTML = rows.length
      ? rows.map(cardHtml).join("")
      : `<div class="loading">Sin títulos todavía.</div>`;
    bindCards(holder);
    const section = holder.closest(".row-section");
    if (section && !rows.length) section.style.opacity = "0.55";
  }

  /* ---------- hero ---------- */
  function renderHero(r) {
    const hero = $("#hero");
    hero.classList.remove("skeleton-hero");
    const backdrop = POSTER(r.poster_path, "w780");
    const rating = RATING(r.vote_average);
    hero.innerHTML = `
      ${backdrop ? `<img src="${esc(backdrop)}" alt="">` : ""}
      <div class="hero-body">
        <h1>${esc(r.title)}</h1>
        <div class="meta-line">
          <span class="badge-kind">${esc(KIND_ES[r.kind] ?? "")}</span>
          <span>${esc(YEAR(r.year))}</span>
          ${rating ? `<span>★ ${esc(rating)}</span>` : ""}
          ${Array.isArray(r.genres) && r.genres.length ? `<span>${esc(r.genres.slice(0, 3).join(" · "))}</span>` : ""}
        </div>
        <p class="overview">${esc(r.overview_es ?? "")}</p>
      </div>`;
    hero.onclick = () => openDetail(r.kind, r.tmdb_id);
  }

  /* ---------- stats ---------- */
  async function loadStats() {
    const strip = $("#statsStrip");
    try {
      const s = await api("/stats");
      const updated = s.actualizado ? new Date(s.actualizado).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";
      strip.innerHTML = `
        <span class="stat"><b>${Number(s.peliculas).toLocaleString("es-ES")}</b> películas</span>
        <span class="stat"><b>${Number(s.series).toLocaleString("es-ES")}</b> series</span>
        <span class="stat"><b>${Number(s.plataformas).toLocaleString("es-ES")}</b> plataformas</span>`;
      if (updated) $("#footerUpdated").textContent = ` Catálogo actualizado el ${updated}.`;
    } catch {
      strip.innerHTML = "";
    }
  }

  /* ---------- vista inicio ---------- */
  async function loadHome() {
    const buckets = ["random", "rated", "voted", "recent"];
    buckets.forEach((b) => {
      const holder = $(`[data-cards="${b}"]`);
      if (holder) holder.innerHTML = `<div class="loading">Cargando…</div>`;
    });
    const rated = await api("/discover/rated?limit=50");
    const top = (rated.results ?? []).filter((r) => r.poster_path);
    if (top.length) renderHero(top[Math.floor(Math.random() * Math.min(top.length, 25))]);
    fillRow("rated", (rated.results ?? []).slice(0, 18));
    const [voted, recent, random] = await Promise.all([
      api("/discover/voted?limit=18"),
      api("/discover/recent?limit=18"),
      api("/discover/random?limit=18"),
    ]);
    fillRow("voted", voted.results ?? []);
    fillRow("recent", recent.results ?? []);
    fillRow("random", random.results ?? []);
  }

  /* ---------- buscador ---------- */
  function setSearchView(on) {
    $("#view-home").hidden = on;
    $("#view-search").hidden = !on;
    state.view = on ? "search" : "home";
  }

  async function runSearch(reset) {
    const { q, kind } = state.search;
    if (reset) {
      state.search.page = 1;
      $("#searchResults").innerHTML = `<div class="loading">Buscando «${esc(q)}»…</div>`;
      $("#loadMoreBtn").hidden = true;
    }
    state.search.loading = true;
    try {
      const kindQ = kind === "all" ? "" : `&kind=${kind}`;
      const data = await api(`/search?q=${encodeURIComponent(q)}${kindQ}&page=${state.search.page}&limit=24`);
      const rows = data.results ?? [];
      const holder = $("#searchResults");
      const prevHtml = reset ? "" : holder.innerHTML;
      holder.innerHTML = prevHtml + (rows.length ? rows.map(cardHtml).join("") : "");
      bindCards(holder);
      if (reset && rows.length === 0) {
        holder.innerHTML = `<div class="loading">Sin resultados para «${esc(q)}». Prueba con otro título.</div>`;
      }
      state.search.hasMore = rows.length >= data.limit && state.search.page < 10;
      $("#loadMoreBtn").hidden = !state.search.hasMore;
      $("#searchTitle").textContent = `Resultados para «${q}»`;
      $("#searchInfo").textContent = `Página ${data.page}${state.search.hasMore ? " · hay más resultados" : ""}`;
    } catch (e) {
      if (reset) $("#searchResults").innerHTML = `<div class="loading">Error al buscar: ${esc(e.message)}</div>`;
    } finally {
      state.search.loading = false;
    }
  }

  let debounceTimer = null;
  const input = $("#searchInput");
  input.addEventListener("input", () => {
    const q = input.value.trim();
    clearTimeout(debounceTimer);
    if (q.length < 2) {
      if (state.view === "search") {
        setSearchView(false);
        window.scrollTo({ top: 0 });
      }
      return;
    }
    debounceTimer = setTimeout(() => {
      state.search.q = q;
      setSearchView(true);
      runSearch(true);
      window.scrollTo({ top: 0 });
    }, 350);
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q.length < 2) return;
    clearTimeout(debounceTimer);
    state.search.q = q;
    setSearchView(true);
    runSearch(true);
  });
  $$(".kindchips button").forEach((b) => {
    b.addEventListener("click", () => {
      $$(".kindchips button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.search.kind = b.dataset.kind;
      if (state.view === "search" && state.search.q.length >= 2) runSearch(true);
    });
  });
  $("#loadMoreBtn").addEventListener("click", () => {
    if (!state.search.loading) {
      state.search.page += 1;
      runSearch(false);
    }
  });

  /* ---------- plataformas ---------- */
  async function loadPlatforms() {
    const holder = $("#platformsList");
    holder.innerHTML = `<div class="loading">Cargando plataformas…</div>`;
    try {
      const data = await api("/platforms");
      const list = data.plataformas ?? [];
      holder.innerHTML = list.length
        ? list.map((p) => `
            <div class="platform-card">
              <h3>${esc(p.plataforma)}</h3>
              <div class="libs">
                ${p.bibliotecas.length
                  ? p.bibliotecas.map((l) => `<span class="lib-chip ${esc(l.tipo)}">${esc(l.nombre)} · ${esc(l.tipo)}</span>`).join("")
                  : `<span class="muted">Sin bibliotecas publicadas todavía.</span>`}
              </div>
            </div>`).join("")
        : `<div class="loading">Todavía no hay plataformas publicadas.</div>`;
    } catch (e) {
      holder.innerHTML = `<div class="loading">Error al cargar plataformas: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- navegación ---------- */
  $$("[data-nav]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const target = a.dataset.nav;
      if (target === "home") {
        setSearchView(false);
        $("#view-platforms").hidden = true;
        $("#view-home").hidden = false;
        state.view = "home";
      } else if (target === "platforms") {
        $("#view-home").hidden = true;
        $("#view-search").hidden = true;
        $("#view-platforms").hidden = false;
        state.view = "platforms";
        loadPlatforms();
      }
      $$(".nav a").forEach((x) => x.classList.toggle("active", x.dataset.nav === target));
      window.scrollTo({ top: 0 });
    });
  });

  /* ---------- modal ficha ---------- */
  const modal = $("#modal");
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
  }
  $$("[data-close]", modal).forEach((el) => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  async function openDetail(kind, id) {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("#modalBody").innerHTML = `<div class="loading">Cargando ficha…</div>`;
    try {
      const data = await api(`/title/${kind}/${id}`);
      const t = data.titulo ?? {};
      const poster = POSTER(t.poster_path, "w342");
      const rating = RATING(t.vote_average);
      const plats = data.plataformas ?? [];
      $("#modalBody").innerHTML = `
        <div class="detail-hero">
          <div class="poster">${poster ? `<img src="${esc(poster)}" alt="Póster de ${esc(t.title)}">` : `<div class="noimg" style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:34px;">🎬</div>`}</div>
          <div>
            <h2>${esc(t.title)}</h2>
            <div class="detail-meta">
              <span class="badge-kind" style="background:rgba(110,231,183,0.2);color:var(--mint);padding:2px 10px;border-radius:999px;font-weight:700;font-size:12px;">${esc(KIND_ES[t.kind] ?? "")}</span>
              <span>${esc(YEAR(t.year))}</span>
              ${t.runtime ? `<span>${t.runtime} min</span>` : ""}
              ${rating ? `<span class="rating-inline">★ ${esc(rating)}</span>` : ""}
              ${Number.isFinite(Number(t.vote_count)) && Number(t.vote_count) > 0 ? `<span>${Number(t.vote_count).toLocaleString("es-ES")} votos</span>` : ""}
              ${t.cert ? `<span class="cert">${esc(t.cert)}</span>` : ""}
            </div>
            ${(Array.isArray(t.genres) && t.genres.length) ? `<div class="chips">${t.genres.map((g) => `<span class="chip">${esc(g)}</span>`).join("")}</div>` : ""}
            ${(Array.isArray(t.studios) && t.studios.length) ? `<div class="chips">${t.studios.slice(0, 3).map((g) => `<span class="chip studio">${esc(g)}</span>`).join("")}</div>` : ""}
          </div>
        </div>
        <div class="detail-body">
          <h3>Sinopsis</h3>
          <p class="overview">${esc(t.overview_es || "Sin sinopsis disponible.")}</p>
          <h3>Disponible en</h3>
          <div class="plat-list">
            ${plats.length
              ? plats.map((p) => `
                  <div class="plat-item">
                    <div>
                      <div class="p-name">${esc(p.plataforma)}</div>
                      <div class="p-lib">Biblioteca: ${esc(p.biblioteca)}</div>
                    </div>
                    <span class="p-type">${esc(p.tipo)}</span>
                  </div>`).join("")
              : `<p class="plat-empty">Este título aún no está publicado en ninguna plataforma.</p>`}
          </div>
        </div>`;
    } catch (e) {
      $("#modalBody").innerHTML = `<div class="loading" style="padding:24px;">No se pudo cargar la ficha: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- arranque ---------- */
  loadStats();
  loadHome();
})();
