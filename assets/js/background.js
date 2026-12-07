// ===== FONDO CRT ANALÓGICO: grano, barrido, cortes de señal y vídeos fantasma =====
//
// Rendimiento (2026-12-07). Antes todo se pintaba en un canvas a pantalla completa
// 60 veces por segundo, con ctx.filter y una fusión 'color' en cada fotograma de
// vídeo. En móvil daba tirones (también en un S24 Ultra) y obligaba a re-desenfocar
// cada cristal con backdrop-filter en cada fotograma. Ahora el aspecto es el mismo
// y el coste es casi nulo:
//  - Grano: un lienzo que se pinta UNA vez y que mueve la GPU con transform (CSS).
//  - Barrido: CSS puro (.scan-lines::after).
//  - #bg-canvas solo pinta cuando hay algo que pintar: un vídeo fantasma (a 24 fps,
//    la velocidad real del vídeo) o un corte de señal, que se borra al fotograma
//    siguiente. El resto del tiempo está vacío y quieto.
//  - Los vídeos vienen en gris y oscurecidos de fábrica (fantasma-N.mp4, ver
//    assets/videos/glitch/README-VIDEOS.md): sin filtros por fotograma.
//  - Nada arranca hasta que la página ha cargado: no compite con el primer pintado.
//  - Movimiento reducido: grano quieto, sin cortes ni vídeos.
//  - Ahorro de datos, red lenta o dispositivo muy modesto: sin vídeos.
//  - El logo de fondo que se inyectaba aquí (logo.svg, 1 MB) quedaba tapado por el
//    canvas opaco: no se veía nunca y se descargaba igual. Fuera.

