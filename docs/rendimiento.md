# Rendimiento de la web

Repaso de fluidez, carga e indexación pedido el 2026-12-07: que la web vaya fluida en
móviles de gama muy baja y con poca red, sin perder su estética (CRT, glitch, lelo).
Trabajado el 2026-12-07 (commit `6c54dff`), el 2026-12-16 y 17 (`c5f11d4`) y el 2026-12-25, con una
revisión adversarial de cinco revisores. **Publicado el 2026-12-26.**
Lo que falta está al final.

## Decisiones

| Qué | Por qué |
|---|---|
| **Se queda en HTML estático sin framework** | Se valoró cambiar de base. No compensa: es la más rápida que hay. Lo caro era el decorado |
| **El pulso:** todo lo decorativo cambia a la vez 12 veces por segundo (`steps()`, duraciones múltiplo de 1/12 s, solo `transform` y `opacity`), activado por la clase `.crt` en `<html>` | Una sola animación viva obliga a recomponer toda la pantalla en cada fotograma. Si todo cambia en el mismo instante, la pantalla se recompone 12 veces por segundo en vez de 60 o 120 |
| **Modo `.ligero`:** sin `.crt` si `deviceMemory <= 2`, `hardwareConcurrency <= 2` o la mediana de 90 fotogramas pasa de 25 ms. Desde el 2026-12-26 no es para siempre en quien puede con el decorado: al rato se mide sin adornos y, si va suelta, vuelven (a los 6, 24, 54, 96 s…). Oportunidades seguidas: con 8 GB o más, todas; un ordenador que no dice su memoria (Firefox, Safari), tres; uno justo o un iPhone, una; los demás móviles, ninguna. Los apagones seguidos se guardan en `sessionStorage` (`ep:ligero2`): la página siguiente nace ligera y gasta ella la oportunidad que quede; si va bien con todo puesto (o lleva 12 s sin que el vídeo haya podido salir), se borran. Con movimiento reducido, igual | El equipo que no puede con el decorado se queda con la web quieta, no con la web a tirones. Pero el glitch es la firma de la web: un ordenador de 24 núcleos lo perdió toda la visita por un mal segundo |
| **Un fotograma por segundo no es ir lento** (2026-12-26): con menos de 3 huecos en segundo y medio se vuelve a medir más tarde (en un móvil, a la segunda sí cuenta) | Chrome da un fotograma por segundo a una ventana tapada por otra, sin decir que esté oculta |
| **Los vídeos del fondo, a 0,9 de opacidad (1 en móvil)** (2026-12-26) | Oscurecidos de origen y a 0,6, las escenas claras perdían un 35 % de luz respecto a la web de antes y el glitch no se notaba. A 0,9 se ven como antes y ningún texto baja de 4,5:1 (el peor, 5,04). Para comparar: `fondo-antes-ahora.mjs`, en el banco de pruebas |
| **Ir a 30 fps no es ir mal** (2026-12-25): antes de encender el decorado se miran 12 fotogramas, y si ya salían a 30 el límite sube de 25 a 42 ms | Un iPhone en modo de bajo consumo, o Chrome con el ahorro de energía, van clavados a 30 fps. Antes se les quitaba el decorado sin que les costara nada |
| **En táctil, sin `backdrop-filter` ni sombras exteriores** (tintes más opacos, `--glass-shadow` solo con un filo interior sin desenfoque) | El desenfoque y cualquier sombra con difuminado, incluso `inset 0 1px 1px`, van por la vía lenta de la GPU. En una GPU floja eran la mayor parte del trabajo |
| **El fondo, sin canvas:** grano en `body::before` con `grano.png` de 128 px, líneas fijas, barrido a saltos | Estrenar un `<canvas>` bloqueaba el hilo ~150 ms reales al arrancar (×4 en Lighthouse) |
| **Vídeo fantasma tardío:** arranca 1 s después de `load` y en un momento libre; nunca con ahorro de datos ni en 2G/3G | 5 MB de vídeo decorativo competían con el contenido en redes lentas |
| **El texto se lee aunque pase el vídeo** (2026-12-25): los vídeos salen ya oscuros de `optimize-videos.cjs`, con las escenas claras igualadas a las demás y sin sus subtítulos; los grises suben un punto y el texto sin cristal lleva un halo del negro del fondo (`--halo-letra`), que en reposo no se ve | Con una pared blanca detrás, 36 de los 69 textos sin cristal no llegaban al contraste mínimo (4,5:1), y el peor se quedaba en 1,75:1. Ahora llegan todos y el peor da 5,8:1 (`--text-suelto` es el gris de lo que va sin cristal). Sin más cristales, sin filtros por fotograma y con vídeos de la mitad de peso |
| **Lelo salta en la gráfica** (2026-12-25): cada salto se calcula entero al despegar y se entrega al navegador con `el.animate`, en móvil y en ordenador. Dos ejes en elementos anidados (`.lelo-carril` y `#lelo-panda`) y el dibujo en piezas pequeñas, cada una en su capa | Hasta que vuelve a pisar no corre JavaScript ni se pinta nada: si el móvil se ahoga, lelo sigue su salto en vez de quedarse congelado en el aire. Y va igual de rápido a 60 que a 120 Hz |
| **Lelo respira en reposo** (2026-12-25): cuando está posado o descansando, el dibujo sube y baja un poco, también en la gráfica (`respiracion()` en `panda.js`) | Descansaba quieto como una foto: hasta 13 s posado sobre el audio, y más de un tercio del tiempo en los móviles flojos. Se veía como un cuelgue, no como un descanso |
| **Ningún bloque nace escondido.** `utils.js` pone la clase `espera` solo a lo que queda por debajo de la pantalla | Con `.reveal` oculto en el CSS, sin JavaScript o con uno que falla la página se quedaba en negro |
| **Quien baja deprisa no espera a nada** (2026-12-25): `utils.js` mide a cuánto se baja y, por encima de 1,2 px/ms, los bloques salen de golpe y una pantalla antes de llegar; las fotos se piden con 4.000 px de ventaja, con la página ya cargada y nunca con una red lenta. Leyendo despacio, todo aparece como siempre | Con Ctrl+F5 y la rueda seguida se cruzaban varias pantallas vacías: un tercio de la pantalla de media. Y las tarjetas de cristal apareciendo todas a la vez eran los tirones |
| **Lo que pesa espera a que la página esté quieta** (2026-12-25): `enCalma()`, en `utils.js`, para montar a lelo, encender el fondo y poner sus vídeos. En `base.js` el fondo va delante de `utils.js`: la busca al usarla, no al arrancar | Arrancaban por reloj, en mitad de la primera bajada |
| **Deslizar encima de lelo mueve la página** (2026-12-25): `touch-action: pan-y`, y con el dedo solo se le coge si se toca, se mantiene 200 ms o se tira de lado. Con dos dedos se amplía la página | Anda por donde pasa el pulgar, y si el dedo caía en él la página no se movía ni un píxel: parecía colgada |
| **Con «reducir movimiento», nada aparece ni se desliza** (2026-12-25): los bloques están desde el principio y los enlaces internos saltan sin recorrido | Solo se quitaba la entrada de la cabecera |
| **Sin `content-visibility`** | En las tarjetas del índice, medido: aísla cada una en su capa y la gráfica pasa de 389 % a 570 %. En las secciones de la portada ganaba dos décimas en un móvil lento, a cambio de que la página cambie de alto mientras se baja |
| **Nada mide al arrancar** (2026-12-25): la cinta de plataformas se monta después del primer pintado y con sus letras ya puestas | Preguntar un tamaño (`getBoundingClientRect`, y también `innerWidth`) desde un script `defer` obliga a maquetar la página entera antes de enseñar nada. En un móvil lento la portada pinta medio segundo antes |
| **El `preload` de Inter se queda** (2026-12-25) | Con y sin él, el primer pintado sale igual dentro del ruido; sin él hay más bloqueo después (363-439 ms contra 190-205 en una ficha) |
| **YouTube no se carga hasta que alguien lo pide**, tampoco con `?t=87` en la dirección (los momentos clave de Google): la miniatura queda preparada con «Desde 1:27» | Es lo que dice la página de cookies. Y no se pierde nada: sin un toque antes, el navegador no lo dejaba sonar |
| **JPG en el `<img>` de cada `<picture>`** | Safari de iOS 12 y 13 no entiende AVIF ni WebP |
| **Márgenes en vez de `gap` para los navegadores viejos** (2026-12-25), en bloques `@supports not (aspect-ratio: 1)` al final de cada hoja, y un valor fijo delante de cada `clamp()` | Chrome anterior al 84 y Safari anterior al 14.1 no conocen `gap` en flex y no se puede preguntar por él: 58 cajas salían pegadas. **Quien añada un flex con `gap` añade ahí su margen**; `separaciones.mjs` avisa de los que falten |
| **Las transiciones dicen qué animan, nunca `all`** (2026-12-25): `--transition-smooth` y `--transition-breve` | Chrome 74 y 83 ponían en marcha las transiciones al cargar, y con `all` las cajas crecían de tamaño a la vista: 189 a la vez en la portada con red de móvil. Con la lista, ninguna |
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
- En lelo: transiciones dentro del dibujo mientras bota, temporizadores fuera de `poner()`, o cambiar de
  estado sin pasar por `cambiar()`: es lo que lo dejaba parado.
