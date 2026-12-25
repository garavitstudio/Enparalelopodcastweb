// ===== EN CALMA =====
// enCalma(fn): lo que pesa y no corre prisa (montar a lelo, encender el fondo y sus vídeos) espera
// a que la página lleve un cuarto de segundo quieta. Quien entra y baja deprisa no se lleva el
// tirón de cada cosa que se enciende. A los 5 segundos entra de todas formas.

(function () {
  let ultimo = -1e4;
  window.addEventListener('scroll', () => { ultimo = performance.now(); }, { passive: true });
  window.enCalma = (fn) => {
    const tope = performance.now() + 5000;
    (function mira() {
      const t = performance.now();
      if (t - ultimo > 250 || t > tope) fn();
      else setTimeout(mira, 120);
    })();
  };
})();


// ===== TICKER BANNER =====

(function () {
  const SPEED = 55; // píxeles por segundo (misma velocidad en toda pantalla)
  const tracks = document.querySelectorAll('.ticker-track');
  if (!tracks.length) return;

  function build(track, original) {
    // 1. Medir cuánto ocupa una copia del contenido
    const probe = document.createElement('div');
    probe.className = 'ticker-group';
    probe.style.cssText = 'position:absolute;visibility:hidden;top:0;left:0;';
    probe.innerHTML = original;
    track.appendChild(probe);
    const unitWidth = probe.getBoundingClientRect().width;
    track.removeChild(probe);
    if (!unitWidth) return;

    // 2. Repetirla hasta cubrir la pantalla: si el grupo fuese más estrecho
    //    que el viewport se vería un hueco al final de cada vuelta.
    const repeats = Math.max(1, Math.ceil(window.innerWidth / unitWidth));
    const groupHTML = original.repeat(repeats);

    // 3. Dos grupos idénticos; el CSS desplaza justo el 50% (= un grupo).
    track.innerHTML =
      '<div class="ticker-group">' + groupHTML + '</div>' +
      '<div class="ticker-group" aria-hidden="true">' + groupHTML + '</div>';

    // 4. Duración proporcional al recorrido: la velocidad no depende de
    //    cuántas repeticiones hayan hecho falta.
    const groupWidth = track.firstElementChild.getBoundingClientRect().width;
    if (groupWidth) {
      track.style.animationDuration = (groupWidth / SPEED).toFixed(2) + 's';
    }

    // El banner es decorativo (aria-hidden) y su contenido está repetido:
    // sus enlaces no deben recibir el foco del teclado (están en el pie).
    track.querySelectorAll('a').forEach(a => a.setAttribute('tabindex', '-1'));
    track.classList.add('lista');
  }

  tracks.forEach(track => {
    const original = track.innerHTML;

    // Después del primer pintado y ya con sus letras; hasta entonces se ve quieta. Midiéndola al
    // arrancar, el navegador maquetaba la portada entera antes de enseñar nada (0,7 s en un móvil
    // flojo) y otra vez al llegar las fuentes. Preguntar por innerWidth obliga a lo mismo.
    requestAnimationFrame(() => setTimeout(() => {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => build(track, original));
      else build(track, original);
      anchoVisto = window.innerWidth;
    }, 0));

    // Al girar el móvil o redimensionar puede hacer falta otra repetición. Solo si
    // cambia el ancho: en el móvil también salta "resize" cada vez que se esconde o
    // aparece la barra del navegador, y rehacer la cinta en pleno scroll daba un tirón.
    let t = null;
    let anchoVisto = 0;
    window.addEventListener('resize', () => {
      if (!anchoVisto || window.innerWidth === anchoVisto) return;
      anchoVisto = window.innerWidth;
      clearTimeout(t);
      t = setTimeout(() => build(track, original), 200);
    });
  });
})();


// ===== SCROLL REVEAL =====

