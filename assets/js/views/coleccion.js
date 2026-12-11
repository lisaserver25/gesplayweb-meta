// MetaGest — vista de colección/saga (todas sus películas ordenadas por año)
import { coleccionTitulos } from "../api.js?v=21";
import { esc, yearOf, scoreRing, titleCard, bindCards } from "../ui.js?v=21";

const $ = (sel, root = document) => root.querySelector(sel);

export async function renderColeccion(app, ctx, id) {
  app.innerHTML = `<div class="loading" style="padding:60px">Cargando colección…</div>`;
  const rows = await coleccionTitulos(id);
  if (!rows.length) { app.innerHTML = `<div class="loading">Colección no encontrada.</div>`; return; }
  const nombre = rows[0].collection_name || "Colección";
  const notas = rows.map((r) => Number(r.vote_average)).filter((v) => v > 0);
  const nota = notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : null;
  app.innerHTML = `
    <div class="page-head">
      <div class="crumbs"><a href="/" data-link>Inicio</a> › Colección</div>
      <h1>${esc(nombre)}</h1>
      <p class="muted">${rows.length} títulos${nota ? ` · nota media ${nota}` : ""}${rows[0].year ? ` · ${esc(String(rows[0].year))} — ${esc(String(Math.max(...rows.map((r) => Number(r.year) || 0))))}` : ""}</p>
    </div>
    <div class="cards grid" id="colGrid">${rows.map(titleCard).join("")}</div>`;

  // Reparar títulos: la vista trae collection_name en cada fila
  $$("#colGrid .card").forEach((el, i) => {
    el.addEventListener("click", () => ctx.goTitle(rows[i].kind, rows[i].tmdb_id));
  });
  // bindCards genérico no hace falta; los data attr ya están puestos arriba
  void bindCards; void scoreRing; void yearOf;
  document.title = `${nombre} — MetaGest`;
}
