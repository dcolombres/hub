# Despliegue MoroGames en GitHub Pages

Sitio **estático y público**: https://dcolombres.github.io/hub/

GitHub Pages no aplica usuario/contraseña de servidor. El hub queda abierto. El Admin de cada juego pide clave, pero esa clave viaja en el JavaScript.

Los scores viven en cada navegador. El contenido publicado se actualiza con commit + push de `db.js` / `records.js`.

## 1. Qué se publica

El workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) arma un artefacto limpio:

- incluye hub, juegos, `shared/`, logos y `.nojekyll`
- deja afuera `docs/`, `scripts/`, backups, CSV y dumps

## 2. Activar Pages

1. El repo tiene que ser **público** si la cuenta es GitHub Free.
2. Settings → Pages → Source: **GitHub Actions**.
3. Push a `main` dispara el deploy.

## 3. Smoke test

- [ ] https://dcolombres.github.io/hub/ carga las 3 cards
- [ ] Casi Casi: partida corta; récords del hub separados por modalidad
- [ ] FTL: mapa legible en Medio, sin “API KEY REQUIRED”
- [ ] Tutti Quanti: un nombre común no ve Administración
- [ ] `tq/admin.html` pide clave
- [ ] Admin de cada juego: Descargar `db.js` / `records.js`
- [ ] En web no aparece “Vincular pendrive”

## 4. Operación diaria

| Acción | Cómo |
|--------|------|
| Publicar preguntas/lugares/palabras | Admin → Exportar → reemplazar `db.js` → commit + push |
| Publicar récords oficiales | Exportar `records.js` → commit + push |
| Scores de jugadores | Quedan en cada dispositivo; no son globales |
| Cambiar clave de admin | `shared/admin.js` (queda visible en el código público) |

## 5. cPanel (alternativa)

Si más adelante hace falta un candado de servidor, el zip de `scripts/package-web.sh` sigue sirviendo para cPanel con Directory Privacy. Pages no puede hacer eso.

## Notas

- No subas backups `*backup*.json` ni `fullDB.json`.
- El Admin no es seguridad fuerte en un hosting estático público.
