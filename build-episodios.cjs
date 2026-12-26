// Genera una página propia para cada episodio, el índice y la lista de llms.txt.
//
// Publicar un episodio nuevo:
//   1. npm run episodios   lo trae del RSS como borrador (fecha, índice, audio, enlaces)
//   2. Rellenar su ficha en contenido/episodios.json y quitarle "borrador"
//   3. npm run publicar
//
// Sin página propia, todo el tráfico de búsqueda por el nombre del invitado
// o por el tema del episodio se lo queda YouTube en vez del dominio.
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const DOM = 'https://enparalelopodcast.com';
const { carga, cabecera: menu, pie, miniatura } = require('./piezas.cjs');

const DATOS = path.join(DIR, 'contenido', 'episodios.json');
const episodios = JSON.parse(fs.readFileSync(DATOS, 'utf8'))
  .filter(e => !e.borrador)
  .sort((a, b) => b.fecha.localeCompare(a.fecha));
for (const ep of episodios) {
  if (!ep.slug || !ep.resumen || !ep.fecha || !ep.duracionSeg) throw new Error(`Faltan datos en la ficha de «${ep.titulo}». La fecha y la duración las pone npm run episodios.`);
  const minutos = [...(ep.capitulos || []).map(c => c[0]), ...(ep.respuestas || []).map(r => r.t).filter(t => t != null)];
  const malo = minutos.find(t => !Number.isInteger(t) || t < 0 || t >= ep.duracionSeg);
  if (malo !== undefined) throw new Error(`En «${ep.titulo}» hay un minuto que no existe: ${malo}. Van en segundos y no pueden pasar de ${ep.duracionSeg}.`);
}

const PLATAFORMAS = ep => [
  ep.id && ['YouTube', 'https://www.youtube.com/watch?v=' + ep.id],
  ['Spotify', ep.spotify || 'https://open.spotify.com/show/2THwTIRw39gN3p7ME2pCTD'],
  ['Apple Podcasts', 'https://podcasts.apple.com/es/podcast/en-paralelo/id1843074269'],
  ['Amazon Music', 'https://music.amazon.es/podcasts/e204a4dd-5340-4ffb-8874-b998074ac091/en-paralelo'],
].filter(Boolean);

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- AYUDAS ----------
function duracionISO(s) { return `PT${Math.floor(s / 3600)}H${Math.floor((s % 3600) / 60)}M${Math.round(s % 60)}S`; }
function duracionTexto(s) { return (s >= 3600 ? Math.floor(s / 3600) + 'h\u00a0' : '') + Math.floor((s % 3600) / 60) + 'min'; }
function minuto(s) {
  const dos = n => String(n).padStart(2, '0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' + dos(Math.floor((s % 3600) / 60)) : Math.floor(s / 60)) + ':' + dos(s % 60);
}

function fechaLarga(iso) {
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} de ${meses[m - 1]} de ${a}`;
}

// Por frases si se puede y, si no, por palabras: nunca a media palabra
function recorta(texto, max) {
  if (texto.length <= max) return texto;
  const trozo = texto.slice(0, max - 1);
  const frase = trozo.lastIndexOf('. ');
  if (frase > max * 0.6) return trozo.slice(0, frase + 1);
  return trozo.slice(0, trozo.lastIndexOf(' ')).replace(/[\s,;:.(«–—-]+$/, '') + '…';
}

// Lo propio de cada episodio va delante; que es una entrevista de un podcast, si queda sitio
function descripcion(ep) {
  const texto = recorta(ep.resumen, 158);
  const cola = ` ${ep.invitado && !ep.tertulia ? 'Entrevista' : 'Tertulia'} en el podcast En Paralelo.`;
  return texto.endsWith('.') && texto.length + cola.length <= 165 ? texto + cola : texto;
}

const corto = ep => ep.invitado || ep.tituloSeo;
const imagenDe = ep => ep.id ? `https://img.youtube.com/vi/${ep.id}/maxresdefault.jpg` : DOM + '/assets/images/og-cover.jpg';
const altDe = ep => ep.invitado ? 'Episodio de En Paralelo con ' + esc(ep.invitado) : 'Tertulia de En Paralelo: ' + esc(ep.tituloSeo);

