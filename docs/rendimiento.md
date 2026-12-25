# Rendimiento de la web

Repaso de fluidez, carga e indexación pedido el 2026-12-07: que la web vaya fluida en
móviles de gama muy baja y con poca red, sin perder su estética (CRT, glitch, lelo).
Trabajado el 2026-12-07 (commit `6c54dff`) y el 2026-12-16 y 17 (sin commitear a 2026-12-20).
Lo que falta está al final.

## Decisiones

| Qué | Por qué |
|---|---|
| **Se queda en HTML estático sin framework** | Se valoró cambiar de base. No compensa: es la más rápida que hay. Lo caro era el decorado |
| **El pulso:** todo lo decorativo cambia a la vez 12 veces por segundo (`steps()`, duraciones múltiplo de 1/12 s, solo `transform` y `opacity`), activado por la clase `.crt` en `<html>` | Una sola animación viva obliga a recomponer toda la pantalla en cada fotograma. Si todo cambia en el mismo instante, la pantalla se recompone 12 veces por segundo en vez de 60 o 120 |
| **Modo `.ligero`:** sin `.crt` si `deviceMemory <= 2`, `hardwareConcurrency <= 2` o la mediana de 90 fotogramas pasa de 25 ms (se recuerda en `sessionStorage`, `ep:ligero`). Con movimiento reducido, igual | El equipo que no puede con el decorado se queda con la web quieta, no con la web a tirones |
| **En táctil, sin `backdrop-filter` ni sombras exteriores** (tintes más opacos, `--glass-shadow` solo con un filo interior sin desenfoque) | El desenfoque y cualquier sombra con difuminado, incluso `inset 0 1px 1px`, van por la vía lenta de la GPU. En una GPU floja eran la mayor parte del trabajo |
| **El fondo, sin canvas:** grano en `body::before` con `grano.png` de 128 px, líneas fijas, barrido a saltos | Estrenar un `<canvas>` bloqueaba el hilo ~150 ms reales al arrancar (×4 en Lighthouse) |
| **Vídeo fantasma tardío:** arranca 1 s después de `load` y en un momento libre; nunca con ahorro de datos ni en 2G/3G | 5 MB de vídeo decorativo competían con el contenido en redes lentas |
| **Lelo a paso fijo** (`PASO = 1000/60`), duerme quieto, arranca 900 ms después de `load`; en móvil, saltos precalculados con `el.animate` | Con la física por fotograma botaba al doble de velocidad en pantallas de 120 Hz (el S24 Ultra) |
| **`resize` solo si cambia el ancho** (la cinta, la onda, el carrusel) | En el móvil salta `resize` cada vez que aparece o se esconde la barra del navegador, en pleno scroll |
| **CSS y JS empaquetados** con esbuild en `assets/dist/` | La portada pedía 8 hojas y 6 scripts; las hojas bloquean el primer pintado y con mala cobertura cada petición cuenta |
| **Versión por huella de contenido** (`?v=` + 8 caracteres de sha256), también dentro del CSS y el JS | Todo `/assets` se sirve `immutable` un año: sin cambiar la URL, quien ya vino nunca recibe lo nuevo |
| **Fuentes recortadas** (pesos usados y letras de las lenguas de alrededor) **con reservas medidas** sobre Arial y Roboto (`size-adjust`, `ascent-override`, `descent-override`) | Inter 48 → 23 KB, Outfit 32 → 27, Space Grotesk 22 → 15. Y el texto no salta al llegar la fuente |
| **Imágenes en `<picture>`:** AVIF, WebP y JPG a varios anchos, con `sizes` medidos | Los anchos salen de medir a cuánto se ve cada imagen en 8 pantallas, no de suponerlo |
| **Miniaturas de YouTube propias** en `assets/images/episodios/` | Se pedía `maxresdefault` (1280 px) para tarjetas de 300 px, y a otro dominio |
| **Barra de 6 pestañas en el HTML**, sin hamburguesa, con Episodios | Antes la creaba `app.js`: parpadeaba al cambiar de página y no llevaba a Episodios |
| **Precarga de la página siguiente:** `speculationrules` (Chrome) y un `fetch` al tocar o apuntar un enlace (Safari, Firefox), nunca con ahorro de datos | Cambiar de página se nota instantáneo, que es lo que más se percibe |

## Cómo se mantiene

- **Se edita en `assets/css` y `assets/js`.** Lo de `assets/dist` lo escribe `build-assets.cjs`.
- **Las piezas comunes** (carga, cabecera con barra y badge, pie) se escriben una vez en `piezas.cjs`
  y `contenido/_pie.html`. En las páginas hechas a mano van entre marcas `<!--[pieza] …-->` y
  `<!--[/pieza]-->`: lo de dentro se reescribe al publicar.
