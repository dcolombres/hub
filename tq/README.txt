Tutti Quanti — SPA portable (pendrive)
======================================

QUÉ ES
------
Juego web autocontenido. Copiá la carpeta a un USB, abrí index.html
en Chrome o Edge, y jugá. No requiere instalación ni servidor.

La base de palabras (db.js) y el ranking (records.js) VIAJAN con la carpeta.


CÓMO JUGAR
----------
1. Copiá TODA la carpeta necesaria al pendrive.
2. Abrí index.html (Chrome / Edge).
3. Ingresá tu nombre y jugá.


PERFILES ADMIN (validar palabras + admin.html)
---------------------------------------------
admin, clarigp, clari, diego, moro


REGLA: UNA SOLA PALABRA
-----------------------
Sin espacios ni guiones.
  OK:  Queen, Cruise, Pitt, Matrix
  NO:  Rolling Stones, Tom Cruise, Coca-Cola

Personas = apellido o seudónimo.
El juego y el panel admin rechazan compuestos.


DICCIONARIO
-----------
~21.716 palabras simples.
131 categorías con las 24 letras activas (A-Z sin Ñ, W, X).
Party creativas / PENDIENTE: sin diccionario fijo.

Tras actualizar db.js en un PC que ya jugó:
  Admin → Backup → Reset completo


DATOS ENTRE PCs (CRÍTICO)
-------------------------
- db.js / records.js  = viajan en el USB
- localStorage        = SOLO esa PC (no viaja)

Al terminar de agregar palabras o records (admin):
  A) Backup → Vincular carpeta + Sincronizar todo al USB
     (elegir la carpeta que tiene index.html)
  B) O descargar db.js y records.js y reemplazarlos en el USB

Si no sincronizás, en otra PC no se ven los cambios.


ARCHIVOS NECESARIOS
-------------------
index.html, app.js, style.css
admin.html, admin.js, admin.css
db.js, records.js, utils.js, fs-helper.js
assets/

No hace falta copiar: backups *.json, fullDB.json, populate_mass.js,
data/, generate_batch5.py, archivos ._ (Mac)


PROBLEMAS RÁPIDOS
-----------------
Base no carga .......... falta db.js junto a index.html
Otra PC sin cambios .... no se sincronizó db.js / records.js
Cache viejo ............ Admin → Reset completo
Sin escritura al USB ... Chrome/Edge + vincular, o descargar a mano


HUB
---
Si está dentro de MoroGames, el hub lee tq/records.js.
Sync USB del hub = guía; sincronizá desde Admin → Backup.

Diego Colombres / MoroGames — 2026
www.moroarte.com