- Animaciones con `el.animate` cuyo primer fotograma no esté en 0 exacto o el último en 1 exacto: los
  navegadores anteriores a 2020 las rechazan enteras, y basta un redondeo de 0,9999999999999998.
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
- **`panda.css` / `panda.js`:** reescrito el 2026-12-25. Todo cuelga del borde de abajo, como la barra:
  la del navegador puede esconderse sin recolocar nada. Los estados cambian solo en `cambiar()`, los
  temporizadores tienen nombre y se paran con la pestaña oculta, y `vigilar()` lo levanta si se queda
  parado. En `.ligero` mueve las mismas ocho piezas y descansa algo más: antes movía solo el conjunto, pero
  las piezas cuestan 0,3 ms de gráfica por fotograma (60,0 → 60,3) y sin ellas saltaba tieso.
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

### El 2026-12-25, con todo empaquetado

Lighthouse en local: **100 en las cuatro notas** en la portada (LCP 1,2 s, TBT 30 ms), una ficha de
episodio (1,1 s, 0 ms) y el índice (1,7 s, 10 ms).

Fluidez con CPU ÷6 y gráfica por software, una pasada y con el ordenador compartido:

| Portada | Reposo | Scroll |
|---|---|---|
| Producción | 8 fps | 9 fps · parón p95 467 ms |
| Rama, antes del lelo nuevo | 48 fps | 52 fps · 33 ms |
| Producción, ordenador libre, 2 pasadas | 9 y 12 fps | 9 y 10 fps · 533 ms |
| Rama terminada, ordenador libre, 4 pasadas | 41-59 fps | 43-59 fps · 33-133 ms |

