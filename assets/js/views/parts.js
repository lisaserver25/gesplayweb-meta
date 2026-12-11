// MetaGest — render de tiras de personas (reparto)
import { esc, IMG } from "../ui.js?v=23";

export function renderPersonStrip(root, cast, ctx) {
  if (!root) return;
  root.innerHTML = cast.map((c) => `
    <div class="person-card" data-person="${esc(c.id)}">
      <div class="pimg">${IMG(c.profile, "w185") ? `<img loading="lazy" src="${esc(IMG(c.profile, "w185"))}" alt="${esc(c.name)}">` : `<div class="noimg">👤</div>`}</div>
      <div class="pbody"><div class="pname">${esc(c.name)}</div><div class="pchar">${esc(c.character ?? "")}</div></div>
    </div>`).join("");
  root.querySelectorAll("[data-person]").forEach((el) => {
    el.addEventListener("click", () => ctx.goPerson(el.dataset.person));
  });
}