- **`npm run publicar` antes de cada commit.** Hace imágenes, episodios, piezas, paquetes, sitemap y
  versiones, y al final repasa todas las páginas: scripts u hojas repetidos, enlaces y anclas rotos,
  imágenes sin `alt`, `width` o `height`. Si algo falla dice «NO PUBLICAR».
- **`npm run miniaturas`** vuelve a bajar las miniaturas de YouTube (si se cambia una portada).
- **Una fecha en el sitemap** cambia solo si cambia el título, la descripción o el texto de la página
  (`contenido/fechas.json`).

Lo que **no** se hace:

- Sombras con desenfoque o `backdrop-filter` que se vean en táctil; animar `filter` o `box-shadow`.
- Canvas que se estrene al cargar: el contexto se crea cuando el elemento llega a pantalla.
- Animaciones decorativas fuera del pulso: con `steps()`, múltiplos de 1/12 s y dentro de `.crt`.
- Bucles de `requestAnimationFrame` sin paso fijo, o que no duermen cuando no hay nada que mover.
- `<script>` en línea: la CSP lo bloquea. Y espacios en los nombres de imagen: rompen el `srcset`.

## Cambios por fichero (2026-12-16 y 17)

- **`background.js`:** sin canvas, modo ligero, tres cortes (`.bg-corte`), vídeo fantasma tardío.
- **`background.css`:** cabecera «EL PULSO», grano PNG que baila a saltos con `.crt`, líneas fijas, barrido `8s steps(96)`.
- **`global.css`:** variables `--letra-titulo`, `--letra-texto` y `--letra-rotulo` (todos los `font-family`
  pasan por ellas), bloque táctil sin desenfoque, `.ligero`, `picture { display: contents }`, `.solo-lector`.
- **`fonts.css`:** las tres fuentes y sus reservas «PC» (Arial) y «Android» (Roboto) con medidas.
- **`header.css`:** sin hamburguesa ni menú móvil. **`app.css`:** LED y pestañas al pulso, pestañas en minúscula.
- **`index.css`:** carrusel con scroll nativo y `scroll-snap`, miniatura como botón, play siempre visible
  en táctil, puntos de 28 px, botón «Ver todos los episodios», modal con `visibility`. La X del vídeo
  queda fuera del marco: antes el contenedor tenía `overflow: hidden` y la recortaba, y no se veía.
- **`panda.css` / `panda.js`:** sin `filter` en táctil, oculto con `visibility` cuando no se ve, paso
  fijo, bucle que duerme, se aparta al abrir el vídeo, un toque en la esquina ya no lo castiga.
- **`waveform.js`:** 30 fps, contexto creado al llegar, audio con `preload="none"` (650 KB que se
  bajaban siempre). No suena por su cuenta si la persona aún no ha tocado la página.
- **`app.js`:** el badge ya viene en el HTML; el chispazo «ESTÁS VIVO» y la precarga para Safari y Firefox.
- **`carousel.js`:** scroll nativo, flechas y puntos accesibles, arrastre con ratón; el vídeo crea su
  iframe al abrir y lo quita al cerrar (cambiar el `src` de un iframe añade pasos al historial), y
  «atrás» lo cierra. El título lleva a la ficha; el resto de la tarjeta abre el vídeo.
- **`utils.js`:** fuera la hamburguesa; la cinta solo se rehace si cambia el ancho.
- **`logo-neon.svg`:** optimizado con svgo, precisión 2 (27 → 8 KB; diferencia visual media de
  0,003 a 0,026 sobre 255). **`make-logo.cjs` lo regenera
  sin optimizar**: si se vuelve a ejecutar, pasar svgo otra vez.
- **Scripts nuevos:** `piezas.cjs`, `build-paginas.cjs`, `build-assets.cjs`, `build-imagenes.cjs`,
  `build-sitemap.cjs`, `versiones.cjs`. Reescrito `cache-bust-assets.cjs`; `build-episodios.cjs` usa las piezas.
- **HTML:** `<main>` en todas, fotos en `<picture>`, retratos de la portada en `lazy` (en el móvil ya no
  se descargan), tarjetas como `<article>`, pie con `<h2>` y enlace a Episodios.
- La foto «Enara y jose 2» se veía bien por casualidad: su WebP había perdido el giro de la cámara y,
  como el nombre tenía espacios, el `srcset` fallaba y entraba el JPG. Ahora sale girada con `sharp().rotate()`.