Primer pintado de la portada (`primer-pintado.mjs`: CPU ÷4 y 4G lenta, cinco pasadas alternas), sin medir la
cinta al arrancar: de 3,17-4,07 s (mediana 3,58) a 2,81-3,09 (mediana 3,07).

**Ctrl+F5 y bajar rápido nada más verse algo** (`frio.mjs`, medianas de 3 a 5 pasadas alternadas; los fotogramas y los
parones se cuentan solo mientras la página se mueve):

| Portada | Fotogramas por segundo | Peor parón | Pantalla vacía mientras baja (de media · en el peor momento) |
|---|---|---|---|
| PC 1920×950, producción → ahora | 55 → 60 | 67 → 33 ms | 33 % · 57 % → 1 % · 17 % |
| Pantalla 4K, producción → ahora | 54 → 60 | 67 → 34 ms | 43 % · 64 % → 1 % · 19 % |
| Primera visita en PC, producción → ahora | 54 → 57 | 66 → 59 ms | 33 % · 57 % → 0 % · 3 % |
| Móvil, CPU ÷4 y gráfica por software, producción → ahora | 16 → 54-56 | 135 → 67-200 ms | 15 % · 80 % → 0 % · 17 % |

En ese móvil, con los mismos gestos, la publicada solo baja 450 px y la de ahora, 7.900. Sus parones bailan mucho
entre pasadas (de 35 a 299 ms) y no son del hilo principal, que no pasa de 52 ms seguidos: son de la gráfica simulada.

