# MoroGames Hub

Portal público de tres juegos (GitHub Pages o portable USB):

- **Casi Casi** — trivia táctil
- **Find The Location (FTL)** — mapa geográfico
- **Tutti Quanti** — abecedario bajo presión

Sitio: https://dcolombres.github.io/hub/

## Estructura

- `index.html` — hub con accesos y récords
- `shared/` — tokens, fuentes locales, iconos, modo web/portable, texto seguro y puerta de admin
- `casi-casi/`, `ftl/`, `tq/` — un juego cada una (`index.html`, `admin.html`, `db.js`, `records.js`, `utils.js`)
- `DEPLOY.md` — publicación en GitHub Pages
- `scripts/package-web.sh` — zip limpio si hace falta otro hosting
- `docs/` — informe de revisión y plan de trabajo (interno; no entra al sitio publicado)

## Modos

| | Web (`http`/`https`) | Portable (`file://` / USB) |
|--|----------------------|----------------------------|
| Acceso | Público en GitHub Pages | Abrir `index.html` local |
| Sync USB | Oculto | Vincular carpeta + sincronizar |
| Export admin | Descargar `db.js` / `records.js` y publicar en el repo | Escribir al USB o descargar |
| Scores | Por navegador (`localStorage`) | localStorage + `records.js` en USB |
| TQ DB | Solo desde `db.js` (sin cachear ~2.8 MB en localStorage) | Fusiona archivo + localStorage |
| Admin | Clave en `admin.html`; enlace discreto | Igual |

## Records (hub)

| Juego | Archivo | Variable |
|-------|---------|----------|
| Casi Casi | `casi-casi/records.js` | `window.casiCasiRecords` (Carrera, Colección y Plus-Minus por separado) |
| FTL | `ftl/records.js` | `window.ftlRecords` |
| Tutti Quanti | `tq/records.js` | `window.tqRecords` |

## Cómo abrir en local

Abrí `index.html` del hub (o el de cada juego) en **Chrome** o **Edge**. También podés servir la carpeta por HTTP.

## Notas

- FTL necesita internet para los tiles: OpenStreetMap en Fácil, Esri Physical en Medio, Esri Imagery en Difícil.
- Las fuentes Outfit y Syne van en `shared/fonts/`. Chart.js de TQ va en `tq/assets/chart.js`.
- La clave de admin es una cortina de uso. En un sitio público el código se puede leer; no reemplaza un candado de servidor.

## Publicación web

Ver [DEPLOY.md](DEPLOY.md).

---
Diego Colombres / MoroGames — 2026