(function () {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pantallaPequena = window.matchMedia('(max-width: 768px)');
  const conn = navigator.connection || {};
  const redLenta = conn.saveData === true || /2g|3g/.test(conn.effectiveType || '');
  const muyModesto = (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2) ||
                     (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);
  const conVideos = !reduceMotion && !redLenta && !muyModesto;

  // ===== GRANO =====
  // Tesela de ruido de 256 px, repetida sobre un lienzo más grande que la pantalla
  // (MARGEN por lado) para que al moverse nunca enseñe el borde. El alto cubre
  // también la pantalla sin la barra del navegador: así, cuando la barra se esconde
  // al hacer scroll en el móvil, no hay que repintar nada.
  const TESELA = 256;
  const MARGEN = 128;
  let grano = null;
  let granoAncho = 0;
  let granoAlto = 0;
  let tesela = null;

  function crearTesela() {
    const c = document.createElement('canvas');
    c.width = c.height = TESELA;
    const t = c.getContext('2d');
    const img = t.createImageData(TESELA, TESELA);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255 | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    t.putImageData(img, 0, 0);
    return c;
  }

  // Solo crece: girar el móvil o agrandar la ventana lo repinta una vez;
  // encoger no hace nada (lo que sobra queda fuera de la pantalla).
  function dimensionarGrano() {
    const ancho = Math.ceil(window.innerWidth) + MARGEN * 2;
    const alto = Math.ceil(Math.max(window.innerHeight, screen.height || 0)) + MARGEN * 2;
    if (ancho <= granoAncho && alto <= granoAlto) return;
    granoAncho = Math.max(ancho, granoAncho);
    granoAlto = Math.max(alto, granoAlto);
    grano.width = granoAncho;
    grano.height = granoAlto;
    grano.style.width = granoAncho + 'px';
    grano.style.height = granoAlto + 'px';
    const g = grano.getContext('2d');
    g.fillStyle = g.createPattern(tesela, 'repeat');
    g.fillRect(0, 0, granoAncho, granoAlto);
  }

  function crearGrano() {
    tesela = crearTesela();
    grano = document.createElement('canvas');
    grano.className = 'bg-grano';
    grano.setAttribute('aria-hidden', 'true');
    dimensionarGrano();
    canvas.parentNode.insertBefore(grano, canvas);
    let espera = 0;
    window.addEventListener('resize', () => {
      clearTimeout(espera);
      espera = setTimeout(dimensionarGrano, 250);
    });
  }

  // ===== CANVAS DE VÍDEO Y CORTES DE SEÑAL =====
  let w = 0;
  let h = 0;
  function dimensionarCanvas() {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if (nw !== w || nh !== h) {
      w = canvas.width = nw;
      h = canvas.height = nh;
    }
  }

  const PASO_VIDEO = 1000 / 24; // los vídeos van a 24 fps: pintar más rápido no aporta nada
  let rafId = 0;
  let ultimo = 0;
  let sucio = false;      // el canvas tiene algo pintado que hay que borrar
  let pendiente = null;   // 'cortes' | 'pulso'
  let fantasma = null;    // <video> oculto que sirve de textura
  let videoVisible = false;
  let videoOpacidad = 0;

  function pedir() {
    if (!rafId) rafId = requestAnimationFrame(fotograma);
  }

  function fotograma(t) {
    rafId = 0;
    const conVideo = videoVisible && fantasma && !fantasma.paused && !fantasma.ended &&
                     fantasma.readyState >= 2;
    if (conVideo && !pendiente && t - ultimo < PASO_VIDEO - 3) { pedir(); return; }
    ultimo = t;

    if (sucio) { ctx.clearRect(0, 0, w, h); sucio = false; }
    if (conVideo || pendiente) dimensionarCanvas();
    if (conVideo) { pintarVideo(); sucio = true; }
    if (pendiente) { pintarEvento(pendiente); pendiente = null; sucio = true; }

    // Con vídeo, seguimos; si solo quedó un corte pintado, el próximo fotograma lo borra.
    if (conVideo || sucio) pedir();
  }

  function pintarVideo() {
    // object-fit: cover
    const vw = fantasma.videoWidth || w;
    const vh = fantasma.videoHeight || h;
    const escala = Math.max(w / vw, h / vh);
    const sw = w / escala;
    const sh = h / escala;
    ctx.globalAlpha = videoOpacidad;
    ctx.drawImage(fantasma, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  function pintarEvento(tipo) {
    if (tipo === 'pulso') {
      // Pulso eléctrico a pantalla completa, muy tenue
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    // Cortes de señal: franjas horizontales que duran un fotograma
    const n = (Math.random() * 3 | 0) + 1;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.015)';
      ctx.fillRect(0, Math.random() * h, w, Math.random() * 80 + 5);
    }
  }

  // Misma frecuencia que antes (0,04 y 0,005 por fotograma a 60 fps), comprobada
  // 10 veces por segundo en lugar de 60.
  function latido() {
    if (document.hidden || pendiente) return;
    const r = Math.random();
    if (r < 0.24) pendiente = 'cortes';
    else if (r < 0.27) pendiente = 'pulso';
    else return;
    pedir();
  }

  // ===== VÍDEOS FANTASMA =====
  const VIDEOS = ['fantasma-1.mp4', 'fantasma-2.mp4'];

  function crearVideo() {
    fantasma = document.createElement('video');
    fantasma.muted = true;
    fantasma.defaultMuted = true;
    fantasma.playsInline = true;
    fantasma.setAttribute('playsinline', '');
    fantasma.loop = false;
    fantasma.preload = 'metadata';
    fantasma.setAttribute('aria-hidden', 'true');
    fantasma.style.display = 'none';
    document.body.appendChild(fantasma); // tiene que estar en el DOM para que play() funcione
  }

  function siguiente() {
    setTimeout(senal, Math.random() * 9000 + 1000); // 1-10 s entre apariciones
  }

  function cuandoVisible(fn) {
    const alVolver = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', alVolver);
      fn();
    };
    document.addEventListener('visibilitychange', alVolver);
  }

  function senal() {
    // Pestaña oculta: no descargamos ni reproducimos nada hasta que vuelva.
    if (document.hidden) { cuandoVisible(senal); return; }

    const ruta = '/assets/videos/glitch/' + VIDEOS[Math.random() * VIDEOS.length | 0];

    const arrancar = () => {
      if (fantasma.duration > 4) {
        fantasma.currentTime = Math.random() * (fantasma.duration - 4);
      }
      fantasma.play().then(() => {
        videoVisible = true;
        videoOpacidad = pantallaPequena.matches ? 0.78 : 0.6; // corte seco, sin fundido
        pedir();
        setTimeout(() => {
          videoVisible = false;
          fantasma.pause();
          pedir(); // borra el último fotograma
          siguiente();
        }, Math.random() * 2000 + 4500); // 4,5-6,5 s visible
      }).catch(siguiente);
    };

    if (fantasma.getAttribute('src') === ruta && fantasma.readyState >= 1) {
      arrancar();
      return;
    }
    const listo = () => { fantasma.removeEventListener('error', fallo); arrancar(); };
    const fallo = () => { fantasma.removeEventListener('loadedmetadata', listo); siguiente(); };
    fantasma.addEventListener('loadedmetadata', listo, { once: true });
    fantasma.addEventListener('error', fallo, { once: true });
    fantasma.src = ruta;
  }

  // ===== ARRANQUE =====
  function iniciar() {
    crearGrano();
    if (reduceMotion) return; // grano quieto (lo para el CSS), sin cortes ni vídeos
    setInterval(latido, 100);
    if (conVideos) {
      crearVideo();
      setTimeout(senal, Math.random() * 3000 + 3000); // primera aparición a los 3-6 s
    }
  }

  function trasCargar() {
    if ('requestIdleCallback' in window) requestIdleCallback(iniciar, { timeout: 1500 });
    else setTimeout(iniciar, 200);
  }

  if (document.readyState === 'complete') trasCargar();
  else window.addEventListener('load', trasCargar, { once: true });
})();
