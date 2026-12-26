// ===== MEDICIÓN PROPIA =====
// Cuenta las visitas en nuestra base, sin Google y sin cookies. El plan: docs/plan-metricas.md.
//
// No guarda nada en el navegador. Cada página abierta lleva un número al azar que se olvida al
// cerrarla. Sale un envío al llegar, otro al irse y alguno por el medio, porque el iPhone no siempre avisa
// de que se cierra una página. Lo que se manda:
//   vista       alguien abre la página, y de dónde viene
//   scroll      hasta dónde la ha visto (25, 50, 75 y 100 %) y, en la portada, a qué sección ha llegado
//   clic        qué pulsa y en qué punto, para el mapa de calor
//   plataforma  se va a Spotify, YouTube, Apple o Amazon: a un episodio, o al programa («spotify-programa»);
//               o a nuestro Instagram
//   video       pone un episodio aquí, y cuál
//   audio       cuánto oye del clip de la portada, en %
//   conversion  manda un formulario. El recolector solo suma uno a la cuenta de ese día
//   salida      segundos con la página delante. Sale varias veces por página: vale la mayor
(function () {
  const DESTINO = '/api/registrar';

  // «No contar este aparato»: el botón de la política de privacidad, que también usamos nosotros. La cookie
  // la pone el recolector: las que escribe una página, Safari las borra a los siete días
  const fuera = () => /(^|; )ep_no_contar=1/.test(document.cookie);
  const boton = document.getElementById('no-contar');
  if (boton) {
    const pintar = () => {
      boton.textContent = fuera() ? 'Volver a contar este aparato' : 'No contar este aparato';
      boton.nextElementSibling.textContent = fuera() ? 'Las visitas de este navegador no se cuentan.' : '';
    };
    pintar();
    boton.hidden = false;
    boton.addEventListener('click', () => {
      const antes = fuera();
      const fin = () => {
        pintar();
        if (fuera() === antes) boton.nextElementSibling.textContent = 'No ha podido ser: puede que tu navegador no deje guardar cookies.';
      };
      // Lo de credentials, por los navegadores de antes de 2018: sin eso no guardan la cookie que les llega
      fetch(DESTINO, { method: 'POST', credentials: 'same-origin', body: JSON.stringify({ contar: antes }) }).then(fin, fin);
    });
  }
  if (fuera()) return;

  // Ni en pruebas, ni dentro del panel, ni a robots, ni a quien pide que no le sigan
  if (!/^(www\.)?enparalelopodcast\.com$/.test(location.hostname)) return;
  if (window.self !== window.top || /[?&]panel(=|&|$)/.test(location.search)) return;
  // Los demás robots los descarta el recolector por su nombre: así esta lista no la descarga cada móvil
  if (navigator.webdriver || /lighthouse|headless/i.test(navigator.userAgent)) return;
  if (navigator.globalPrivacyControl || /^(1|yes)$/.test(navigator.doNotTrack || window.doNotTrack)) return; // el segundo, Safari 12 y anteriores

  // Las redes y los chats de IA, por lo que dice el enlace, la app o la web de la que viene. El orden importa:
  // abrir un enlace desde Gmail no es una búsqueda en Google
  const CASAS = [
    [/^(g|hot|web)?mail|\.gm$|outlook/, 'correo'], [/instagram|^ig$/, 'instagram'], [/threads\./, 'threads'], [/facebook|^fb|fb\./, 'facebook'],
    [/tiktok|musically/, 'tiktok'], [/youtu/, 'youtube'], [/whatsapp|^(l\.)?wl\.co$|^wa\.me$/, 'whatsapp'], [/telegram|^t\.me$/, 'telegram'],
    [/twitter|^t\.co$|^x(\.com)?$/, 'twitter'], [/linkedin|^lnkd\./, 'linkedin'], [/spotify/, 'spotify'], [/chatgpt|openai/, 'chatgpt'],
    [/perplexity/, 'perplexity'], [/(^|\.)gemini\b/, 'gemini'], [/copilot/, 'copilot'], [/(^|\.)claude\b/, 'claude'],
    [/^google(\.|$)|googlequicksearchbox/, 'google'], [/^news\.google/, 'google-news'], [/\.google\.|^google/, 'google-otros'],
    [/(^|\.)bing\b/, 'bing'], [/duckduckgo/, 'duckduckgo'],
  ];
  // Dentro de estas apps no siempre hay referencia: lo dice el propio navegador
  const APPS = [
    [/Barcelona/, 'threads'], [/Instagram/, 'instagram'], [/FBA[NV]|FB_IAB|FBIOS|MetaIAB/, 'facebook'], [/LinkedInApp/, 'linkedin'],
    [/TikTok|musical_ly|trill_|BytedanceWebview/i, 'tiktok'], [/Twitter/, 'twitter'], [/Snapchat/, 'snapchat'],
  ];
  const casa = (texto) => { const c = CASAS.find((par) => par[0].test(texto)); return c ? c[1] : ''; };
  // De una web que no conocemos, su dominio sin lo de delante: en «ana.blogspot.com» va un nombre
  const dominio = (host) => (/[^.]+\.(?:(?:com|co|org|net|gob|edu)\.[a-z]{2}|[a-z]{2,})$/.exec(host) || ['otro'])[0];

  function origen() {
    // Al recargar, o al volver a una pestaña que el móvil había cerrado, el navegador repite de dónde se vino la
    // primera vez: no es otra llegada
    const abre = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (abre ? /^(reload|back)/.test(abre.type) : performance.navigation && /^[12]$/.test(performance.navigation.type)) return 'interno';
    const busca = location.search, m = /[?&](?:utm_source|de)=([^&]+)/i.exec(busca);
    if (m) {
      // Fuera de la dirección: quien la copie de la barra y la mande por WhatsApp no viene de donde dice
      const resto = busca.slice(1).split('&').filter((x) => !/^(utm_|de=)/i.test(x)).join('&');
      history.replaceState(history.state, '', location.pathname + (resto && '?' + resto) + location.hash);
      const crudo = m[1].toLowerCase().replace(/_/g, '-'); // sin números ni arrobas: que no entre un teléfono ni un correo
      const dice = casa(crudo) || (/^[a-z][a-z-]{1,19}$/.test(crudo) ? crudo : '');
      if (dice) return dice; // y si no se entiende, lo que diga lo de abajo
    }
    // A mano y no con new URL: los Chrome de antes de 2024 no saben leer «android-app://com.google.android.gm/»
    const viene = ((/^[a-z-]+:\/\/(?:www\.)?([^/:?#]+)/i.exec(document.referrer) || [])[1] || '').toLowerCase();
    if (viene === location.hostname.replace(/^www\./, '')) return 'interno';
    const app = APPS.find((par) => par[0].test(navigator.userAgent));
    if (app) return app[1];
    if (viene) return casa(viene) || dominio(viene);
    return m ? 'otro' : /[?&]fbclid=/.test(busca) ? 'meta' : 'directo'; // Facebook e Instagram marcan así sus enlaces
  }

  function empezar() {
    // La dirección, tal como la dice la propia página. La única que no la dice es la de «no encontrada»,
    // y ahí no se apunta lo que alguien haya escrito en la barra
    const suya = document.querySelector('link[rel="canonical"]');
    const comun = {
      p: suya ? new URL(suya.href).pathname.replace(/\/$/, '') || '/' : '/404',
      // Por el aparato y no por la ventana: un ordenador a media pantalla no es un móvil, ni un móvil tumbado una tableta
      d: !window.matchMedia('(pointer: coarse)').matches ? 'ordenador' : Math.min(screen.width, screen.height) < 600 ? 'movil' : 'tableta',
    };
    const HITOS = [25, 50, 75, 100];
    let cola = [], desde = 0, delante = 0, contado = 0, fondo = 0, visto = 0, dia = '', escondida = 0, llegada = 0;
    let clip = null, oido = 0, oidoContado = 0, puestos = {}, seccion = '', callada = false, fallos = 0;
    let falta = null; // la vista, mientras no se sepa que ha llegado: sin ella, esa visita no existiría

    const hoy = () => new Date().toISOString().slice(0, 10); // en hora universal, como el recolector

    // Si pulsa «No contar este aparato» con la página abierta, esta ya no apunta más, aunque luego se arrepienta
    const calla = () => callada || (callada = fuera());

    const apuntar = (evento) => {
      if (calla()) return;
      medianoche();
      cola.push(Object.assign({}, comun, evento));
      if (cola.length >= 18) enviar();
    };

    function enviar(alIrse) {
      if (calla()) cola = [];
      const van = cola;
      cola = [];
      for (let i = 0; i < van.length; i += 18) mandar(van.slice(i, i + 18), alIrse); // el recolector admite 20 de una vez
    }

    // Con la página delante, lo que no llega vuelve a la cola y sale con lo siguiente. Al irse puede que no haya
    // siguiente, y sendBeacon termina aunque la página se cierre, pero no dice si ha llegado
    function mandar(eventos, alIrse) {
      const cuerpo = JSON.stringify({ eventos: eventos });
      // Como texto a secas: con otro tipo, los Chrome de hace años rechazan sendBeacon
      if (alIrse && navigator.sendBeacon && navigator.sendBeacon(DESTINO, cuerpo)) return;
      fetch(DESTINO, { method: 'POST', credentials: 'same-origin', body: cuerpo, headers: { 'Content-Type': 'text/plain' }, keepalive: true })
        .then((r) => {
          if (r.status > 499) throw r;
          if (eventos.indexOf(falta) >= 0) falta = null;
        })
        .catch(() => {
          if (++fallos > 8) return;
          if (eventos[0].e === 'conversion') setTimeout(() => mandar(eventos), 5000); // siempre sola
          else cola = eventos.concat(cola);
        });
    }

    // Lo que más importa no espera: al abrirse la app de Spotify, el móvil puede congelar la página
    const yaMismo = (evento) => { apuntar(evento); enviar(); };

    const bajar = () => { fondo = Math.max(fondo, window.pageYOffset + window.innerHeight); };

    function llegar(viene) {
      comun.o = viene;
      llegada = Date.now();
      dia = hoy();
      comun.s = Math.random().toString(36).slice(2, 10);
      desde = Date.now(); // aquí solo se llega con la página a la vista, diga lo que diga el navegador de la app
      delante = fondo = visto = oido = oidoContado = 0;
      contado = -1; // quien se va enseguida deja un cero, que no es lo mismo que no saberlo
      puestos = {};
      seccion = '';
      escondida = 0; // al volver con «atrás», la página avisa dos veces de que se ve
      bajar();
      apuntar({ e: 'vista' });
      falta = cola[cola.length - 1];
      [10, 45, 180].forEach((s) => setTimeout(() => { if (desde) resumir(); }, s * 1000));
    }

    // Da la medianoche con la página delante. El recolector cambia sus códigos cada día, así que para él
    // es otra visita: se le cuenta entera, con su llegada y solo con los segundos de hoy
    function medianoche() {
      if (!desde || hoy() === dia) return;
      dia = hoy();
      if (cola.some((e) => e.e === 'vista')) return; // aún no había salido nada: va toda con la de hoy
      desde = new Date().setUTCHours(0, 0, 0, 0);
      delante = visto = fondo = 0; // lo que bajó ayer no lo ha visto hoy
      bajar();
      contado = -1;
      seccion = '';
      comun.o = 'interno';
      cola.unshift(falta = Object.assign({}, comun, { e: 'vista' }));
    }

    const oir = () => { if (oido > oidoContado) { oidoContado = oido; apuntar({ e: 'audio', k: 'clip', v: oido }); } };

    // Lo que lleva visto hasta ahora
    function resumir(alIrse) {
      medianoche();
      if (desde) { delante += Date.now() - desde; desde = Date.now(); }
      const parte = fondo / (document.documentElement.scrollHeight || 1) * 100;
      HITOS.forEach((h) => { if (h > visto && parte >= h - 0.5) { visto = h; apuntar({ e: 'scroll', v: h }); } });
      let hasta = '';
      document.querySelectorAll('main > section[id]').forEach((x) => {
        if (x.getBoundingClientRect().top + window.pageYOffset < fondo - window.innerHeight / 3) hasta = x.id;
      });
      if (hasta !== seccion) { seccion = hasta; apuntar({ e: 'scroll', v: Math.min(100, Math.round(parte)), k: hasta }); }
      oir();
      const s = Math.round(delante / 1000);
      if (s > contado) { contado = s; apuntar({ e: 'salida', g: s }); }
      enviar(alIrse);
    }

    function irse() {
      resumir(true);
      if (desde) { desde = 0; escondida = Date.now(); }
    }

    window.addEventListener('scroll', bajar, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') irse();
      else if (!desde) {
        oir(); // lo que ha sonado con la página escondida, antes de contar otra visita
        // La pestaña que se dejó abierta: pasada media hora, o al día siguiente, es otra visita
        if (escondida && (hoy() !== dia || Date.now() - escondida > 18e5)) { llegar('interno'); enviar(); }
        else if (falta && cola.indexOf(falta) < 0) cola.unshift(falta); // se fue sin red: repetida no cuenta dos veces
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
      const nombre = !b ? 'fondo' : b.id === 'lelo-panda' ? 'lelo' : b.classList.contains('live-badge') ? 'en vivo' : b.getAttribute('aria-label') || b.textContent.trim().replace(/\s+/g, ' ') || b.tagName.toLowerCase();
      const punto = e.detail ? { // con el teclado no hay punto
        x: Math.round(e.clientX / window.innerWidth * 1000) / 10,
        y: Math.round((e.clientY + window.pageYOffset) / document.documentElement.scrollHeight * 1000) / 10,
      } : {};
      apuntar(Object.assign({ e: 'clic', k: nombre.slice(0, 40), f: fijo ? 1 : 0 }, punto));
      // Los botones de una ficha van a su episodio; «EN VIVO» y los del pie, al programa. El canal o el Instagram de un invitado no cuentan
      const sitio = b && b.tagName === 'A' && b.host !== location.host && !/(youtube\.com\/@|instagram\.com\/)(?!enparalelo)/.test(b.href) && /(youtube|spotify|apple|amazon|instagram)\./.exec(b.host);
      if (sitio) yaMismo({ e: 'plataforma', k: sitio[1] + (sitio[1] === 'instagram' || /\/episodes?\/|[?&](v|i)=/.test(b.href) ? '' : '-programa') });
    }, { capture: true, passive: true });

    document.addEventListener('ep:video', (e) => { if (!puestos[e.detail]) { puestos[e.detail] = 1; yaMismo({ e: 'video', k: e.detail }); } });
    // Al momento y en un envío suyo: con los demás iría la visita y la hora en que llegó el correo
    document.addEventListener('ep:enviado', (e) => { if (!calla()) mandar([{ e: 'conversion', k: e.detail }]); });
    document.addEventListener('ep:audio', (e) => {
      if (clip) return;
      clip = e.detail;
      clip.addEventListener('timeupdate', () => { if (clip.duration) oido = Math.max(oido, Math.round(clip.currentTime / clip.duration * 100)); });
    });

    // El primer envío, enseguida: quien se va antes de que acabe de cargar también ha venido
    llegar(origen());
    setTimeout(enviar, 500);
  }

  // Una pestaña abierta detrás, o la página que Chrome y Safari preparan mientras se escribe la dirección: solo
  // cuenta si llega a verse. Si alguien la toca es que la ve, diga lo que diga el navegador de la app
  let empezado = false;
  const mirar = (e) => {
    if (empezado || document.prerendering || (document.visibilityState !== 'visible' && !(e && e.type === 'touchstart'))) return;
    empezado = true;
    empezar();
  };
  ['visibilitychange', 'prerenderingchange', 'touchstart'].forEach((t) => document.addEventListener(t, mirar, { passive: true }));
  mirar();
})();
