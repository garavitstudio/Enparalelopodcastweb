// Genera las versiones de cada foto que la web sirve de verdad.
//
//   node build-imagenes.cjs                hace solo lo que falte
//   node build-imagenes.cjs --miniaturas   vuelve a bajar las miniaturas de YouTube
//
// Dos cosas distintas:
//
// 1. MINIATURAS DE EPISODIO. Antes se pedían a img.youtube.com. Con mala cobertura,
//    abrir la conexión con un segundo servidor cuesta más que la propia imagen, y son
//    lo primero que se ve en /episodios. Además así nadie contacta con Google por
//    entrar en la web. Se bajan una vez y se guardan en el repo.
//    Si cambiáis la miniatura en YouTube: npm run miniaturas.
//
// 2. FOTOS PROPIAS. Cada una en los anchos a los que se ve, recortada a la proporción
//    de su marco (lo que el marco tapa no se descarga), en AVIF y WebP.
//
//    Si se cambia una foto original por otra con el mismo nombre, se rehacen: su huella está
//    apuntada en contenido/fotos.json. El JPG de respaldo (el del <img>) se cambia a mano.
//
// Los nombres no llevan espacios a propósito: un espacio dentro de srcset rompe la
// etiqueta y el navegador se va al JPG sin avisar.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { createHash } = require('crypto');

const DIR = __dirname;
const IMAGENES = path.join(DIR, 'assets', 'images');
const MINIATURAS = path.join(IMAGENES, 'episodios');
const ANCHOS_MINIATURA = [480, 640, 960, 1280];

// `de`: se prueba en orden, porque _originals/ no viaja en el repo.
// `marco`: proporción ancho/alto a la que se ve (null = entera).
const FOTOS = [
  { base: 'enara-retrato', de: ['assets/images/enara-retrato.jpg'], anchos: [128, 296, 440] },
  { base: 'jose-retrato', de: ['assets/images/jose-retrato.jpg'], anchos: [128, 296, 440] },
  { base: 'enara-jose-1', de: ['_originals/Enara y jose 1.JPG', 'assets/images/enara-jose-1.jpg'], marco: 3 / 4, anchos: [440, 868] },
  { base: 'enara-jose-2', de: ['_originals/Enara y jose 2.JPG', 'assets/images/Enara y jose 2.JPG'], marco: 3 / 2, anchos: [320, 500, 970] },
  { base: 'enara-jose-3', de: ['_originals/Enara y jose 3.png', 'assets/images/enara-jose-3.jpg'], marco: 3 / 2, anchos: [320, 500, 970] },
  { base: 'se-un-invitado', de: ['_originals/Sé un invitado .jpg', 'assets/images/se-un-invitado.jpg'], marco: 3 / 4, anchos: [410, 820] },
  { base: 'porque-nacio', de: ['assets/images/porque-nacio.jpg'], anchos: [360, 685] },
];

const existe = f => fs.existsSync(path.join(DIR, f));

const HUELLAS = path.join(DIR, 'contenido', 'fotos.json');
const huella = f => createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest('hex').slice(0, 16);

async function versiones(sharp, entrada, salida, anchos, marco, calidad) {
  let hechas = 0;
  for (const ancho of anchos) {
    const faltan = ['avif', 'webp'].filter(ext => !fs.existsSync(`${salida}-${ancho}.${ext}`));
    if (!faltan.length) continue;
    // rotate() sin argumentos aplica el giro que traen las fotos del móvil y la cámara
    const tam = marco ? { width: ancho, height: Math.round(ancho / marco), fit: 'cover' } : { width: ancho };
    const base = sharp(entrada).rotate().resize({ ...tam, withoutEnlargement: true });
    for (const ext of faltan) {
      const opciones = ext === 'avif' ? { quality: calidad.avif, effort: 7 } : { quality: calidad.webp, effort: 6 };
      await base.clone()[ext](opciones).toFile(`${salida}-${ancho}.${ext}`);
      hechas++;
    }
  }
  return hechas;
}

// Todos los episodios que aparecen en algún sitio: los del JSON y los escritos a mano
function episodiosUsados() {
  const ids = new Set(JSON.parse(fs.readFileSync(path.join(DIR, 'contenido', 'episodios.json'), 'utf8')).map(e => e.id).filter(Boolean));
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const m of html.matchAll(/data-yt(?:id)?="([\w-]{11})"/g)) ids.add(m[1]);
  }
  return [...ids];
}

