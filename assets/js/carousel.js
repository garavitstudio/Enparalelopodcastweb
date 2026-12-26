// ===== CARRUSEL DE EPISODIOS + REPRODUCTOR =====
// Se desplaza con el scroll del propio navegador (scroll-snap, en index.css): con el dedo
// va pegado a él y no hay JavaScript por medio. Antes solo reaccionaba al soltar, y un
// gesto hacia abajo un poco torcido cambiaba de episodio. Aquí quedan las flechas, los
// puntos, el arrastre con ratón y la ventana del vídeo.

(function () {
  'use strict';

  const seccion = document.getElementById('episodios');
  const vista = seccion && seccion.querySelector('.carousel-viewport');
  const track = vista && vista.querySelector('.carousel-track');
  if (!track) return;

  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const puntos = document.getElementById('carousel-dots');
  const cards = Array.from(track.children);
  const modo = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  let paso = 0;    // ancho de una tarjeta más el hueco
  let paradas = 1; // posiciones alcanzables: con 5 tarjetas y 3 a la vista solo hay 3
  let actual = -1;

  function ir(i) {
    vista.scrollTo({ left: Math.max(0, Math.min(i, paradas - 1)) * paso, behavior: modo });
  }

  function pintarEstado() {
    const i = paso ? Math.max(0, Math.min(paradas - 1, Math.round(vista.scrollLeft / paso))) : 0;
    if (i === actual) return;
    actual = i;
    Array.from(puntos.children).forEach((p, n) => {
      p.classList.toggle('active', n === i);
      if (n === i) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
    prevBtn.setAttribute('aria-disabled', String(i === 0));
    nextBtn.setAttribute('aria-disabled', String(i === paradas - 1));
  }

  function montar() {
    paso = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
    const n = paso ? Math.round((vista.scrollWidth - vista.clientWidth) / paso) + 1 : 1;
    if (n !== paradas || !puntos.children.length) {
      paradas = n;
      puntos.textContent = '';
      for (let i = 0; n > 1 && i < n; i++) {
        const p = document.createElement('button');
        p.type = 'button';
        p.className = 'carousel-dot';
        p.setAttribute('aria-label', `Ir al grupo ${i + 1} de ${n}`);
        p.addEventListener('click', () => ir(i));
        puntos.appendChild(p);
      }
    }
    actual = -1;
    pintarEstado();
  }

  function preparar() {
    montar();
    let ancho = window.innerWidth;
    let espera = null;
    window.addEventListener('resize', () => {
      if (window.innerWidth === ancho) return; // en el móvil salta con la barra del navegador
      ancho = window.innerWidth;
      clearTimeout(espera);
      espera = setTimeout(montar, 120);
    });
  }

  // Medir obliga a calcular la página: se deja para cuando la sección está cerca
  if ('IntersectionObserver' in window) {
    const cerca = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      cerca.disconnect();
      preparar();
    }, { rootMargin: '100% 0px' });
    cerca.observe(seccion);
  } else preparar(); // iPhone con iOS 12.1 o anterior

  vista.addEventListener('scroll', pintarEstado, { passive: true });
  prevBtn.addEventListener('click', () => ir(actual - 1));
  nextBtn.addEventListener('click', () => ir(actual + 1));
  seccion.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    ir(actual + (e.key === 'ArrowLeft' ? -1 : 1));
  });

  // Arrastre con ratón (con el dedo lo hace el navegador)
  let desdeX = null;
  let arrastrado = false;
  vista.addEventListener('dragstart', (e) => e.preventDefault());
  vista.addEventListener('mousedown', (e) => { desdeX = e.button ? null : e.clientX; arrastrado = false; });
  window.addEventListener('mouseup', (e) => {
    if (desdeX === null) return;
    const dx = e.clientX - desdeX;
    desdeX = null;
    arrastrado = Math.abs(dx) > 8; // para que el clic que viene detrás no abra el vídeo
    if (Math.abs(dx) > 50) ir(actual + (dx < 0 ? 1 : -1));
  });

  // ===== VENTANA DEL VÍDEO =====
  const modal = document.getElementById('yt-modal');
  const marco = modal.querySelector('.yt-modal-inner');
  const cerrarBtn = document.getElementById('yt-modal-close');
  let quienAbrio = null;

  const abierta = () => modal.classList.contains('open');

  // Con el vídeo abierto, lo de detrás no se puede tocar ni recorrer con el tabulador
  function fondo(quieto) {
    Array.from(document.body.children).forEach((n) => { if (n !== modal) n.inert = quieto; });
  }

  function abrir(id, titulo, boton) {
    if (abierta()) return;
    quienAbrio = boton;
    document.dispatchEvent(new CustomEvent('ep:video', { detail: id })); // para medir.js y el audio de la portada
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = titulo;
    f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    marco.appendChild(f);
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    fondo(true);
    cerrarBtn.focus();
    // El botón "atrás" del móvil cierra el vídeo en vez de sacar de la web
    history.pushState({ video: id }, '');
  }

  function quitar() {
    // Se quita el iframe entero: vaciarle el src dejaba pasos de más en el historial
    marco.querySelectorAll('iframe').forEach((f) => f.remove());
    modal.classList.remove('open');
    document.body.style.overflow = '';
    fondo(false);
    if (quienAbrio) quienAbrio.focus({ preventScroll: true });
  }

  function cerrar() {
    if (!abierta()) return;
    quitar();
    if (history.state && history.state.video) history.back();
  }

  window.addEventListener('popstate', () => { if (abierta()) quitar(); });
  cerrarBtn.addEventListener('click', cerrar);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

  // Toda la tarjeta abre el vídeo menos el título, que lleva a la ficha del episodio
  track.addEventListener('click', (e) => {
    const card = e.target.closest('.episode-card');
    if (arrastrado) { arrastrado = false; e.preventDefault(); return; }
    if (!card || e.target.closest('a')) return;
    abrir(card.dataset.ytid, card.querySelector('.episode-title').textContent.trim(), card.querySelector('.episode-thumb'));
  });
})();
