// Genera sitemap.xml con la fecha en que cambió de verdad cada página.
//
// Antes ponía a todas la fecha del día en que se compilaba, aunque no hubiera cambiado
// nada: cuando Google ve que esa fecha miente, deja de hacerle caso. La huella del
// contenido de cada página se guarda en contenido/fechas.json; solo se mueve la fecha
// si cambia lo que se lee, no el menú, el pie ni las versiones de los recursos.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = __dirname;
const DOM = 'https://enparalelopodcast.com';
const REGISTRO = path.join(DIR, 'contenido', 'fechas.json');

const episodios = JSON.parse(fs.readFileSync(path.join(DIR, 'contenido', 'episodios.json'), 'utf8')).filter(e => !e.borrador); // sin página todavía
const rutas = ['/', '/episodios', ...episodios.map(e => `/episodios/${e.slug}`),
  '/nosotros', '/comunidad', '/invitados', '/patrocinadores', '/privacidad', '/aviso-legal', '/cookies'];

const registro = fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : {};
const hoy = new Date().toLocaleDateString('sv'); // AAAA-MM-DD de aquí: con toISOString, pasada la medianoche salía ayer
const nuevo = {};

for (const ruta of rutas) {
  const html = fs.readFileSync(path.join(DIR, ruta === '/' ? 'index.html' : ruta.slice(1) + '.html'), 'utf8');
  const titulo = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const texto = (html.match(/<main[\s\S]*<\/main>/) || [''])[0].replace(/<(script|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  // Google cuenta como cambio el texto, los datos estructurados y los enlaces
  const datos = (html.match(/ld\+json">[\s\S]*?<\/script>/g) || []).join('').replace(/\s+/g, ' ');
  const enlaces = [...(html.match(/<main[\s\S]*<\/main>/) || [''])[0].matchAll(/ href="([^"]+)"/g)].map(m => m[1]).join(' ');
  const huella = crypto.createHash('sha256').update([titulo, desc, texto, datos, enlaces].join('\n')).digest('hex').slice(0, 12);
  const antes = registro[ruta];
  nuevo[ruta] = { huella, fecha: antes && antes.huella === huella ? antes.fecha : hoy };
}

fs.writeFileSync(REGISTRO, JSON.stringify(nuevo, null, 2) + '\n');
fs.writeFileSync(path.join(DIR, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map(r => `  <url><loc>${DOM}${r}</loc><lastmod>${nuevo[r].fecha}</lastmod></url>`).join('\n')}
</urlset>
`);
const movidas = rutas.filter(r => nuevo[r].fecha === hoy).length;
console.log(`sitemap: ${rutas.length} páginas, ${movidas} con fecha de hoy`);
