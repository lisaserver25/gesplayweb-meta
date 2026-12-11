// MetaGest — vista de colección/saga (todas sus películas ordenadas por año)
import { coleccionTitulos, rest, restQs } from "../api.js?v=24";
import { esc, titleCard } from "../ui.js?v=24";

const $ = (sel, root = document) => root.querySelector(sel);

export async function renderColeccion(app, ctx, id) {
  app.innerHTML = `<div class="loading" style="padding:60px">Cargando colección…</div>`;
  const rows = await coleccionTitulos(id);
  if (!rows.length) { app.innerHTML = `<div class="loading">Colección no encontrada.</div>`; return; }
  const nombre = (rows[0].collection_name || "Colección").replace(/ - Colección$/i, "");
  const notas = rows.map((r) => Number(r.vote_average)).filter((v) => v > 0);
  const nota = notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : null;
  app.innerHTML = `
    <div class="page-head">
      <div class="crumbs"><a href="/" data-link>Inicio</a> › Colección</div>
      <div id="colHeadTitle">
        <h1>${esc(nombre)}</h1>
        <p class="muted">${rows.length} títulos${nota ? ` · nota media ${nota}` : ""}${rows[0].year ? ` · ${esc(String(rows[0].year))} — ${esc(String(Math.max(...rows.map((r) => Number(r.year) || 0))))}` : ""}</p>
      </div>
    </div>
    <div class="cards grid" id="colGrid">${rows.map((r) => titleCard(r)).join("")}</div>`;

  // Logo de la franquicia (de la ficha más votada de la colección)
  const top = [...rows].sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))[0];
  if (top) {
    try {
      const payloadRows = await rest("metagest_titles_payload", { select: "payload->>logo", kind: `eq.${top.kind}`, tmdb_id: `eq.${top.tmdb_id}`, limit: "1" });
      const logo = payloadRows?.[0]?.logo;
      if (logo) {
        $("#colHeadTitle").insertAdjacentHTML("afterbegin", `<img class="col-head-logo" src="https://image.tmdb.org/t/p/w500${esc(logo)}" alt="${esc(nombre)}">`);
        const h1 = $("#colHeadTitle h1");
        if (h1) h1.style.display = "none";
      }
    } catch { /* sin logo: título de texto */ }
  }

  $$("#colGrid .card").forEach((el, i) => {
    el.addEventListener("click", () => ctx.goTitle(rows[i].kind, rows[i].tmdb_id));
  });
  document.title = `${nombre} — MetaGest`;
}
