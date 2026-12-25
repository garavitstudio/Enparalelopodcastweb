// ===== FONDO CRT ANALÓGICO: grano, barrido, cortes de señal y vídeos fantasma =====
//
// Rendimiento (2026-12-07 y 2026-12-16). Antes todo se pintaba en un canvas a pantalla
// completa 60 veces por segundo. En móvil daba tirones (también en un S24 Ultra) y
// obligaba a re-desenfocar cada cristal con backdrop-filter en cada fotograma. Ahora el
// aspecto es el mismo y aquí no se pinta nada: solo se decide CUÁNDO pasa cada cosa.
//  - Grano y barrido: CSS puro (ver assets/css/background.css).
//  - Todo lo decorativo late a la vez, 12 veces por segundo: es la clase .crt, que se
//    pone aquí (ver EL PULSO en background.css).
//  - Vídeos fantasma: un <video> normal. Vienen en gris y oscurecidos de fábrica
//    (fantasma-N.mp4, ver assets/videos/glitch/README-VIDEOS.md), así que los mueve la
//    GPU sin filtros ni JavaScript por fotograma.
//  - Cortes de señal: tres franjas que se enseñan un instante.
//  - Sin <canvas> a propósito: estrenar uno deja el hilo principal esperando a que la
//    gráfica monte su contexto (hasta 600 ms con la CPU de un móvil lento).
//  - Nada arranca hasta un segundo después de cargar: los primeros fotogramas de la
//    página son los más caros para la gráfica y no se compite con ellos.
//  - Modo ligero (.ligero en vez de .crt): mismo aspecto pero quieto y sin cristales
//    desenfocados. Se activa en equipos muy modestos o si, medido en marcha, la página
//    no llega a 40 fotogramas por segundo.
//  - Movimiento reducido: todo quieto, sin cortes ni vídeos.
//  - Ahorro de datos o red lenta: sin vídeos.

(function () {
  'use strict';

  const senal = document.querySelector('.bg-senal');
  if (!senal) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const redLenta = conn.saveData === true || /2g|3g/.test(conn.effectiveType || '');
  const muyModesto = (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2) ||
                     (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);

  // ===== MODO LIGERO =====
  // Se recuerda mientras dure la visita para que la página siguiente ya nazca ligera.
  const raiz = document.documentElement;
  const CLAVE = 'ep:ligero';
  let ligero = muyModesto;
  try { ligero = ligero || sessionStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin almacenamiento */ }
  if (ligero) raiz.classList.add('ligero');

  function aligerar() {
    ligero = true;
    raiz.classList.remove('crt');
    raiz.classList.add('ligero');
    try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* sin almacenamiento */ }
  }

  // Mide con todo en marcha: 90 fotogramas seguidos. Se usa la mediana para que un
  // tirón suelto (una imagen que entra, otra pestaña) no cuente.
  function comprobarFluidez() {
    const huecos = [];
    let antes = 0;
    function mide(t) {
      if (document.hidden) return; // con la pestaña oculta la medida no vale
      if (antes) huecos.push(t - antes);
      antes = t;
      if (huecos.length < 90) { requestAnimationFrame(mide); return; }
      huecos.sort((a, b) => a - b);
      if (huecos[45] > 25) aligerar();
    }
    requestAnimationFrame(mide);
  }

  // ===== CORTES DE SEÑAL =====
  // De una a tres franjas horizontales (o un pulso tenue a pantalla completa) que se
  // ven un instante: un fotograma a 60 Hz, dos a 120 Hz.
  const franjas = [];

  function crearFranjas() {
    for (let i = 0; i < 3; i++) {
      const f = document.createElement('i');
      f.className = 'bg-corte';
      senal.appendChild(f);
      franjas.push(f);
    }
  }

  function franja(f, color, arriba, alto) {
    f.style.background = color;
    f.style.transform = 'translate3d(0,' + arriba + 'px,0) scaleY(' + alto + ')';
    f.style.visibility = 'visible';
  }

  function corte(pulso) {
    requestAnimationFrame((t0) => {
      const alto = window.innerHeight;
      if (pulso) {
        franja(franjas[0], 'rgba(255,255,255,0.04)', 0, alto);
      } else {
        const n = (Math.random() * 3 | 0) + 1;
        for (let i = 0; i < n; i++) {
          franja(franjas[i], Math.random() > 0.4 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.015)',
            Math.random() * alto | 0, Math.random() * 80 + 5 | 0);
        }
      }
      requestAnimationFrame(function quita(t) {
        if (t - t0 < 15) { requestAnimationFrame(quita); return; }
        franjas.forEach((f) => { f.style.visibility = ''; });
      });
    });
  }

  // Unos 2,4 cortes y 0,3 pulsos por segundo
  function latido() {
    if (document.hidden || ligero) return;
    const r = Math.random();
    if (r < 0.24) corte(false);
    else if (r < 0.27) corte(true);
  }

  // ===== VÍDEOS FANTASMA =====
  const VIDEOS = ['/assets/videos/glitch/fantasma-1.mp4', '/assets/videos/glitch/fantasma-2.mp4'];
  let fantasma = null;

  function crearVideo() {
    fantasma = document.createElement('video');
    fantasma.className = 'bg-fantasma';
    fantasma.muted = true;
    fantasma.defaultMuted = true;
    fantasma.playsInline = true;
    fantasma.setAttribute('playsinline', '');
    fantasma.disableRemotePlayback = true;
    fantasma.loop = false;
    fantasma.preload = 'metadata';
    senal.insertBefore(fantasma, senal.firstChild); // por debajo de los cortes
  }

  function siguiente() {
    setTimeout(aparecer, Math.random() * 9000 + 1000); // 1-10 s entre apariciones
  }

  function cuandoVisible(fn) {
    const alVolver = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', alVolver);
      fn();
    };
    document.addEventListener('visibilitychange', alVolver);
  }

  function aparecer() {
    if (ligero) return;
    // Pestaña oculta: no descargamos ni reproducimos nada hasta que vuelva.
    if (document.hidden) { cuandoVisible(aparecer); return; }

    const ruta = VIDEOS[Math.random() * VIDEOS.length | 0];

    const arrancar = () => {
      if (fantasma.duration > 4) {
        fantasma.currentTime = Math.random() * (fantasma.duration - 4);
      }
      fantasma.play().then(() => {
        fantasma.classList.add('se-ve'); // corte seco, sin fundido
        setTimeout(() => {
          fantasma.classList.remove('se-ve');
          fantasma.pause();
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
    if (reduceMotion || ligero) return;
    raiz.classList.add('crt'); // todos los adornos arrancan en este mismo instante
    crearFranjas();
    setInterval(latido, 100);
    setTimeout(comprobarFluidez, 1500);
    if (!redLenta) {
      crearVideo();
      setTimeout(aparecer, Math.random() * 3000 + 3000); // primera aparición a los 3-6 s
    }
  }

  function trasCargar() {
    setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(iniciar, { timeout: 1000 });
      else iniciar();
    }, 1000);
  }

  if (document.readyState === 'complete') trasCargar();
  else window.addEventListener('load', trasCargar, { once: true });
})();
