# Plan de trabajo del Hub

Fecha: 28 de diciembre de 2026  
Origen: [informe de revisión](informe-revision-hub-2026-12-28.pdf) del mismo día  
Objetivo: dejar el hub jugable, con administración coherente y datos limpios, en el orden de impacto

## 1. Criterio de orden

1. Primero lo que impide jugar (mapa FTL).
2. Después lo que abre el contenido a cualquiera (admin TQ y roles).
3. Después lo que puede ejecutar HTML en el ranking.
4. Después calidad de datos y lectura de récords.
5. Al final, pulido visual, récords oficiales y dependencias de CDN.

Cada fase se cierra con un criterio de hecho. Verificar en Chrome, en local HTTP. El modo USB se re-prueba al cerrar las fases 1 y 2.

## 2. Fases

### Fase 1 · Prioridad alta · H1 — Mapa usable en Find the Location

**Qué hacer.** Reemplazar las URLs de teselas CARTO en `ftl/app.js` por un proveedor que sirva el mapa sin marca de agua, o configurar una API key válida si se decide seguir con CARTO. Mantener las variantes por dificultad: con etiquetas en Fácil, sin etiquetas en Medio y Difícil, y tema claro/oscuro.

**Por qué primero.** Hoy el juego abre y no se puede usar.

**Hecho cuando.** En dificultad Medio se lee el mapa, se puede marcar un punto y no aparece “API KEY REQUIRED”. El README de FTL nombra el proveedor vigente y si hace falta red.

### Fase 2 · Prioridad alta · H2 y H3 — Cerrar la administración de Tutti Quanti

**Qué hacer.** Poner en `tq/admin.html` la misma puerta de clave que ya tienen Casi Casi y FTL. Quitar la regla de `tq/app.js` que convierte en admin a cualquier jugador en modo web. El botón Administración solo aparece para perfiles admin, igual que en portable. Actualizar el README de TQ.

**Por qué.** El panel edita 21.716 palabras, la configuración y el ranking sin pedir nada.

**Hecho cuando.** Abrir `tq/admin.html` pide clave. Entrar al juego como “Revision” no muestra Administración. Un perfil admin sí lo muestra. El export de `db.js` / `records.js` sigue funcionando.

Las fases 1 y 2 pueden avanzar en paralelo.

### Fase 3 · Prioridad media · H4 — Alinear el acceso admin de los tres juegos

**Qué hacer.** Unificar el flujo: enlace discreto, pantalla de clave, misma política en web y USB. Decidir si la clave familiar sigue siendo aceptable detrás de HTTP Auth, o si se cambia. Ocultar o suavizar el enlace Administración en el header de juego para quien no es admin. Documentar en `DEPLOY.md` que HTTP Auth sigue siendo la llave del sitio publicado.

**Hecho cuando.** Los tres admins piden clave. Un jugador casual no llega al panel por un clic accidental. El README del hub describe el acceso real.

Depende de la fase 2.

### Fase 4 · Prioridad media · H5 — Pintar nombres de ranking como texto

**Qué hacer.** En el hub y en los rankings de Casi Casi, FTL y TQ, dejar de interpolar el nombre del jugador dentro de HTML. Usar nodos de texto o escape. Revisar también fechas, categorías y dificultad si vienen de datos editables.

**Hecho cuando.** Un nombre de prueba con caracteres `<` y `>` se ve literal en el hub y en cada salón de la fama, sin alterar la página.

### Fase 5 · Prioridad media · H6 — Limpiar el banco de Casi Casi

**Qué hacer.** Resolver los tres conflictos de respuesta (Guerra Fría, árbol más antiguo, secuoya). Eliminar textos duplicados y dejar una sola ficha por pregunta. Reexportar `casi-casi/db.js`. Confirmar que Coleccionista sigue teniendo preguntas en las 6 categorías.

**Hecho cuando.** El total de preguntas coincide con textos únicos. Cero conflictos de respuesta. Una partida de Carrera no repite el mismo enunciado.

### Fase 6 · Prioridad media · H7 — Separar récords de Casi Casi por modalidad

**Qué hacer.** En `index.html`, mostrar Carrera, Colección y Plus-Minus en listas propias, con el criterio de cada una (puntos; menos preguntas y tiempo; puntos). Dejar de aplanar las tres en un solo ranking.

**Hecho cuando.** Con datos de prueba en las tres modalidades, cada lista se ordena con su regla y Colección no compite contra puntajes de Carrera.

Mejor después de la fase 5.

### Fase 7 · Prioridad baja · H8, H9, H10 — Pulido del hub y operación

1. Dar a FTL un logo o marca al nivel de Casi Casi y Tutti Quanti.
2. Actualizar `records.js` oficiales o vaciar récords de prueba (incluido el −93 de TQ).
3. Decidir si las fuentes Outfit/Syne y Chart.js se empaquetan en local para USB sin red.
4. Revisar nombres repetidos de FTL entre categorías (Tokio, Stonehenge, etc.) y dejarlos o unificarlos a propósito.
5. Alinear el CSS del hub con `shared/tokens.css` para no duplicar colores.

**Hecho cuando.** El hub se ve parejo en las tres tarjetas, los récords publicados son los que se quieren mostrar, y el README refleja fuentes/CDN.

## 3. Orden resumido

| Orden | Fase | Hallazgo | Dependencia |
|------:|------|----------|-------------|
| 1 | Mapa FTL usable | H1 | Ninguna |
| 2 | Admin TQ con clave y rol | H2, H3 | Ninguna; puede ir en paralelo con la 1 |
| 3 | Política admin de los tres juegos | H4 | Después de la fase 2 |
| 4 | Escape de nombres en rankings | H5 | Ninguna |
| 5 | Limpieza banco Casi Casi | H6 | Ninguna |
| 6 | Récords Casi Casi por modalidad | H7 | Mejor después de la fase 5 |
| 7 | Pulido hub, récords, CDN | H8–H10 | Después de las fases 1 a 6 |

## 4. Fuera de este plan

- Ranking global entre dispositivos. Hoy cada navegador guarda lo suyo; el diseño actual lo asume.
- Reescritura a un framework o a un build. El sitio estático es parte del modo USB.
- Publicar el sitio. El despliegue sigue `DEPLOY.md` cuando las fases 1 y 2 estén hechas.
- Nuevos juegos o modalidades.

## 5. Verificación al cerrar cada fase

- Chrome local por HTTP: hub → juego → volver; récords visibles.
- Admin del juego tocado: entrar, exportar, recargar.
- Si la fase toca FTL: una ronda completa con mapa legible.
- Si la fase toca TQ: carga del diccionario y, en fase 2, ausencia del botón admin para un nombre común.
- Al terminar las fases 1 y 2: regenerar el zip con `scripts/package-web.sh` y repetir el smoke test de `DEPLOY.md`.

## 6. Entregable de cada fase

Cambio en el repo, criterio de hecho cumplido, y una nota corta de qué se verificó. Este plan se actualiza si aparece un hallazgo nuevo o si se cambia el orden por una decisión de producto (por ejemplo, dejar FTL fuera del hub hasta tener teselas).