## Medido

Lighthouse 13 en local, móvil. El de producción, el 2026-12-07:

| Página | Producción | Local (2026-12-16) |
|---|---|---|
| Portada | 65 · LCP 3,4 s · TBT 1.480 ms · 949 KB | 87–100 en tres pasadas · LCP 1,2–2,4 s · TBT 61–427 ms · 241 KB |
| Episodios | 88 | 98–99 |
| Invitados | 82 | 100 |
| Nosotros | 91 | 100 |

SEO y buenas prácticas ya daban 100; accesibilidad, 91–94.

Fluidez de la portada (412×915 a 2×, gráfica por software, CPU ÷4, sin vídeo):

| | Reposo | Scroll |
|---|---|---|
| Producción | 12 fps · hilo 17 % · gráfica 1.397 % | 15 fps · 2 pasos/s · parón p95 567 ms |
| Fase 1 (`6c54dff`) | 46 fps · 43 % · 951 % | 44 fps · 10 pasos/s · 233 ms |
| Pulso y lelo (2026-12-16) | 57 fps · 22 % · 761 % | 52 fps · 41 pasos/s · 50 ms |

Bloqueo del hilo al arrancar en `/episodios` (×4): página vacía 11 ms, producción 1.026, versión
intermedia 589–831 y, con el brillo de los cristales sin desenfoque, 294.

Lo que se quitó no se veía, medido comparando capturas: el parpadeo de las líneas cambiaba como mucho
2/255 y la sombra exterior de los cristales 0,3/255 de media (12 de máximo).

**Sin medir todavía:** lo de después de quitar los canvas y las sombras, y el empaquetado.

## Auditoría de Codex (2026-12-07, repo entero en `88e6558`)

Doce hallazgos, todos hechos: desenfoque continuo sobre el fondo animado · contenido invisible hasta
que llega el JS (`.reveal`) · el fondo repintando a la frecuencia de la pantalla · un SVG de 1 MB tapado
por el canvas · vídeos decorativos en plena carga · la onda fuera de pantalla con el bucle duplicado ·
el fondo dos veces en las páginas generadas · Episodios fuera de la navegación móvil · lelo midiendo
paneles en el scroll del móvil · versiones que no llegaban dentro del CSS y el JS · ocho hojas
bloqueando el primer pintado · miniaturas siempre a 1280 px. En indexación no vio nada roto: robots,
sitemap, canonical, `lang`, un `h1`, `noindex` solo en COMHIS, JSON-LD y Open Graph.

## Pendiente

1. **`vercel.json`:** añadir `'inline-speculation-rules'` a `script-src`. Sin eso la CSP bloquea las reglas
   de precarga: es el único fallo de la prueba de humo del 2026-12-17, en las 22 páginas con menú. Y una
   regla `immutable` para `/assets/dist/(.*)`, como las demás carpetas de `assets`.
2. **`.vercelignore`:** añadir `CLAUDE.md`, `docs/`, `sql/` y `contenido/`. Producción los sirve
   (`/CLAUDE.md`, `/docs/plan-metricas.md`, comprobado el 2026-12-20) y nada los lee al servir la web.
3. Medir otra vez (fluidez y Lighthouse, también con y sin el `preload` de las fuentes) y pasar las
   pruebas de humo, de lelo (33 de 33 la última vez) y del toque a ciegas (5 de 5). Mirar bfcache,
   `.ligero`, el vídeo fantasma y los cortes, el grano, la barra a 360 px, COMHIS, el carrusel y el
   modal con «atrás». Capturas de lo viejo y lo nuevo, lado a lado.
4. La galería de Nosotros, a una columna en móvil (`repeat(auto-fit, minmax(min(100%, 260px), 1fr))`).
5. Accesibilidad: `--text-dim` (`#555` da 2,7:1; `#7c7c7c` pasa), `h4` → `h3` en `.col-card` y
   `.profile-card`, y el tamaño de toque que marque Lighthouse.
6. En la zona de invitados, que se graba en **Salamanca, España**.
7. Revisión adversarial del cambio entero (Codex y Gemini) antes de publicar.
8. Indexación: `VideoObject` en las fichas de episodio, `www` con redirección permanente (hoy da error
   de certificado) y **los episodios que faltan**: `contenido/episodios.json` tiene 6 y el podcast va por
   el 57. El RSS los tiene todos.
9. Opcional: `max-age=300` para el HTML (hoy `max-age=0, must-revalidate`), sin tocar `/api/`.
