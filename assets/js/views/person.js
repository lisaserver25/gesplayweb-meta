// MetaGest — vista de persona (biografía + filmografía)
import { getPerson, ensurePerson } from "../api.js?v=4";
import { esc, IMG, titleCard, bindCards } from "../ui.js?v=4";

const $ = (sel, root = document) => root.querySelector(sel);

export async function renderPerson(app, ctx, id) {
  app.innerHTML = `<div class="loading" style="padding:60px">Cargando persona…</div>`;
  let rows = await getPerson(id);
  if (!rows?.[0]) {
    // No está en GestMeta: descarga bajo demanda desde TMDB (queda cacheada) y se muestra.
    try { const j = await ensurePerson(id); rows = j?.persona ? [j.persona] : []; } catch { rows = []; }
  }
  const p = rows?.[0];
  if (!p) { app.innerHTML = `<div class="loading">Persona no encontrada.</div>`; return; }

  const photo = IMG(p.profile_path, "w342");
  const credits = Array.isArray(p.credits) ? p.credits : [];
  const known = credits.slice(0, 12);
  const life = [p.birthday ? `Nacimiento: ${fmt(p.birthday)}` : null, p.place_of_birth ? `Lugar: ${p.place_of_birth}` : null]
    .filter(Boolean).join("<br>");

  app.innerHTML = `
    <div class="crumbs" style="margin-top:10px"><a href="/" data-link>Inicio</a> › Persona</div>
    <section class="person-hero">
      <div class="pphoto">${photo ? `<img src="${esc(photo)}" alt="${esc(p.name)}">` : `<div class="noimg" style="display:flex;align-items:center;justify-content:center;height:100%;color:#3b5a80;font-size:44px">👤</div>`}</div>
      <div class="pinfo">
        <h1>${esc(p.name)}</h1>
        ${p.known_for_department ? `<p class="muted" style="margin:8px 0 0">${esc(deptEs(p.known_for_department))}</p>` : ""}
        ${life ? `<div class="facts" style="margin-top:14px">${life}</div>` : ""}
        ${p.biography ? `<h3 style="margin:18px 0 8px">Biografía</h3><p class="bio">${esc(shortBio(p.biography))}<span id="bioMore" class="muted" style="cursor:pointer;text-decoration:underline"> … leer más</span></p>` : ""}
      </div>
    </section>
    ${known.length ? `<h3 style="margin:30px 0 12px">Conocido por</h3><div class="cards scroll" id="knownFor">${known.map(titleCardMini).join("")}</div>` : ""}
    ${credits.length ? `<h3 style="margin:30px 0 8px">Filmografía</h3><div id="filmList">${credits.map((c, i) => filmItem(c, i)).join("")}</div>` : ""}`;

  const more = $("#bioMore");
  if (more) more.addEventListener("click", () => {
    $(".bio").textContent = p.biography;
    more.remove();
  });
  $$("#knownFor .card").forEach((el) => el.addEventListener("click", () => ctx.goTitle(el.dataset.kind, el.dataset.id)));
  $$("#filmList .film-item").forEach((el) => el.addEventListener("click", () => ctx.goTitle(el.dataset.kind, el.dataset.id)));

  document.title = `${p.name} — MetaGest`;
}

function titleCardMini(c) {
  const poster = IMG(c.poster, "w185");
  return `
    <article class="card" data-kind="${esc(c.kind)}" data-id="${esc(c.id)}">
      <div class="poster">
        ${poster ? `<img loading="lazy" src="${esc(poster)}" alt="${esc(c.title)}">` : `<div class="noimg">🎬</div>`}
        <div class="shade"></div>
        <div class="card-meta">
          <div class="card-title">${esc(c.title)}</div>
          <div class="card-sub">${esc(c.year ? String(c.year) : "—")}</div>
        </div>
      </div>
    </article>`;
}

function filmItem(c, i) {
  const y = c.year ? String(c.year) : "—";
  const role = c.character ? `como ${c.character}` : (c.job ? c.job : "");
  return `
    <div class="film-item" data-kind="${esc(c.kind)}" data-id="${esc(c.id)}" style="--i:${i}">
      <div class="f-year">${esc(y)}</div>
      <div class="f-dot">${esc(c.kind === "series" ? "TV" : "★")}</div>
      <div style="min-width:0">
        <div class="f-title">${esc(c.title)}</div>
        ${role ? `<div class="f-role">${esc(role)}</div>` : ""}
      </div>
    </div>`;
}

function deptEs(d) {
  return { Acting: "Interpretación", Directing: "Dirección", Writing: "Guion", Production: "Producción", Camera: "Fotografía", Sound: "Sonido", Art: "Dirección artística", Editing: "Montaje", Crew: "Equipo", "Visual Effects": "Efectos visuales", Lighting: "Iluminación" }[d] ?? d;
}
function fmt(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}
function shortBio(b) {
  return b.length > 500 ? b.slice(0, 500) : b;
}
