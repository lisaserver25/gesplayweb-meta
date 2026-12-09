// MetaGest — helpers de render (tarjetas, anillo de nota, posters)
export const IMG = (p, size = "w342") => (p ? `https://image.tmdb.org/t/p/${size}${p}` : null);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const yearOf = (y) => (y ? String(y) : "");
export const scoreOf = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v) * 10) : null);

export function scoreRing(v, cls = "") {
  const pc = scoreOf(v);
  if (pc === null) return "";
  const color = pc >= 75 ? "#90cea1" : pc >= 50 ? "#f5c518" : "#e57373";
  return `
    <span class="score ${cls}" data-score="">
      <span class="pc" style="--pc:${pc};--pc-color:${color}"></span>
      <span style="color:${color}">${Math.round(pc / 10)}</span>
    </span>`;
}

export function titleCard(r) {
  const poster = IMG(r.poster_path, "w342");
  return `
    <article class="card" data-kind="${esc(r.kind)}" data-id="${esc(r.tmdb_id)}">
      <div class="poster">
        ${poster ? `<img loading="lazy" src="${esc(poster)}" alt="${esc(r.title)}">` : `<div class="noimg">🎬</div>`}
        <div class="shade"></div>
        ${scoreRing(r.vote_average, "on-poster")}
        <div class="card-meta">
          <div class="card-title">${esc(r.title)}</div>
          <div class="card-sub">${esc(yearOf(r.year))}</div>
        </div>
      </div>
    </article>`;
}

export function personCard(p) {
  const img = IMG(p.profile_path ?? p.profile, "w185");
  return `
    <article class="card person-card" data-person="${esc(p.id)}">
      <div class="poster">
        ${img ? `<img loading="lazy" src="${esc(img)}" alt="${esc(p.name)}">` : `<div class="noimg">👤</div>`}
        <div class="shade"></div>
        <div class="card-meta"><div class="card-title">${esc(p.name)}</div>${p.character ? `<div class="card-sub">${esc(p.character)}</div>` : ""}</div>
      </div>
    </article>`;
}

export function bindCards(root, onTitle, onPerson) {
  root.querySelectorAll("[data-kind][data-id]").forEach((el) => {
    el.addEventListener("click", () => onTitle(el.dataset.kind, el.dataset.id));
  });
  root.querySelectorAll("[data-person]").forEach((el) => {
    el.addEventListener("click", () => onPerson(el.dataset.person));
  });
}

export function rowSection(title, sub, cardsHtml, scroll = true) {
  return `
    <section class="row-section">
      <div class="row-head"><h2>${esc(title)}</h2>${sub ? `<p class="muted" style="margin:2px 0 0;font-size:13px">${esc(sub)}</p>` : ""}</div>
      <div class="cards ${scroll ? "scroll" : ""}">${cardsHtml}</div>
    </section>`;
}
