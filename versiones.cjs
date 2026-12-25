// Pone a cada recurso propio la huella de su contenido: /assets/x.webp?v=3f9a1c2b
//
// Todo lo que cuelga de /assets se sirve como "immutable" durante un año (vercel.json):
// el navegador no vuelve a pedirlo si la URL no cambia. Con la huella cambia solo lo que
// de verdad ha cambiado. Antes era una marca de tiempo igual para todo, y publicar una
// coma obligaba a quien ya conocía la web a descargarla entera otra vez.
//
// Si un archivo no existe, la compilación se para: mejor aquí que en producción.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = __dirname;
const huellas = new Map();

function huella(ruta) { // ruta desde la raíz de la web: assets/…
  if (!huellas.has(ruta)) {
    const archivo = path.join(DIR, decodeURIComponent(ruta));
    if (!fs.existsSync(archivo)) return null;
    huellas.set(ruta, crypto.createHash('sha256').update(fs.readFileSync(archivo)).digest('hex').slice(0, 8));
  }
  return huellas.get(ruta);
}

// Las rutas propias empiezan justo tras una comilla, un paréntesis o (en srcset) un
// espacio. Las absolutas (https://…/assets/) no se tocan: son las que leen las redes
// sociales y Google, y deben quedar limpias.
const RUTAS = /(?<=["'(\s,])((?:\/|\.\.\/)?(?:assets\/|fonts\/|images\/)[\w./-]+\.(?:css|js|webp|avif|jpe?g|png|svg|gif|woff2|m4a|mp4))(\?v=\w+)?(?=["')\s,])/g;

function versionar(texto, quien) {
  return texto.replace(RUTAS, (todo, ruta) => {
    // ../fonts/x (dentro del CSS) y assets/x (sin barra) son la misma carpeta /assets
    const limpia = ruta.startsWith('../') ? 'assets/' + ruta.slice(3) : ruta.replace(/^\//, '');
    if (!limpia.startsWith('assets/')) return todo;
    const v = huella(limpia);
    if (!v) throw new Error(`${quien}: no existe ${limpia}`);
    return `/${limpia}?v=${v}`;
  });
}

module.exports = { versionar, huella };
