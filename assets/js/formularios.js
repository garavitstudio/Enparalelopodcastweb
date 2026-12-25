// ===== FORMULARIOS =====
// Los siete salen por aquí: estos, el de lelo (panda.js) y el del COMHIS (comhis.js).

// Se cumple si ha llegado. Si no, falla con un texto que se le puede enseñar a la persona.
window.epEnviar = function (form) {
  const corte = typeof AbortController === 'function' ? new AbortController() : null;
  const reloj = setTimeout(() => corte && corte.abort(), 25000); // con mala cobertura, que no se quede en «Enviando…»
  return fetch('https://formspree.io/f/xpqkqnrg', {
    method: 'POST',
    body: new FormData(form),
    headers: { 'Accept': 'application/json' },
    signal: corte ? corte.signal : undefined
  }).then((res) => {
    clearTimeout(reloj);
    if (!res.ok) throw new Error('HTTP ' + res.status);
  }).catch(() => {
    clearTimeout(reloj);
    throw new Error('No se ha podido enviar. Lo que has escrito sigue aquí: prueba otra vez o escríbenos a enparalelopodcast@gmail.com.');
  });
};

// El recado de cada formulario, debajo de su botón. Los lectores de pantalla lo leen al cambiar
window.epAviso = function (form, texto, mal) {
  let p = form.querySelector('.form-aviso');
  if (!p) {
    if (!texto) return;
    p = document.createElement('p');
    p.className = 'form-aviso';
    p.setAttribute('role', 'status');
    form.querySelector('[type="submit"]').insertAdjacentElement('afterend', p);
  }
  p.classList.toggle('form-aviso--mal', !!mal);
  p.textContent = texto;
};

(function () {
  document.querySelectorAll('.contact-form').forEach(form => {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const btn = form.querySelector('[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Enviando…';
      btn.disabled = true;
      window.epAviso(form, '');

      window.epEnviar(form).then(() => {
        btn.textContent = '✓ ¡Listo!';
        btn.style.borderColor = 'rgba(255,237,74,0.5)';
        btn.style.color = '#ffed4a';
        window.epAviso(form, 'Recibido. Te escribimos pronto.');
        form.reset();

        // Ya nos has dejado el correo: a lelo se le pasa el enfado
        if (typeof window.leloPerdona === 'function') window.leloPerdona();
        else try { // aún no ha salido: que lo sepa cuando salga
          localStorage.setItem('lelo:correo', '1');
          localStorage.removeItem('lelo:enfadado');
        } catch (err) { /* sin almacenamiento */ }
        return 4000;
      }, (err) => {
        window.epAviso(form, err.message, true);
        return 0; // que lo pueda reintentar ya
      }).then((espera) => setTimeout(() => {
        btn.textContent = originalText;
        btn.style.borderColor = '';
        btn.style.color = '';
        btn.disabled = false;
      }, espera));
    });
  });
})();