async function run() {
  const rehacer = process.argv.includes('--miniaturas');
  const pendientes = episodiosUsados().filter(id => rehacer ||
    !fs.existsSync(path.join(MINIATURAS, `${id}-640.jpg`)) ||
    ANCHOS_MINIATURA.some(a => !fs.existsSync(path.join(MINIATURAS, `${id}-${a}.avif`)) || !fs.existsSync(path.join(MINIATURAS, `${id}-${a}.webp`))));
  // Solo se compara con la huella del mismo fichero: en otro ordenador puede no estar _originals/
  // y salir de la copia del repo, y eso no es haber cambiado la foto
  const huellas = fs.existsSync(HUELLAS) ? JSON.parse(fs.readFileSync(HUELLAS, 'utf8')) : {};
  const antes = JSON.stringify(huellas);
  const cambiadas = new Set();
  for (const f of FOTOS) {
    const origen = f.de.find(existe);
    if (!origen) continue;
    const ahora = huella(origen), apuntada = huellas[f.base];
    if (apuntada && apuntada.de === origen && apuntada.huella !== ahora) cambiadas.add(f.base);
    if (!apuntada || apuntada.de === origen) huellas[f.base] = { de: origen, huella: ahora };
  }
  const apuntar = () => { if (JSON.stringify(huellas) !== antes) fs.writeFileSync(HUELLAS, JSON.stringify(huellas, null, 2) + '\n'); };
  const fotos = FOTOS.filter(f => cambiadas.has(f.base) || f.anchos.some(a => !existe(`assets/images/${f.base}-${a}.avif`) || !existe(`assets/images/${f.base}-${a}.webp`)));
  if (!fotos.length) apuntar();
  if (!pendientes.length && !fotos.length) return console.log('imagenes: todo al día');

  const sharp = require('sharp');
  fs.mkdirSync(MINIATURAS, { recursive: true });

  for (const id of pendientes) {
    // maxresdefault no existe en vídeos antiguos o en baja resolución; hqdefault, siempre
    let jpg = null;
    for (const tam of ['maxresdefault', 'sddefault', 'hqdefault']) {
      try {
        jpg = execFileSync('curl', ['-sfL', '--max-time', '30', `https://img.youtube.com/vi/${id}/${tam}.jpg`], { maxBuffer: 20 * 1024 * 1024 });
        break;
      } catch (e) { /* se prueba con la siguiente */ }
    }
    if (!jpg) throw new Error(`No se pudo bajar la miniatura de ${id}. ¿Hay conexión? ¿Es correcto el id?`);
    if (rehacer) for (const a of ANCHOS_MINIATURA) for (const e of ['avif', 'webp']) fs.rmSync(path.join(MINIATURAS, `${id}-${a}.${e}`), { force: true });
    const n = await versiones(sharp, jpg, path.join(MINIATURAS, id), ANCHOS_MINIATURA, 16 / 9, { avif: 50, webp: 74 });
    // Para los iPhone con iOS 12 y 13, que no leen AVIF ni WebP
    await sharp(jpg).resize({ width: 640, height: 360, fit: 'cover' }).jpeg({ quality: 70, mozjpeg: true }).toFile(path.join(MINIATURAS, `${id}-640.jpg`));
    console.log(`imagenes: miniatura ${id} (${n} archivos)`);
  }

  for (const f of fotos) {
    const origen = f.de.find(existe);
    if (!origen) throw new Error(`Falta la foto original de ${f.base}: ${f.de.join(' o ')}`);
    if (cambiadas.has(f.base)) for (const a of f.anchos) for (const e of ['avif', 'webp']) fs.rmSync(path.join(IMAGENES, `${f.base}-${a}.${e}`), { force: true });
    const n = await versiones(sharp, path.join(DIR, origen), path.join(IMAGENES, f.base), f.anchos, f.marco, { avif: 55, webp: 78 });
    console.log(`imagenes: ${f.base} (${n} archivos, desde ${origen})${cambiadas.has(f.base) ? '. La foto ha cambiado: cambia también su JPG de respaldo' : ''}`);
  }
  apuntar(); // después de rehacerlas: si algo falla a medias, la próxima vez lo vuelve a intentar
}

run().catch(e => { console.error('\n' + e.message); process.exit(1); });
