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
//    no llega a 40 fotogramas por segundo. Al activarse se suelta todo: ni vídeo, ni
//    cortes, ni temporizadores.
//  - El glitch es la firma de la web: solo lo pierde quien de verdad no puede con él. Un
//    ordenador ocupado con otra cosa lo apaga un rato y lo vuelve a encender solo.
//  - Movimiento reducido: todo quieto, sin cortes ni vídeos.
//  - Ahorro de datos o red lenta: sin vídeos.

(function () {
  'use strict';

  const conn = navigator.connection || {};
  // Safari y Firefox no dicen qué red hay: si la página ha tardado en llegar, no sobra para bajar
  // un vídeo de adorno que pesa diez veces más que ella, ni fotos por adelantado (las de
  // utils.js). Se pregunta con la página ya cargada.
  const redLenta = window.epRedLenta = () => {
    if (conn.effectiveType) return conn.saveData === true || /2g|3g/.test(conn.effectiveType);
    const t = performance.timing;
    return !!t && t.loadEventStart - t.navigationStart > 2500;
  };

  const senal = document.querySelector('.bg-senal');
  if (!senal) return;
  // Está en utils.js, que en base.js va detrás de este fichero: se busca al usarla, no aquí
  const enCalma = (fn) => (window.enCalma ? window.enCalma(fn) : fn());

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const muyModesto = (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2) ||
                     (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);

  // ===== MODO LIGERO =====
  // Cuántas veces se le vuelve a dar una oportunidad al fondo después de apagarlo. A un equipo
  // sobrado, siempre: si va a tirones es que está ocupado con otra cosa (montando un vídeo, por
  // ejemplo) y se le pasará. A un ordenador justo, y a un móvil que no dice su memoria (los iPhone),
  // una. A los demás móviles, ninguna. Se recuerda mientras dure la visita, para que la página
  // siguiente ya nazca ligera.
  const dedo = window.matchMedia('(pointer: coarse)').matches;
  const memoria = navigator.deviceMemory || 0;
  const sobrado = memoria ? memoria >= 8 : !dedo;
  const oportunidades = sobrado ? Infinity : dedo && memoria ? 0 : 1;

  const raiz = document.documentElement;
  const CLAVE = 'ep:ligero2';
  let ligero = muyModesto;
  try { ligero = ligero || (!sobrado && sessionStorage.getItem(CLAVE) === '1'); } catch (e) { /* sin almacenamiento */ }
  if (ligero) raiz.classList.add('ligero');

  let apagones = 0;
  let turno = 0; // cambia al apagar y al encender: lo que quedara a medias de antes ya no cuenta

  function aligerar() {
    ligero = true;
    turno++;
    apagones++;
    raiz.classList.remove('crt');
    raiz.classList.add('ligero');
    clearInterval(latidos);
    franjas.forEach((f) => { f.style.visibility = ''; });
    if (fantasma) {
      fantasma.classList.remove('se-ve');
      fantasma.pause();
      fantasma.removeAttribute('src');
      fantasma.load(); // suelta la memoria del vídeo
    }
    if (apagones <= oportunidades) {
      setTimeout(otraOportunidad, Math.min(apagones * apagones * 6000, 60000)); // 6 s, 24 s, 54 s y cada minuto
      return;
    }
    try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* sin almacenamiento */ }
  }

  // Si ahora, sin adornos, la página va suelta, el fondo vuelve. Si sigue a tirones, se espera más
  function otraOportunidad() {
    enCalma(() => medir((bien) => {
      if (!bien) { setTimeout(otraOportunidad, 6000); return; }
      raiz.classList.remove('ligero');
      ligero = false;
      encender();
    }));
  }

  // Con la pestaña oculta no hay fotogramas, y al volver el hueco dura lo que se haya estado fuera:
  // una medida partida así no vale y se empieza de cero.
  let ocultaciones = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) ocultaciones++; });

  // ¿Va suelta la página? Mide un segundo y medio como mucho: contando solo fotogramas, un
  // equipo que va a 5 por segundo tardaba veinte segundos en aligerarse. Manda la mediana, y
  // también la media sin los tres peores huecos: así un tirón suelto (una imagen que entra) no
  // cuenta, pero sí uno de cada pocos fotogramas, que la mediana no ve.
  // Una ventana tapada por otra, o con la pantalla apagada, puede no darse por oculta y recibir un
  // fotograma por segundo. Eso no dice nada del equipo: se mide otra vez más tarde. En un móvil no
  // hay ventanas encima, así que a la segunda sí se da por malo.
  function medir(fn, vacias) {
    if (document.hidden) { cuandoVisible(() => medir(fn, vacias)); return; }
    const vista = ocultaciones;
    const huecos = [];
    let inicio = 0;
    let antes = 0;
    requestAnimationFrame(function mide(t) {
      if (ocultaciones !== vista) { medir(fn, vacias); return; }
      if (antes) huecos.push(t - antes);
      else inicio = t;
      antes = t;
      if (huecos.length < 90 && t - inicio < 1500) { requestAnimationFrame(mide); return; }
      if (huecos.length < 5 && !(dedo && vacias)) { setTimeout(() => medir(fn, true), 2500); return; }
      huecos.sort((a, b) => a - b);
      const tope = aTreinta ? 42 : 25;
      const normales = huecos.slice(0, -3);
      const media = normales.reduce((suma, h) => suma + h, 0) / (normales.length || 1);
      fn(huecos[huecos.length >> 1] <= tope && media <= tope * 1.3);
    });
  }

  // Con todo en marcha. Si va a tirones, fuera adornos
  function comprobarFluidez() {
    const mio = turno;
    medir((bien) => { if (mio === turno && !bien) aligerar(); });
  }

  // ===== CORTES DE SEÑAL =====
  // De una a tres franjas horizontales (o un pulso tenue a pantalla completa) que se
  // ven un instante: un fotograma a 60 Hz, dos a 120 Hz.
  const franjas = [];
  let latidos = 0;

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
  const VIDEOS = ['/assets/videos/glitch/fantasma-3.mp4', '/assets/videos/glitch/fantasma-4.mp4'];
  let fantasma = null;
  let medidoConVideo = false;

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

  // En un equipo sobrado salen aunque se esté bajando; en los demás esperan a que la página pare
  function dentroDe(ms) {
    const mio = turno;
    setTimeout(() => {
      const sale = () => { if (mio === turno) aparecer(); };
      if (sobrado && medidoConVideo) sale(); else enCalma(sale);
    }, ms);
  }

  function siguiente() {
    dentroDe(Math.random() * 9000 + 1000); // 1-10 s entre apariciones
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
    const mio = turno;
    // Pestaña oculta: no descargamos ni reproducimos nada hasta que vuelva.
    if (document.hidden) { cuandoVisible(() => { if (mio === turno) aparecer(); }); return; }

    const ruta = VIDEOS[Math.random() * VIDEOS.length | 0];

    const arrancar = () => {
      if (mio !== turno) return;
      if (fantasma.duration > 4) {
        fantasma.currentTime = Math.random() * (fantasma.duration - 4);
      }
      fantasma.play().then(() => {
        if (mio !== turno) return;
        fantasma.classList.add('se-ve'); // corte seco, sin fundido
        // El vídeo es lo más caro del fondo: la primera vez se vuelve a medir con él
        if (!medidoConVideo) { medidoConVideo = true; setTimeout(comprobarFluidez, 500); }
        setTimeout(() => {
          if (mio !== turno) return;
          fantasma.classList.remove('se-ve');
          fantasma.pause();
          siguiente();
        }, Math.random() * 2000 + 4500); // 4,5-6,5 s visible
      }).catch(() => { if (mio === turno) siguiente(); });
    };

    if (fantasma.getAttribute('src') === ruta && fantasma.readyState >= 1) {
      arrancar();
      return;
    }
    const listo = () => { fantasma.removeEventListener('error', fallo); arrancar(); };
    const fallo = () => { fantasma.removeEventListener('loadedmetadata', listo); if (mio === turno) siguiente(); };
    fantasma.addEventListener('loadedmetadata', listo, { once: true });
    fantasma.addEventListener('error', fallo, { once: true });
    fantasma.src = ruta;
  }

  // El ahorro de batería del iPhone y el de Chrome en portátiles clavan la pantalla en 30 fotogramas
  // por segundo. Eso no es un equipo ahogado: se mira antes de que se mueva nada, y tiene que ir
  // clavado, porque uno que va mal da huecos desiguales.
  let aTreinta = false;
  function mirarElPaso() {
    if (document.hidden) { cuandoVisible(mirarElPaso); return; }
    const vista = ocultaciones;
    const huecos = [];
    let antes = 0;
    requestAnimationFrame(function mira(t) {
      if (ocultaciones !== vista) { mirarElPaso(); return; }
      if (antes) huecos.push(t - antes);
      antes = t;
      if (huecos.length < 12) { requestAnimationFrame(mira); return; }
      huecos.sort((a, b) => a - b);
      aTreinta = huecos[2] > 30 && huecos[9] < 37;
      iniciar();
    });
  }

  // ===== ARRANQUE =====
  function iniciar() {
    crearFranjas();
    if (!redLenta()) crearVideo();
    encender();
  }

  function encender() {
    turno++;
    medidoConVideo = false;
    raiz.classList.add('crt'); // todos los adornos arrancan en este mismo instante
    clearInterval(latidos);
    latidos = setInterval(latido, 100);
    setTimeout(comprobarFluidez, 1500);
    if (fantasma) dentroDe(Math.random() * 1500 + 1500); // la primera, enseguida: es la firma de la web
  }

  function trasCargar() {
    setTimeout(() => {
      if (reduceMotion || ligero) return;
      enCalma(() => {
        if ('requestIdleCallback' in window) requestIdleCallback(mirarElPaso, { timeout: 1000 });
        else mirarElPaso();
      });
    }, 1000);
  }

  if (document.readyState === 'complete') trasCargar();
  else window.addEventListener('load', trasCargar, { once: true });
})();
