// ===== PODCAST WAVEFORM / SIRI WAVE =====

(function () {
  const section = document.getElementById('waveform-section');
  const canvas = document.getElementById('waveform-canvas');
  const btn = document.getElementById('waveform-btn');
  const nota = section && section.querySelector('.waveform-note');
  const audioSrc = '/assets/audio/clip.m4a';

  // Iconos propios en lugar de los símbolos de texto
  const ICO = 'class="ui-icon ui-icon--inline" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"';
  const BTN_PLAY = '<svg ' + ICO + '><path d="M8.4 5.6 18.4 12 8.4 18.4z"/></svg>Reproducir';
  const BTN_PAUSA = '<svg ' + ICO + '><path d="M9.2 5.8v12.4"/><path d="M14.8 5.8v12.4"/></svg>Pausar';

  if (!canvas || !section) return;

  let ctx = null; // se crea al llegar a la sección: estrenar un canvas bloquea el hilo
  let audio = null;
  let analyser = null;
  let audioCtx = null;
  let dataArray = null;
  let isPlaying = false;
  let animFrame = null;
  let triggered = false;

  let enPantalla = false; // la sección se ve: solo entonces se anima

  // Coste (2026-12-16): la onda va a 30 fotogramas por segundo y con un punto cada
  // 4 px, que con estas curvas tan suaves no se distingue de uno por píxel. El halo son
  // dos trazos, uno ancho y tenue debajo: shadowBlur desenfocaba cada línea en cada
  // fotograma y era, con diferencia, lo más caro de la sección.
  const PASO_MS = 1000 / 30;
  const PASO_PX = 4;
  let ultimo = 0;

  function toca(t) {
    if (t - ultimo < PASO_MS - 3) return false;
    ultimo = t;
    return true;
  }

  function trazar(color, ancho, halo) {
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    const base = ctx.globalAlpha;
    ctx.globalAlpha = base * 0.16;
    ctx.lineWidth = ancho + halo;
    ctx.stroke();
    ctx.globalAlpha = base * 0.28;
    ctx.lineWidth = ancho + halo * 0.45;
    ctx.stroke();
    ctx.globalAlpha = base;
    ctx.lineWidth = ancho;
    ctx.stroke();
  }

  function ajustar() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  window.addEventListener('resize', () => {
    if (!ctx || canvas.width === canvas.offsetWidth) return; // solo si cambia el ancho
    ajustar(); // y esto la borra: si no se está animando, hay que volver a dibujarla
    if (!animFrame) drawIdleWave();
  });

  // Siri-style wave (without audio)
  function drawIdleWave(t = performance.now()) {
    if (!ctx) return; // el botón se puede pulsar sin haber llegado aquí (con un lector de pantalla)
    animFrame = enPantalla ? requestAnimationFrame(drawIdleWave) : 0;
    if (!toca(t) && enPantalla) return;

    const w = canvas.width;
    const h = canvas.height;
    const idleT = t * 0.0009; // por tiempo, no por fotograma: igual a 60 que a 120 Hz

    ctx.clearRect(0, 0, w, h);

    const waves = [
      { amp: 15, freq: 0.012, speed: 0.8, color: 'rgba(255,237,74,0.35)', offset: 0 },
      { amp: 22, freq: 0.008, speed: 0.5, color: 'rgba(255,237,74,0.2)', offset: 1.5 },
      { amp: 10, freq: 0.018, speed: 1.2, color: 'rgba(255,237,74,0.2)', offset: 3 },
      { amp: 18, freq: 0.006, speed: 0.3, color: 'rgba(0,229,255,0.12)', offset: 4.5 },
    ];

    waves.forEach(wave => {
      ctx.beginPath();

      for (let x = 0; x <= w + PASO_PX; x += PASO_PX) {
        const y = h / 2 +
          Math.sin(x * wave.freq + idleT * wave.speed + wave.offset) * wave.amp +
          Math.sin(x * wave.freq * 2.3 + idleT * wave.speed * 0.7 + wave.offset) * (wave.amp * 0.4);

        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }

      trazar(wave.color, 2, 9);
    });
  }

  // Active wave (with audio analyser)
  function drawActiveWave(t = performance.now()) {
    if (!analyser || !ctx) return;
    animFrame = enPantalla ? requestAnimationFrame(drawActiveWave) : 0;
    if (!toca(t) && enPantalla) return;

    const w = canvas.width;
    const h = canvas.height;

    analyser.getByteFrequencyData(dataArray);

    ctx.clearRect(0, 0, w, h);

    // Mirror wave from frequency data
    const barCount = 80;
    const step = Math.floor(dataArray.length / barCount);

    ctx.beginPath();

    for (let i = 0; i < barCount; i++) {
      const x = (i / barCount) * w;
      const val = dataArray[i * step] / 255;
      const y = h / 2 + (Math.sin(i * 0.2 + Date.now() * 0.002) * 10 + val * h * 0.3);

      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    trazar('rgba(255,237,74,0.8)', 2.5, 13);

    // Mirror below
    ctx.beginPath();

    for (let i = 0; i < barCount; i++) {
      const x = (i / barCount) * w;
      const val = dataArray[i * step] / 255;
      const y = h / 2 - (Math.sin(i * 0.2 + Date.now() * 0.002) * 10 + val * h * 0.3);

      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    trazar('rgba(255,237,74,0.3)', 1.5, 7);
  }

  function initAudio() {
    if (audio) return;

    // Sin precarga: el intento automático de más abajo casi siempre lo frena el
    // navegador, y con la precarga normal se descargaban 650 KB para nada.
    audio = new Audio();
    audio.preload = 'none';
    audio.crossOrigin = 'anonymous';
    audio.src = audioSrc;
    audio.addEventListener('ended', enReposo);
    // Se ha parado sin tocar el botón: una llamada, los auriculares que se quitan, o la cobertura
    ['pause', 'error'].forEach((que) => audio.addEventListener(que, () => {
      if (isPlaying && (audio.paused || audio.error)) { peticion++; audio.pause(); enReposo(); }
    }));
    // Y se ha retomado sin tocarlo: desde los controles del móvil o de los auriculares
    audio.addEventListener('playing', () => {
      if (isPlaying || audio.paused) return;
      peticion++;
      if (audioCtx && audioCtx.state !== 'running') audioCtx.resume();
      enMarcha();
    });

    // Sin Web Audio (el modo de aislamiento del iPhone lo quita) suena igual, con la onda en reposo
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    audioCtx = new Contexto();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    dataArray = new Uint8Array(analyser.frequencyBinCount);

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
  }

  function enReposo() {
    isPlaying = false;
    if (btn) btn.innerHTML = BTN_PLAY;
    cancelAnimationFrame(animFrame);
    drawIdleWave();
  }

  function enMarcha() {
    isPlaying = true;
    if (btn) btn.innerHTML = BTN_PAUSA;
    cancelAnimationFrame(animFrame);
    (analyser ? drawActiveWave : drawIdleWave)();
  }

  // La nota promete que suena sola, y a quien solo ha bajado con la rueda o el dedo el navegador no le deja
  function noSuenaSola() { if (nota) nota.textContent = 'dale al play, son 25 segundos'; }

  let peticion = 0; // la última vez que se le ha dado: lo que conteste una anterior ya no cuenta

  function togglePlay(loHaTocado) {
    initAudio();
    const esta = ++peticion;

    if (isPlaying) {
      audio.pause();
      enReposo();
      return;
    }
    // Dentro del toque: hasta Safari 16.3 no arranca si se pide en el .then, y sonaba en silencio
    if (audioCtx && audioCtx.state !== 'running') audioCtx.resume();
    if (audio.error) audio.load(); // la otra vez no se pudo descargar: de nuevas
    audio.play().then(() => {
      document.dispatchEvent(new CustomEvent('ep:audio', { detail: audio })); // para medir.js
      if (esta === peticion) enMarcha();
    }, () => { // el navegador no deja, o no se ha podido descargar
      noSuenaSola();
      if (esta === peticion) enReposo();
    });
    // El botón responde en cuanto se toca: con mala cobertura tardaba segundos en cambiar y parecía
    // roto. Si arranca solo se espera a que suene, porque el navegador puede no dejar.
    if (loHaTocado) enMarcha();
  }

  // Quien ya ha tocado el botón manda: no vuelve a sonar sola aunque pase otra vez por aquí
  let arranque = 0;
  function mandaLaPersona() { triggered = true; clearTimeout(arranque); }
  if (btn) btn.addEventListener('click', () => { mandaLaPersona(); togglePlay(true); });
  // Manda el vídeo, también si el clip estaba pedido y aún no había empezado a sonar
  document.addEventListener('ep:video', () => {
    mandaLaPersona();
    if (!audio) return;
    peticion++;
    audio.pause();
    if (isPlaying) enReposo();
  });

  // Solo se anima mientras la sección está en pantalla (2026-12-07). Antes la onda
  // corría desde la carga aunque no se viera, y al aparecer arrancaba una segunda
  // cadena de requestAnimationFrame que ya nunca se paraba.
  function animar() {
    cancelAnimationFrame(animFrame);
    animFrame = 0;
    if (enPantalla && !ctx) { ajustar(); ctx = canvas.getContext('2d'); }
    if (enPantalla) (isPlaying && analyser ? drawActiveWave : drawIdleWave)();
  }

  // Sin él (iPhone con iOS 12.1 o anterior) la onda se queda quieta y el botón suena igual
  if (!('IntersectionObserver' in window)) {
    noSuenaSola();
    ajustar();
    ctx = canvas.getContext('2d');
    drawIdleWave();
    return;
  }

  // Auto-trigger on scroll
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      enPantalla = entry.isIntersecting;
      animar();
      if (entry.isIntersecting && entry.intersectionRatio >= 0.4 && !triggered) {
        // Solo suena sola si ya ha habido algún toque en la página: sin él, el
        // navegador no deja, y montar el audio para nada cuesta un tirón.
        const toques = navigator.userActivation;
        if (toques && !toques.hasBeenActive) { noSuenaSola(); return; }
        triggered = true;
        arranque = setTimeout(() => { if (enPantalla && !isPlaying) togglePlay(); }, 800);
      }
    });
  }, { threshold: [0, 0.4] });

  observer.observe(section);
})();
