// MetaGest — router + arranque
import { renderHome } from "./views/home.js?v=18";
import { renderSearch } from "./views/search.js?v=18";
import { renderDetail } from "./views/detail.js?v=18";
import { renderPerson } from "./views/person.js?v=18";
import { catBySlug } from "../categories.js?v=18";

const app = document.getElementById("app");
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
  // Categorías: /peliculas, /series, /documentales, /infantiles, /anime, …
  const slug = path.replace(/^\//, "");
  const cat = catBySlug(slug);
  if (cat) return { name: "browse", cat, slug };
  return { name: "home" };
}

function navigate(url) {
  history.pushState({}, "", url);
  render();
}

function setActiveNav(slug) {
  document.querySelectorAll(".nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === slug);
  });
  document.querySelectorAll(".catbar a, .catbar button").forEach((a) => {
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
    const cat = route.cat ?? { kind: route.kind, label: route.kind === "movie" ? "Películas" : "Series" };
    setActiveNav(route.slug ?? route.kind ?? "");
    document.title = `${cat.label} — MetaGest`;
    renderSearch(app, ctx, { catSlug: route.slug, kind: cat.kind ?? "", page: 0, label: cat.label });
  } else if (route.name === "search") {
    setActiveNav("");
    renderSearch(app, ctx, { q: route.q, kind: route.kind, page: 0 });
  } else if (route.name === "detail") {
    setActiveNav(route.kind === "movie" ? "movie" : "series");
    renderDetail(app, ctx, route.kind, route.id);
  } else if (route.name === "person") {
    setActiveNav("");
    renderPerson(app, ctx, route.id);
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
  e.preventDefault();
  navigate(a.getAttribute("href"));
});
window.addEventListener("popstate", render);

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