(function () {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length || !('IntersectionObserver' in window)) return; // se queda todo a la vista

  // A cuánto se está bajando, en píxeles por milisegundo, medido en tramos de 60 ms o más.
  // Leer va por debajo de 0,8; con prisa (rueda seguida, dedo lanzado) se pasa de 1,2.
  let velocidad = 0, yAntes = window.scrollY, tAntes = 0;
  const conPrisa = () => velocidad > 1.2 && performance.now() - tAntes < 400;

  // De golpe, sin animar. "ya" se quita después: solo está para que no se cuele la transición
  // que las tarjetas tienen para el ratón.
  const apareciendo = new Set(); // los que están a medio aparecer
  const cerca = new Set(); // los que están a menos de una pantalla
  const ensenar = (el) => {
    apareciendo.delete(el);
    el.classList.add('ya');
    el.classList.remove('espera', 'visible');
    setTimeout(() => el.classList.remove('ya'), 100);
  };

  window.addEventListener('scroll', () => {
    const t = performance.now(), pasado = t - tAntes;
    if (pasado < 60) return;
    velocidad = pasado < 400 ? Math.abs(window.scrollY - yAntes) / pasado : 0;
    yAntes = window.scrollY;
    tAntes = t;
    if (!conPrisa()) return;
    apareciendo.forEach(ensenar); // el primero siempre empieza antes de saberse que hay prisa
    cerca.forEach((el) => { if (el.classList.contains('espera')) ensenar(el); });
  }, { passive: true });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      if (entry.isIntersecting) {
        observer.unobserve(el);
        if (!el.classList.contains('espera')) return; // ya se veía al llegar
        // Lo que ya ha pasado, y lo que llega bajando deprisa, sin animación: apareciendo poco a
        // poco se cruzaban varias pantallas medio vacías, y con todas las tarjetas a la vez la
        // gráfica no daba abasto.
        if (entry.boundingClientRect.bottom < 0 || conPrisa()) { ensenar(el); return; }
        const retraso = parseInt(el.dataset.delay || 0, 10);
        setTimeout(() => {
          if (!el.classList.contains('espera')) return; // se ha enseñado mientras tanto
          el.classList.add('visible');
          el.classList.remove('espera');
          apareciendo.add(el);
          setTimeout(() => { apareciendo.delete(el); el.classList.remove('visible'); }, 800); // y vuelve su transición de siempre
        }, retraso);
      } else if (entry.boundingClientRect.top > window.innerHeight) {
        el.classList.add('espera'); // aún no ha salido en pantalla: nadie lo ve esconderse
      }
    });
  }, {
    // En cuanto asoma: esperando a que entrara un 12 %, los bloques altos dejaban media pantalla
    // del móvil vacía. Y el margen de arriba cuenta como visto todo lo que ya ha pasado: bajando
    // deprisa se saltaban bloques enteros y al volver a subir seguían escondidos.
    threshold: 0,
    rootMargin: '100000px 0px -40px 0px'
  });

  // Con prisa, además, se enseñan una pantalla antes de llegar
  const antes = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      cerca[entry.isIntersecting ? 'add' : 'delete'](el);
      if (entry.isIntersecting && conPrisa() && el.classList.contains('espera')) ensenar(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px 100% 0px' });

  elements.forEach(el => { observer.observe(el); antes.observe(el); });
})();


// ===== FOTOS POR ADELANTADO =====
// El navegador pide las fotos "lazy" cuando les faltan unos 1.250 px: bajando deprisa se llega
// antes que ellas. Se piden con más ventaja, con poca prioridad y solo si la conexión no es mala
// (las de la portada, todas juntas, no llegan a 200 kB). Con la página ya cargada: antes le
// quitarían sitio a las letras y a la primera pantalla, y aún no se sabe qué tal va la red.

(function () {
  if (!('IntersectionObserver' in window)) return;
  const empezar = () => {
    if (window.epRedLenta && window.epRedLenta()) return; // está en background.js
    const grupos = new Map(); // las de una cinta van juntas: las de los lados no "asoman" nunca
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      const quien = img.closest('.carousel-wrapper') || img;
      if (!grupos.has(quien)) grupos.set(quien, []);
      grupos.get(quien).push(img);
    });
    const ojo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || (window.epRedLenta && window.epRedLenta())) return; // puede empeorar por el camino
        ojo.unobserve(entry.target);
        grupos.get(entry.target).forEach((img) => { img.fetchPriority = 'low'; img.loading = 'eager'; });
      });
    }, { rootMargin: '4000px 0px' });
    grupos.forEach((_, quien) => ojo.observe(quien));
  };
  if (document.readyState === 'complete') empezar();
  else window.addEventListener('load', () => setTimeout(empezar, 0), { once: true });
})();


// ===== HEADER SCROLL EFFECT =====

(function () {
  const header = document.getElementById('site-header');
  if (!header) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });
})();
