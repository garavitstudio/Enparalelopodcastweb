// ===== VÍDEOS FANTASMA DEL FONDO =====
//
//   npm run optimize-videos              → assets/videos/glitch/
//   node optimize-videos.cjs <carpeta>   → los deja en otra carpeta, para compararlos
//
// Coge los originales de assets/videos/glitch/_raw/ y los deja listos: sin sonido, en gris,
// a 640 px y OSCURECIDOS DE FÁBRICA. background.js los pinta tal cual, sin filtros por
// fotograma (era lo que daba tirones en el móvil).
//
// Por qué tan oscuros: delante va texto gris sin cristal detrás. Con una pared blanca de
// fondo no había quien leyera (contraste de 1,75:1 cuando el mínimo es 4,5:1). Desde el
// 2026-12-25 todas las escenas acaban igual de oscuras, y ninguna ilumina la pantalla:
//  - Las normales bajan al 45 %, y lo que aún así sale claro se aplasta (la «rodilla»).
//  - Las que ya eran claras de origen (tercer valor del trozo) bajan más y con más curva,
//    para que se siga reconociendo a la persona sin que la pared se encienda.
//
// Ojo: /assets se guarda un año en la caché del navegador. Un vídeo que cambie necesita
// nombre nuevo, aquí y en la lista VIDEOS de assets/js/background.js.

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;

const ORIGEN = path.join(__dirname, 'assets', 'videos', 'glitch', '_raw');
const DESTINO = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'assets', 'videos', 'glitch');

// Los que tienen montaje propio: solo los trozos buenos, en segundos del original. Fuera
// quedan los que llevaban rótulos grandes, capturas de Instagram o fotos de otras personas.
// El recorte quita la franja de abajo, con los subtítulos incrustados: detrás del texto de
// la página, otro texto es lo que más estorba.
const CLARA = 1;
const MONTAJES = {
  'video1.mp4': {
    salida: 'fantasma-3.mp4',
    recorte: '1920:960:0:0',
    trozos: [
      [0, 9.9], [13.3, 17.3], [18.3, 24.9, CLARA], [29.65, 30.95], [33.15, 35.9], [37.45, 38.35],
      [39.45, 48.1, CLARA], [50.1, 51.25], [52.75, 54.95], [56.65, 62.7, CLARA], [62.8, 68.1],
      [70.75, 74.75], [77.15, 78.45], [78.55, 85.05, CLARA], [86.55, 91.7], [92.8, 96.5, CLARA],
      [98.4, 102.8], [105.15, 106.4], [107.2, 109.2],
    ],
  },
  'video2.mp4': {
    salida: 'fantasma-4.mp4',
    recorte: '1920:960:0:0',
    trozos: [
      [0, 4.7], [7.15, 12.2], [14.6, 17.1, CLARA], [19.95, 24.6], [28.6, 31.4, CLARA],
      [35.1, 37, CLARA], [40.75, 47, CLARA], [50.7, 56.45], [56.5, 60.35, CLARA], [60.45, 68],
      [75.85, 77.1], [79.55, 87.05], [90.2, 92.2],
    ],
  },
};

// Por encima de 50, la luz sube solo al 40 %: el detalle se queda y el fogonazo se va
const rodilla = (luz) => `16+if(gt(${luz},50),50+(${luz}-50)*0.4,${luz})`;
const LUZ_NORMAL = rodilla('(val-16)*0.45');
const LUZ_CLARA = rodilla('219*0.40*pow(clip((val-16)/219,0,1),1.6)');

function filtro({ recorte, trozos }) {
  const final = (clara) => [
    recorte && `crop=${recorte}`,
    'scale=640:-2:flags=lanczos',
    'format=yuv420p',
    `lutyuv=y='${clara ? LUZ_CLARA : LUZ_NORMAL}':u=128:v=128`, // 128 = sin color
  ].filter(Boolean).join(',');

  if (!trozos) return `[0:v]${final(false)},fps=24[v]`;
  return trozos.map(([desde, hasta, clara], i) =>
    `[0:v]trim=${desde}:${hasta},setpts=PTS-STARTPTS,${final(clara)}[t${i}]`).join(';') +
    ';' + trozos.map((_, i) => `[t${i}]`).join('') + `concat=n=${trozos.length}:v=1,fps=24[v]`;
}

function convertir(original) {
  const montaje = MONTAJES[original] || { salida: path.parse(original).name + '.mp4' };
  const destino = path.join(DESTINO, montaje.salida);
  return new Promise((resolve) => {
    const proceso = spawn(ffmpeg, [
      '-v', 'error', '-y', '-i', path.join(ORIGEN, original),
      '-filter_complex', filtro(montaje), '-map', '[v]', '-an',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p',
      '-g', '48',                // un fotograma clave cada 2 s: saltar a un punto al azar es rápido
      '-movflags', '+faststart', // el índice al principio: empieza sin bajar el final
      destino,
    ], { stdio: ['ignore', 'inherit', 'inherit'] });
    proceso.on('error', (e) => { console.error(`❌ ${original}: ${e.message}`); resolve(false); });
    proceso.on('exit', (codigo) => {
      if (codigo === 0) console.log(`✔️ ${original} → ${montaje.salida} (${Math.round(fs.statSync(destino).size / 1024)} KB)`);
      else console.error(`❌ ${original}: ffmpeg ha salido con el código ${codigo}`);
      resolve(codigo === 0);
    });
  });
}

const originales = fs.existsSync(ORIGEN)
  ? fs.readdirSync(ORIGEN).filter((f) => /\.(mp4|mov|webm|avi|mkv)$/i.test(f))
  : [];

if (!originales.length) {
  console.log('No hay vídeos en assets/videos/glitch/_raw/. Deja ahí los originales y vuelve a ejecutarlo.');
} else {
  fs.mkdirSync(DESTINO, { recursive: true });
  console.log(`🎬 ${originales.length} vídeo(s) para convertir…`);
  Promise.all(originales.map(convertir)).then((bien) => {
    if (bien.every(Boolean)) console.log('✅ Listos. Los nombres van en la lista VIDEOS de assets/js/background.js.');
    else process.exitCode = 1;
  });
}
