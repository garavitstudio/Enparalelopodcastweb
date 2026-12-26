// ===== REPRODUCTOR DE LA PÁGINA DE EPISODIO =====
// La miniatura no carga YouTube hasta que se pulsa: así la página pesa lo
// mínimo y no se contacta con Google sin que nadie lo haya pedido.
// Un minuto del índice o de una respuesta lo arranca en ese segundo. Con ?t=87 en la dirección,
// la miniatura se queda preparada para empezar ahí.

(function () {
  var media = document.querySelector('.ep-media');
  if (!media) return;

  var desde = 0;

  // conTeclado: el foco se va al vídeo. Si no, se perdía con la miniatura o se quedaba lejos, en el índice
  function reproducir(segundo, conTeclado) {
    // Siempre un iframe nuevo: cambiarle el src al que hay mete un paso de más en "atrás"
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + media.dataset.yt + '?autoplay=1&rel=0' + (segundo ? '&start=' + segundo : '');
    iframe.title = document.title;
    iframe.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;

    document.dispatchEvent(new CustomEvent('ep:video', { detail: media.dataset.yt })); // para medir.js
    media.textContent = '';
    media.appendChild(iframe);
    media.style.cursor = 'default';
    media.removeAttribute('role');
    media.removeAttribute('tabindex');
    media.removeAttribute('aria-label');
    if (conTeclado) iframe.focus({ preventScroll: true });
  }

  media.addEventListener('click', function (e) {
    if (!media.querySelector('iframe')) reproducir(desde, e.detail === 0);
  });
  media.addEventListener('keydown', function (e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || media.querySelector('iframe')) return;
    e.preventDefault();
    reproducir(desde, true);
  });

  document.addEventListener('click', function (e) {
    var boton = e.target.closest('button[data-t]');
    if (!boton) return;
    var antes = document.querySelector('button[data-t][aria-current]');
    if (antes) antes.removeAttribute('aria-current');
    boton.setAttribute('aria-current', 'true');
    reproducir(Number(boton.dataset.t), e.detail === 0);
    media.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  // Los momentos clave de Google enlazan así. No arranca solo: hasta que alguien lo pide no se
  // habla con YouTube, que es lo que dice la página de cookies
  var t = /[?&]t=(\d{1,5})(?:s|&|$)/.exec(window.location.search);
  if (t && Number(t[1])) {
    desde = Number(t[1]);
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };
    var h = Math.floor(desde / 3600), m = Math.floor(desde / 60) % 60;
    var minuto = (h ? h + ':' + dos(m) : m) + ':' + dos(desde % 60);
    var aviso = document.createElement('span');
    aviso.className = 'ep-desde';
    aviso.setAttribute('aria-hidden', 'true');
    aviso.textContent = 'Desde ' + minuto;
    media.appendChild(aviso);
    media.setAttribute('aria-label', media.getAttribute('aria-label') + ' desde ' + minuto);
  }
})();
