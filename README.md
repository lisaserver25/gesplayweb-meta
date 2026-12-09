# MetaGest — meta.gestplay.pro

Web pública de **MetaGest**, la caché global de metadatos de GestPlay (en
español). Sitio 100% estático (HTML/CSS/JS sin build) + API de lectura en
Supabase Functions.

## Qué muestra

- **Buscador por título** (películas y series, con filtro por tipo y paginación)
- **Descubrimiento**: al azar, mejor valoradas, más votadas, últimas incorporadas
- **Ficha** de cada título: sinopsis es-ES, géneros, estudios, certificación, año, nota
- **Plataformas**: en qué plataformas GestPlay está disponible cada título (nodo + biblioteca)
- Estadísticas globales del catálogo

## Arquitectura

```
meta.gestplay.pro (Cloudflare Pages, este repo, sitio estático)
        │  fetch
        ▼
https://…supabase.co/functions/v1/metagest-api   ← edge de SOLO LECTURA
        │  service role (la caché tiene RLS sin políticas: este edge es
        ▼  el único camino público; jamás expone account_id ni rutas)
repromax_tmdb_cache (MetaGest) + gestplay_vod_items/libraries/nodes
```

### API (edge `metagest-api` en el repo gestlisa_new)

- `GET /stats` — totales (películas, series, plataformas, última actualización)
- `GET /platforms` — plataformas activas y sus bibliotecas
- `GET /search?q=&kind=movie|series&page=&limit=` — búsqueda por título
- `GET /discover/random|rated|voted|recent?limit=&kind=` — descubrimiento
- `GET /title/:kind/:tmdb_id` — ficha completa + plataformas

Solo campos públicos: título, año, sinopsis, póster, géneros, estudios,
certificación, nota/votos y nombres de plataforma+biblioteca. Nunca emails,
account_id, rutas de ficheros ni credenciales.

### Actualización de datos

La caché se enriquece con el agente TMDB es-ES (`rm-cron-tmdb-refresh`),
ingesta de bibliotecas (`metagest-api` lee `in_use=true`) y backfill de
`vote_count` (`deploy/_metagest_backfill_votecount_20261209.mjs`).

## Despliegue

1. **Cloudflare Pages** → conectar este repo (framework: None, salida: `/`).
2. **Dominio**: en el proyecto Pages → Custom domains → `meta.gestplay.pro`
   (la zona `gestplay.pro` ya vive en Cloudflare; el registro lo crea Pages).
3. Los cambios se publican solos con cada push a `main`.

## Atribución

Datos de metadatos por [TMDB](https://www.themoviedb.org/); identificadores de
IMDb y TheTVDB traducidos vía TMDB. This product uses the TMDB API but is not
endorsed or certified by TMDB.

## Publicar cambios (web estática)

Desde la raíz del repo:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File deploy\publicar.ps1
```

Sube `index.html`, `assets` y `robots.txt` a producción (meta.gestplay.pro),
aplica permisos y verifica que responde con el título correcto. Requiere
`deploy\.deploy.local.json` (gitignored) con el acceso SSH del servidor.
