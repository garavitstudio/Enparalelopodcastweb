// Avisa a Bing (y con él a los asistentes que buscan en Bing) de las páginas que han cambiado.
//
//   npm run avisar        DESPUÉS de desplegar, nunca antes: vienen a mirarlas enseguida
//
// Es el protocolo IndexNow: la clave es pública a propósito y vive en <clave>.txt, en la
// raíz de la web. Google no lo usa: a Google le basta el sitemap.
const fs = require('fs');
const path = require('path');

const DOM = 'https://enparalelopodcast.com';
const CLAVE = '47fe1bb352102489a4654b3f600b92d4';

(async () => {
  const fechas = JSON.parse(fs.readFileSync(path.join(__dirname, 'contenido', 'fechas.json'), 'utf8'));
  const ultima = Object.values(fechas).map(f => f.fecha).sort().pop();
  const urlList = Object.keys(fechas).filter(r => fechas[r].fecha === ultima).map(r => DOM + r);

  const puesta = await fetch(`${DOM}/${CLAVE}.txt`);
  if (!puesta.ok) throw new Error('La clave aún no está en la web: falta desplegar');

  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'enparalelopodcast.com', key: CLAVE, keyLocation: `${DOM}/${CLAVE}.txt`, urlList }),
  });
  console.log(`${urlList.length} páginas con fecha ${ultima}: IndexNow contesta ${r.status}`);
  if (r.status > 202) process.exit(1);
})().catch(e => { console.error(e.message); process.exit(1); });
