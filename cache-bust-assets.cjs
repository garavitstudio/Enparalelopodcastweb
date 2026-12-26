// Último paso de `npm run publicar`: pone la huella a cada recurso de los HTML (ver
// versiones.cjs) y repasa que no se publique nada roto. Si algo falla, se para y lo dice.
const fs = require('fs');
const path = require('path');
const { versionar } = require('./versiones.cjs');

const DIR = __dirname;
const paginas = [
  ...fs.readdirSync(DIR).filter(f => f.endsWith('.html')),
  ...fs.readdirSync(path.join(DIR, 'episodios')).filter(f => f.endsWith('.html')).map(f => 'episodios/' + f),
];

const textos = new Map();
for (const p of paginas) {
  const antes = fs.readFileSync(path.join(DIR, p), 'utf8');
  const html = versionar(antes, p);
  if (html !== antes) fs.writeFileSync(path.join(DIR, p), html);
  textos.set(p, html);
}

// ---------- REPASO ----------
const fallos = [];
const archivoDe = ruta => ruta === '/' ? 'index.html' : ruta.slice(1) + '.html';
const nombres = new Map(); // de cada episodio en los datos para buscadores

for (const [p, html] of textos) {
  // El mismo script o la misma hoja dos veces: pasó el 2026-12-07 y cada ficha de
  // episodio arrancaba dos fondos y dos pandas.
  const vistos = new Set();
  for (const [, ruta] of html.matchAll(/<(?:script[^>]*? src|link rel="stylesheet" href)="([^"?]+)/g)) {
    if (vistos.has(ruta)) fallos.push(`${p}: carga dos veces ${ruta}`);
    vistos.add(ruta);
  }
  if (!vistos.size) fallos.push(`${p}: no carga ninguna hoja ni script`);

  // Enlaces internos que no llevan a ningún sitio
  for (const [, ruta, ancla] of html.matchAll(/ href="(\/[^"#?]*|)(?:#([\w-]+))?"/g)) {
    if (ruta.startsWith('/assets/') || ruta.startsWith('/api/') || (!ruta && !ancla)) continue;
    const destino = ruta ? archivoDe(ruta) : p;
    if (!textos.has(destino)) fallos.push(`${p}: enlace roto a ${ruta}`);
    else if (ancla && !textos.get(destino).includes(`id="${ancla}"`)) fallos.push(`${p}: ${ruta}#${ancla} no existe`);
  }

  // Sin medidas la página da un salto al llegar la imagen; sin alt, no se puede leer
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/ alt="/.test(img) || !/ width="/.test(img) || !/ height="/.test(img)) fallos.push(`${p}: imagen sin alt, width o height: ${img.slice(0, 110)}`);
  }

  // Un episodio con un nombre en la portada y otro en su ficha son dos episodios para un buscador
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(json, (clave, v) => {
        if (v && v.name && /#episodio$/.test(v['@id'])) {
          const otro = nombres.get(v['@id']);
          if (otro && otro.nombre !== v.name) fallos.push(`${p}: «${v.name}» se llama «${otro.nombre}» en ${otro.p}`);
          nombres.set(v['@id'], { nombre: v.name, p });
        }
        return v;
      });
    } catch (e) { fallos.push(`${p}: datos para buscadores mal escritos: ${e.message}`); }
  }
}

if (fallos.length) {
  console.error(`\nNO PUBLICAR, hay ${fallos.length} fallo(s):\n  ` + [...new Set(fallos)].join('\n  '));
  process.exit(1);
}
console.log(`versiones: ${paginas.length} páginas al día y repasadas`);
