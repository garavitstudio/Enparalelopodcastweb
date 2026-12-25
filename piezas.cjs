// Las piezas que se repiten en todas las páginas, escritas una sola vez:
//
//   carga      hojas de estilo, fuentes y scripts que pide cada página
//   cabecera   fondo, menú, badge "EN VIVO" y barra de pestañas del móvil
//   pie        contenido/_pie.html
//
// build-paginas.cjs las escribe en las páginas hechas a mano, entre marcas
// <!--[pieza]--> … <!--[/pieza]-->, y build-episodios.cjs en las que genera.
// Para cambiarlas se edita aquí y se ejecuta `npm run publicar`.
const fs = require('fs');
const path = require('path');

const YOUTUBE = 'https://www.youtube.com/@enparalelopodcast';

// Qué lleva cada página. `css` es la hoja propia además de la común; `js`, los scripts
// propios además de la base. Los grupos se montan en build-assets.cjs.
const PAGINAS = {
  'index.html': { ruta: '/', css: 'portada', js: ['portada'], panda: true },
  'nosotros.html': { ruta: '/nosotros', css: 'pagina', panda: true },
  'comunidad.html': { ruta: '/comunidad', css: 'pagina', panda: true },
  'invitados.html': { ruta: '/invitados', css: 'pagina', js: ['invitados'], panda: true },
  'patrocinadores.html': { ruta: '/patrocinadores', css: 'pagina', js: ['invitados'], panda: true },
  'aviso-legal.html': { ruta: '/aviso-legal', css: 'pagina' },
  'privacidad.html': { ruta: '/privacidad', css: 'pagina' },
  'cookies.html': { ruta: '/cookies', css: 'pagina' },
  // Formularios sueltos, sin menú ni pie: solo el fondo y lo suyo
  'form_COMHIS.html': { suelta: true, js: ['fondo', 'comhis'] },
  'gracias_COMHIS.html': { suelta: true, js: ['fondo'] },
};

const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

// [ruta, nombre, icono]. El orden es el de la barra del móvil; el menú del ordenador
// usa el suyo (MENU).
const PESTANAS = [
  ['/', 'Inicio', '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'],
  ['/episodios', 'Episodios', '<rect x="3" y="5" width="18" height="14" rx="3.2"/><path d="M10.2 9.2v5.6l4.8-2.8z"/>'],
  ['/nosotros', 'Nosotros', '<circle cx="8.5" cy="8" r="3.2"/><circle cx="16" cy="9.5" r="2.6"/><path d="M3.5 19c.6-3.2 2.6-5 5-5s4.4 1.8 5 5"/><path d="M14.5 14.6c2.2.3 3.9 1.9 4.4 4.4"/>'],
  ['/comunidad', 'Comunidad', '<path d="M21 11.5a7.5 7.5 0 0 1-7.5 7.5c-1.2 0-2.4-.3-3.4-.8L5 19.5l1.4-4A7.5 7.5 0 1 1 21 11.5z"/>'],
  ['/invitados', 'Invitados', '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5"/><path d="M8.5 21.5h7"/>'],
  ['/patrocinadores', 'Marcas', '<path d="M12 3.5 3.5 8v7.5L12 20.5l8.5-5V8z"/><path d="M3.5 8 12 12.5 20.5 8"/><path d="M12 12.5v8"/>'],
];
const MENU = ['/', '/nosotros', '/episodios', '/comunidad', '/invitados', '/patrocinadores'];

// Las fichas (/episodios/…) cuentan como dentro de Episodios, pero no son la página
function marca(href, ruta, clase) {
  const aqui = href === ruta;
  const dentro = href !== '/' && ruta.startsWith(href + '/');
  const clases = [clase, aqui || dentro ? 'active' : ''].filter(Boolean).join(' ');
  return (clases ? ` class="${clases}"` : '') + (aqui || dentro ? ` aria-current="${aqui ? 'page' : 'true'}"` : '');
}