En la primera visita, lo que queda es la gráfica preparando los resplandores de neón (`drop-shadow`): sin ellos el peor
parón sale 10 ms más corto en un PC y nada en un móvil flojo. No compensa cambiar el aspecto.

Lelo solo, dentro de cada salto en móvil (traza), antes → ahora: cálculos de estilo 13,3 → 0,4, pintados
1,5 → 0, llamadas a JavaScript 23 → 0,9. En la página entera la diferencia se pierde en el ruido.

**Probado en Chrome 74, 80 y 83 de verdad y en WebKit, el motor de Safari** (2026-12-25): todas las páginas, lo que se
toca, los saltos de lelo y la separación de 1.353 cajas en ocho anchos, igual que en el Chrome de hoy. **Lo que no está
probado es un aparato de verdad**: ni un móvil viejo ni un iPhone. WebKit en Windows no es Safari de iOS: comparte cómo
dibuja la página, no el audio, el teclado ni el ahorro de batería.

## Auditoría de Codex (2026-12-07, repo entero en `88e6558`)

Doce hallazgos, todos hechos: desenfoque continuo sobre el fondo animado · contenido invisible hasta
que llega el JS (`.reveal`) · el fondo repintando a la frecuencia de la pantalla · un SVG de 1 MB tapado
por el canvas · vídeos decorativos en plena carga · la onda fuera de pantalla con el bucle duplicado ·
el fondo dos veces en las páginas generadas · Episodios fuera de la navegación móvil · lelo midiendo
paneles en el scroll del móvil · versiones que no llegaban dentro del CSS y el JS · ocho hojas
bloqueando el primer pintado · miniaturas siempre a 1280 px. En indexación no vio nada roto: robots,
sitemap, canonical, `lang`, un `h1`, `noindex` solo en COMHIS, JSON-LD y Open Graph.

## Trampa: lo que se deja para luego (2026-12-26)

En `background.js`, todo temporizador va con `luego(ms, fn)`, que no hace nada si entretanto el fondo se ha apagado o
encendido. Con `setTimeout` a secas, la medida pedida al salir el primer vídeo se hacía ya apagado y contaba el mismo mal
rato dos veces: uno de cada tres iPhone con cinco segundos malos perdía el glitch toda la visita. Lo vigilan las partes
«glitch real» de `prueba-ultima.mjs`, que van a tiempo real: con el reloj inventado no se veía.

Otros cuatro casos que ya tienen su prueba ahí, por si se toca:

- **El paso de la pantalla se mira antes de cada reintento**, no solo al cargar: un portátil a 30 por ahorro de energía que
  llega ocupado no se reconocía, y el fondo no volvía.
- **Un iPhone en ahorro de batería no deja salir el vídeo:** si a los 12 s no ha salido ninguno, se mide con lo que hay.
- **Una medida que acaba sin el vídeo delante no vale** (la pestaña se escondió justo entonces): se mide con el siguiente.
- **«Atrás» devuelve la página tal como se dejó**, con la cuenta vieja: en `pageshow` se vuelve a leer `sessionStorage`.

Lo que no cubre, a propósito: pasada la medida del primer vídeo ya no se mide más, y quien cambia de página antes de unos
5 segundos no llega a contar.

## Pendiente

1. Con Search Console en marcha, mirar el informe de vídeos: en las fichas el vídeo no se carga hasta pulsar (es lo que
   promete la página de cookies) y Google pide que esté sin pulsar nada. Si los descarta, o se carga de entrada y se
   cambia esa página, o se deja así.
2. Probar en un móvil viejo y en un iPhone: lelo, el glitch del fondo, el teclado, «atrás» y las fuentes.
3. Transcripciones enteras en las fichas: ya están las 55 sacadas (fuera del repo). Falta limpiarlas y decidir si se publican.
