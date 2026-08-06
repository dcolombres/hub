# MoroGames Hub

Portal de tres juegos (web privada o portable):

- **Casi-Casi** — trivia táctil
- **Find The Location (FTL)** — mapa geográfico
- **Tutti Quanti** — abecedario bajo presión

## Estructura

- `index.html` — hub con accesos y récords
- `shared/` — tokens CSS, shell, iconos y detección de modo web/portable
- `casi-casi/`, `ftl/`, `tq/` — un juego cada una (`index.html`, `admin.html`, `db.js`, `records.js`, `utils.js`)
- `DEPLOY.md` — publicación en cPanel con password
- `scripts/package-web.sh` — arma un zip limpio para subir

## Modos

| | Web (`http`/`https`) | Portable (`file://` / USB) |
|--|----------------------|----------------------------|
| Acceso | HTTP Auth en el servidor | Abrir `index.html` local |
| Sync USB | Oculto | Vincular carpeta + sincronizar |
| Export admin | Descargar `db.js` / `records.js` y subir al hosting | Escribir al USB o descargar |
| Scores | Por navegador (`localStorage`) | localStorage + `records.js` en USB |
| TQ DB | Solo desde `db.js` (sin cachear ~2.8 MB en localStorage) | Fusiona archivo + localStorage |

## Records (hub)

| Juego | Archivo | Variable |
|-------|---------|----------|
| Casi-Casi | `casi-casi/records.js` | `window.casiCasiRecords` |
| FTL | `ftl/records.js` | `window.ftlRecords` |
| Tutti Quanti | `tq/records.js` | `window.tqRecords` |

## Cómo abrir en local

Abrí `index.html` del hub (o el de cada juego) en **Chrome** o **Edge**.

## Nota

FTL necesita internet para los tiles del mapa (Leaflet local + tiles CARTO). El resto de datos del juego funciona offline en modo portable.

## Publicación web

Ver [DEPLOY.md](DEPLOY.md). Nada debe quedar público sin usuario/contraseña (Directory Privacy / `.htaccess`).

---
Diego Colombres / MoroGames — 2026
