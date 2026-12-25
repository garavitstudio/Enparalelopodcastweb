// ===== FORMULARIOS =====
// Los siete salen por aquí: estos, el de lelo (panda.js) y el del COMHIS (comhis.js).

// Se cumple si ha llegado. Si no, falla con un texto que se le puede enseñar a la persona.
window.epEnviar = function (form) {
  const datos = new FormData(form); // antes de cerrar nada: lo desactivado no viaja

  // Mientras sale no se toca: al llegar se vacía y se perdería lo cambiado entre medias. Las listas
  // y las casillas no tienen "solo lectura": se desactivan
  const campos = Array.from(form.querySelectorAll('input, textarea, select')).filter((c) => !c.disabled);
  const cerrar = (si) => campos.forEach((c) => {
    c[/^(checkbox|radio|select-one)$/.test(c.type) ? 'disabled' : 'readOnly'] = si;
  });
  cerrar(true);

  // Con mala cobertura, que no se quede en «Enviando…». El reloj va aparte porque hay navegadores
  // que no saben cortar una petición
  const corte = typeof AbortController === 'function' ? new AbortController() : null;
  let sinRespuesta = false;
  let reloj = 0;
  const plazo = new Promise((_, mal) => {
    reloj = setTimeout(() => {
      sinRespuesta = true;
      mal(new Error('sin respuesta'));
      if (corte) corte.abort();
    }, 25000);
  });
  return Promise.race([plazo, fetch('https://formspree.io/f/xpqkqnrg', {
    method: 'POST',
    body: datos,
    headers: { 'Accept': 'application/json' },
    signal: corte ? corte.signal : undefined
  })]).then((res) => {
    clearTimeout(reloj);
    cerrar(false);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    document.dispatchEvent(new CustomEvent('ep:enviado', { detail: form.elements.origen ? form.elements.origen.value : '' })); // para medir.js
  }).catch(() => {
    clearTimeout(reloj);
    cerrar(false);
    throw new Error(sinRespuesta
      ? 'La conexión va muy lenta y no sabemos si ha llegado. Lo que has escrito sigue aquí: envíalo otra vez, que si nos llega repetido no pasa nada.'
      : 'No se ha podido enviar. Lo que has escrito sigue aquí: prueba otra vez o escríbenos a enparalelopodcast@gmail.com.');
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