function cabecera({ titulo, desc, url, imagen, jsonld, js, tipo = 'article', noindex = false }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="author" content="En Paralelo Podcast" />
  <meta name="theme-color" content="#080808" />
  <meta name="google-site-verification" content="Y-yf8BwAHSARxnP3PtK5AOyoX5-Uar_PU6i9t7VG3Pw" />
${noindex ? '' : `  <link rel="canonical" href="${url}" />\n`}
  <link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="/assets/images/favicon-48.png" sizes="48x48" type="image/png" />
  <link rel="icon" href="/assets/images/favicon-192.png" sizes="192x192" type="image/png" />
  <link rel="apple-touch-icon" href="/assets/images/apple-touch-icon.png" />

  <meta property="og:type" content="${tipo}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${esc(titulo)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:image" content="${imagen}" />
  <meta property="og:locale" content="es_ES" />
  <meta property="og:site_name" content="En Paralelo Podcast" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(titulo)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${imagen}" />

${carga({ css: 'pagina', js, panda: true, noindex })}
${jsonld ? `
  <script type="application/ld+json">
${jsonld}
  </script>
` : ''}</head>
<body>
${menu(url.replace(DOM, ''))}
`;
}

const final = () => `
${pie()}
</body>
</html>
`;

const enBloque = datos => JSON.stringify(datos, null, 2).split('\n').map(l => '  ' + l).join('\n').replace(/</g, '\\u003c');

// ---------- RESPUESTAS ----------
// Lo que alguien preguntaría a Google o a un chat, contestado con lo que se dice en el episodio
// y el minuto exacto. Cada respuesta se entiende sola: es lo que un buscador puede citar. Todo
// sale de la transcripción, nunca de memoria: contenido/episodios.json, campo "respuestas",
// [{ p: pregunta, r: respuesta, cita: frase literal (si la hay), t: segundo en que se dice,
//    nota: una línea nuestra debajo, que no es del episodio (el teléfono 024) }].
function bloqueRespuestas(ep) {
  if (!ep.respuestas) return '';
  const deTertulia = !ep.invitado || ep.tertulia;
  const minutoDe = q => ep.id
    ? `<button type="button" data-t="${q.t}">Escúchalo en el ${minuto(q.t)}</button>`
    : `<span>En el ${minuto(q.t)} del episodio</span>`;
  return `
        <div class="glass-panel content-panel reveal" data-delay="100" style="margin-top:24px;">
          <span class="neon-label">En corto</span>
          <h2 style="margin:12px 0 16px;">${deTertulia ? 'Lo que contamos,<br />en pocas palabras.' : 'Lo que nos contó,<br />en pocas palabras.'}</h2>${ep.respuestas.map((q, i) => `
          <details class="ep-pregunta"${i ? '' : ' open'}>
            <summary><h3>${esc(q.p)}</h3></summary>
            <p>${esc(q.r)}</p>
            ${q.cita ? `<blockquote>«${esc(q.cita)}»</blockquote>
            ` : ''}<p class="ep-minuto">${minutoDe(q)}</p>${q.nota ? `
            <p class="ep-nota">${esc(q.nota).replace(/\b024\b/, '<a href="tel:024">024</a>')}</p>` : ''}
          </details>`).join('')}
        </div>
`;
}

// ---------- ÍNDICE CON MINUTOS ----------
// Lo escriben ellos al publicar cada episodio. Es la mejor descripción que hay de lo que
// se habla, y Google lo usa para enseñar los momentos clave. Cada línea pone el vídeo en
// ese punto (assets/js/episodio.js); sin vídeo, es solo una lista.
function bloqueIndice(ep) {
  if (!ep.capitulos || ep.capitulos.length < 3) return '';
  const lineas = ep.capitulos.map(([t, titulo]) => {
    const dentro = `<span>${minuto(t)}</span>${esc(titulo)}`;
    return `            <li>${ep.id ? `<button type="button" data-t="${t}">${dentro}</button>` : dentro}</li>`;
  }).join('\n');
  return `
        <div class="glass-panel content-panel" style="margin-top:24px;">
          <span class="neon-label">Índice del episodio</span>
          <h2 style="margin:12px 0 12px;">De qué hablamos,<br />minuto a minuto.</h2>
          ${ep.id ? '<p class="tr-nota">Pulsa en cualquier punto y el vídeo empieza ahí.</p>' : ''}
          <ol class="ep-indice">
${lineas}
          </ol>
        </div>
`;
}

// ---------- TRANSCRIPCIÓN ----------
// Es el mayor multiplicador del SEO de un podcast: convierte un episodio en
// miles de palabras indexables. Se admite texto plano con párrafos separados
// por línea en blanco, o una lista de {t, texto} con marcas de tiempo.
function bloqueTranscripcion(ep) {
  if (!ep.transcripcion) return '';

  let parrafos;
  if (Array.isArray(ep.transcripcion)) {
    parrafos = ep.transcripcion.map(p =>
      `            <p><span class="tr-t">${esc(p.t || '')}</span>${esc(p.texto)}</p>`
    ).join('\n');
  } else {
    parrafos = String(ep.transcripcion).split(/\n\s*\n/)
      .filter(p => p.trim())
      .map(p => `            <p>${esc(p.trim())}</p>`)
      .join('\n');
  }

  return `
        <div class="glass-panel content-panel" id="transcripcion" style="margin-top:24px;">
          <span class="neon-label">Transcripción</span>
          <h2 style="margin:12px 0 20px;">La conversación,<br />palabra por palabra.</h2>
          <p class="tr-nota">Transcripción del episodio completo. Puedes buscar dentro con Ctrl+F.</p>
          <div class="ep-transcripcion">
${parrafos}
          </div>
        </div>
`;
}

// ---------- DATOS PARA BUSCADORES ----------
function datosEpisodio(ep, url) {
  // sameAs dice cuál de los Antonio Hidalgo que hay es este. Solo lo que es de la persona: la web de
  // su empresa se enlaza en la página, pero no es ella
  const DE_CASA = { 'Enara Jiménez': '#enara', 'José Luis Garavito «Selu»': '#selu' };
  const invitados = ep.invitado ? ep.invitado.split(' y ').map((name, i, todos) => {
    if (DE_CASA[name]) return { '@id': DOM + '/nosotros' + DE_CASA[name] };
    const suyos = todos.length === 1 ? (ep.enlaces || []).filter(e => e.persona).map(e => e.url) : [];
    return {
      '@type': 'Person', name,
      ...(todos.length === 1 && ep.rolInvitado ? { description: ep.rolInvitado } : {}),
      ...(suyos.length ? { sameAs: suyos } : {}),
    };
  }) : [];
  const caps = ep.capitulos || [];

  const episodio = {
    '@type': 'PodcastEpisode',
    '@id': url + '#episodio',
    url,
    name: ep.titulo,
    description: ep.resumen,
    datePublished: ep.fecha,
    duration: duracionISO(ep.duracionSeg),
    inLanguage: 'es',
    image: imagenDe(ep),
    partOfSeries: { '@type': 'PodcastSeries', '@id': DOM + '/#podcast', name: 'EN PARALELO', url: DOM + '/' },
    // Con el mismo @id que en la portada y en Nosotros: para un buscador son los de siempre
    author: [
      { '@type': 'Person', '@id': DOM + '/nosotros#enara', name: 'Enara Jiménez', url: DOM + '/nosotros' },
      { '@type': 'Person', '@id': DOM + '/nosotros#selu', name: 'José Luis Garavito', alternateName: 'Selu', url: DOM + '/nosotros' },
    ],
    publisher: { '@type': 'Organization', '@id': DOM + '/#organizacion', name: 'En Paralelo Podcast', url: DOM + '/' },
    sameAs: PLATAFORMAS(ep).slice(0, ep.id ? 2 : 1).map(p => p[1]),
  };
  if (invitados.length) episodio.actor = invitados.length > 1 ? invitados : invitados[0];
  if (ep.keywords || ep.tema) episodio.keywords = (ep.keywords || [ep.tema]).join(', ');
  if (ep.audio) episodio.associatedMedia = { '@type': 'AudioObject', contentUrl: ep.audio, encodingFormat: 'audio/mpeg' };

  const grafo = [episodio];
  if (ep.id) {
    episodio.video = { '@id': url + '#video' };
    grafo.push({
      '@type': 'VideoObject',
      '@id': url + '#video',
      name: ep.titulo,
      description: ep.resumen,
      thumbnailUrl: imagenDe(ep),
      uploadDate: ep.fecha,
      duration: duracionISO(ep.duracionSeg),
      inLanguage: 'es',
      url,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ep.id}`,
      hasPart: caps.length < 3 ? undefined : caps.map(([t, name], i) => ({
        '@type': 'Clip', name, startOffset: t,
        endOffset: caps[i + 1] ? caps[i + 1][0] : ep.duracionSeg,
        url: `${url}?t=${t}`,
      })),
    });
  }
  grafo.push({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: DOM + '/' },
      { '@type': 'ListItem', position: 2, name: 'Episodios', item: DOM + '/episodios' },
      { '@type': 'ListItem', position: 3, name: corto(ep), item: url },
    ],
  });
  return enBloque({ '@context': 'https://schema.org', '@graph': grafo });
}