// ---------- CARGA ----------
// Los enlaces internos se piden en cuanto parece que se van a pulsar (el ratón encima,
// el dedo encima). Solo el HTML: todo lo demás ya está en la caché del navegador.
const ADELANTAR = '{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/api/*"}},{"not":{"href_matches":"/assets/*"}}]},"eagerness":"moderate"}]}';

function carga({ css, js = [], panda = false, suelta = false, noindex = false }) {
  const L = [];
  // Sin esto Google enseña la imagen de la página en pequeño (y en Discover, no la enseña)
  if (!suelta) L.push(`<meta name="robots" content="${noindex ? 'noindex' : 'max-image-preview:large'}" />`);
  // Las dos fuentes que se ven nada más entrar. La tercera es de textos pequeños.
  for (const f of ['outfit', 'inter']) L.push(`<link rel="preload" href="/assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin />`);
  L.push('<link rel="stylesheet" href="/assets/dist/comun.css" />');
  if (css) L.push(`<link rel="stylesheet" href="/assets/dist/${css}.css" />`);
  for (const f of suelta ? js : ['base', ...js]) L.push(`<script defer src="/assets/dist/${f}.js"></script>`);
  // El panda no corre prisa: que no compita con lo que hace falta para ver la página
  if (panda) L.push('<script defer src="/assets/dist/panda.js" fetchpriority="low"></script>');
  if (!suelta) L.push(`<script type="speculationrules">${ADELANTAR}</script>`);
  return L.map(l => '  ' + l).join('\n');
}

// ---------- CABECERA ----------
function cabecera(ruta) {
  const nombre = Object.fromEntries(PESTANAS.map(([h, t]) => [h, t]));
  const menu = MENU.map(h => `      <a href="${h}"${marca(h, ruta)}>${nombre[h]}</a>`).join('\n');
  const barra = PESTANAS.map(([h, t, icono]) => `    <a href="${h}"${marca(h, ruta, 'ep-tab')}><svg ${S}>${icono}</svg><span>${t}</span></a>`).join('\n');

  return `  <div class="bg-senal" aria-hidden="true"></div>
  <div class="scan-lines" aria-hidden="true"></div>

  <header id="site-header">
    <a href="/" class="neon-logo">
      <img src="/assets/images/logo-neon.svg" alt="En Paralelo Podcast" class="logo-img" width="1247" height="338" decoding="sync" fetchpriority="high" />
    </a>
    <a href="${YOUTUBE}" target="_blank" rel="noopener" class="live-badge"><span class="live-dot" aria-hidden="true"></span><span class="live-text">EN VIVO</span><span class="solo-lector"> en YouTube</span></a>
    <nav class="site-nav" aria-label="Menú">
${menu}
    </nav>
  </header>

  <nav class="ep-tabbar" aria-label="Navegación principal">
${barra}
  </nav>`;
}

// ---------- PIE ----------
const pie = () => fs.readFileSync(path.join(__dirname, 'contenido', '_pie.html'), 'utf8').replace(/^\s*\n|\s+$/g, '');

// ---------- IMÁGENES ----------
// Las versiones las genera build-imagenes.cjs. `sizes` dice a qué ancho se ve la
// imagen en cada pantalla: con eso el navegador descarga solo la que necesita.
// El JPG es para los iPhone con iOS 12 y 13, que no leen ni AVIF ni WebP.
function miniatura(id, { alt, sizes, urgente = false }) {
  if (!id) return `<img src="/assets/images/og-cover.jpg" alt="${alt}" width="1200" height="630" loading="lazy" decoding="async" />`;
  const juego = ext => [480, 640, 960, 1280].map(a => `/assets/images/episodios/${id}-${a}.${ext} ${a}w`).join(', ');
  return `<picture>
      <source type="image/avif" srcset="${juego('avif')}" sizes="${sizes}" />
      <source type="image/webp" srcset="${juego('webp')}" sizes="${sizes}" />
      <img src="/assets/images/episodios/${id}-640.jpg" alt="${alt}" width="640" height="360" ${urgente ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} />
    </picture>`.replace(/\n\s*/g, '');
}

module.exports = { PAGINAS, carga, cabecera, pie, miniatura };
