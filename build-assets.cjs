// Junta y minimiza el CSS y el JavaScript en assets/dist/, que es lo que pide la web.
// Se edita en assets/css y assets/js; lo de assets/dist no se toca a mano.
//
// Por qué: la portada pedía 8 hojas y 6 scripts con todos sus comentarios. Con mala
// cobertura cada petición cuenta, y las hojas de estilo no dejan ver nada hasta llegar.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const esbuild = require('esbuild');
const { versionar } = require('./versiones.cjs');

const DIR = __dirname;
const DIST = path.join(DIR, 'assets', 'dist');

// El ORDEN importa en el CSS: gana la última regla. Es el mismo que tenían las
// etiquetas sueltas, y por eso panda y app se repiten en las dos hojas propias: son las
// que corrigen a index y a subpage, y tienen que ir detrás.
const GRUPOS = {
  'comun.css': ['fonts', 'global', 'background', 'header', 'footer'],
  'portada.css': ['index', 'panda', 'app'],
  'pagina.css': ['subpage', 'panda', 'app'],

  'base.js': ['background', 'utils', 'formularios', 'app', 'medir'],
  'portada.js': ['carousel', 'waveform'],
  'invitados.js': ['guests'],
  'episodio.js': ['episodio'],
  'panda.js': ['panda'],
  'fondo.js': ['background'],
  'comhis.js': ['formularios', 'comhis'],
};

fs.mkdirSync(DIST, { recursive: true });
for (const f of fs.readdirSync(DIST)) if (!GRUPOS[f]) fs.rmSync(path.join(DIST, f));

const resumen = [];
for (const [salida, fuentes] of Object.entries(GRUPOS)) {
  const tipo = salida.split('.').pop();
  const codigo = fuentes
    .map(f => fs.readFileSync(path.join(DIR, 'assets', tipo, `${f}.${tipo}`), 'utf8'))
    .join(tipo === 'js' ? '\n;\n' : '\n');

  const { code, warnings } = esbuild.transformSync(versionar(codigo, salida), {
    loader: tipo,
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    // Hasta los iPhone que se quedaron en iOS 12 y los Android 4.4 con el último Chrome que admiten
    target: ['chrome61', 'safari11.1', 'firefox60'],
  });
  for (const w of warnings) console.warn(`aviso en ${salida}: ${w.text}${w.location ? ' · ' + w.location.lineText.trim() : ''}`);

  const destino = path.join(DIST, salida);
  if (!fs.existsSync(destino) || fs.readFileSync(destino, 'utf8') !== code) fs.writeFileSync(destino, code);
  resumen.push(`${salida} ${(zlib.brotliCompressSync(code).length / 1024).toFixed(1)}`);
}
console.log(`assets: ${resumen.join(' · ')} (KB comprimidos)`);