// Los tres del mismo tema más cercanos en fecha, sin repetir el anterior ni el siguiente
function parecidos(ep, i) {
  return episodios
    .map((e, j) => ({ e, lejos: Math.abs(i - j) }))
    .filter(x => x.lejos > 1 && ((ep.tema && x.e.tema === ep.tema) || (ep.invitado && x.e.invitado === ep.invitado)))
    .sort((a, b) => (b.e.invitado === ep.invitado) - (a.e.invitado === ep.invitado) || a.lejos - b.lejos)
    .slice(0, 3).map(x => x.e);
}

// ---------- PÁGINA DE EPISODIO ----------
function paginaEpisodio(ep, i) {
  const url = `${DOM}/episodios/${ep.slug}`;
  const nuevo = episodios[i - 1];
  const viejo = episodios[i + 1];
  const enlace = (e, rotulo) => e ? `<a href="/episodios/${e.slug}" class="ep-nav-item"><span>${rotulo}</span><strong>${esc(corto(e))}</strong></a>` : '';
  const varios = / y /.test(ep.invitado || '');

  const quien = !ep.invitado ? '' : `
        <div class="glass-panel content-panel reveal" data-delay="150" style="margin-top:24px;">
          <span class="neon-label">${varios ? 'Las invitadas' : 'Quién habla'}</span>
          <h2 style="margin:12px 0 20px;">${varios ? 'Quiénes son' : 'Quién es'} ${esc(ep.invitado)}</h2>
          <div class="lead-copy">
            <p>${esc(ep.bio || ep.rolInvitado + '.')}</p>
          </div>${!ep.enlaces ? '' : `
          <div class="ep-plat-row" style="margin-top:22px;">
            ${ep.enlaces.map(e => `<a href="${esc(e.url)}" target="_blank" rel="noopener" class="ep-plat">${esc(e.nombre)}</a>`).join('\n            ')}
          </div>`}
        </div>
`;

  return cabecera({
    titulo: ep.tituloSeo + ' | Podcast En Paralelo',
    desc: descripcion(ep),
    url, imagen: imagenDe(ep), jsonld: datosEpisodio(ep, url), js: ep.id ? ['episodio'] : [],
  }) + `
  <main id="app">
    <section class="subpage-hero ep-hero">
      <div class="section-wrapper">
        <nav class="ep-breadcrumb" aria-label="Ruta">
          <a href="/">Inicio</a> <span aria-hidden="true">›</span>
          <a href="/episodios">Episodios</a> <span aria-hidden="true">›</span>
          <span>${esc(corto(ep))}</span>
        </nav>
        <div class="subpage-hero-inner reveal">
          <span class="neon-label">${ep.invitado ? 'Episodio con ' + esc(ep.invitado) : 'Tertulia'}</span>
          <h1>${esc(ep.titulo)}</h1>
          <p class="ep-datos">
            <time datetime="${ep.fecha}">${fechaLarga(ep.fecha)}</time>
            <span aria-hidden="true">·</span> ${duracionTexto(ep.duracionSeg)}${ep.rolInvitado ? `
            <span aria-hidden="true">·</span> ${esc(ep.rolInvitado)}` : ''}
          </p>
        </div>
      </div>
    </section>

    <section class="subpage-content">
      <div class="section-wrapper">

        <div class="glass-panel content-panel reveal">${!ep.id ? '' : `
          <div class="ep-media" role="button" tabindex="0" data-yt="${ep.id}" aria-label="Reproducir el episodio${ep.invitado ? ' con ' + esc(ep.invitado) : ''}">
            ${miniatura(ep.id, { alt: altDe(ep), sizes: '(max-width: 1200px) calc(100vw - 84px), 1052px', urgente: true })}
            <span class="ep-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg></span>
          </div>
`}
          <p class="ep-resumen">${esc(ep.resumen)}</p>
          <p class="tr-nota">Episodio de <a href="/">En Paralelo</a>, el podcast de conversaciones sin guion que <a href="/nosotros">Enara Jiménez y José Luis Garavito (Selu)</a> hacen en Salamanca desde julio de 2025.</p>

          <div class="ep-plataformas">
            <span class="ep-plat-label">Escúchalo en</span>
            <div class="ep-plat-row">
              ${PLATAFORMAS(ep).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener" class="ep-plat">${n}</a>`).join('\n              ')}
            </div>
          </div>
        </div>
