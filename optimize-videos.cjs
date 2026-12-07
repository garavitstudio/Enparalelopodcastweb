const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');

// Set the ffmpeg path from the installed binary so it works on any machine
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const rawDir = path.join(__dirname, 'assets', 'videos', 'glitch', '_raw');
const outDir = path.join(__dirname, 'assets', 'videos', 'glitch');

if (!fs.existsSync(rawDir)) {
  fs.mkdirSync(rawDir, { recursive: true });
}

// Support most common video formats
const files = fs.readdirSync(rawDir).filter(f => f.match(/\.(mp4|mov|webm|avi|mkv)$/i));

if (files.length === 0) {
  console.log('\n❌ No se han encontrado vídeos en la carpeta "assets/videos/glitch/_raw/".');
  console.log('👉 Por favor, coloca ahí tus vídeos originales y vuelve a ejecutar este comando.\n');
  process.exit(0);
}

console.log(`\n🎬 Se han encontrado ${files.length} vídeo(s) para optimizar...`);

let i = 0;

function processNext() {
  if (i >= files.length) {
    console.log('\n✅ ¡Todos los vídeos han sido optimizados y están listos para usarse!');
    console.log('📁 Carpeta de destino final: assets/videos/glitch/');
    console.log('\n👻 Recuerda añadir sus nombres a la lista VIDEOS de assets/js/background.js para que la web los reproduzca.\n');
    return;
  }
  
  const file = files[i];
  const inputPath = path.join(rawDir, file);
  
  // Force output to mp4 format for best browser compatibility
  const basename = path.parse(file).name;
  const forcedOutputName = basename + '.mp4';
  const outputPath = path.join(outDir, forcedOutputName);

  console.log(`\n⏳ Procesando [${i + 1}/${files.length}]: ${file}`);
  
  ffmpeg(inputPath)
    // Remove audio track completely
    .noAudio()
    // 640 px de ancho, en GRIS y OSCURECIDO al 45 % de fábrica (2026-12-07).
    // background.js ya no aplica filtros por fotograma: los pinta tal cual, así
    // que un vídeo que no pase por aquí se vería en color y con todo su brillo.
    .videoFilters([
      'scale=640:-2:flags=lanczos',
      'format=gray',
      "lutyuv=y='16+(val-16)*0.45'",
      'format=yuv420p',
    ])
    // Set format to mp4
    .format('mp4')
    // High compression (CRF 30 is low quality, perfect for CRT VHS look)
    .outputOptions([
      '-vcodec libx264',
      '-crf 30',          // Agresive compression
      '-preset slow',     // Más lento al convertir, menos peso para el visitante
      '-pix_fmt yuv420p', // Web standard pixel format
      '-g 48',            // Un fotograma clave cada 2 s: saltar a un punto al azar es rápido
      '-movflags +faststart', // El índice al principio: empieza a reproducirse sin bajar el final
      '-r 24'             // 24 FPS for cinematic/old look and less weight
    ])
    .on('end', () => {
      console.log(`✔️ Terminado: ${forcedOutputName} -> Guardado en: assets/videos/glitch/`);
      i++;
      processNext();
    })
    .on('error', (err) => {
      console.error(`❌ Error procesando ${file}:`, err.message);
      i++;
      processNext();
    })
    .save(outputPath);
}

// Start processing sequence
processNext();
