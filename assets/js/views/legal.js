// MetaGest — condiciones legales y atribución
export function renderLegal(app) {
  document.title = "Condiciones legales — MetaGest";
  app.innerHTML = `
    <div class="page-head">
      <div class="crumbs"><a href="/" data-link>Inicio</a> › Condiciones legales</div>
      <h1>Condiciones legales y atribución</h1>
    </div>
    <div class="legal-body">
      <h3>Propiedad de los logos, pósters y títulos mostrados</h3>
      <p>Todos los <b>logos, pósters, imágenes, marcas, títulos, nombres y demás material gráfico o textual</b> mostrados en MetaGest son <b>propiedad de sus autores, creadores, estudios de cine, distribuidoras y legítimos propietarios</b> respectivos, tanto de las obras como de las franquicias, sagas y marcas registradas que puedan aparecer.</p>
      <p>MetaGest <b>no reclama ningún derecho de propiedad</b> sobre dichos elementos. Este sitio muestra esa información <b>exclusivamente con fines identificativos e informativos</b> — para identificar de forma clara y correcta cada obra y facilitar su búsqueda — de manera no comercial, al amparo del uso referencial que permite el dominio público y respetando en todo momento los derechos de autor y de marca.</p>
      <h3>Atribución de los metadatos</h3>
      <p>Los metadatos de este sitio proceden de <a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a> en español, con identificadores de IMDb y TheTVDB traducidos vía TMDB.</p>
      <p class="muted">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <h3>Contenido excluido</h3>
      <p>MetaGest excluye activamente de su buscador y de todas sus secciones cualquier contenido pornográfico o para adultos, aunque figure en catálogos de terceros.</p>
      <h3>Solicitud de retirada o corrección</h3>
      <p>Si eres titular de derechos y deseas la <b>retirada o corrección</b> de cualquier contenido mostrado, contacta con el administrador de la plataforma GestPlay y se atenderá de inmediato.</p>
    </div>`;
}
