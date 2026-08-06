# Find The Location (FTL) — SPA portable (pendrive)

Juego de geografía en mapa mudo. Copiá la carpeta al USB, abrí `index.html` en Chrome/Edge.
Las ubicaciones (`db.js`) y el ranking (`records.js`) viajan **con la carpeta**.

## Cómo jugar

1. Copiá la carpeta `ftl/` completa.
2. Abrí `index.html` (Chrome / Edge).
3. Nombre + categoría + dificultad + rondas → jugar.

Cada modalidad (Capitales, Monumentos, Maravillas, Históricos, Ciudades) tiene **≥100 lugares**.
En una partida no se repiten lugares; si se agota la dificultad, sigue en la misma categoría.

Los tiles del mapa (Leaflet/Carto) necesitan internet; el resto funciona offline.
Desde el hub: tarjeta FTL, o **Volver al Hub** / Admin ⚙️.

## Datos entre PCs

1. **`db.js` + `records.js` en el USB** → viajan de máquina en máquina  
2. **`localStorage`** → solo en esa PC

Antes de desenchufar: Admin (clave `admin`) → **Backup** → Vincular carpeta → **Sincronizar todo al USB**.

Ubicaciones viejas en una PC: Admin → Restablecer desde `db.js`.

## Archivos necesarios

| Archivo | Rol |
|---------|-----|
| `index.html`, `app.js` | Juego |
| `admin.html` | Admin + Backup |
| `db.js` | ≥100 ubicaciones por modalidad |
| `records.js` | Ranking (hub) |
| `utils.js`, `fs-helper.js` | Merge + sync USB |

## Hub

- Usa **su propio** vínculo de carpeta.
- El hub lee `ftl/records.js`.
- **Sync USB** en el hub es solo una guía.

## Problemas frecuentes

| Problema | Solución |
|----------|----------|
| Ranking vacío en otra PC | Sincronizar / copiar `records.js` |
| Ubicaciones viejas | Restablecer desde `db.js` o Sync |
| Mapa en blanco | Hace falta internet para los tiles |
| No escribe al USB | Chrome/Edge + Vincular carpeta |

---
Diego Colombres / MoroGames — 2026