${bloqueRespuestas(ep)}${quien}${bloqueIndice(ep)}${bloqueTranscripcion(ep)}
        <div class="glass-panel content-panel reveal" data-delay="200" style="margin-top:24px;">
          <span class="neon-label">Sigue escuchando</span>
          <h2 style="margin:12px 0 20px;">Otros episodios</h2>
          <div class="ep-nav">
            ${[enlace(viejo, 'Anterior'), enlace(nuevo, 'Siguiente'), ...parecidos(ep, i).map(e => enlace(e, esc(ep.invitado && e.invitado === ep.invitado ? 'También con' : e.tema)))].filter(Boolean).join('\n            ')}
            <a href="/episodios" class="ep-nav-item ep-nav-item--todos"><span>Ver</span><strong>Todos los episodios</strong></a>
          </div>
        </div>

      </div>
    </section>

    <div class="scroll-indicator" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </div>

  </main>
${final()}`;
}

// ---------- ÍNDICE ----------
function paginaIndice() {
  const url = DOM + '/episodios';
  const desc = 'Todos los episodios del podcast En Paralelo con su vídeo, su resumen y su índice por minutos: psicología, emprendimiento, pareja, espiritualidad y salud, sin guion.';
  const jsonld = enBloque({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': url, url, name: 'Episodios de En Paralelo Podcast', inLanguage: 'es', description: desc, about: { '@id': DOM + '/#podcast' } },
      {
        '@type': 'ItemList',
        name: 'Episodios de En Paralelo',
        numberOfItems: episodios.length,
        itemListElement: episodios.map((ep, i) => ({
          '@type': 'ListItem', position: i + 1,
          url: `${DOM}/episodios/${ep.slug}`, name: ep.titulo,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: DOM + '/' },
          { '@type': 'ListItem', position: 2, name: 'Episodios', item: url },
        ],
      },
    ],
  });

  const tarjetas = episodios.map((ep, i) => `
          <article class="glass-panel ep-card">
            <a href="/episodios/${ep.slug}" class="ep-card-link">
              <div class="ep-card-thumb">
                ${miniatura(ep.id, { alt: altDe(ep), sizes: '(max-width: 900px) calc(100vw - 34px), 564px', urgente: i === 0 })}
              </div>
              <div class="ep-card-body">
                <span class="ep-card-meta"><time datetime="${ep.fecha}">${fechaLarga(ep.fecha)}</time> · ${duracionTexto(ep.duracionSeg)}${ep.tema ? ' · ' + esc(ep.tema) : ''}</span>
                <h2 class="ep-card-title">${esc(ep.titulo)}</h2>
                <p class="ep-card-desc">${esc(recorta(ep.resumen, 175))}</p>
                <span class="ep-card-cta">Ver el episodio →</span>
              </div>
            </a>
          </article>`).join('');

  return cabecera({
    titulo: 'Todos los episodios del podcast | En Paralelo',
    desc, url, imagen: DOM + '/assets/images/og-cover.jpg', jsonld, tipo: 'website',
  }) + `
  <main id="app">
    <section class="subpage-hero">
      <div class="section-wrapper">
        <div class="subpage-hero-inner reveal">
          <span class="neon-label">Episodios</span>
          <h1>Las conversaciones<br />que te dejan algo.</h1>
          <p class="subpage-subtitle">Sin guion, sin prisa y sin quedarse en la superficie. Nuevo episodio cada martes a las 6:00.</p>
        </div>
      </div>
    </section>

    <section class="subpage-content">
      <div class="section-wrapper">
        <div class="ep-grid">${tarjetas}
        </div>
      </div>
    </section>

    <div class="scroll-indicator" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </div>

  </main>
