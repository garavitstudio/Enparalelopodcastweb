// ===== LELO, LA MASCOTA DE EN PARALELO 🐼 =====
// Panda que salta por la pantalla impulsándose con los bordes y los paneles
// de cristal. Se le puede atrapar (baja las gafas y suelta el bocadillo de la
// newsletter) y, al llegar a la sección de audio, se posa y pide subir el volumen.

(function () {
  // Nada decorativo compite con el primer pintado ni con quien entra y baja deprisa: lelo sale un
  // segundo después de cargar la página, cuando está quieta (enCalma, en utils.js), o, si alguna
  // imagen se atasca, a los 6 segundos.
  var arrancado = false;
  function arrancar() {
    if (arrancado) return;
    arrancado = true;
    lelo();
  }
  if (document.readyState === 'complete') arrancar();
  else {
    window.addEventListener('load', function () {
      setTimeout(function () {
        if (window.enCalma) window.enCalma(arrancar);
        else arrancar();
      }, 900);
    }, { once: true });
    setTimeout(arrancar, 6000);
  }

function lelo() {
  if (document.getElementById('lelo-panda')) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobileMq = window.matchMedia('(max-width: 768px)');


  // ---------- EL DIBUJO, POR PIEZAS ----------
  // Cada pieza es una capa pequeña que la gráfica mueve entera, sin volver a pintarla. Antes
  // brazos y patas se movían dentro de un solo SVG y el navegador repintaba a lelo en cada
  // fotograma. El orden importa: es el de delante a atrás del dibujo original.
  var PATA_I = '<rect class="p-leg-l" x="90" y="240" width="30" height="46" rx="14" fill="#2b2b2e"/>';
  var PATA_D = '<rect class="p-leg-r" x="128" y="240" width="30" height="46" rx="14" fill="#2b2b2e"/>';
  var CUERPO =
    // cuerpo blanco
    '<path d="M78 188 Q72 258 124 260 Q176 258 170 188 Z" fill="#f5f1e8"/>' +
    // camiseta
    '<path d="M72 158 Q70 146 84 142 L164 142 Q178 146 176 158 L172 212 Q124 222 76 212 Z" fill="#191919"/>' +
    // El cuerpo no se espeja nunca (solo gira la cabeza): el nombre se lee siempre bien
    '<text class="p-tee" x="124" y="186" text-anchor="middle" font-family="Outfit, Arial, sans-serif" font-weight="700" font-size="28" fill="#f2ecc9" stroke="none">lelo</text>';
  var BRAZO_I = '<path class="p-arm-l" d="M78 154 Q54 174 57 206 Q58 219 71 217 Q83 213 83 194 L86 162 Z" fill="#2b2b2e"/>';
  var BRAZO_D = '<path class="p-arm-r" d="M170 154 Q194 174 191 206 Q190 219 177 217 Q165 213 165 194 L162 162 Z" fill="#2b2b2e"/>';
  // Brazos cruzados (pose de castigo), algo más claros para que se distingan de la
  // camiseta negra. Van detrás del nombre: lo tapan, como pasaría de verdad.
  var BRAZOS_CRUZADOS =
    '<g class="p-arms-crossed">' +
    '<path d="M74 174 Q104 166 150 182 Q157 189 150 197 Q104 185 74 193 Q67 185 74 174 Z" fill="#3d3d43"/>' +
    '<path d="M174 166 Q144 158 98 174 Q91 181 98 189 Q144 177 174 185 Q181 177 174 166 Z" fill="#4a4a51"/>' +
    '</g>';
  var OREJAS =
    '<circle cx="56" cy="40" r="25" fill="#2b2b2e"/>' +
    '<circle cx="192" cy="40" r="25" fill="#2b2b2e"/>' +
    '<circle cx="54" cy="38" r="12" fill="#17171a" stroke="none"/>' +
    '<circle cx="194" cy="38" r="12" fill="#17171a" stroke="none"/>';
  var CABEZA =
    '<path d="M34 94 Q32 16 124 16 Q216 16 214 94 Q214 154 124 156 Q34 154 34 94 Z" fill="#f5f1e8"/>' +
    '<path d="M103 21 Q109 4 120 13 Q126 1 134 13 Q144 6 145 21 Q134 14 124 18 Q113 12 103 21 Z" fill="#f5f1e8"/>' +
    '<ellipse cx="86" cy="90" rx="27" ry="33" transform="rotate(-12 86 90)" fill="#26262a" stroke="none"/>' +
    '<ellipse cx="162" cy="90" rx="27" ry="33" transform="rotate(12 162 90)" fill="#26262a" stroke="none"/>' +
    // ojos y cejas (visibles solo al atraparlo): mirada de chulo,
    // ojo izquierdo medio cerrado y ceja derecha levantada
    '<g class="p-eyes" stroke="none">' +
    '<ellipse cx="88" cy="91" rx="12" ry="11" fill="#f5f1e8"/>' +
    '<ellipse cx="160" cy="89" rx="12" ry="13" fill="#f5f1e8"/>' +
    '<circle cx="90" cy="92" r="5.5" fill="#1c1c20"/>' +
    '<circle cx="158" cy="90" r="5.5" fill="#1c1c20"/>' +
    '<circle cx="92" cy="90" r="1.8" fill="#f5f1e8"/>' +
    '<circle cx="160" cy="88" r="1.8" fill="#f5f1e8"/>' +
    '<path d="M76 84 Q88 80 100 84 L100 78 L76 78 Z" fill="#26262a"/>' +
    '</g>' +
    '<g class="p-brows" fill="none">' +
    '<path d="M74 76 Q88 72 102 76" stroke="#14120f" stroke-width="7"/>' +
    '<path d="M142 64 Q162 50 182 62" stroke="#14120f" stroke-width="8"/>' +
    '</g>' +
    // cara de enfado (pose de castigo): ojos entrecerrados y cejas en V
    '<g class="p-eyes-angry" stroke="none">' +
    '<ellipse cx="88" cy="93" rx="12" ry="9" fill="#f5f1e8"/>' +
    '<ellipse cx="160" cy="93" rx="12" ry="9" fill="#f5f1e8"/>' +
    '<circle cx="88" cy="94" r="5.5" fill="#1c1c20"/>' +
    '<circle cx="160" cy="94" r="5.5" fill="#1c1c20"/>' +
    '</g>' +
    '<g class="p-brows-angry" fill="none">' +
    '<path d="M66 70 L106 84" stroke="#14120f" stroke-width="9"/>' +
    '<path d="M182 70 L142 84" stroke="#14120f" stroke-width="9"/>' +
    '</g>' +
    // nariz y bocas
    '<path d="M114 117 Q124 111 134 117 Q130 128 124 128 Q118 128 114 117 Z" fill="#14120f" stroke="none"/>' +
    '<path class="p-mouth-smile" d="M112 140 Q124 148 136 140" fill="none"/>' +
    '<path class="p-mouth-flat" d="M112 143 Q124 147 138 137" fill="none"/>' +
    '<path class="p-mouth-angry" d="M110 148 Q124 138 138 148" fill="none"/>' +
    '<ellipse class="p-mouth-yawn" cx="124" cy="140" rx="9" ry="8" fill="#5a2430" stroke-width="5"/>' +
    // gafas (grupo desplazable) + patillas de cada pose
    '<g class="p-temples-flat">' +
    '<path d="M62 86 L36 78" stroke="#c79a62" stroke-width="6"/>' +
    '<path d="M186 86 L212 78" stroke="#c79a62" stroke-width="6"/>' +
    '</g>' +
    '<g class="p-temples-up">' +
    '<path d="M66 122 L40 96" stroke="#c79a62" stroke-width="6"/>' +
    '<path d="M182 122 L208 96" stroke="#c79a62" stroke-width="6"/>' +
    '</g>' +
    '<g class="p-glasses">' +
    '<circle cx="86" cy="90" r="21" fill="#17694a" stroke="none"/>' +
    '<circle cx="162" cy="90" r="21" fill="#17694a" stroke="none"/>' +
    '<ellipse cx="78" cy="82" rx="7" ry="4" transform="rotate(-28 78 82)" fill="#2fa26b" stroke="none"/>' +
    '<ellipse cx="154" cy="82" rx="7" ry="4" transform="rotate(-28 154 82)" fill="#2fa26b" stroke="none"/>' +
    // párpados cerrados que se adivinan tras el cristal: solo en el parpadeo
    '<path class="p-lids" d="M75 92 Q86 101 97 92 M151 92 Q162 101 173 92" stroke="#0b3827" stroke-width="5" fill="none"/>' +
    '<circle cx="86" cy="90" r="24" fill="none" stroke="#c79a62" stroke-width="8"/>' +
    '<circle cx="162" cy="90" r="24" fill="none" stroke="#c79a62" stroke-width="8"/>' +
    '<path d="M108 86 Q124 78 140 86" fill="none" stroke="#c79a62" stroke-width="6"/>' +
    '</g>';

  function svg(caja, dentro) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + caja + '" aria-hidden="true">' +
      '<g stroke="#14120f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' + dentro + '</g></svg>';
  }
  // Una pieza: su sitio y su tamaño están en panda.css (clase .p-capa)
  function capa(clase, caja, dentro) {
    return '<div class="p-capa ' + clase + '">' + svg(caja, dentro) + '</div>';
  }

  // Entero, para el panel del correo
  var SVG = svg('0 0 248 300', PATA_I + PATA_D + CUERPO + BRAZO_I + BRAZO_D + BRAZOS_CRUZADOS + OREJAS + CABEZA);

  // Por piezas, para el que bota
  var PIEZAS =
    '<div class="p-dibujo">' +
      capa('p-pata-i', '85 234 40 58', PATA_I) +
      capa('p-pata-d', '123 234 40 58', PATA_D) +
      '<div class="p-torso">' +
        capa('p-cuerpo', '66 138 116 128', CUERPO + BRAZOS_CRUZADOS) +
        capa('p-brazo-i', '48 148 44 76', BRAZO_I) +
        capa('p-brazo-d', '156 148 44 76', BRAZO_D) +
        capa('p-orejas', '26 10 196 60', OREJAS) +
        '<div class="p-capa p-cabeza"><div class="p-giro">' + svg('28 0 192 162', CABEZA) + '</div></div>' +
      '</div>' +
    '</div>';

  // Refunfuños desde la caja
  var MSG_ANGRY = [
    'Muy bien. Luego no me vengas pidiendo nada.',
    'Aquí me quedo, ¿eh? Tú te lo pierdes.',
    'Yo solo quería tu correo…',
    '¿Contento? Pues ya está.',
    'Sácame cuando se te pase.',
    'Con lo bien que botaba yo…'
  ];

  // En el móvil el mismo bocadillo se come media pantalla y estorba para
  // leer, así que ahí refunfuña igual pero más corto.
  var MSG_ANGRY_CORTO = [
    'Ahí te quedas.',
    'Tú te lo pierdes.',
    '¿Contento?',
    'Sácame de aquí.',
    'Con lo bien que botaba…'
  ];

  function pantallaPequena() {
    return window.matchMedia('(max-width: 640px)').matches;
  }

  var MSG_NEWSLETTER =
    '¿Qué haces, que no nos has dejado tu correo para la newsletter? ' +
    'Tú sabrás lo que te pierdes…';

  // Al sacarlo de la caja sigue enfadado: repetirle el mensaje de bienvenida
  // rompía el personaje, así que aquí negocia el perdón.
  var MSG_PERDON =
    'Si quieres que te perdone después de esto, deja tu correo en cualquier ' +
    'formulario. Si no, olvídate de mí.';

  // Si ya nos dejó el correo, pedírselo otra vez sería no enterarse de nada
  var MSG_AMIGO = [
    '¡Ey! Que tú ya me dejaste tu correo. Estamos en paz 🐼',
    'Contigo no me enfado, que ya cumpliste.',
    'Anda, si eres de los míos. Sigue a lo tuyo.'
  ];

  var MSG_MORROS = 'De aquí no me muevo hasta que dejes tu correo.';
  var MSG_VUELVES = 'No te intentes escapar, que sigo enfadado contigo.';
  var MSG_PAZ = '¡Bueno! Pues ya estamos en paz. Vamos a botar 🐼';

  // Refunfuños de cuando está plantado fuera de la caja
  var MSG_MORROS_MAS = [
    'Sigo aquí, ¿eh?',
    'Tú mismo. Yo tengo todo el día.',
    'Un correo. No te pido más.',
    'No pienso moverme.',
    'Te estoy mirando.'
  ];

  // ---------- ENFADO QUE SOBREVIVE A LA RECARGA ----------
  // Se guarda solo una marca de tiempo en localStorage (no es una cookie ni
  // identifica a nadie) y caduca sola, para que el enfado no sea eterno.
  var CLAVE_ENFADO = 'lelo:enfadado';
  var ENFADO_MS = 25 * 60 * 1000; // 25 minutos

  function leerEnfado() {
    try {
      var ts = parseInt(localStorage.getItem(CLAVE_ENFADO), 10);
      if (!ts) return 0;
      if (Date.now() - ts > ENFADO_MS) { borrarEnfado(); return 0; }
      return ts;
    } catch (e) {
      return 0; // navegación privada o almacenamiento bloqueado
    }
  }

  function guardarEnfado() {
    if (yaNosDioCorreo()) return; // ya cumpliste: no hay nada que reprochar
    try { localStorage.setItem(CLAVE_ENFADO, String(Date.now())); } catch (e) {}
  }

  function borrarEnfado() {
    try { localStorage.removeItem(CLAVE_ENFADO); } catch (e) {}
  }

  // Una vez que nos has dejado el correo, lelo ya no puede volver a
  // enfadarse: puedes seguir metiéndolo en la caja, pero al sacarlo se le
  // pasa. Cobrar dos veces el mismo peaje sería absurdo.
  var CLAVE_CORREO = 'lelo:correo';

  function yaNosDioCorreo() {
    try { return !!localStorage.getItem(CLAVE_CORREO); } catch (e) { return false; }
  }

  function apuntarCorreo() {
    try { localStorage.setItem(CLAVE_CORREO, String(Date.now())); } catch (e) {}
  }

  function sigueEnfadado() {
    if (yaNosDioCorreo()) return false;
    return leerEnfado() !== 0;
  }
  var MSG_VOLUMEN = 'Sube el volumen, anda… 🎧';

  // ---------- DOM ----------
  // Dos elementos anidados: el carril lleva lo horizontal y #lelo-panda lo vertical. Así cada
  // eje tiene su propia curva y la parábola sale exacta con dos o tres claves.
  var carril = document.createElement('div');
  carril.className = 'lelo-carril';

  var sombra = document.createElement('div');
  sombra.className = 'lelo-sombra';
  sombra.setAttribute('aria-hidden', 'true');

  var el = document.createElement('div');
  el.id = 'lelo-panda';
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', 'lelo, la mascota de En Paralelo. Púlsame');
  el.tabIndex = 0;
  el.innerHTML = PIEZAS;
  carril.appendChild(sombra);
  carril.appendChild(el);

  // El bocadillo lleva los mismos dos ejes: si lo suelta botando, va con él sin JavaScript
  var globo = document.createElement('div');
  globo.className = 'lelo-globo';
  var globoY = document.createElement('div');
  globoY.className = 'lelo-globo-y';
  var bubble = document.createElement('div');
  bubble.className = 'lelo-bubble';
  globoY.appendChild(bubble);
  globo.appendChild(globoY);

  // ---------- CAJA DE CASTIGO ----------
  // Dos piezas para que el panda quede DENTRO: el fondo se pinta detrás
  // de él y el frente por delante.
  var BOX_BACK =
    '<svg viewBox="0 0 132 150" aria-hidden="true">' +
    '<path d="M14 44 L40 16 L92 16 L118 44 Z" fill="#a97c4f" stroke="#7a5733" stroke-width="4" stroke-linejoin="round"/>' +
    '</svg>';

  var BOX_FRONT =
    '<svg viewBox="0 0 132 150" aria-hidden="true">' +
    '<path d="M10 44 L122 44 L114 142 L18 142 Z" fill="#c69a68" stroke="#7a5733" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M10 44 L36 68 L96 68 L122 44 Z" fill="#b3854f" stroke="#7a5733" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="58" y="44" width="16" height="98" fill="#d8b98c" opacity="0.5"/>' +
    '<rect x="24" y="84" width="84" height="42" rx="4" fill="#f0e5d0" stroke="#7a5733" stroke-width="3"/>' +
    '<text x="66" y="101" text-anchor="middle" font-family="Space Grotesk, Arial, sans-serif" font-weight="700" font-size="16" fill="#3a2a17">LELO</text>' +
    '<text x="66" y="118" text-anchor="middle" font-family="Space Grotesk, Arial, sans-serif" font-weight="700" font-size="12" fill="#6b4f2c" letter-spacing="1">CASTIGO</text>' +
    '</svg>';

  // Dos elementos sueltos (no anidados) para que el panda pueda quedar
  // entre ambos por capas y se vea dentro de la caja.
  var boxBack = document.createElement('div');
  boxBack.className = 'lelo-box lelo-box--back';
  boxBack.setAttribute('aria-hidden', 'true');
  boxBack.innerHTML = BOX_BACK;

  var boxFront = document.createElement('div');
  boxFront.className = 'lelo-box lelo-box--front';
  boxFront.setAttribute('aria-hidden', 'true');
  boxFront.innerHTML = BOX_FRONT;

  function boxShow(on) {
    boxBack.classList.toggle('show', on);
    boxFront.classList.toggle('show', on);
    if (!on) boxHot(false);
  }
  function boxHot(on) {
    boxBack.classList.toggle('hot', on);
    boxFront.classList.toggle('hot', on);
  }

  document.body.appendChild(boxBack);
  document.body.appendChild(boxFront);
  document.body.appendChild(carril);
  document.body.appendChild(globo);

  var modal = document.getElementById('yt-modal');
  var joinHref = document.getElementById('comunidad') ? '#comunidad' : '/comunidad';
  var raiz = document.documentElement;

  // Sin animaciones del navegador, o con movimiento reducido, lelo se queda sentado en su
  // esquina, vivo al toque. Nada de física por fotograma en un móvil que no puede con ella.
  var sentado = reduceMotion || typeof el.animate !== 'function';

  function pieza(clase) { return el.querySelector('.' + clase); }
  var dibujo = pieza('p-dibujo');
  var torso = pieza('p-torso');
  var pataI = pieza('p-pata-i');
  var pataD = pieza('p-pata-d');
  var brazoI = pieza('p-brazo-i');
  var brazoD = pieza('p-brazo-d');
  var orejas = pieza('p-orejas');
  var cabeza = pieza('p-cabeza');
  var giro = pieza('p-giro');
  var ARTICULADAS = [dibujo, torso, pataI, pataD, brazoI, brazoD, orejas, cabeza];

  // ---------- MEDIDAS ----------
  // Todo cuelga del borde de ABAJO de la pantalla: x es el lado izquierdo de lelo; y, la altura
  // de sus pies (0 = borde inferior, negativo = más arriba). La barra de pestañas también cuelga
  // de abajo, así que cuando el móvil esconde o enseña la suya no hay nada que recalcular.
  var W = window.innerWidth;
  var H = window.innerHeight;
  var pw = 92, ph = 118;
  var u = pw / 248;        // píxeles por unidad del dibujo
  var suelo = 0;           // altura de los pies cuando pisa el suelo
  var enMovil = false;

  function medir() {
    enMovil = mobileMq.matches;
    W = window.innerWidth;
    H = window.innerHeight;
    pw = el.offsetWidth || pw;
    ph = el.offsetHeight || ph;
    u = pw / 248;
    if (bubble.classList.contains('show')) { bubbleW = bubble.offsetWidth; bubbleH = bubble.offsetHeight; }
    var arriba = H;
    if (enMovil) {
      var tb = document.querySelector('.ep-tabbar');
      if (tb && getComputedStyle(tb).display !== 'none') {
        var r = tb.getBoundingClientRect();
        if (r.top > 100) arriba = r.top; // bota sobre la barra
      }
    }
    suelo = arriba - H + 3; // el dibujo trae un margen bajo los pies: así los apoya
  }

  function clamp(v, min, max) { return Math.min(Math.max(v, min), max); }
  function azar(a, b) { return a + Math.random() * (b - a); }
  function ahora() { return performance.now(); }

  medir();

  // ---------- ESTADO ----------
  var mode = 'bounce'; // bounce | caught | flyTo | perched | parked | punished | sulk
  var x = Math.max(8, W * 0.72);
  var y = suelo;
  var vx = 0.13;           // px por milisegundo
  var vy = 0;
  var facingLeft = false;

  var plan = null;         // salto en marcha: lo mueve la gráfica (ver EL SALTO)
  var poses = [];          // animaciones sueltas de postura (asentarse, gestos)
  var giroAnim = null;
  var giroRetraso = 0;
  var vuelo = null;        // salto con destino: el audio o el sitio de los morros
  var descansando = false;
  var previsto = 0;        // cuándo tiene que haber acabado lo que esté haciendo
  var hastaRespiro = 4;    // saltos que faltan para tomarse un respiro
  var haciaDentro = false; // el próximo salto, hacia el centro
  var porDecir = '';       // provocación que soltará en cuanto pise suelo

  var perchDone = false;
  var audioALaVista = false;
  var tunnelArmed = false; // la próxima caída atraviesa el suelo
  var morrosDichos = 0;    // refunfuños soltados, para repetir el enlace
  var panelAbierto = false;
  var escondido = false;   // apartado: vídeo, panel del correo o teclado
  var dormido = false;     // escondido o con la pestaña oculta: nada corre
  var landings = [];       // aterrizajes recientes, para detectar atascos
  var panelsMutedUntil = 0;

  // ---------- RELOJES ----------
  // Un solo sitio para los temporizadores. Cada uno tiene nombre: ponerlo otra vez sustituye al
  // anterior (no se acumulan) y con la pestaña oculta se paran todos y siguen por donde iban.
  var relojes = {};

  function poner(nombre, fn, ms) {
    quitar(nombre);
    relojes[nombre] = { fn: fn, quedan: ms, desde: 0, id: 0 };
    if (!dormido) armar(nombre);
  }
  function armar(nombre) {
    var r = relojes[nombre];
    r.desde = ahora();
    r.id = setTimeout(function () {
      if (relojes[nombre] !== r) return;
      delete relojes[nombre];
      r.fn();
    }, Math.max(0, r.quedan));
  }
  function quitar(nombre) {
    if (!relojes[nombre]) return;
    clearTimeout(relojes[nombre].id);
    delete relojes[nombre];
  }
  function pararRelojes() {
    Object.keys(relojes).forEach(function (n) {
      clearTimeout(relojes[n].id);
      relojes[n].quedan -= ahora() - relojes[n].desde;
    });
  }

  // ---------- PANELES (solo ordenador) ----------
  // Solidez aleatoria: cada panel decide por su cuenta, durante unos segundos,
  // si el panda puede apoyarse en él o lo atraviesa. Sin patrón fijo: cada
  // decisión caduca en un momento aleatorio distinto.
  var solidity = new Map(); // elemento -> { solid, until }
  function isSolid(panelEl, now) {
    var s = solidity.get(panelEl);
    if (!s || now > s.until) {
      s = { solid: Math.random() < 0.4, until: now + 2500 + Math.random() * 6000 };
      solidity.set(panelEl, s);
    }
    return s.solid;
  }

  // Solo los paneles de primer nivel. Muchos cristales viven dentro de otro
  // (tarjetas dentro de un panel grande) y, al decidir cada uno su solidez
  // por separado, el panda podía quedar encajado rebotando entre el de fuera
  // y el de dentro.
  var panelEls = Array.prototype.slice.call(document.querySelectorAll('.glass-panel'));
  panelEls = panelEls.filter(function (candidate) {
    for (var i = 0; i < panelEls.length; i++) {
      if (panelEls[i] !== candidate && panelEls[i].contains(candidate)) return false;
    }
    return true;
  });

  // Los que ahora mismo son sólidos, con sus bordes medidos como la altura de lelo
  function panelesSolidos() {
    var t = ahora(), lista = [];
    if (enMovil || t < panelsMutedUntil) return lista;
    for (var i = 0; i < panelEls.length; i++) {
      var r = panelEls[i].getBoundingClientRect();
      if (r.width < 150 || r.height < 90) continue;       // ignora tarjetitas
      if (r.bottom < 40 || r.top > H - 40) continue;      // fuera de pantalla
      if (!isSolid(panelEls[i], t)) continue;
      lista.push({ el: panelEls[i], izq: r.left, der: r.right, alto: r.top - H, bajo: r.bottom - H });
    }
    return lista;
  }

  // ---------- TRAYECTO ----------
  // Un salto entero se calcula de una vez, sin simular paso a paso: se busca cuándo toca suelo,
  // techo, pared o panel, y cada trozo entre dos golpes es una parábola exacta.
  var G = 0.00125;         // gravedad, px/ms²: que pese

  // Cuándo pasa por una altura, subiendo o bajando
  function alcanza(y0, v0, nivel, bajando, g) {
    var d = v0 * v0 - 2 * g * (y0 - nivel);
    if (d < 0) return Infinity;
    var t = (-v0 + (bajando ? 1 : -1) * Math.sqrt(d)) / g;
    return t > 0.5 ? t : Infinity;
  }

  function trayecto(cx, cy, ux, uy, cuela, paneles) {
    var tr = { tramos: [], fin: 0, giros: [], golpes: [], sobre: null, colado: 0, ux: ux, uy: 0 };
    var techo = ph - H, t = 0, n = 0, i, p;
    if (!cuela) cy = Math.min(cy, suelo);

    while (n++ < 16) {
      if (uy < 0 && cy <= techo + 1) uy = Math.abs(uy) * 0.35; // ya está arriba del todo
      var ev = { d: Infinity, tipo: 'suelo' };
      var probar = function (d, tipo, panel) { if (d < ev.d) ev = { d: d, tipo: tipo, panel: panel }; };

      probar(alcanza(cy, uy, cuela ? ph + 14 : suelo, true, G), 'suelo');
      if (ev.d === Infinity) ev.d = 0; // ya está en el suelo (o por debajo)

      if (n < 12) {
        if (uy < 0) probar(alcanza(cy, uy, techo, false, G), 'techo');
        if (enMovil) {
          // Túnel lateral: sale por un lado y entra por el otro
          if (ux) probar(Math.max(0, ux > 0 ? (W - cx) / ux : (-pw - cx) / ux), 'lado');
        } else if (ux) {
          probar(Math.max(0, ux > 0 ? (W - pw - cx) / ux : -cx / ux), 'pared');
        }
        if (!cuela) for (i = 0; i < paneles.length; i++) {
          p = paneles[i];
          var ta = cy <= p.alto + 1 || uy < 0 ? alcanza(cy, uy, p.alto, true, G) : Infinity; // subiendo pasa por delante
          if (ta < ev.d && p.alto - ph > -H) { // que quepa de pie encima
            var xa = cx + ux * ta;
            if (xa + pw * 0.75 > p.izq && xa + pw * 0.25 < p.der) probar(ta, 'panel', p);
          }
          var tb = uy < 0 && cy - ph >= p.bajo - 1 ? alcanza(cy, uy, p.bajo + ph, false, G) : Infinity;
          // Si empujarlo hacia abajo lo dejaría sin hueco hasta el suelo, se le deja pasar
          if (tb < ev.d && p.bajo + ph < suelo - 60) {
            var xb = cx + ux * tb;
            if (xb + pw * 0.8 > p.izq && xb + pw * 0.2 < p.der) probar(tb, 'bajo');
          }
          var tc = ux > 0 && cx + pw <= p.izq + 1 ? (p.izq - pw - cx) / ux
            : ux < 0 && cx >= p.der - 1 ? (p.der - cx) / ux : Infinity;
          if (tc < ev.d && tc >= 0) {
            var yc = cy + uy * tc + G * tc * tc / 2;
            if (yc - ph * 0.8 < p.bajo && yc - ph * 0.12 > p.alto) probar(tc, 'pared');
          }
        }
      }

      if (ev.d > 0) tr.tramos.push({ t: t, d: ev.d, x: cx, y: cy, vx: ux, vy: uy, g: G });
      cx += ux * ev.d;
      cy += uy * ev.d + G * ev.d * ev.d / 2;
      uy += G * ev.d;
      t += ev.d;

      if (ev.tipo === 'techo') uy = Math.abs(uy) * 0.35;
      else if (ev.tipo === 'bajo') uy = Math.abs(uy) * 0.45;
      else if (ev.tipo === 'lado') cx = ux > 0 ? -pw + 1 : W - 1;
      else if (ev.tipo === 'pared') { ux = -ux; tr.giros.push(t); tr.golpes.push(t); }
      else if (ev.tipo === 'suelo' && cuela) {
        // Se ha colado por abajo: entra de nuevo por arriba, cayendo
        cuela = false;
        tr.colado = t;
        cy = -H;
        uy = clamp(uy * 0.3, 0.15, 0.4);
      } else {
        cy = ev.panel ? ev.panel.alto : suelo;
        tr.sobre = ev.panel || null;
        break;
      }
    }
    if (!tr.tramos.length) tr.tramos.push({ t: 0, d: 1, x: cx, y: cy, vx: ux, vy: 0, g: 0 });
    tr.fin = Math.max(t, 1);
    tr.x = cx; tr.y = cy; tr.ux = ux; tr.uy = uy;
    return tr;
  }

  // ---------- EL SALTO ----------
  // Un salto son tres momentos: el impulso en el suelo (o la reacción al caer, si encadena), el
  // vuelo y la cola, en la que se aplasta y se asienta. Se calcula al despegar y se le entrega
  // entero al navegador: hasta que vuelve a pisar no corre JavaScript ni se pinta nada. La cola
  // hace de colchón: si el móvil va ahogado y tarda en pedirle otro salto, lelo se queda de pie
  // descansando, no congelado en el aire.
  var COLA = 440;
  var SALE = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
  var SUAVE = 'cubic-bezier(0.45, 0, 0.4, 1)';
  var CAE = 'cubic-bezier(0.5, 0, 0.8, 0.5)';
  var REPOSO = 'translate3d(0px, 0px, 0) rotate(0deg) scale(1, 1)';

  function P(tx, ty, rot, sx, sy) { // en unidades del dibujo
    return 'translate3d(' + (tx * u).toFixed(2) + 'px, ' + (ty * u).toFixed(2) + 'px, 0) rotate(' +
      rot.toFixed(2) + 'deg) scale(' + (sx === undefined ? 1 : sx).toFixed(3) + ', ' + (sy === undefined ? 1 : sy).toFixed(3) + ')';
  }

  // Trozo de parábola como curva de Bézier. Subiendo hasta arriba da (1/3, 2/3, 2/3, 1);
  // cayendo desde arriba, (1/3, 0, 2/3, 1/3); y vale para cualquier trozo intermedio.
  function parabola(v0, d, dy) {
    if (Math.abs(dy) < 0.01) return 'linear';
    var a = v0 * d / dy;
    return 'cubic-bezier(0.33333, ' + (a / 3).toFixed(5) + ', 0.66667, ' + ((a + 1) / 3).toFixed(5) + ')';
  }

  // Claves [ms, valor, curva del trozo que empieza ahí] → animación
  function animar(nodo, claves, total, tarde, alAcabar) {
    // Los tiempos no pueden retroceder ni por un redondeo, y en los navegadores de antes de 2020
    // la primera clave tiene que estar justo en 0 y la última justo en 1
    var va = 0, ultima = claves.length - 1;
    var a = nodo.animate(claves.map(function (c, i) {
      va = !i ? 0 : i === ultima ? 1 : Math.max(va, clamp(c[0] / total, 0, 1));
      return Object.assign({ transform: c[1], offset: va, easing: c[2] || 'linear' }, c[3] || {});
    }), { duration: total, delay: -tarde, fill: 'both' });
    if (alAcabar) a.onfinish = alAcabar;
    return a;
  }

  function posturaActual() {
    return ARTICULADAS.map(function (n) {
      var t = getComputedStyle(n).transform;
      return !t || t === 'none' ? REPOSO : t;
    });
  }

  // o.desde: 'cadena' (acaba de caer y rebota), 'reposo' (de pie: coge impulso) o 'aire'
  function lanzar(tr, o) {
    var aire = o.desde === 'aire', cadena = o.desde === 'cadena';
    var tarde = o.tarde || 0;
    var antes = cadena && plan ? plan.alCaerPostura : posturaActual();
    var viejas = (plan ? plan.ejes.concat(plan.pistas) : []).concat(poses);

    var C = aire ? 0 : cadena ? 118 : 270;      // pies en el suelo
    var Z = C + tr.fin;                         // vuelve a pisar
    var FIN = Z + COLA;

    // --- Los dos ejes y la sombra ---
    var kx = [[0, tr.tramos[0].x]], ky = [[0, tr.tramos[0].y]], ks = [];
    var gs = sombra.offsetHeight / 2 - (ph - 300 * u) / 2 - 11 * u;
    var xs = (pw - sombra.offsetWidth) / 2;
    var cima = 0;
    function sombraEn(altura, nivel) {
      var f = clamp((nivel - altura) / 260, 0, 1);
      return ['translate3d(' + xs.toFixed(1) + 'px, ' + (nivel + gs).toFixed(1) + 'px, 0) scale(' + (1 - 0.55 * f).toFixed(3) + ')', (0.9 - 0.72 * f).toFixed(3)];
    }
    // La sombra va por el suelo del que sale y, desde que empieza a bajar, por el suelo en el que
    // cae. Si no son el mismo, en ese momento se apaga en uno y sale en el otro
    var nivel = aire ? tr.y : tr.tramos[0].y, otroSuelo = Math.abs(nivel - tr.y) > 4;
    function sombraA(t, altura, curva, apagada) {
      var s = sombraEn(altura, nivel);
      ks.push([t, s[0], curva || 'linear', { opacity: apagada && otroSuelo ? 0 : s[1] }]);
    }
    sombraA(0, tr.tramos[0].y);
    tr.tramos.forEach(function (s, i) {
      var t = C + s.t, y1 = s.y + s.vy * s.d + s.g * s.d * s.d / 2;
      var dc = -s.vy / s.g; // lo que tarda en llegar arriba
      kx.push([t, s.x], [t + s.d, s.x + s.vx * s.d]);
      if (dc > 1 && dc < s.d - 1) {
        var yc = s.y - s.vy * s.vy / (2 * s.g), sube = parabola(s.vy, dc, yc - s.y), baja = parabola(0, s.d - dc, y1 - yc);
        cima = t + dc;
        ky.push([t, s.y, sube], [t + dc, yc, baja]);
        sombraA(t, s.y, sube);
        sombraA(t + dc, yc, '', true);
        nivel = tr.y;
        sombraA(t + dc, yc, baja, true);
      } else {
        var curva = parabola(s.vy, s.d, y1 - s.y);
        ky.push([t, s.y, curva]);
        var cae = i > 0 && s.vy >= 0 && nivel !== tr.y; // ha dado en un techo: baja sin haber llegado arriba
        if (cae) {
          if (otroSuelo) ks[ks.length - 1][3].opacity = 0;
          nivel = tr.y;
        }
        sombraA(t, s.y, curva, cae);
      }
      ky.push([t + s.d, y1]);
      sombraA(t + s.d, y1);
    });
    if (!cima) cima = C;
    if (tr.colado) cima = Math.min(cima, C + tr.colado);
    function ejeX(d) { return kx.map(function (k) { return [k[0], 'translate3d(' + (k[1] + d).toFixed(2) + 'px, 0, 0)']; }); }
    function ejeY(d) { return ky.map(function (k) { return [k[0], 'translate3d(0, ' + (k[1] + d).toFixed(2) + 'px, 0)', k[2]]; }); }

    var anims = [animar(carril, ejeX(0), Z, tarde), animar(sombra, ks, Z, tarde)];

    // --- La postura ---
    // Las claves van por tiempos absolutos. S y B son lo que dura subir y bajar; f, la energía
    // del salto; k, la fuerza con la que va a caer; d, hacia dónde va.
    var S = cima - C, B = Z - cima;
    var d0 = tr.tramos[0].vx < 0 ? -1 : 1, d1 = tr.ux < 0 ? -1 : 1;
    var f = clamp(S / 560, 0.45, 1.15);
    var k = clamp(tr.uy / 0.72, 0.55, 1.5);
    var k0 = cadena ? (plan ? plan.k : 1) : 0.95;
    var pistas = [];
    // Junta los tres momentos y tira las claves que no caben (saltos muy cortos)
    function pista(i, impulso, vuelo, cola) {
      var todo = [[0, antes[i], impulso.ini || SALE]];
      if (!aire) impulso.forEach(function (c) { todo.push(c); });
      vuelo.concat(cola).forEach(function (c) { if (c[0] > (aire ? 70 : C + 30)) todo.push(c); });
      var limpio = [];
      todo.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) { limpio.push(c); });
      limpio.push([FIN, REPOSO]);
      pistas.push(animar(ARTICULADAS[i], limpio, FIN, tarde));
      return limpio;
    }
    var q = cadena ? 52 : 150; // momento más agachado del impulso

    // Al chocar de lado se aplasta contra la pared, se le van los pies y sale despedido. Son tres
    // claves más en la misma pista: las de vuelo que caen en medio se quitan
    var choques = tr.golpes.map(function (t) {
      var antesDe = tr.tramos.filter(function (s) { return s.t < t - 0.01; }).pop();
      return { t: C + t, s: antesDe && antesDe.vx < 0 ? -1 : 1 };
    }).filter(function (g) { return g.t > C + 60 && g.t < Z - 170; });
    function conChoques(vuelo) {
      choques.forEach(function (g) {
        vuelo = vuelo.filter(function (c) { return c[0] < g.t - 30 || c[0] > g.t + 170; }).concat([
          [g.t, P(0, 0, g.s * 2, 1, 1), 'cubic-bezier(0.1, 0.6, 0.3, 1)'],
          [g.t + 48, P(g.s * 64, 0, -g.s * 3.5, 0.85, 1.07), SUAVE],
          [g.t + 145, P(-g.s * 4, 0, -g.s * 3, 1.05, 0.965), SUAVE]
        ]);
      });
      return vuelo;
    }

    // Todo el cuerpo, desde los pies: se aplasta, se estira y se inclina hacia donde va
    pista(0, [
      [q, P(0, 0, d0 * 1.5, 1 + 0.125 * k0, 1 - 0.165 * k0), cadena ? SUAVE : 'linear'],
      cadena ? [q + 1, P(0, 0, d0 * 1.5, 1 + 0.125 * k0, 1 - 0.165 * k0), CAE] : [C - 78, P(0, 0, d0 * 2.5, 1.125, 0.845), CAE],
      [C, P(0, 0, d0 * 5 * f, 0.925, 1.095), SALE]
    ], conChoques([
      [C + S * 0.5, P(0, 0, d0 * 3.5 * f, 0.975, 1.03), SUAVE],
      [cima, P(0, 0, 0, 1.02, 0.985), SUAVE],
      [cima + B * 0.6, P(0, 0, -d1 * 2.5 * f, 0.975, 1.028), 'ease-in'],
      [Z, P(0, 0, -d1 * 2 * f, 0.945, 1.065), 'cubic-bezier(0.1, 0.6, 0.3, 1)']
    ]), [
      [Z + 56, P(0, 0, d1 * 1.5, 1 + 0.125 * k, 1 - 0.165 * k), SUAVE],
      [Z + 190, P(0, 0, 0, 0.972, 1.034), SUAVE],
      [Z + 310, P(0, 0, 0, 1.012, 0.988), SUAVE]
    ]);

    // Torso: baja al agacharse (las patas ceden) y llega arriba con un poco de retraso
    pista(1, [
      [q + 8, P(0, 9 * k0, d0 * 2), SUAVE],
      [C, P(0, 1, d0 * 1.5), SALE]
    ], [
      [C + S * 0.4, P(0, -2, 0), SUAVE],
      [cima, P(0, 0, d1 * 1.5), SUAVE],
      [Z, P(0, -2, d1 * 2), SALE]
    ], [
      [Z + 64, P(0, 9 * k, d1 * 2), SUAVE],
      [Z + 200, P(0, -2.5, 0), SUAVE],
      [Z + 320, P(0, 1, 0), SUAVE]
    ]);

    // Patas: ceden con los pies quietos, empujan, se recogen arriba y buscan el suelo
    [[2, 1], [3, -1]].forEach(function (p) {
      var lado = p[1], delante = (lado < 0) === (d1 > 0);
      pista(p[0], [
        [q + 4, P(0, 9 * k0, lado * 5, 1.08, 1 - 0.2 * k0), SUAVE],
        [C, P(0, 0, d0 * 9, 0.95, 1.13), SALE]
      ], [
        [C + S * 0.34, P(0, -1, d0 * 13, 1, 0.97), SUAVE],
        [cima + (delante ? -30 : 20), P(0, -9 * f, lado * 13 * f, 1.06, 0.76), SUAVE],
        [cima + B * 0.62, P(0, -3, delante ? -d1 * 15 : d1 * 4, 1, 0.98), SUAVE],
        [Z - 45, P(0, 0, delante ? -d1 * 10 : d1 * 3, 0.95, 1.12), 'linear'],
        [Z, P(0, 0, delante ? -d1 * 6 : d1 * 2, 0.97, 1.05), 'cubic-bezier(0.1, 0.6, 0.3, 1)']
      ], [
        [Z + 58, P(0, 9 * k, lado * 6, 1.1, 1 - 0.2 * k), SUAVE],
        [Z + 200, P(0, -1, lado, 0.98, 1.03), SUAVE]
      ]);
    });

    // Brazos: siempre llegan tarde. Se quedan abajo al salir, flotan arriba y suben al caer
    [[4, 1, 0], [5, -1, 26]].forEach(function (p) {
      var s = p[1], r = p[2];
      var mas = (s > 0) === (d1 < 0) ? 8 : 0; // el de delante se abre un poco más
      function b(grados, ty) { return P(0, ty || 0, s * grados); }
      pista(p[0], [
        cadena ? [q, b(40 * k0, 2), SUAVE] : [q + r, b(-13, 1), SUAVE],
        [C - (cadena ? 0 : 20), cadena ? b(6, 3) : b(-17, 2), SUAVE]
      ], [
        [C + S * 0.3 + r, b(-9, 3), SUAVE],
        [cima + r, b((30 + mas) * f), 'ease-in-out'],
        [cima + B * 0.6 + r, b((62 + mas) * f, -2), SUAVE],
        [Z, b((56 + mas) * f, -2), SUAVE]
      ], [
        [Z + 62 + r, b(38 * k, 1), 'ease-in'],
        [Z + 176 + r, b(-10 * k, 3), SUAVE],
        [Z + 300 + r, b(4), SUAVE]
      ]);
    });

    // Orejas: blandas, lo último en llegar
    pista(6, [
      [q + 6, P(0, -3, 0, 1, 1.05), SUAVE],
      [C, P(0, 5, 0, 1.03, 0.9), SUAVE]
    ], [
      [C + S * 0.4, P(0, 4, -d0 * 1.5, 1.02, 0.93), SUAVE],
      [cima + 40, P(0, -1, 0, 1, 1.02), SUAVE],
      [cima + B * 0.7, P(0, -5, d1, 0.99, 1.07), SUAVE],
      [Z, P(0, -4, d1, 0.99, 1.06), 'linear']
    ], [
      [Z + 48, P(0, -3, d1, 1, 1.05), 'ease-in'],
      [Z + 126, P(0, 8 * k, 0, 1.03, 0.88), SUAVE],
      [Z + 240, P(0, -3, 0, 0.99, 1.05), SUAVE],
      [Z + 345, P(0, 1, 0), SUAVE]
    ]);

    // Cabeza: compensa la inclinación, mira a dónde va a caer y pesa al aterrizar
    pista(7, [
      [q + 14, P(d0 * 2, 6 * k0, d0 * 2), SUAVE],
      [C, P(d0 * 2, 4, -d0 * 2), SUAVE]
    ], [
      [C + S * 0.4, P(d0 * 3, 3, -d0 * 5 * f), SUAVE],
      [cima, P(d1 * 4, -2, d1 * 1), SUAVE],
      [cima + B * 0.6, P(d1 * 4, -2, d1 * 5 * f), SUAVE],
      [Z, P(d1 * 3, -1, d1 * 4 * f), SALE]
    ], [
      [Z + 74, P(d1 * 3, 8 * k, d1 * 4), SUAVE],
      [Z + 205, P(d1, -3, -d1 * 1.5), SUAVE],
      [Z + 330, P(0, 1, 0), SUAVE]
    ]);

    var animY = animar(el, ejeY(0), Z, tarde, caer);
    anims.push(animY);

    // El bocadillo, si lo lleva puesto, va con él; si no cabe en el recorrido, se queda atrás
    if (bubble.classList.contains('show')) {
      var gx = kx.map(function (c) { return c[1] + globoDx; }), gy = ky.map(function (c) { return c[1] + globoDy; });
      if (Math.min.apply(null, gx) < 4 || Math.max.apply(null, gx) + bubbleW > W - 4 || tr.colado ||
          Math.min.apply(null, gy) - bubbleH + H < 4) hideBubble();
      else anims.push(animar(globo, ejeX(globoDx), Z, tarde), animar(globoY, ejeY(globoDy), Z, tarde));
    }

    // Lo viejo se retira cuando lo nuevo ya manda
    if (plan) plan.y.onfinish = null;
    viejas.forEach(retirar);
    poses = [];

    plan = {
      y: animY, ejes: anims, pistas: pistas, tr: tr, C: C, Z: Z, k: k, tarde: tarde,
      t0: ahora(), alCaer: o.alCaer || null, caido: false,
      // Con qué postura toca el suelo: de ahí parte el salto siguiente
      alCaerPostura: posturaAlCaer(d1, f)
    };
    descansando = false;
    previsto = plan.t0 + Z + 60;
    // Debajo queda escrito el final: si algo cancela la animación, no da un salto atrás
    escribir(tr.x, tr.y);

    // Hacia dónde mira: el giro empieza en el impulso o al tocar la pared
    olvidarGiro();
    var ida = aire ? 0 : Math.max(0, C - 90);
    var vuelta = d1 !== d0 && tr.giros.length ? C + tr.giros[tr.giros.length - 1] - 60 : 0;
    if (!vuelta) girar(d0 < 0, ida);
    else if ((d0 < 0) === facingLeft) girar(d1 < 0, vuelta);
    else if (vuelta - ida >= GIRO) girarDosVeces(ida, vuelta);
    // (si toca la pared nada más salir, no le da tiempo: se queda mirando a donde acabará yendo)
  }

  // La misma postura que la clave Z de cada pista (ver lanzar)
  function posturaAlCaer(d, f) {
    function pata(lado) { return P(0, 0, (lado < 0) === (d > 0) ? -d * 6 : d * 2, 0.97, 1.05); }
    function brazo(s) { return P(0, -2, s * (56 + ((s > 0) === (d < 0) ? 8 : 0)) * f); }
    return [
      P(0, 0, -d * 2 * f, 0.945, 1.065), P(0, -2, d * 2), pata(1), pata(-1), brazo(1), brazo(-1),
      P(0, -4, d, 0.99, 1.06), P(d * 3, -1, d * 4 * f)
    ];
  }

  // Dónde está ahora mismo, sin tocar nada: sale de la propia fórmula
  function leer() {
    if (!plan) return;
    var t = plan.caido ? plan.Z : clamp((Number(plan.y.currentTime) || 0) + plan.tarde, 0, plan.Z) ;
    t -= plan.C;
    var ts = plan.tr.tramos, s = ts[0];
    if (t <= 0) { x = s.x; y = s.y; vx = s.vx; vy = 0; return; }
    for (var i = 1; i < ts.length && ts[i].t <= t; i++) s = ts[i];
    var d = Math.min(t - s.t, s.d);
    x = s.x + s.vx * d;
    y = s.y + s.vy * d + s.g * d * d / 2;
    vx = s.vx;
    vy = s.vy + s.g * d;
    if (plan.caido) { x = plan.tr.x; y = plan.tr.y; vx = plan.tr.ux; vy = 0; }
  }

  // Donde se le ve ahora mismo, midiéndolo: para cuando lo que lo mueve no es un salto
  function leerDibujado() {
    var r = el.getBoundingClientRect();
    x = r.left;
    y = r.bottom - H;
  }

  // Cogiendo impulso: el salto está calculado, pero los pies siguen abajo
  function enContacto() {
    return !!plan && !plan.caido && (Number(plan.y.currentTime) || 0) + plan.tarde < plan.C;
  }

  function escribir(px, py) {
    carril.style.transform = 'translate3d(' + (px + origen.x).toFixed(2) + 'px, 0, 0)';
    el.style.transform = 'translate3d(0, ' + (py + origen.y).toFixed(2) + 'px, 0)';
  }

  function retirar(a) { a.onfinish = null; a.cancel(); }

  // Lo para donde esté. Con ms, la postura se asienta en ese tiempo; sin ms, se deja como va
  // porque enseguida sale otro salto, que parte de ella
  function detener(ms) {
    leer();
    var antes = ms && !sentado ? posturaActual() : null;
    if (plan) {
      plan.y.onfinish = null;
      plan.ejes.forEach(retirar);
      poses = poses.concat(plan.pistas);
      plan = null;
    }
    descansando = false;
    if (ms) {
      poses.forEach(retirar);
      poses = [];
      olvidarGiro(); // el que ya va a medias, que termine
    }
    if (antes) ARTICULADAS.forEach(function (n, i) {
      if (antes[i] !== REPOSO) poses.push(n.animate([{ transform: antes[i], easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' }, { transform: REPOSO }], { duration: ms }));
    });
    pintar();
  }

  // Si el último giro estaba esperando a una pared que ya no va a tocar, se queda como mira ahora
  function olvidarGiro() {
    var t = giroAnim ? Number(giroAnim.currentTime) || 0 : Infinity;
    if (t >= giroRetraso) return;
    retirar(giroAnim);
    giroAnim = null;
    if (t >= giroIda) facingLeft = !facingLeft;
    el.classList.toggle('face-left', facingLeft);
  }

  // El giro no es un volteo seco: la cabeza se estrecha un poco, cambia de lado y se abre
  function girar(izq, retraso) {
    if (izq === facingLeft) return;
    facingLeft = izq;
    el.classList.toggle('face-left', izq);
    if (sentado) return;
    var a = izq ? 1 : -1;
    if (giroAnim) giroAnim.cancel();
    giroRetraso = retraso || 0;
    giroIda = 0;
    giroAnim = giro.animate(clavesGiro(a, 0, GIRO), { duration: GIRO, delay: giroRetraso, fill: 'backwards' });
  }

  var GIRO = 230;
  var giroIda = 0; // en un giro doble, cuándo ha dado ya el primero

  // Un giro que empieza en t dentro de una animación de tantos ms, partiendo del lado a
  function clavesGiro(a, t, total) {
    var baja = 'translate3d(0, ' + (2 * u).toFixed(2) + 'px, 0) scale(';
    return [
      { transform: 'translate3d(0, 0, 0) scale(' + a + ', 1)', offset: t / total, easing: 'ease-in' },
      { transform: baja + a * 0.8 + ', 1.015)', offset: (t + GIRO * 0.45) / total },
      { transform: baja + -a * 0.8 + ', 1.015)', offset: (t + GIRO * 0.45) / total, easing: 'ease-out' },
      { transform: 'translate3d(0, 0, 0) scale(' + -a + ', 1)', offset: Math.min(1, (t + GIRO) / total) }
    ];
  }

  // Se vuelve al salir y otra vez al tocar la pared: acaba mirando a donde ya miraba. Va en una
  // sola animación, porque la segunda borraría la primera y la cabeza cambiaría de golpe
  function girarDosVeces(ida, vuelta) {
    var a = facingLeft ? -1 : 1, total = vuelta + GIRO;
    if (giroAnim) giroAnim.cancel();
    giroRetraso = vuelta;
    giroIda = ida + GIRO * 0.45;
    var quieta = { transform: 'translate3d(0, 0, 0) scale(' + a + ', 1)', offset: 0 }; // los navegadores viejos la exigen
    giroAnim = giro.animate([quieta].concat(clavesGiro(a, ida, total), clavesGiro(-a, vuelta, total)), { duration: total, fill: 'backwards' });
  }

  // ---------- BOTAR ----------
  function impulso() {
    var r = Math.random();
    // Alturas distintas: saltitos, saltos normales y alguno grande
    var alto = r < 0.28 ? azar(60, 105) : r < 0.8 ? azar(135, 215) : azar(235, 300);
    var sitio = y - (ph - H) - 8;
    if (bubble.classList.contains('show')) sitio -= bubbleH + 26;
    alto = clamp(alto, 34, Math.max(34, sitio));
    vy = -Math.sqrt(2 * G * alto);
    if (Math.abs(vx) > 0.22) vx *= Math.abs(vx) > 0.45 ? 0.45 : 0.75; // lo que le quede de un lanzamiento o de un viaje largo
    if (!vx || Math.random() < 0.35) {              // a veces cambia de rumbo
      vx = (Math.random() < 0.5 ? -1 : 1) * azar(0.1, 0.2);
    }
    if (haciaDentro) vx = (x > W / 2 ? -1 : 1) * Math.max(0.16, Math.abs(vx));
    haciaDentro = false;
  }

  function botar(desde, tarde) {
    if (dormido || sentado || mode !== 'bounce') return;
    quitar('respiro'); quitar('gesto');
    if (desde !== 'aire') {
      impulso();
      noteLanding(ahora());
    }
    lanzar(trayecto(x, y, vx, vy, tunnelArmed, panelesSolidos()), { desde: desde, tarde: tarde });
    if (tunnelArmed) { tunnelArmed = false; plan.colandose = true; }
    el.classList.add('airborne');
  }

  // Ha cambiado algo en pleno salto: sigue desde el punto y la velocidad que lleva
  function replantear(paneles) {
    if (dormido || mode !== 'bounce' || !plan || plan.caido) return;
    leer();
    // Aún no ha despegado: que no pierda el salto ni el impulso que ya había cogido. Empezando
    // de cero, estirar la ventana sin parar lo dejaba agachado hasta que se soltaba
    var agachado = enContacto() ? (Number(plan.y.currentTime) || 0) + plan.tarde : 0;
    if (agachado) vy = plan.tr.tramos[0].vy;
    var cuela = tunnelArmed || (plan.colandose && y > suelo - 1);
    acotarSuave(cuela);
    if (y >= suelo - 2 && !cuela) {
      landings.length = 0; // es el mismo salto: estirando la ventana contaba como quedarse encajado
      botar('reposo', agachado);
      return;
    }
    var colandose = plan.colandose;
    lanzar(trayecto(x, y, vx, vy, cuela, paneles || panelesSolidos()), { desde: 'aire' });
    plan.colandose = colandose || cuela;
    tunnelArmed = false;
  }

  // Ha pisado
  function caer() {
    var p = plan;
    if (!p || p.caido) return;
    // Cuánto tarde llega el aviso. Con el reloj de la propia animación si lo hay: tras volver con
    // «atrás», el de la página puede ir por otro lado
    var ini = p.y.startTime, reloj = p.y.timeline;
    var t = typeof ini !== 'number' ? ahora() - p.t0
      : (reloj && typeof reloj.currentTime === 'number' ? reloj.currentTime : ahora()) - ini;
    var tarde = clamp(t + p.tarde - p.Z, 0, 1000);
    p.caido = true;
    leer();
    if (p.alCaer) { p.alCaer(); return; }
    if (mode !== 'bounce') return;
    var colado = p.colandose;
    if (colado) { p.colandose = false; scheduleTunnel(); } // ya ha cruzado
    if (audioALaVista && !perchDone) { startFlyToPerch(); return; }
    hastaRespiro--;
    var enSuelo = !p.tr.sobre;
    if (enSuelo && (porDecir || hastaRespiro <= 0 || colado)) {
      if (x >= 0 && x <= W - pw) { respirar(); return; }
      // Ha caído asomando por un lado del túnel: entra del todo con otro salto y descansa ahí
      hastaRespiro = 0;
      haciaDentro = true;
    }
    // Si el equipo va ahogado y llega tarde, ya se ha asentado: coge impulso de nuevas
    if (tarde > 70) botar('reposo'); else botar('cadena', tarde);
  }

  // Un respiro quieto en el suelo. La cola del salto lo deja asentado; luego, un gesto
  function respirar() {
    var ligero = raiz.classList.contains('ligero');
    descansando = true;
    el.classList.remove('airborne');
    hastaRespiro = ligero ? 3 + (Math.random() * 2 | 0) : 3 + (Math.random() * 4 | 0);
    var ms = ligero ? azar(1500, 2500) : azar(1100, 2200);
    if (porDecir) {
      showBubble(porDecir, 3000);
      porDecir = '';
      ms = 3200;
    }
    previsto = ahora() + ms;
    poner('respiro', function () { botar('reposo'); }, ms);
    poner('gesto', gesto, 520);
    respiracion(ms);
  }

  // Que se le vea vivo mientras espera: coge aire, lo suelta más despacio y para un momento.
  // Es una sola animación de la gráfica, que entra cuando la cola del salto ya lo ha asentado.
  // Va a escalones de menos de medio píxel: no se notan, y son once fotogramas por segundo
  // (siete en ligero) en vez de sesenta
  function respiracion(ms) {
    var ligero = raiz.classList.contains('ligero'), ciclo = 1700;
    poses.push(dibujo.animate([
      { transform: REPOSO, offset: 0, easing: 'steps(' + (ligero ? 5 : 8) + ', end)' },
      { transform: P(0, 0, 0, 0.984, 1.028), offset: 0.4, easing: 'steps(' + (ligero ? 7 : 11) + ', end)' },
      { transform: REPOSO, offset: 0.9, easing: 'linear' },
      { transform: REPOSO, offset: 1 }
    ], { duration: ciclo, delay: COLA, iterations: Math.ceil(ms / ciclo) }));
  }

  // Red de seguridad: si encadena aterrizajes en muy poco tiempo es que se
  // ha quedado encajado en algún hueco. Se ignoran los paneles un momento y
  // se le da un impulso franco para que salga sin que parezca un fallo.
  function noteLanding(now) {
    landings.push(now);
    while (landings.length && now - landings[0] > 1600) landings.shift();
    if (landings.length >= 4) {
      landings.length = 0;
      panelsMutedUntil = now + 1800;
      vy = -Math.sqrt(2 * G * clamp(y - (ph - H) - 8, 34, 260));
      vx = (vx >= 0 ? 1 : -1) * 0.2;
    }
  }

  // ---------- GESTOS ----------
  // Lo que cambia dentro del dibujo (párpados, boca) son dos estados, no una animación:
  // un pintado al entrar y otro al salir, siempre quieto en el suelo.
  function gestoDe(nodo, claves, ms) { poses.push(animar(nodo, claves, ms, 0)); }

  function parpadeo(veces) {
    el.classList.add('parpado');
    poner('parpado', function () {
      el.classList.remove('parpado');
      if (veces > 1) poner('parpado', function () { parpadeo(veces - 1); }, 130);
    }, 120);
  }

  function gesto() {
    if ((!descansando && mode !== 'perched') || dormido) return;
    if (mode === 'perched') poner('gesto', gesto, azar(2600, 4200)); // ahí se queda un buen rato
    var r = Math.random(), d = Math.random() < 0.5 ? -1 : 1;
    parpadeo(r < 0.4 ? 2 : 1);
    if (r > 0.78 && !bubble.classList.contains('show')) {
      // Bostezo: cabeza atrás, boca abierta y brazos que se estiran
      poner('boca', function () {
        el.classList.add('bosteza');
        poner('boca', function () { el.classList.remove('bosteza'); }, 560);
      }, 150);
      gestoDe(cabeza, [[0, REPOSO, SUAVE], [260, P(0, -5, -d * 6), SUAVE], [620, P(0, -6, -d * 7), SUAVE], [900, P(0, 3, d), SUAVE], [1050, REPOSO]], 1050);
      gestoDe(torso, [[0, REPOSO, SUAVE], [300, P(0, -3, 0, 0.98, 1.03), SUAVE], [650, P(0, -3, 0, 0.98, 1.03), SUAVE], [1050, REPOSO]], 1050);
      gestoDe(brazoI, [[0, REPOSO, SUAVE], [340, P(0, -2, 46), SUAVE], [640, P(0, -2, 52), SUAVE], [1050, REPOSO]], 1050);
      gestoDe(brazoD, [[0, REPOSO, SUAVE], [380, P(0, -2, -38), SUAVE], [660, P(0, -2, -44), SUAVE], [1050, REPOSO]], 1050);
    } else {
      // Mira a un lado, con las orejas detrás
      gestoDe(cabeza, [[0, REPOSO, SUAVE], [240, P(d * 6, 1, d * 5), SUAVE], [760, P(d * 6, 1, d * 6), SUAVE], [1000, REPOSO]], 1000);
      gestoDe(orejas, [[0, REPOSO, SUAVE], [300, P(d * 3, 1, d * 4), SUAVE], [800, P(d * 3, 1, d * 4), SUAVE], [1080, REPOSO]], 1080);
    }
  }

  // ---------- SALTO CON DESTINO ----------
  // Para posarse en el audio o plantarse junto a la caja. Si el destino se mueve mientras
  // va de camino (alguien baja la página), al llegar corrige con otro salto.
  // apoyado: está en alto, pero de pie sobre algo. Si no, en el aire no hay de dónde coger impulso.
  function volarA(destino, alto, alLlegar, intentos, apoyado) {
    var d = destino();
    var cima = Math.min(y, d.y) - alto;
    // La gravedad se ajusta para que un salto largo no se haga eterno
    var raices = Math.sqrt(y - cima) + Math.sqrt(d.y - cima);
    var g = Math.max(G * 1.3, 2 * raices * raices / (980 * 980));
    var v0 = -Math.sqrt(2 * g * (y - cima));
    var T = -v0 / g + Math.sqrt(2 * (d.y - cima) / g);
    var ux = (d.x - x) / T;
    vuelo = { destino: destino, alto: alto, alLlegar: alLlegar };
    el.classList.add('airborne');
    lanzar({
      tramos: [{ t: 0, d: T, x: x, y: y, vx: ux, vy: v0, g: g }], fin: T, giros: [], golpes: [],
      sobre: null, colado: 0, x: d.x, y: d.y, ux: ux, uy: v0 + g * T
    }, {
      desde: y < suelo - 4 && !apoyado ? 'aire' : 'reposo',
      alCaer: function () {
        if (alLlegar === posarse && !audioALaVista) {
          // Ha perdido de vista el audio por el camino: ni lo persigue ni pisa en el vacío, sigue cayendo
          var cae = plan.tr.uy;
          cambiar('bounce');
          acotarSuave();
          vx = clamp(vx, -0.6, 0.6);
          vy = cae;
          botar(y < suelo - 2 ? 'aire' : 'reposo');
          return;
        }
        var z = destino();
        if (Math.abs(z.x - x) + Math.abs(z.y - y) > 14 && (intentos || 0) < 4) {
          volarA(destino, 34, alLlegar, (intentos || 0) + 1, true);
          return;
        }
        vuelo = null;
        alLlegar();
      }
    });
  }

  // ---------- LA PUERTA DE LOS ESTADOS ----------
  // Se cambia de estado por aquí y solo por aquí: borra los temporizadores del anterior, para
  // lo que se estuviera moviendo (dejando a lelo justo donde está) y pone las clases del nuevo.
  var DEL_ESTADO = ['reanudar', 'refunfuno', 'caducidad', 'posado', 'respiro', 'gesto', 'parpado', 'boca', 'arrebato', 'scroll'];

  // conCola: acaba de caer donde quería, así que se deja que la cola del salto lo asiente
  function cambiar(nuevo, enfurrunado, conCola) {
    DEL_ESTADO.forEach(quitar);
    if (mode === 'perched') soltarseDelDocumento();
    detener(conCola || nuevo === 'bounce' || nuevo === 'flyTo' ? 0 : 200);
    vuelo = null;
    mode = nuevo;
    var c = el.classList;
    c.toggle('caught', nuevo === 'caught');
    c.toggle('airborne', nuevo === 'bounce' || nuevo === 'flyTo');
    c.toggle('punished', nuevo === 'punished' || nuevo === 'sulk' || !!enfurrunado);
    c.toggle('sulking', nuevo === 'sulk');
    c.remove('tantrum', 'parpado', 'bosteza');
    if (nuevo === 'punished' || nuevo === 'sulk') girar(false);
  }

  // Coloca a lelo (y su bocadillo) en x, y. En pleno salto no hace falta: manda la animación
  function pintar() {
    if (plan) return;
    escribir(x, y);
    placeBubble();
  }

  // Donde le toca estar según lo que esté haciendo: tras un giro, un cambio de tamaño o al volver
  function colocar() {
    var d = mode === 'punished' ? asientoCaja() : mode === 'sulk' ? morrosTarget() : null;
    if (mode === 'parked') d = { x: W - pw - 14, y: suelo - 13 };
    if (mode === 'perched') { posarse(true); return; }
    if (mode === 'flyTo' && vuelo) {
      var v = vuelo;
      detener();
      acotar();
      volarA(v.destino, v.alto, v.alLlegar);
      return;
    }
    if (mode === 'bounce') {
      if (plan && !plan.caido) { replantear(); return; }
      detener();
      acotar();
      if (y < suelo - 2) botar('aire'); else botar('reposo');
      return;
    }
    detener();
    if (d) { x = d.x; y = d.y; } else acotar();
    pintar();
  }
  function acotar() {
    x = clamp(x, 0, Math.max(0, W - pw));
    y = clamp(y, ph - H, suelo);
  }

  // ---------- BOCADILLO ----------
  var bubbleW = 0;
  var bubbleH = 0;
  var globoDx = 0; // dónde va respecto a lelo
  var globoDy = 0;

  function showBubble(html, autoHideMs) {
    quitar('bocadillo');
    bubble.innerHTML = html;
    // Solo intercepta el dedo si trae enlace; si no, se puede tocar la web
    // a través de él en vez de tener que esperar a que se vaya.
    bubble.classList.toggle('has-link', html.indexOf('<a ') !== -1);
    bubble.classList.add('show');
    bubbleW = bubble.offsetWidth; // se miden una vez: no cambian mientras está a la vista
    bubbleH = bubble.offsetHeight;
    placeBubble();
    if (autoHideMs) poner('bocadillo', hideBubble, autoHideMs);
  }

  function hideBubble() {
    quitar('bocadillo');
    bubble.classList.remove('show');
  }

  function placeBubble() {
    if (!bubble.classList.contains('show')) return;
    leer();
    var arriba = H + y - ph;
    globoDx = clamp(x + pw * 0.55, 8, Math.max(8, W - bubbleW - 8)) - x;
    var debajo = arriba - bubbleH - 18 < 8;
    globoDy = debajo ? Math.min(18 + bubbleH, -8 - y) : -ph - 18; // sin salirse por abajo
    bubble.classList.toggle('below', debajo);
    globo.style.transform = 'translate3d(' + (x + globoDx + origen.x).toFixed(1) + 'px, 0, 0)';
    globoY.style.transform = 'translate3d(0, ' + (y + globoDy + origen.y).toFixed(1) + 'px, 0)';
  }

  // ---------- CASTIGO ----------
  // El sitio definitivo de la caja, aunque todavía esté entrando con su transición
  function boxRect() {
    var l = boxFront.offsetLeft, t = boxFront.offsetTop, w = boxFront.offsetWidth, h = boxFront.offsetHeight;
    return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h };
  }

  // ¿El panda está sobre la caja ahora mismo?
  function overBox() {
    var r = boxRect();
    var cx = x + pw / 2;
    var cy = H + y - ph / 2;
    return cx > r.left - 30 && cx < r.right + 30 && cy > r.top - 70 && cy < r.bottom + 30;
  }

  // Metido en la caja: asoma de la cintura para arriba
  function asientoCaja() {
    var r = boxRect();
    return { x: r.left + (r.width - pw) / 2, y: r.top + ph * 0.48 - H };
  }

  // ---------- MORROS: plantado junto a la caja ----------
  // Se pone al lado que tenga sitio, con los pies a la altura de la base de
  // la caja para que se lea como "he salido, pero no me he ido".
  function morrosTarget() {
    var r = boxRect();
    // La separación no es estética: pegado a la caja, overBox() lo daría por
    // dentro y un simple toque volvería a castigarlo sin querer.
    var izq = r.left - pw - 14;
    var der = r.right + 14;
    var sx;
    if (izq >= 6) sx = izq;
    else if (der + pw <= W - 6) sx = der;
    else sx = Math.max(6, izq);
    return { x: sx, y: r.bottom - H };
  }

  function punish(soloTocado) {
    var x0 = x, y0 = y;
    tunnelArmed = false;
    cambiar('punished');
    boxShow(true);
    boxHot(false); // el resalte es solo mientras lo arrastras por encima
    colocar();
    scheduleGrumble(true);
    if (soloTocado) {
      // Ya estaba dentro: se queda un rato lo que acaba de decir, con su enlace al formulario
      poner('bocadillo', hideBubble, 9000);
      return;
    }
    if (!sentado) {
      // Cae dentro
      poses.push(carril.animate([{ transform: 'translate3d(' + x0 + 'px, 0, 0)' }, { transform: 'translate3d(' + x + 'px, 0, 0)' }], { duration: 190, easing: 'ease-out' }));
      poses.push(el.animate([{ transform: 'translate3d(0, ' + y0 + 'px, 0)' }, { transform: 'translate3d(0, ' + y + 'px, 0)' }], { duration: 210, easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)' }));
    }

    // Pataleta breve al caer dentro
    el.classList.add('tantrum');
    poner('arrebato', function () { el.classList.remove('tantrum'); }, 900);

    showBubble('¡Oye! ¿En serio?', 2600);
  }

  function scheduleGrumble(first) {
    // En pantalla pequeña habla menos y menos rato: la gracia se mantiene,
    // pero deja de taparle la web a quien está leyendo.
    var movil = pantallaPequena();
    var delay = first
      ? (movil ? 7000 : 5000) + Math.random() * (movil ? 5000 : 3000)
      : (movil ? 17000 : 9000) + Math.random() * (movil ? 16000 : 9000);
    poner('refunfuno', function () {
      if (mode !== 'punished' && mode !== 'sulk') return;
      // Dentro de la caja se queja del castigo; fuera, de que sigue esperando
      var enMorros = mode === 'sulk';
      var lista = enMorros
        ? MSG_MORROS_MAS
        : (pantallaPequena() ? MSG_ANGRY_CORTO : MSG_ANGRY);
      var texto = lista[Math.floor(Math.random() * lista.length)];

      // De vez en cuando vuelve a ofrecer el enlace: el primer bocadillo ya
      // se ha ido y si no, habría que ir a buscar el formulario a mano.
      morrosDichos++;
      if (enMorros && morrosDichos % 3 === 0) {
        texto += '<br /><a class="lelo-cta" href="' + joinHref + '">Va, te lo dejo →</a>';
      }

      showBubble(texto, pantallaPequena() ? 3200 : 5000);
      scheduleGrumble();
    }, delay);
  }

  // Salta fuera de la caja y se queda plantado al lado, de brazos cruzados,
  // hasta que llegue el correo o se le pase el enfado.
  function saltarAMorros(conMensaje) {
    tunnelArmed = false;
    boxShow(true);
    if (sentado) {
      entrarEnMorros(conMensaje);
      return;
    }
    cambiar('flyTo', true);
    girar(false);
    volarA(morrosTarget, 60, function () { entrarEnMorros(conMensaje); });
  }

  function entrarEnMorros(conMensaje) {
    cambiar('sulk', true, true);
    var d = morrosTarget();
    x = d.x; y = d.y;
    pintar();
    // Con caducidad: un bocadillo clavado en pantalla acaba estorbando, y
    // para volver a verlo basta con tocarlo.
    if (conMensaje) {
      showBubble(conMensaje + '<br /><a class="lelo-cta" href="' + joinHref + '">Va, te lo dejo →</a>', 9000);
    }
    scheduleGrumble(true);
    vigilarCaducidad();
  }

  // El enfado caduca solo: si nadie deja el correo, a los 25 minutos vuelve
  // a botar como si nada para no dejar la web bloqueada de por vida.
  function vigilarCaducidad() {
    poner('caducidad', function () {
      if (mode !== 'sulk') return;
      if (sigueEnfadado()) { vigilarCaducidad(); return; }
      volverANormal(false);
    }, 20000);
  }

  // Vuelve a botar desde donde esté, con un salto franco hacia el centro
  function retomar(haciaAdentro) {
    cambiar('bounce');
    acotarSuave();
    hastaRespiro = 3;
    if (haciaAdentro) vx = (x > W / 2 ? -1 : 1) * 0.15;
    if (y < suelo - 2) {
      // Está en alto: se impulsa desde ahí mismo
      vy = -Math.sqrt(2 * G * clamp(y - (ph - H) - 8 - (bubble.classList.contains('show') ? bubbleH + 26 : 0), 14, 90));
      botar('aire');
    } else botar('reposo');
  }
  // Dentro de la pantalla; en móvil puede estar asomando por un lado, y colándose, por abajo
  function acotarSuave(cuela) {
    x = clamp(x, enMovil ? -pw : 0, enMovil ? W : W - pw);
    if (!cuela) y = Math.min(y, suelo);
    y = Math.max(y, -H); // como mucho, a punto de asomar por arriba
  }

  // Se le pasa el enfado: sale de la caja, se despide y retoma los saltos
  function volverANormal(perdonado) {
    borrarEnfado();
    boxShow(false);
    hideBubble();
    if (sentado) {
      if (perdonado) showBubble(MSG_PAZ, 4000);
      park();
      return;
    }
    if (perdonado) {
      // Lo dice parado, como las provocaciones: botando, el bocadillo no cabía y se perdía. De
      // morros ya está de pie; si estaba en la caja o en el aire, en cuanto pise suelo
      porDecir = MSG_PAZ;
      if (mode === 'sulk') {
        cambiar('bounce');
        vx = (x > W / 2 ? -1 : 1) * 0.15;
        if (!dormido) respirar(); // con el teclado abierto no se le ve: lo dirá al volver
        return;
      }
      panelsMutedUntil = ahora() + 2500;
    }
    retomar(true);
  }

  // Puente para el resto de la web: al enviar un formulario con correo se
  // le perdona. Vive en window porque quien lo llama es formularios.js.
  window.leloPerdona = function () {
    apuntarCorreo();
    borrarEnfado();
    if (mode !== 'sulk' && mode !== 'punished' && !(mode === 'flyTo' && el.classList.contains('punished'))) return;
    volverANormal(true);
  };

  // ---------- FORMULARIO A PANTALLA COMPLETA ----------
  // Antes, responderle a lelo te mandaba a una sección de otra página y te
  // dejaba tirado a medio camino. Ahora el formulario viene él.
  var panel = null;

  function construirPanel() {
    if (panel) return panel;

    panel = document.createElement('div');
    panel.className = 'lelo-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Deja tu correo a lelo');

    panel.innerHTML =
      '<div class="lelo-panel-card">' +
        '<button type="button" class="lelo-panel-close" aria-label="Cerrar">✕</button>' +
        '<div class="lelo-panel-mascota" aria-hidden="true">' + SVG + '</div>' +
        '<div class="lelo-panel-body">' +
          '<span class="lelo-panel-label">lelo tiene algo que decirte</span>' +
          '<h2 class="lelo-panel-title">Venga, va. Rellénalo y<br />nos perdonamos de una vez,<br />que me aburro.</h2>' +
          '<form class="lelo-panel-form" action="https://formspree.io/f/xpqkqnrg" method="POST" novalidate>' +
            '<input type="text" name="_gotcha" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
            '<input type="hidden" name="origen" value="lelo" />' +
            '<label class="lelo-panel-field">' +
              '<span>¿Cómo te llamamos?</span>' +
              '<input type="text" name="name" class="form-input" placeholder="Tu nombre" required maxlength="200" autocomplete="name" />' +
            '</label>' +
            '<label class="lelo-panel-field">' +
              '<span>Tu correo</span>' +
              '<input type="email" name="email" class="form-input" placeholder="tu@email.com" required maxlength="254" autocomplete="email" />' +
            '</label>' +
            // Obligatorio a propósito: si viniera con un valor por defecto,
            // todo el mundo quedaría registrado como lo que pusiéramos aquí.
            '<label class="lelo-panel-field">' +
              '<span>¿En calidad de qué vienes?</span>' +
              '<select name="perfil" class="form-input" required>' +
                '<option value="" disabled selected>Elige una opción</option>' +
                '<option value="oyente">Oyente</option>' +
                '<option value="invitado">Invitado potencial</option>' +
                '<option value="patrocinador">Marca o patrocinador</option>' +
                '<option value="curioso">Curioso, pasaba por aquí</option>' +
              '</select>' +
            '</label>' +
            '<label class="form-consent">' +
              '<input type="checkbox" name="consentimiento" value="sí" required />' +
              '<span>He leído y acepto la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a>.</span>' +
            '</label>' +
            '<button type="submit" class="btn-primary lelo-panel-submit">Hacer las paces →</button>' +
            '<p class="lelo-panel-nota">Sin spam. En serio. Solo lo que merezca la pena leer.</p>' +
          '</form>' +
        '</div>' +
      '</div>';

    document.body.appendChild(panel);

    panel.querySelector('.lelo-panel-close').addEventListener('click', cerrarPanel);
    panel.addEventListener('click', function (e) {
      if (e.target === panel && e.detail < 2) cerrarPanel(); // el segundo clic de quien pulsa el bocadillo dos veces no cuenta
    });
    panel.querySelector('.lelo-panel-form').addEventListener('submit', enviarPanel);

    return panel;
  }

  // Con el formulario abierto, lo de detrás ni se toca ni se recorre con el tabulador
  function fondoQuieto(si) {
    Array.prototype.forEach.call(document.body.children, function (n) { if (n !== panel) n.inert = si; });
  }

  var abiertoConTeclado = false;

  function abrirPanel(conTeclado) {
    if (panelAbierto) return;
    abiertoConTeclado = !!conTeclado;
    construirPanel();
    hideBubble();
    // El panda de carne y hueso se aparta: dentro del panel ya hay otro
    panelAbierto = true;
    apartar();

    panel.classList.add('open');
    panel.querySelector('.lelo-panel-card').scrollTop = 0; // si no, vuelve por donde se dejó, con la X fuera
    document.body.style.overflow = 'hidden';
    fondoQuieto(true);
    // El botón «atrás» del móvil cierra el formulario en vez de sacar de la web
    history.pushState({ lelo: true }, '');
    setTimeout(function () {
      // Ya lo ha cerrado, o ya está escribiendo en otro campo
      if (!panelAbierto || panel.contains(document.activeElement)) return;
      panel.querySelector('input[name="name"]').focus();
    }, 260);
  }

  // Donde no existe inert (navegadores de antes de 2022), el tabulador se saldría del formulario
  document.addEventListener('focusin', function (e) {
    if (panelAbierto && !panel.contains(e.target)) panel.querySelector('.lelo-panel-close').focus();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panelAbierto) cerrarPanel();
  });

  function quitarPanel() {
    panel.classList.remove('open');
    document.body.style.overflow = '';
    fondoQuieto(false);
    panelAbierto = false;
    apartar();
    // El foco vuelve a quien lo abrió. Con el dedo o el ratón, sin el marco amarillo del teclado
    el.classList.toggle('sin-marco', !abiertoConTeclado);
    el.focus({ preventScroll: true });
  }

  el.addEventListener('blur', function () { el.classList.remove('sin-marco'); });

  function cerrarPanel() {
    if (!panelAbierto) return;
    quitarPanel();
    if (history.state && history.state.lelo) history.back();
  }

  window.addEventListener('popstate', function () { if (panelAbierto) quitarPanel(); });

  function enviarPanel(e) {
    var form = e.currentTarget;
    var btn = form.querySelector('[type="submit"]');
    var original = btn.textContent;

    if (!form.checkValidity()) { e.preventDefault(); form.reportValidity(); return; }
    if (!window.epEnviar) return; // base.js no ha llegado: que lo mande el navegador
    e.preventDefault();

    btn.textContent = 'Enviando…';
    btn.disabled = true;
    window.epAviso(form, '');

    window.epEnviar(form).then(function () { // las dos están en formularios.js
      apuntarCorreo(); // ya: quien cambia de página antes de que se cierre el panel también está perdonado
      borrarEnfado();
      btn.textContent = '✓ ¡Hecho! Ya somos amigos';
      form.reset();
      setTimeout(function () {
        cerrarPanel();
        btn.textContent = original;
        btn.disabled = false;
        window.leloPerdona();
      }, 1400);
    }, function (err) {
      window.epAviso(form, err.message, true);
      btn.textContent = original;
      btn.disabled = false;
    });
  }

  // ---------- INTERACCIÓN: atraparlo y arrastrarlo ----------
  var drag = null; // { id, offX, offY, startX, startY, lastX, lastY, lastT, vx, vy, moved }

  var asoma = null, sube = null; // el pasito con el que entra si lo coges medio fuera, por un lado o por abajo

  function catchPanda(desdeCaja) {
    // El punto exacto en el que lo has cogido: sale de la fórmula del salto o, si estaba
    // cayendo en la caja, de donde se le ve
    if (plan) leer(); else leerDibujado();
    // Si lo atrapan mientras se cuela por abajo, se cancela el efecto
    // (si no, al soltarlo seguiría cayendo fuera de la pantalla).
    if (tunnelArmed || (plan && plan.colandose)) scheduleTunnel();
    tunnelArmed = false;
    porDecir = '';
    cambiar('caught');
    // Si lo coges asomando por un lado o por abajo, entra entero: medio escondido no hay quien lo lea
    var x0 = x, y0 = y;
    y = Math.min(y, suelo);
    x = clamp(x, 0, Math.max(0, W - pw));
    pintar();
    if (x !== x0 && !sentado) {
      asoma = carril.animate([{ transform: 'translate3d(' + x0 + 'px, 0, 0)' }, { transform: 'translate3d(' + x + 'px, 0, 0)' }], { duration: 180, easing: 'ease-out' });
      poses.push(asoma);
    }
    if (y !== y0 && !sentado) {
      sube = el.animate([{ transform: 'translate3d(0, ' + y0 + 'px, 0)' }, { transform: 'translate3d(0, ' + y + 'px, 0)' }], { duration: 180, easing: 'ease-out' });
      poses.push(sube);
    }
    if (yaNosDioCorreo()) {
      showBubble(MSG_AMIGO[Math.floor(Math.random() * MSG_AMIGO.length)], 4000);
      return;
    }

    showBubble(
      (desdeCaja ? MSG_PERDON : MSG_NEWSLETTER) +
      '<br /><a class="lelo-cta" href="' + joinHref + '">' +
      (desdeCaja ? 'Está bien, toma →' : 'Déjanoslo aquí →') + '</a>'
    );
  }

  // Suelta al panda; si viene de un lanzamiento, hereda la velocidad de la mano
  function releasePanda(throwVx, throwVy) {
    if (mode !== 'caught') return;

    // Si sigue enfadado no vuelve a botar: se planta al lado de la caja.
    // Antes se soltaba y se iba dando saltos, y no daba tiempo ni a leer
    // lo que pedía.
    if (sigueEnfadado()) { saltarAMorros(MSG_MORROS); return; }

    boxShow(false);
    hideBubble();
    if (sentado) { cambiar('parked'); pintar(); return; }
    cambiar('bounce');
    acotarSuave();
    hastaRespiro = 3;
    if (typeof throwVx === 'number' && (Math.abs(throwVx) > 1 || Math.abs(throwVy) > 1)) {
      vx = clamp(throwVx, -7, 7) * 0.06;
      vy = clamp(throwVy, -10, 6) * (throwVy < 0 ? 0.085 : 0.06);
    } else {
      vy = -Math.sqrt(2 * G * clamp(y - (ph - H) - 8, 14, 70));
      vx = (Math.random() < 0.5 ? -1 : 1) * azar(0.1, 0.18);
    }
    botar(y >= suelo - 2 && vy > -0.2 ? 'reposo' : 'aire');
  }

  function soltarLuego(ms) { poner('reanudar', function () { releasePanda(); }, ms); }

  var ultimoToque = -1e4;
  var dedo = null; // un dedo encima que aún no se sabe si viene a por él o a bajar la página

  // asa: por dónde lo tocó el dedo. Mientras se sabía si venía a por él ha seguido saltando
  function agarrar(id, px, py, asa) {
    ultimoToque = ahora();
    try { el.setPointerCapture(id); } catch (err) {}
    var desde = mode;
    var desdeCaja = desde === 'punished';
    catchPanda(desdeCaja || sigueEnfadado());
    boxShow(true); // al arrastrar se descubre dónde soltarlo
    if (asa) traerAlDedo(px - asa.x, py - asa.y);
    drag = {
      id: id,
      desde: desde,
      offX: px - x,
      offY: py - y,
      startX: px,
      startY: py,
      lastX: px,
      lastY: py,
      lastT: ahora(),
      vx: 0,
      vy: 0,
      moved: false,
      pinta: 0
    };
  }

  // Lo lleva de donde esté a debajo del dedo, en un momento y sin salto brusco
  function traerAlDedo(izquierda, arriba) {
    var x0 = x, y0 = y;
    x = clamp(izquierda, 0, Math.max(0, W - pw));
    y = clamp(arriba + ph - H, ph - H, suelo);
    if (Math.hypot(x - x0, y - y0) < 2) { x = x0; y = y0; return; }
    if (asoma) { retirar(asoma); asoma = null; }
    if (sube) { retirar(sube); sube = null; }
    pintar();
    if (sentado) return;
    var como = { duration: 120, easing: 'ease-out' };
    asoma = carril.animate([{ transform: 'translate3d(' + x0 + 'px, 0, 0)' }, { transform: 'translate3d(' + x + 'px, 0, 0)' }], como);
    sube = el.animate([{ transform: 'translate3d(0, ' + y0 + 'px, 0)' }, { transform: 'translate3d(0, ' + y + 'px, 0)' }], como);
    poses.push(asoma, sube);
  }

  function olvidarDedo() {
    if (dedo) clearTimeout(dedo.t);
    dedo = null;
  }
  function esConmigo(tirando) { // el dedo se ha quedado quieto, tira de lado o ha sido un toque
    var d = dedo;
    olvidarDedo();
    if (!d || drag || dormido) return;
    agarrar(d.id, d.x, d.y, d.asa);
    drag.tactil = true;
    drag.tirado = tirando === true; // esos primeros píxeles ya son arrastrarlo, no un toque
  }

  // Otro dedo en la pantalla es para ampliar la página, también si a lelo ya lo tenía cogido
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    if (dedo && e.pointerId !== dedo.id) olvidarDedo();
    if (drag && drag.tactil && e.pointerId !== drag.id) cortarGesto();
  }, true);

  el.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary && (drag || e.pointerType === 'touch')) return; // un segundo dedo ni lo coge ni se lo quita al primero
    if (e.button > 0) return;         // el botón derecho abre su menú: no lo coge
    if (e.pointerType === 'touch') {
      // En el móvil anda justo por donde pasa el pulgar: si se le cogiera nada más tocarlo, quien
      // empieza a deslizar encima de él se encuentra la página clavada. Deslizar hacia arriba o
      // abajo mueve la página (touch-action: pan-y, y aquí llega un pointercancel). Los 200 ms son
      // para quien apoya el pulgar un instante antes de deslizar.
      olvidarDedo();
      var r = el.getBoundingClientRect();
      dedo = {
        id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY,
        asa: { x: e.clientX - r.left, y: e.clientY - r.top }, t: setTimeout(esConmigo, 200)
      };
      return;
    }
    e.preventDefault();
    agarrar(e.pointerId, e.clientX, e.clientY);
  });

  // Cogido con el dedo, manda él: la página no se mueve. Solo se escucha encima de lelo, así que
  // al resto de la página no le cuesta nada.
  el.addEventListener('touchmove', function (e) {
    if (drag && e.cancelable && e.touches.length < 2) e.preventDefault();
  }, { passive: false });

  el.addEventListener('pointermove', function (e) {
    if (dedo && e.pointerId === dedo.id) {
      dedo.x = e.clientX;
      dedo.y = e.clientY;
      var ladeado = Math.abs(dedo.x - dedo.x0), recto = Math.abs(dedo.y - dedo.y0);
      if (ladeado > 8 && ladeado > recto) esConmigo(true);
      else if (recto > 8) olvidarDedo(); // va a por la página
    }
    if (!drag || e.pointerId !== drag.id) return;
    x = clamp(e.clientX - drag.offX, 0, W - pw);
    y = clamp(e.clientY - drag.offY, ph - H, suelo); // sin meterse detrás de la barra
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) {
      drag.moved = true;
      if (asoma) { retirar(asoma); asoma = null; } // desde aquí manda el dedo
      if (sube) { retirar(sube); sube = null; }
    }
    if (!drag.pinta) {
      drag.pinta = requestAnimationFrame(function () {
        if (!drag) return;
        drag.pinta = 0;
        pintar();
        boxHot(overBox()); // resalta si va a caer dentro
      });
    }
    // Velocidad de la mano (suavizada) para poder lanzarlo
    var t = ahora();
    var dt = Math.max(t - drag.lastT, 1);
    drag.vx = drag.vx * 0.75 + ((e.clientX - drag.lastX) / dt * 16) * 0.25;
    drag.vy = drag.vy * 0.75 + ((e.clientY - drag.lastY) / dt * 16) * 0.25;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastT = t;
  });

  function onPointerRelease(e) {
    if (dedo && e.pointerId === dedo.id) esConmigo(); // un toque: se coge y se suelta en el sitio
    if (!drag || e.pointerId !== drag.id) return;
    ultimoToque = ahora();
    var wasDrag = drag.moved || drag.tirado;
    var tvx = drag.vx;
    var tvy = drag.vy;
    var desde = drag.desde;
    // Al castigo se va arrastrándolo. Un simple toque cuando pasa por esa esquina no
    // cuenta: lo castigaba sin querer y te quedabas sin leer lo que decía.
    var onBox = overBox() && (wasDrag || drag.desde === 'punished');
    drag = null;
    pintar();

    if (onBox) {
      // Soltado sobre la caja: a pensar en lo que ha hecho
      punish(!wasDrag);
      return;
    }

    // Fuera de la caja de verdad: ahora sí queda enfadado (tocarlo dentro no cuenta)
    if (desde === 'punished') guardarEnfado();
    boxShow(false);
    // Lo has movido: retoma los saltos justo donde lo dejas
    if (wasDrag) releasePanda(tvx, tvy);
    // Toque simple: se queda un momento para que leas el bocadillo
    else soltarLuego(3500);
  }
  // El sistema ha cortado el gesto a medias (una llamada, la pestaña que se esconde…). Nadie lo ha
  // soltado: ni cuenta como castigo, ni como lanzamiento, ni se enfada
  function cortarGesto(e) {
    // Sin evento, es que lelo se duerme. Con él, el dedo era para bajar la página
    if (dedo && (!e || (e.pointerId === dedo.id && e.type === 'pointercancel'))) olvidarDedo();
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var desde = drag.desde;
    drag = null;
    if (desde === 'punished') { punish(); return; } // estaba en la caja: vuelve a ella
    pintar();
    boxShow(false);
    soltarLuego(2500);
  }
  el.addEventListener('pointerup', onPointerRelease);
  el.addEventListener('pointercancel', cortarGesto);
  el.addEventListener('lostpointercapture', cortarGesto);

  function activar() {
    if (mode === 'punished') {
      guardarEnfado();
      boxShow(false);
      catchPanda(true);
      soltarLuego(5000);
    }
    else if (mode === 'caught') releasePanda();
    else { catchPanda(); soltarLuego(5000); }
  }

  el.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activar();
    }
  });
  // Los lectores de pantalla y los iPhone que se quedaron en iOS 12 solo mandan el clic. Los
  // demás ya lo han tocado con el puntero: ese clic es el mismo toque y no cuenta otra vez
  el.addEventListener('click', function () {
    if (ahora() - ultimoToque > 700) activar();
  });

  // Responder a lelo abre el formulario aquí mismo. El href apunta de todas
  // formas al formulario de la comunidad: si el JS fallara, el enlace sigue
  // llevando a algún sitio útil en vez de no hacer nada.
  bubble.addEventListener('click', function (e) {
    var enlace = e.target.closest ? e.target.closest('a') : null;
    if (!enlace) return;
    if (enlace.classList.contains('lelo-cta')) {
      e.preventDefault();
      releasePanda();
      abrirPanel(e.detail === 0); // 0: lo ha pulsado con el teclado
      return;
    }
    releasePanda();
  });

  // ---------- GUIÑOS: se cuela por abajo y provoca al visitante ----------

  // Rompe el borde inferior y reaparece arriba. El primero llega pronto para
  // que cualquiera que pase por la web lo vea al menos una vez; después se
  // espacia para que siga siendo una sorpresa.
  function scheduleTunnel(first) {
    poner('tunel', function () {
      if (mode !== 'bounce') { scheduleTunnel(); return; } // ocupado (atrapado o posado): se reintenta
      tunnelArmed = true;
      leer();
      if (y < suelo - 20) replantear(); // ya está en el aire: esta misma caída se cuela
    }, first ? azar(11000, 18000) : azar(32000, 57000));
  }

  var TAUNTS = [
    '¿No me puedes pillar o qué?',
    '¿No me puedes pillar o qué?',
    'A que no me coges…',
    'Pssst… que me puedes agarrar.'
  ];

  // Provocación ocasional para que se entienda que se le puede atrapar. La suelta parado: al
  // pisar suelo se detiene, lo dice mirándote y sigue. Se lee mejor y no hay que perseguirlo.
  function scheduleTaunt(first) {
    poner('pulla', function () {
      if (mode === 'bounce' && !porDecir && !bubble.classList.contains('show')) {
        porDecir = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
      }
      scheduleTaunt();
    }, first ? azar(7000, 13000) : azar(20000, 38000));
  }

  // ---------- SECCIÓN DE AUDIO: posarse ----------
  var wfSection = document.getElementById('waveform-section');
  var wfPanel = wfSection ? (wfSection.querySelector('.waveform-glass') || wfSection) : null;

  // Se vigila el borde donde va a poner los pies, no la sección: va cuando cabe de pie encima y se
  // baja en cuanto el borde se acerca al techo o se esconde tras la barra. Mirando la sección
  // entera, seguía posado (y fuera de la pantalla) mientras quedara a la vista un trozo de ella.
  var ojo = null;
  var borde = null;
  if (wfPanel && !sentado && 'IntersectionObserver' in window) {
    borde = document.createElement('i');
    borde.setAttribute('aria-hidden', 'true');
    borde.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:1px;pointer-events:none';
    wfPanel.appendChild(borde);
  }

  function vigilarAudio() {
    if (!borde) return;
    if (ojo) ojo.disconnect();
    ojo = new IntersectionObserver(function (entries) {
      audioALaVista = entries[entries.length - 1].isIntersecting;
      if (dormido) return;
      if (audioALaVista && !perchDone && mode === 'bounce') startFlyToPerch();
      else if (!audioALaVista && mode === 'perched') hopOff();
    }, { rootMargin: -Math.round(ph) + 'px 0px ' + Math.round(suelo - 40) + 'px 0px' });
    ojo.observe(borde);
  }

  // Se mide la maqueta y no lo que se ve: la sección entra deslizándose al aparecer y, si se
  // apunta a donde está ahora, al llegar ya no está
  function perchTarget() {
    var izq = 0, arriba = 0;
    for (var n = wfPanel; n; n = n.offsetParent) { izq += n.offsetLeft; arriba += n.offsetTop; }
    izq -= window.pageXOffset;
    arriba -= window.pageYOffset;
    return {
      x: Math.min(Math.max(izq + wfPanel.offsetWidth - pw - 28, 8), W - pw - 8),
      y: clamp(arriba + 10 - H, ph * 0.75 - H, suelo) // los pies pisan el borde superior del panel
    };
  }

  function startFlyToPerch() {
    // En el aire no hay de dónde coger impulso, y cruzando el suelo menos: irá en cuanto pise (ver caer)
    if (plan && (plan.colandose || (!plan.caido && !enContacto()))) return;
    hideBubble();
    var apoyado = !!plan;
    cambiar('flyTo');
    volarA(perchTarget, 42, posarse, 0, apoyado);
  }

  // Posado se queda pegado al documento, no a la pantalla: sube y baja con la página sin que
  // nadie lo mueva. Antes medía el panel en cada fotograma, justo donde trabaja la onda.
  var origen = { x: 0, y: 0 };

  function posarse(soloColocar) {
    if (soloColocar !== true) {
      if (!audioALaVista) { retomar(true); return; }
      perchDone = true; // solo cuenta si ha llegado
      cambiar('perched', false, true);
      poner('posado', hopOff, 14000); // no se queda eternamente
      poner('gesto', gesto, 1300);
      respiracion(14000);
    }
    var d = perchTarget();
    x = d.x; y = d.y;
    carril.classList.add('posado');
    globo.classList.add('posado');
    carril.style.transform = 'none';
    var o = carril.getBoundingClientRect();
    origen = { x: -o.left, y: H - o.top };
    pintar();
    if (soloColocar !== true) showBubble(MSG_VOLUMEN, 5000);
  }

  function soltarseDelDocumento() {
    leerDibujado();
    carril.classList.remove('posado');
    globo.classList.remove('posado');
    origen = { x: 0, y: 0 };
  }

  function hopOff() {
    if (mode !== 'perched') return;
    hideBubble();
    retomar(true);
  }

  // ---------- DORMIR Y DESPERTAR ----------
  // Con un vídeo, el panel del correo o el teclado abiertos, lelo se aparta: si no, botaba
  // encima del formulario que se está rellenando.
  var tactil = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  var altoMax = window.innerHeight;
  var anchoDelAlto = window.innerWidth;

  function tecladoAbierto() {
    if (!tactil) return false;
    if (window.innerWidth !== anchoDelAlto) { anchoDelAlto = window.innerWidth; altoMax = 0; }
    altoMax = Math.max(altoMax, window.innerHeight);
    var a = document.activeElement;
    if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || /^(checkbox|radio|button|submit)$/.test(a.type)) return false;
    var vv = window.visualViewport;
    var alto = vv ? Math.min(vv.height * vv.scale, window.innerHeight) : window.innerHeight;
    return altoMax - alto > 140;
  }

  function apartar() {
    var aparte = panelAbierto || !!(modal && modal.classList.contains('open')) || tecladoAbierto();
    if (aparte === escondido) return;
    escondido = aparte;
    [carril, el, bubble, boxBack, boxFront].forEach(function (n) {
      n.style.visibility = aparte ? 'hidden' : '';
    });
    revisarSueno();
  }

  // Dormido no corre nada: ni animaciones ni temporizadores. Al despertar sigue por donde iba.
  function revisarSueno() {
    var d = escondido || document.hidden;
    if (d === dormido) return;
    if (d) {
      cortarGesto(); // si lo tenías cogido, a la vuelta se suelta solo
      pararRelojes();
      dormido = true;
      detener(1);
      return;
    }
    dormido = false;
    Object.keys(relojes).forEach(armar);
    remedir();
    // Posado en el audio y la página se ha ido a otro sitio mientras tanto: ahí ya no pinta nada
    if (mode === 'perched' && !audioALaVista) { hopOff(); return; }
    colocar();
    if (mode === 'perched') respiracion(14000); // al dormirse se le quitó
  }

  // Otro tamaño de lelo u otra barra (ha girado el móvil): el audio se vigila con otros márgenes
  function remedir() {
    var w0 = W, s0 = suelo;
    medir();
    if (W !== w0 || Math.abs(suelo - s0) >= 2) vigilarAudio();
  }

  if (modal && 'MutationObserver' in window) {
    new MutationObserver(apartar).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }
  document.addEventListener('visibilitychange', revisarSueno);
  document.addEventListener('focusin', apartar);
  document.addEventListener('focusout', function () { setTimeout(apartar, 60); });
  // Al volver con «atrás» la página resucita tal cual estaba: se replantea todo
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    revisarSueno();
    if (!dormido) { remedir(); colocar(); }
  });

  function onResize() {
    apartar();
    if (dormido) return; // al despertar se vuelve a medir
    var w0 = W, h0 = H, p0 = pw, s0 = suelo;
    remedir();
    // La barra del navegador del móvil, en pleno scroll: todo cuelga de abajo y nada cambia
    if (enMovil && W === w0 && pw === p0 && Math.abs(suelo - s0) < 2) return;
    if (W === w0 && H === h0 && Math.abs(suelo - s0) < 2) return;
    colocar();
    poner('giro', function () { // tras girar el móvil, la barra tarda en colocarse
      var s = suelo;
      remedir();
      if (Math.abs(suelo - s) >= 2) colocar();
    }, 400);
  }
  window.addEventListener('resize', onResize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', apartar);

  // En ordenador, al bajar la página los paneles se mueven bajo sus pies: como mucho siete
  // veces por segundo se comprueba si el salto sigue valiendo. En móvil no hay nada que mirar.
  window.addEventListener('scroll', function () {
    if (enMovil || mode !== 'bounce' || !plan || plan.caido || relojes.scroll) return;
    poner('scroll', function mirar() {
      if (mode !== 'bounce' || !plan || plan.caido) return;
      if (enContacto()) { poner('scroll', mirar, 140); return; } // que despegue primero
      leer();
      if (y >= suelo - 2 || plan.colandose) return;
      var paneles = panelesSolidos();
      var nuevo = trayecto(x, y, vx, vy, false, paneles);
      var quedan = plan.Z - clamp((Number(plan.y.currentTime) || 0) + plan.tarde, 0, plan.Z);
      // Cae en el mismo sitio y a la vez: se queda como está
      if (Math.abs(nuevo.fin - quedan) < 24 && Math.abs(nuevo.x - plan.tr.x) < 6 && Math.abs(nuevo.y - plan.tr.y) < 6) return;
      replantear(paneles);
    }, 140);
  }, { passive: true });

  // ---------- EL VIGILANTE ----------
  // Una vez por segundo, y sin medir nada mientras bota: si tendría que estar botando y no se mueve (una
  // animación que el navegador ha tirado, un aviso que no llegó), lo levanta.
  var marca = -1;
  var parado = 0;

  function vigilar() {
    poner('vigilante', vigilar, 1000);
    // Si el cruce del suelo se quedó a medias (la pestaña se escondió), habrá otro
    if (!relojes.tunel && !tunnelArmed && !(plan && plan.colandose)) scheduleTunnel();
    if (drag) return;
    if (mode === 'caught' && !relojes.reanudar) { soltarLuego(2500); return; }
    if (mode === 'perched') { posarse(true); return; } // por si algo de más arriba ha cambiado de alto
    if (mode !== 'bounce' && mode !== 'flyTo') return;
    var t = plan && !plan.caido ? Number(plan.y.currentTime) || 0 : -1;
    parado = t >= 0 && t === marca ? parado + 1 : 0;
    marca = t;
    if (ahora() < previsto + 1200 && parado < 2) return;
    parado = 0;
    detener(1);
    acotar();
    if (mode === 'flyTo' && vuelo) { colocar(); return; }
    mode = 'bounce';
    botar(y < suelo - 2 ? 'aire' : 'reposo');
  }

  // ---------- MODO SIN ANIMACIÓN (prefers-reduced-motion, o navegador sin animaciones) ----------
  function park() {
    cambiar('parked');
    medir();
    colocar();
  }

  // ---------- ARRANQUE ----------
  // Si quedó enfadado en la visita anterior sigue plantado donde lo dejaste:
  // recargar la página no le hace olvidar.
  function arrancarEnfadado() {
    boxShow(true);
    cambiar('sulk');
    colocar();
    // Un respiro antes de soltar la pulla, para que dé tiempo a verlo ahí
    poner('arrebato', function () {
      if (mode !== 'sulk') return;
      showBubble(MSG_VUELVES + '<br /><a class="lelo-cta" href="' + joinHref + '">Va, te lo dejo →</a>', 7000);
    }, 1400);
    scheduleGrumble(true);
    vigilarCaducidad();
  }

  apartar();      // puede que el vídeo ya esté abierto cuando lelo llega
  revisarSueno(); // o que la página se haya abierto en una pestaña de fondo
  if (sigueEnfadado()) arrancarEnfadado();
  else if (sentado) park();
  else colocar();
  if (!sentado) {
    vigilarAudio();
    scheduleTunnel(true);
    scheduleTaunt(true);
    vigilar();
  }
}
})();
