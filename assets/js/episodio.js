// ===== REPRODUCTOR DE LA PÁGINA DE EPISODIO =====
// La miniatura no carga YouTube hasta que se pulsa: así la página pesa lo
// mínimo y no se contacta con Google sin que nadie lo haya pedido.
// El índice (y una dirección con ?t=87) lo arranca en ese segundo.

(function () {
  var media = document.querySelector('.ep-media');
  if (!media) return;

  function reproducir(segundo) {
    // Siempre un iframe nuevo: cambiarle el src al que hay mete un paso de más en "atrás"
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + media.dataset.yt + '?autoplay=1&rel=0' + (segundo ? '&start=' + segundo : '');
    iframe.title = document.title;
    iframe.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;

    media.textContent = '';
    media.appendChild(iframe);
    media.style.cursor = 'default';
    media.removeAttribute('role');
    media.removeAttribute('tabindex');
    media.removeAttribute('aria-label');
  }

  media.addEventListener('click', function () {
    if (!media.querySelector('iframe')) reproducir(0);
  });
  media.addEventListener('keydown', function (e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || media.querySelector('iframe')) return;
    e.preventDefault();
    reproducir(0);
  });

  var indice = document.querySelector('.ep-indice');
  if (indice) {
    indice.addEventListener('click', function (e) {
      var boton = e.target.closest('button[data-t]');
      if (!boton) return;
      var antes = indice.querySelector('[aria-current]');
      if (antes) antes.removeAttribute('aria-current');
      boton.setAttribute('aria-current', 'true');
      reproducir(Number(boton.dataset.t));
      media.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  // Los momentos clave de Google enlazan así
  var t = /[?&]t=(\d{1,5})(?:s|&|$)/.exec(window.location.search);
  if (t) reproducir(Number(t[1]));
})();