${final()}`;
}

// ---------- 404 ----------
// Vercel la sirve sola, con su código 404, para cualquier dirección que no exista.
function pagina404() {
  return cabecera({
    titulo: 'Página no encontrada | En Paralelo',
    desc: 'Esta página no existe o ha cambiado de sitio.',
    url: DOM + '/404', imagen: DOM + '/assets/images/og-cover.jpg', tipo: 'website', noindex: true,
  }) + `
  <main id="app">
    <section class="subpage-hero">
      <div class="section-wrapper">
        <div class="subpage-hero-inner reveal">
          <span class="neon-label">Error 404</span>
          <h1>Esta página<br />no existe.</h1>
          <p class="subpage-subtitle">Puede que el enlace sea antiguo o esté mal escrito. Si venías buscando un episodio, están todos en la lista.</p>
        </div>
      </div>
    </section>

    <section class="subpage-content">
      <div class="section-wrapper">
        <div class="glass-panel content-panel">
          <span class="neon-label">Los últimos episodios</span>
          <div class="ep-nav" style="margin-top:20px;">
            ${episodios.slice(0, 3).map(e => `<a href="/episodios/${e.slug}" class="ep-nav-item"><span>${fechaLarga(e.fecha)}</span><strong>${esc(corto(e))}</strong></a>`).join('\n            ')}
            <a href="/episodios" class="ep-nav-item"><span>Ver</span><strong>Todos los episodios</strong></a>
            <a href="/" class="ep-nav-item"><span>Volver</span><strong>A la portada</strong></a>
          </div>
        </div>
      </div>
    </section>
  </main>
