// ===== MEDICIÓN PROPIA =====
// Cuenta las visitas en nuestra base, sin Google y sin cookies. El plan: docs/plan-metricas.md.
//
// No guarda nada en el navegador. Cada página abierta lleva un número al azar que se olvida al
// cerrarla, y casi siempre salen dos envíos: uno al llegar y otro al irse. Lo que se manda:
//   vista       alguien abre la página, y de dónde viene
//   scroll      hasta dónde la ha visto (25, 50, 75 y 100 %)
//   clic        qué pulsa y en qué punto, para el mapa de calor
//   plataforma  se va a Spotify, YouTube, Apple o Amazon, o pone el vídeo aquí ("video")
//   audio       cuánto oye del clip de la portada, en %
//   conversion  manda un formulario. El recolector solo suma uno a la cuenta de ese día
//   salida      segundos con la página delante. Sale cada vez que la deja: vale la mayor
(function () {
  const DESTINO = '/api/registrar';

  // Ni en pruebas, ni dentro del panel, ni a robots, ni a quien pide que no le sigan
  if (!/^(www\.)?enparalelopodcast\.com$/.test(location.hostname)) return;
  if (window.self !== window.top || /[?&]panel(=|&|$)/.test(location.search)) return;
  if (navigator.webdriver || /bot|crawl|spider|lighthouse|headless|preview/i.test(navigator.userAgent)) return;
  if (navigator.globalPrivacyControl || /^(1|yes)$/.test(navigator.doNotTrack || window.doNotTrack)) return; // el segundo, Safari 12 y anteriores

  // Las redes y los chats de IA, por lo que dice el enlace, la app o la web de la que viene
  const CASAS = [
    [/instagram|^ig$/, 'instagram'], [/facebook|^fb|fb\./, 'facebook'], [/tiktok/, 'tiktok'], [/youtu/, 'youtube'],
    [/spotify/, 'spotify'], [/chatgpt|openai/, 'chatgpt'], [/perplexity/, 'perplexity'], [/gemini/, 'gemini'],
    [/copilot/, 'copilot'], [/claude/, 'claude'], [/google/, 'google'], [/bing/, 'bing'], [/duckduckgo/, 'duckduckgo'],
  ];
  const casa = (texto) => { const c = CASAS.find((par) => par[0].test(texto)); return c ? c[1] : ''; };
  // De una web que no conocemos, su dominio sin lo de delante: en «ana.blogspot.com» va un nombre
  const dominio = (host) => (/[^.]+\.(?:(?:com|co|org|net|gob|edu)\.[a-z]{2}|[a-z]{2,})$/.exec(host) || ['otro'])[0];

  function origen() {
    const m = /[?&](?:utm_source|de)=([^&]+)/i.exec(location.search);
    if (m) {
      const crudo = m[1].toLowerCase(); // sin números ni arrobas: que no entre un teléfono ni un correo
      return casa(crudo) || (/^[a-z][a-z-]{1,19}$/.test(crudo) ? crudo : 'otro');
    }
    let viene = '';
    try { viene = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) { /* no lo dice */ }
    if (viene === location.hostname.replace(/^www\./, '')) return 'interno';
    // Dentro de estas apps no hay referencia: lo dice el propio navegador
    const app = /Instagram|FBA[NV]|FB_IAB|FBIOS|TikTok|BytedanceWebview|musical_ly/i.exec(navigator.userAgent);
    if (app) return /instagram/i.test(app[0]) ? 'instagram' : /^fb/i.test(app[0]) ? 'facebook' : 'tiktok';
    return viene ? casa(viene) || dominio(viene) : 'directo';
  }

  function empezar() {
    // La dirección, tal como la dice la propia página. La única que no la dice es la de «no encontrada»,
    // y ahí no se apunta lo que alguien haya escrito en la barra
    const suya = document.querySelector('link[rel="canonical"]');
    const comun = {
      p: suya ? new URL(suya.href).pathname.replace(/\/$/, '') || '/' : '/404',
      d: window.innerWidth <= 768 ? 'movil' : window.matchMedia('(pointer: coarse)').matches ? 'tableta' : 'ordenador',
    };
    const HITOS = [25, 50, 75, 100];
    let cola = [], desde = 0, delante = 0, contado = 0, fondo = 0, visto = 0, dia = '', escondida = 0, llegada = 0;
    let clip = null, oido = 0, oidoContado = 0, video = false;

    const hoy = () => new Date().toISOString().slice(0, 10); // en hora universal, como el recolector

    const apuntar = (evento) => {
      cola.push(Object.assign({}, comun, evento));
      if (cola.length >= 18) enviar(); // el recolector admite 20 de una vez
    };

    function enviar() {
      if (!cola.length) return;
      const cuerpo = JSON.stringify({ eventos: cola });
      cola = [];
      // Como texto a secas: con otro tipo, los Chrome de hace años rechazan sendBeacon
      if (navigator.sendBeacon && navigator.sendBeacon(DESTINO, cuerpo)) return;
      fetch(DESTINO, { method: 'POST', body: cuerpo, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {});
    }

    const bajar = () => { fondo = Math.max(fondo, window.pageYOffset + window.innerHeight); };

    function llegar(viene) {
      comun.o = viene;
      llegada = Date.now();
      dia = hoy();
      comun.s = Math.random().toString(36).slice(2, 10);
      desde = document.visibilityState === 'hidden' ? 0 : Date.now();
      delante = contado = fondo = visto = oido = oidoContado = 0;
      video = false;
      bajar();
      apuntar({ e: 'vista' });
    }

    // Da la medianoche con la página delante. El recolector cambia sus códigos cada día, así que para él
    // es otra visita: se le cuenta entera, con su llegada y solo con los segundos de hoy
    function medianoche() {
      if (!desde || hoy() === dia) return;
      dia = hoy();
      if (cola.some((e) => e.e === 'vista')) return; // aún no había salido nada: va toda con la de hoy
      desde = new Date().setUTCHours(0, 0, 0, 0);
      delante = contado = visto = 0;
      cola.unshift(Object.assign({}, comun, { e: 'vista', o: 'interno' }));
    }

    const oir = () => { if (oido > oidoContado) { oidoContado = oido; apuntar({ e: 'audio', k: 'clip', v: oido }); } };

    function irse() {
      medianoche();
      if (desde) { delante += Date.now() - desde; desde = 0; escondida = Date.now(); }
      const parte = fondo / (document.documentElement.scrollHeight || 1) * 100;
      HITOS.forEach((h) => { if (h > visto && parte >= h - 0.5) { visto = h; apuntar({ e: 'scroll', v: h }); } });
      oir();
      const s = Math.round(delante / 1000);
      if (s > contado) { contado = s; apuntar({ e: 'salida', g: s }); }
      enviar();
    }

    window.addEventListener('scroll', bajar, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') irse();
      else if (!desde) {
        oir(); // lo que ha sonado con la página escondida, antes de contar otra visita
        // La pestaña que se dejó abierta: pasada media hora, o al día siguiente, es otra visita
        if (escondida && (hoy() !== dia || Date.now() - escondida > 18e5)) { llegar('interno'); enviar(); }
        desde = Date.now();
      }
    });
    window.addEventListener('pagehide', irse);
    // Al volver con «atrás» la página se reanuda como estaba: es otra visita a ella
    window.addEventListener('pageshow', (e) => { if (e.persisted && Date.now() - llegada > 1000) { llegar('interno'); enviar(); } });

    document.addEventListener('click', (e) => {
      const n = e.target.closest ? e.target : e.target.parentElement;
      if (!n) return;
      const b = n.closest('a, button, summary, [role="button"], #lelo-panda');
      if (b && b.form && b.type === 'submit') return; // los formularios se cuentan aparte, sin hora ni visita
      let fijo = false; // lo que viaja con la pantalla no tiene un sitio en la página
      for (let el = b || n; el && !fijo; el = el.parentElement) fijo = getComputedStyle(el).position === 'fixed';
      const nombre = !b ? 'fondo' : b.id === 'lelo-panda' ? 'lelo' : b.getAttribute('aria-label') || b.textContent.trim().replace(/\s+/g, ' ') || b.tagName.toLowerCase();
      const punto = e.detail ? { // con el teclado no hay punto
        x: Math.round(e.clientX / window.innerWidth * 1000) / 10,
        y: Math.round((e.clientY + window.pageYOffset) / document.documentElement.scrollHeight * 1000) / 10,
      } : {};
      apuntar(Object.assign({ e: 'clic', k: nombre.slice(0, 40), f: fijo ? 1 : 0 }, punto));
      const sitio = b && b.tagName === 'A' && b.host !== location.host && /(youtube|spotify|apple|amazon)\./.exec(b.host);
      if (sitio) apuntar({ e: 'plataforma', k: sitio[1] });
    }, { capture: true, passive: true });

    document.addEventListener('ep:video', () => { if (!video) { video = true; apuntar({ e: 'plataforma', k: 'video' }); } });
    document.addEventListener('ep:enviado', (e) => apuntar({ e: 'conversion', k: e.detail }));
    document.addEventListener('ep:audio', (e) => {
      if (clip) return;
      clip = e.detail;
      clip.addEventListener('timeupdate', () => { if (clip.duration) oido = Math.max(oido, Math.round(clip.currentTime / clip.duration * 100)); });
    });

    // El primer envío, cuando la página ya está y el móvil respira
    llegar(origen());
    const luego = () => ('requestIdleCallback' in window ? requestIdleCallback(enviar, { timeout: 3000 }) : setTimeout(enviar, 400));
    if (document.readyState === 'complete') luego();
    else window.addEventListener('load', luego, { once: true });
  }

  // Chrome puede preparar la página antes de que nadie la pida: solo cuenta si llega a verse
  if (document.prerendering) document.addEventListener('prerenderingchange', empezar, { once: true });
  else empezar();
})();
