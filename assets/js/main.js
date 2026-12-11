// MetaGest — router + arranque
import { renderHome } from "./views/home.js?v=25";
import { renderSearch } from "./views/search.js?v=25";
import { renderDetail } from "./views/detail.js?v=25";
import { renderPerson } from "./views/person.js?v=25";
import { renderColeccion } from "./views/coleccion.js?v=25";
import { renderLegal } from "./views/legal.js?v=25";
import { catBySlug, LEGACY } from "./categories.js?v=25";

const app = document.getElementById("app");
// Tema claro/oscuro (por defecto oscuro; se recuerda la elección)
function aplicaTema(t) {
  document.body.dataset.theme = t;
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = t === "light" ? "🌙" : "☀️";
}
const temaGuardado = localStorage.getItem("metagest-tema");
aplicaTema(temaGuardado ?? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
document.getElementById("themeToggle")?.addEventListener("click", () => {
  const nuevo = document.body.dataset.theme === "light" ? "dark" : "light";
  localStorage.setItem("metagest-tema", nuevo);
  aplicaTema(nuevo);
});
// Nunca más página en blanco silenciosa: los errores se muestran en pantalla.
window.addEventListener("error", (e) => {
  const el = document.getElementById("app");
  if (el && !el.innerHTML.trim()) {
    el.innerHTML = `<div class="loading">Error al cargar: ${String(e.message ?? "desconocido").slice(0, 200)}</div>`;
  }
});
window.addEventListener("unhandledrejection", (e) => {
  const el = document.getElementById("app");
  if (el && !el.innerHTML.trim()) {
    el.innerHTML = `<div class="loading">Error al cargar: ${String(e.reason?.message ?? e.reason ?? "desconocido").slice(0, 200)}</div>`;
  }
});
const ctx = {
  goTitle: (kind, id) => navigate(`/${kind}/${id}`),
  goPerson: (id) => navigate(`/person/${id}`),
  go: (url) => navigate(url),
};

function parseRoute() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const search = new URLSearchParams(location.search);
  const q = search.get("q");
  const kindFilter = search.get("kind");
  let m;
  if (path === "/" || path === "/index.html") return { name: "home" };
  if (path === "/search") return { name: "search", q: q ?? "", kind: kindFilter ?? "" };
  if ((m = path.match(/^\/(movie|series)\/(\d+)$/))) return { name: "detail", kind: m[1], id: m[2] };
  if ((m = path.match(/^\/person\/(\d+)$/))) return { name: "person", id: m[1] };
  if ((m = path.match(/^\/coleccion\/(\d+)$/))) return { name: "coleccion", id: m[1] };
  if (path === "/legal") return { name: "legal" };
  // Categorías por slug (menús desplegables) + redirecciones de slugs antiguos
  const slug = path.replace(/^\//, "");
  const resolved = catBySlug(slug) ? slug : (LEGACY[slug] ?? null);
  const cat = resolved ? catBySlug(resolved) : null;
  if (cat) return { name: "browse", cat, slug: resolved, grupo: cat.grupo ?? resolved };
  return { name: "home" };
}

function navigate(url) {
  history.pushState({}, "", url);
  render();
}

function setActiveNav(slug) {
  document.querySelectorAll(".mainnav [data-slug]").forEach((a) => {
    a.classList.toggle("active", (a.dataset.slug ?? "") === slug);
  });
}

function render() {
  const route = parseRoute();
  window.scrollTo({ top: 0 });
  if (route.name === "home") {
    setActiveNav("home");
    document.title = "MetaGest — La base de datos de películas y series";
    renderHome(app, ctx);
  } else if (route.name === "browse") {
    setActiveNav(route.grupo);
    document.title = `${route.cat.label} — MetaGest`;
    renderSearch(app, ctx, { catSlug: route.slug, kind: route.cat.kind ?? "", page: 0, label: route.cat.label });
  } else if (route.name === "search") {
    setActiveNav("");
    renderSearch(app, ctx, { q: route.q, kind: route.kind, page: 0 });
  } else if (route.name === "detail") {
    setActiveNav(route.kind === "movie" ? "movie" : "series");
    renderDetail(app, ctx, route.kind, route.id);
  } else if (route.name === "person") {
    setActiveNav("");
    renderPerson(app, ctx, route.id);
  } else if (route.name === "coleccion") {
    setActiveNav("");
    renderColeccion(app, ctx, route.id);
  } else if (route.name === "legal") {
    setActiveNav("");
    renderLegal(app);
  }
}

// El buscador de la cabecera navega a /search?q=…
const input = document.getElementById("searchInput");
let timer = null;
input.addEventListener("input", () => {
  const q = input.value.trim();
  clearTimeout(timer);
  if (q.length < 2) return;
  timer = setTimeout(() => {
    navigate(`/search?q=${encodeURIComponent(q)}`);
    input.focus();
  }, 350);
});
document.getElementById("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (q.length >= 2) navigate(`/search?q=${encodeURIComponent(q)}`);
});

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-link]");
  if (!a) return;
  // Si el enlace es la cabecera de un desplegable, el primer toque/clic abre
  // el submenú y NO navega; los enlaces del submenú navegan con normalidad.
  const drop = a.closest(".drop");
  if (drop && a.classList.contains("drop-toggle")) {
    const estabaAbierto = drop.classList.contains("open");
    document.querySelectorAll(".drop.open").forEach((d) => d.classList.remove("open"));
    if (!estabaAbierto) {
      drop.classList.add("open");
      e.preventDefault();
      return;
    }
  }
  if (!drop) document.querySelectorAll(".drop.open").forEach((d) => d.classList.remove("open"));
  e.preventDefault();
  navigate(a.getAttribute("href"));
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".drop")) document.querySelectorAll(".drop.open").forEach((d) => d.classList.remove("open"));
});

// Gracia de cierre: al salir con el ratón del desplegable espera 250 ms antes
// de cerrar (evita que se cierre al mover el cursor hacia los items).
document.querySelectorAll(".drop").forEach((drop) => {
  let closeTimer = null;
  drop.addEventListener("mouseenter", () => {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    if (window.matchMedia("(hover: hover) and (min-width: 901px)").matches) drop.classList.add("open");
  });
  drop.addEventListener("mouseleave", () => {
    if (!window.matchMedia("(hover: hover) and (min-width: 901px)").matches) return;
    closeTimer = setTimeout(() => drop.classList.remove("open"), 250);
  });
});
window.addEventListener("popstate", () => {
  document.querySelectorAll(".drop.open").forEach((d) => d.classList.remove("open"));
  render();
});

// Modal de tráiler a pantalla grande (lo usan home y ficha)
window.__mgTrailer = function (key) {
  if (!key) return;
  const ov = document.createElement("div");
  ov.className = "trailer-modal";
  ov.innerHTML = `
    <div class="tm-box">
      <button class="tm-close" aria-label="Cerrar">✕</button>
      <iframe src="https://www.youtube.com/embed/${key}?autoplay=1&rel=0" title="Tráiler" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>
    </div>`;
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".tm-close")) ov.remove(); });
  document.body.appendChild(ov);
};
render();
