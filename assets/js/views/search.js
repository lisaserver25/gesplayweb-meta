// MetaGest — vista de búsqueda / catálogo / categoría
import { rest, restQs, searchTitle, listCategory, ensureSearch } from "../api.js?v=23";
import { esc, titleCard, bindCards } from "../ui.js?v=23";
import { catBySlug } from "../categories.js?v=23";

// Categorías que aparecen como chips sobre el catálogo
const CHIPS = ["documentales", "infantiles", "anime", "programas-tv"];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// opts: { q, kind, catSlug, page, label }
export function renderSearch(app, ctx, opts = {}) {
  const { q = "", kind = "", page = 0 } = opts;
  const cat = opts.catSlug ? catBySlug(opts.catSlug) ?? null : null;
  const isCatalog = (!q || q === "*") && cat === null;
  const label = opts.label || (cat ? cat.label : (isCatalog ? "Catálogo" : (q === "*" ? "Catálogo" : `Resultados para «${esc(q)}»`)));

  app.innerHTML = `
    <div class="page-head"><h1><img src="/assets/img/logometa.png" alt="" class="page-mark">${esc(label)}</h1></div>
    <div class="search-meta">
      <div class="chips" id="catChips">
        <button data-cat="" ${cat === null ? 'class="active"' : ""}>Todo</button>
        ${CHIPS.map((slug) => {
          const c = catBySlug(slug);
          return c ? `<button data-cat="${esc(c.slug)}" ${cat?.slug === c.slug ? 'class="active"' : ""}>${esc(c.label)}</button>` : "";
        }).join("")}
      </div>
      <div class="chips" id="kindChips">
        <button data-k="" ${kind === "" ? 'class="active"' : ""}>Todo</button>
        <button data-k="movie" ${kind === "movie" ? 'class="active"' : ""}>Películas</button>
        <button data-k="series" ${kind === "series" ? 'class="active"' : ""}>Series</button>
      </div>
      <span class="muted" id="searchInfo" style="font-size:12.5px"></span>
    </div>
    <div class="cards grid" id="searchResults"><div class="loading">Cargando…</div></div>
    <div class="loadmore"><button id="loadMore" hidden>Cargar más</button></div>`;

  const state = { q, kind, cat, page, loading: false, hasMore: false };
  const holder = $("#searchResults");
  const info = $("#searchInfo");
  const moreBtn = $("#loadMore");

  async function fetchRows() {
    const limit = 48;
    if (state.cat) return listCategory(state.cat, state.page, limit);
    if (isCatalog) {
      const p = {
        select: "*",
        order: "vote_count.desc.nullslast,vote_average.desc.nullslast",
        limit: String(limit), offset: String(state.page * limit),
        poster_path: "not.is.null",
      };
      if (state.kind) p.kind = `eq.${state.kind}`;
      return rest("metagest_public", p);
    }
    return searchTitle(state.q, state.kind || null, state.page, limit);
  }

  // MetaGest primero; si no está, los agentes (TMDB) lo incorporan en vivo.
  async function load(reset) {
    if (state.loading) return;
    state.loading = true;
    moreBtn.hidden = true;
    if (reset) holder.innerHTML = `<div class="loading">Cargando…</div>`;
    try {
      let rows = await fetchRows();
      let deAgentes = false;
      if (reset && !isCatalog && !state.cat && rows.length === 0) {
        holder.innerHTML = `<div class="loading">No estaba en MetaGest — buscando en los agentes…</div>`;
        rows = await ensureSearch(state.q, state.kind || null);
        deAgentes = true;
      }
      if (reset) {
        holder.innerHTML = rows.length ? "" : `<div class="loading">Sin resultados para «${esc(q)}».</div>`;
      }
      holder.insertAdjacentHTML("beforeend", rows.map(titleCard).join(""));
      bindCards(holder, ctx.goTitle, ctx.goPerson);
      if (deAgentes && rows.length) {
        holder.insertAdjacentHTML("afterbegin", `<div class="loading" style="grid-column:1/-1">Nuevos en MetaGest, traídos de TMDB — abre su ficha para completarla</div>`);
      }
      state.hasMore = !deAgentes && rows.length >= 48;
      moreBtn.hidden = !state.hasMore;
      info.textContent = rows.length ? `Página ${state.page + 1}` : "";
    } catch (e) {
      if (reset) holder.innerHTML = `<div class="loading">Error: ${esc(e.message)}</div>`;
      else {
        holder.innerHTML = `<div class="loading">Error al cargar: ${esc(e.message)} — pulsa «Cargar más» para reintentar.</div>`;
        state.hasMore = true;
      }
    } finally { state.loading = false; }
  }

  $$("#kindChips button").forEach((b) => b.addEventListener("click", () => {
    $$("#kindChips button").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    state.kind = b.dataset.k;
    state.page = 0;
    load(true);
  }));
  $$("#catChips button").forEach((b) => b.addEventListener("click", () => {
    const slug = b.dataset.cat;
    const target = slug ? `/${slug}` : (state.q ? `/search?q=${encodeURIComponent(state.q)}` : "/peliculas");
    ctx.go(target);
  }));
  moreBtn.addEventListener("click", () => { state.page += 1; load(false); });

  load(page === 0);
}