${final()}`;
}

// ---------- LO ÚLTIMO, EN LA PORTADA ----------
// El carrusel es una selección hecha a mano; los tres más nuevos van debajo y se cambian solos.
function ultimos() {
  return `        <div class="ultimos reveal">
          <h3 class="ultimos-rotulo">Lo último</h3>
          <ul>
${episodios.slice(0, 3).map(e => `            <li><a href="/episodios/${e.slug}"><time datetime="${e.fecha}">${fechaLarga(e.fecha).replace(/ de \d{4}$/, '')}</time><strong>${esc(e.tituloSeo)}</strong></a></li>`).join('\n')}
          </ul>
        </div>`;
}

// ---------- LLMS.TXT ----------
// El texto se escribe en contenido/_llms.txt; la lista de episodios sale sola.
function llms() {
  const lista = episodios.map(ep =>
    `- [${ep.titulo}](${DOM}/episodios/${ep.slug}): ${ep.invitado ? `con ${ep.invitado} (${ep.rolInvitado})` : 'tertulia'}, ${fechaLarga(ep.fecha)}. ${recorta(ep.resumen, 220)}`
  ).join('\n');
  return fs.readFileSync(path.join(DIR, 'contenido', '_llms.txt'), 'utf8').replace('{{EPISODIOS}}', () => lista);
}

// ---------- ESCRITURA ----------
const dir = path.join(DIR, 'episodios');
if (!fs.existsSync(dir)) fs.mkdirSync(dir);

episodios.forEach((ep, i) => fs.writeFileSync(path.join(dir, ep.slug + '.html'), paginaEpisodio(ep, i)));
fs.writeFileSync(path.join(DIR, 'episodios.html'), paginaIndice());
fs.writeFileSync(path.join(DIR, '404.html'), pagina404());
fs.writeFileSync(path.join(DIR, 'llms.txt'), llms());

const PORTADA = path.join(DIR, 'index.html');
const portada = fs.readFileSync(PORTADA, 'utf8');
const salto = portada.includes('\r\n') ? '\r\n' : '\n';
const HUECO = /(<!--\[ultimos\][^>]*-->)[\s\S]*?([ \t]*<!--\[\/ultimos\]-->)/;
if (!HUECO.test(portada)) throw new Error('index.html: faltan las marcas <!--[ultimos]--> … <!--[/ultimos]-->');
fs.writeFileSync(PORTADA, portada.replace(HUECO, (m, abre, cierra) => abre + salto + ultimos().replace(/\n/g, salto) + salto + cierra));

const sobran = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !episodios.some(e => e.slug + '.html' === f));
if (sobran.length) console.log('  ojo, páginas sin ficha en episodios/:', sobran.join(', '));
console.log(`${episodios.length} episodios · ${episodios.filter(e => (e.capitulos || []).length > 2).length} con índice · ${episodios.filter(e => e.transcripcion).length} con transcripción`);
