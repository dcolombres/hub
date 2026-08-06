# Despliegue MoroGames en cPanel

Sitio **estático** protegido con **una sola contraseña compartida** (HTTP Basic Auth). Los scores viven en cada navegador; el contenido del servidor se actualiza re-subiendo `db.js` / `records.js`.

## 1. Empaquetar

Desde la raíz del repo:

```bash
chmod +x scripts/package-web.sh
./scripts/package-web.sh
```

Genera `dist/morogames-web.zip` sin backups, scripts de seed, CSV de trabajo ni `.DS_Store`.

## 2. Subir a cPanel

1. Entrá a **File Manager**.
2. Elegí destino, por ejemplo:
   - `public_html/` (raíz del dominio), o
   - `public_html/morogames/` (subcarpeta / subdominio apuntando ahí).
3. Subí el zip y **Extract**.
4. Confirmá que exista `index.html` en esa carpeta junto a `casi-casi/`, `ftl/`, `tq/`, `shared/`.

## 3. Contraseña (obligatorio)

**Nada debe servirse sin autenticar.**

### Opción recomendada — Directory Privacy

1. cPanel → **Directory Privacy** (a veces “Proteger directorios” / “Password Protect Directories”).
2. Navegá hasta la carpeta del HUB (la que tiene `index.html`).
3. Activá protección, poné un nombre de realm (ej. `MoroGames`).
4. Creá usuario (ej. `morogames`) + **password fuerte**.
5. Guardá. Debe aplicar a **toda la carpeta** (hub + juegos + assets).

### Opción manual — `.htaccess`

El zip incluye [`.htaccess`](.htaccess) con:

- `Options -Indexes`
- redirección HTTPS (ajustá si tu host ya la fuerza)
- cabeceras básicas

La autenticación la genera cPanel al usar Directory Privacy (escribe `AuthType` / `AuthUserFile`). Si preferís manual:

1. Creá el archivo de claves **fuera** de `public_html` si el host lo permite.
2. Descomentá el bloque Auth en `.htaccess` y apuntá `AuthUserFile` a esa ruta absoluta.

Probar en ventana privada: sin credenciales → **401**; con usuario/clave → hub usable.

## 4. HTTPS

Activá **SSL/TLS** → AutoSSL / Let’s Encrypt para el dominio o subdominio. HTTP Auth + HTTPS evita que la contraseña viaje en claro.

## 5. Smoke test

- [ ] Sin login → no se ve HTML/JS/imágenes
- [ ] Con login → hub carga las 3 cards y récords
- [ ] Casi-Casi: partida corta + ranking local
- [ ] FTL: mapa y tiles CARTO
- [ ] Tutti Quanti: carga diccionario (puede tardar; `db.js` es grande)
- [ ] Admin de cada juego: **Descargar db.js / records.js** funciona
- [ ] En web, UI de “Vincular pendrive” no aparece

## 6. Operación diaria

| Acción | Cómo |
|--------|------|
| Cambiar password del sitio | Directory Privacy en cPanel |
| Publicar preguntas/lugares/palabras nuevas | Admin → Exportar → File Manager → reemplazar `db.js` |
| Publicar récords “oficiales” del hub | Exportar `records.js` y reemplazar en el servidor |
| Scores de jugadores | Quedan en cada dispositivo; no son globales |

## Notas

- Los passwords de admin en el JS (`admin`, etc.) **no** son la seguridad del sitio; la llave real es HTTP Auth.
- No subas carpetas `_dev`, backups `*backup*.json`, ni `fullDB.json`.
- Si el zip supera límites de File Manager, subí por FTP/SFTP o en partes.
