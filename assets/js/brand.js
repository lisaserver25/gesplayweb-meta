/* MetaGest — marca dinámica desde Ajustes GestPlay (gp_panel_settings.site_logos).
   Aplica el slot `meta` según el tema activo del sitio (body[data-theme]):
   favicon = clave `favicon` (fallback: cuadrado); logo de cabecera = cuadrado;
   logo del pie = horizontal.
   Fallback: los assets estáticos del sitio (logometa.png / favicon.png). */
(function () {
  "use strict";

  var EDGE = "https://yryfhofkzlqrsscjjxlp.supabase.co/functions/v1/gp-public-brand";
  var slots = null;

  function temaActual() {
    return document.body && document.body.dataset && document.body.dataset.theme === "light" ? "light" : "dark";
  }

  function tipoFavicon(url) {
    if (/\.svg(\?|#|$)/i.test(url)) return "image/svg+xml";
    if (/\.ico(\?|#|$)/i.test(url)) return "image/x-icon";
    return "image/png";
  }

  function aplicar() {
    if (!slots) return;
    var meta = slots.meta || {};
    var cuadrado = meta["square_" + temaActual()] || null;
    var horizontal = meta["horizontal_" + temaActual()] || null;
    var favicon = meta.favicon || cuadrado || null;

    if (cuadrado) {
      document.querySelectorAll("img.brand-logo").forEach(function (img) {
        img.src = cuadrado;
      });
    }
    if (horizontal) {
      document.querySelectorAll("img.footer-logo").forEach(function (img) {
        img.src = horizontal;
      });
    }
    if (favicon) {
      var link = document.querySelector("link[rel='icon']");
      if (link) {
        link.setAttribute("href", favicon);
        link.setAttribute("type", tipoFavicon(favicon));
      }
    }
  }

  function cargar() {
    try {
      fetch(EDGE, { headers: { Accept: "application/json" } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.ok && d.site_logos) {
            slots = d.site_logos;
            aplicar();
          }
        })
        .catch(function () { /* sin marca dinámica: quedan los assets estáticos */ });
    } catch (e) { /* noop */ }
  }

  // Reacción al cambio de tema claro/oscuro del sitio.
  var observador = new MutationObserver(aplicar);
  if (document.body) {
    observador.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
    cargar();
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      observador.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
      cargar();
    });
  }
})();
