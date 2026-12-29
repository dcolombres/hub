# Casi-Casi — SPA portable (pendrive)

Juego de trivia táctil. Copiá la carpeta a un USB, abrí `index.html` en Chrome/Edge.
La base de preguntas (`db.js`) y el ranking (`records.js`) viajan **con la carpeta**.

## Cómo jugar

1. Copiá la carpeta `casi-casi/` completa.
2. Abrí `index.html` (Chrome / Edge).
3. Configurá jugadores / modalidad y jugá.

Las tipografías van en `../shared/fonts/`. El enlace Admin queda discreto en la pantalla de inicio; `admin.html` pide clave.
Desde el hub: tarjeta Casi Casi, o link **Hub** en el header del juego.

## Modalidades

| Modo | Idea |
|------|------|
| Carrera (fixed-10) | 10 preguntas; gana quien más categorías / puntos acumula |
| Colección | Completar las 6 categorías; ranking por menos preguntas y tiempo |
| Plus-Minus | Exactitud con vidas de dados; ranking por puntos |

## Datos entre PCs

1. **`db.js` + `records.js` en el USB** → viajan de máquina en máquina  
2. **`localStorage`** → solo en esa PC

Al terminar (Admin → clave):

1. **Vincular carpeta** (la que tiene `index.html`)
2. **Sincronizar todo al USB**

Sin ese paso, preguntas nuevas y récords no aparecen en otra PC.  
Cache viejo: Admin → **Reset Base de Datos** (recarga desde `db.js`).

## Archivos necesarios

| Archivo | Rol |
|---------|-----|
| `index.html`, `game.js`, `style.css` | Juego |
| `admin.html`, `admin.js` | Admin |
| `db.js` | Banco de preguntas |
| `records.js` | Ranking (hub + salón de la fama) |
| `utils.js`, `fs-helper.js` | Carga y sync USB |
| `casi-casi_logo.png` | Logo |

## Hub

- Usa **su propio** `fs-helper.js` (carpeta del juego).
- El hub lee `casi-casi/records.js` para Top Scores.
- El botón **Sync USB** del hub es solo una guía.

## Problemas frecuentes

| Problema | Solución |
|----------|----------|
| Pocas preguntas / DB vieja | Admin → Reset o sincronizá el USB |
| Ranking distinto entre PCs | Actualizar `records.js` en el USB |
| No escribe al pendrive | Chrome/Edge + Vincular carpeta |

---
Diego Colombres / MoroGames — 2026
