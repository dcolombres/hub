# Tutti Quanti — SPA portable (pendrive)

Juego de abecedario listo para copiar a un USB, abrir en cualquier PC y jugar **sin instalar ni servidor**.  
La base de palabras (`db.js`) y el ranking (`records.js`) viajan **con la carpeta**.

---

## Cómo jugar (1 minuto)

1. Copiá la carpeta completa al pendrive (o abrila desde el disco).
2. Abrí `index.html` con **Chrome** o **Edge**.
3. Ingresá tu nombre y jugá.

No hace falta internet. Sin red pueden faltar tipografías/iconos de CDN; hay fallback en `assets/icons-offline.css`.

---

## Regla de palabra única (obligatoria)

Cada respuesta es **una sola palabra**: sin espacios, sin guiones, sin barras.

| Válido | Inválido |
|--------|----------|
| Queen | Rolling Stones |
| Cruise, Pitt, Gibson | Tom Cruise |
| Matrix | El paciente inglés |
| Coca / Pepsi | Coca-Cola |

- **Personas:** apellido o seudónimo (`Pacino`, `Streep`).  
- **Bandas / marcas / pelis:** una palabra clave (`Soda`, `Nike`, `Titanic`).  
- El teclado del juego bloquea espacios y guiones. Admin y carga masiva también rechazan compuestos.

---

## Perfiles

| Nombre al entrar | Permisos |
|------------------|----------|
| Cualquier otro | Jugador (sin edición) |
| `admin`, `clarigp`, `clari`, `diego`, `moro` | **Admin:** botón Administración + **+ Validar** en resultados |

Solo esos perfiles ven el botón Administración. `admin.html` pide clave siempre, también en web. Un nombre común no entra al panel.

---

## Diccionario actual

| Dato | Valor |
|------|-------|
| Palabras en `db.js` | **21.716** (todas simples) |
| Letras activas | A–Z **sin** Ñ, W, X (24) |
| Subcategorías completas (24/24) | **131** |
| Party creativas / PENDIENTE | Sin diccionario fijo (invención libre) |

Repoblado opcional para desarrolladores: `data/seed_libraries.js` + `populate_mass.js`.

**Si actualizás `db.js` y en esa PC ya se había jugado:** Admin → Backup → **Reset completo** para que el navegador tome el archivo del USB (el cache `localStorage` puede quedar viejo).

---

## Datos entre PCs (lo más importante)

Hay **dos capas**:

1. **`db.js` + `records.js` en el pendrive** → viajan de máquina en máquina.  
2. **`localStorage` del navegador** → solo en esa PC. **No** se mueve con el USB.

### Al terminar una sesión admin

1. Entrar como admin → **Administración** → **Backup**.  
2. Ideal: **Vincular carpeta** (la que tiene `index.html`) → **Sincronizar todo al USB**.  
3. Alternativa: **Descargar db.js** + Ranking → **Guardar en records.js**, y reemplazarlos en el USB.

Sin ese paso, palabras nuevas y records **no** aparecen en otra PC.

---

## Modos de juego

- **Normal:** modo → nivel → subcategoría; completar letras a tiempo.  
- **10 × 100:** 10 rondas, 10 letras al azar, 100 s; ranking acumulado en `records.js`.

### Puntuación (resumen)

- Correcta / casi correcta (fuzzy 1–2 letras) / incorrecta o repetida.  
- Tutti Quanti con **menos de 3** respuestas: **−50**.  
- Bono de tiempo solo con **≥ 3** respuestas.

---

## Panel admin (`admin.html`)

- Configuración, categorías, palabras, carga masiva, stats, ranking, backup.  
- **Vincular carpeta / Sincronizar:** escribe `db.js` y `records.js` en el USB (Chrome/Edge).  
- **Reset:** borra cache local de esa PC y recarga desde `db.js`.

---

## Archivos del paquete portable

### Necesarios para jugar

| Archivo / carpeta | Rol |
|-------------------|-----|
| `index.html`, `app.js`, `style.css` | Juego |
| `admin.html`, `admin.js`, `admin.css` | Admin |
| `db.js` | Diccionario + config |
| `records.js` | Ranking 10×100 |
| `utils.js`, `fs-helper.js` | Carga y sync USB |
| `assets/` | Logo + iconos offline |

### Opcionales / desarrollo (no hacen falta en el USB de juego)

- `db.json`, `fullDB.json`, `*backup*.json`, `records.json`  
- `populate_mass.js`, `data/`, `generate_batch5.py`  
- Archivos `._*` (basura de macOS)

---

## Problemas frecuentes

| Problema | Solución |
|----------|----------|
| Error al cargar la base | `db.js` debe estar junto a `index.html` |
| Otra PC sin palabras nuevas | Sincronizar / copiar `db.js` antes de desenchufar |
| Ranking distinto | Actualizar `records.js` en el USB |
| Cache viejo tapa el USB | Admin → **Reset completo** |
| No escribe al pendrive | Chrome/Edge + vincular carpeta, o descargar a mano |
| Sin iconos / fuente rara | Normal offline; el juego sigue |

---

## Hub

- Usa **su propio** `fs-helper.js` (carpeta `tq/`).
- El hub lee `tq/records.js` (modo 10×100).
- **Sync USB** en el hub es solo una guía.
- El botón Hub del juego aparece si existe el hub padre.

## Tecnologías

HTML5, CSS3, JavaScript (sin build).  
Persistencia: `db.js` + `records.js` + `localStorage` + File System Access API (opcional).

---
Diego Colombres / MoroGames — 2026
