// Avisa a Bing (y con él a los asistentes que buscan en Bing) de las páginas que han cambiado.
//
//   npm run avisar             DESPUÉS de desplegar, nunca antes: vienen a mirarlas enseguida
//   npm run avisar -- --ensayo dice qué mandaría, sin mandar nada
//
// Manda lo que ha cambiado desde el último aviso que llegó bien (contenido/avisado.json); la
// primera vez, la web entera. Antes mandaba solo lo de la última fecha, y si se compilaba dos
// días seguidos sin avisar, lo del primero no se avisaba nunca.
//
// Es el protocolo IndexNow: la clave es pública a propósito y vive en <clave>.txt, en la
// raíz de la web. Google no lo usa: a Google le basta el sitemap.
const fs = require('fs');
const path = require('path');

const DOM = 'https://enparalelopodcast.com';
const CLAVE = '47fe1bb352102489a4654b3f600b92d4';

(async () => {
  const fechas = JSON.parse(fs.readFileSync(path.join(__dirname, 'contenido', 'fechas.json'), 'utf8'));
  const REGISTRO = path.join(__dirname, 'contenido', 'avisado.json');
  const avisado = fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : {};
  const rutas = Object.keys(fechas).filter(r => fechas[r].huella !== avisado[r]);
  const urlList = rutas.map(r => DOM + r);
  if (!rutas.length) return console.log('Nada nuevo que avisar');
  if (process.argv.includes('--ensayo')) return console.log(`Mandaría ${rutas.length}:\n${rutas.join('\n')}`);

  const puesta = await fetch(`${DOM}/${CLAVE}.txt`);
  if (!puesta.ok) throw new Error('La clave aún no está en la web: falta desplegar');

  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'enparalelopodcast.com', key: CLAVE, keyLocation: `${DOM}/${CLAVE}.txt`, urlList }),
  });
  console.log(`${urlList.length} páginas: IndexNow contesta ${r.status}`);
  if (r.status > 202) process.exit(1);
  for (const ruta of rutas) avisado[ruta] = fechas[ruta].huella;
  fs.writeFileSync(REGISTRO, JSON.stringify(avisado, null, 2) + '\n');
})().catch(e => { console.error(e.message); process.exit(1); });
