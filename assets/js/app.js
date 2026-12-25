// ===== BADGE "EN VIVO" + NAVEGACIÓN ADELANTADA =====
// El badge y la barra de pestañas vienen en el HTML (ver piezas.cjs).

(function () {
  'use strict';

  // ---------- BADGE ----------
  // Cada cierto tiempo aleatorio sufre un cortocircuito (glitch) y pasa a decir
  // "ESTÁS VIVO" un rato, con el LED en amarillo neón, antes de volver a la normalidad.
  const header = document.getElementById('site-header');
  const badge = header && header.querySelector('.live-badge');
  if (badge) {
    // En el móvil viaja dentro de la píldora de la cabecera; en PC vive suelto a la
    // izquierda. Tiene que salir de la cabecera porque su backdrop-filter haría de marco
    // de referencia para un position:fixed.
    const wideMq = window.matchMedia('(min-width: 769px)');
    const sitio = badge.nextElementSibling;
    const placeBadge = () => {
      if (!wideMq.matches) header.insertBefore(badge, sitio);
      else if (badge.parentNode !== document.body) document.body.appendChild(badge);
    };
    placeBadge();
    if (wideMq.addEventListener) wideMq.addEventListener('change', placeBadge);
    else wideMq.addListener(placeBadge); // Safari antiguo

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const textEl = badge.querySelector('.live-text');
      const GLITCH_MS = 650;

      // Un chispazo, y a mitad cambia el texto
      const chispazo = (texto, vivo, despues) => {
        badge.classList.add('glitching');
        setTimeout(() => {
          textEl.textContent = texto;
          badge.classList.toggle('alive', vivo);
          setTimeout(() => badge.classList.remove('glitching'), 280);
          despues();
        }, GLITCH_MS);
      };

      const programar = (espera) => setTimeout(() => {
        if (document.hidden) { programar(3000); return; }
        chispazo('ESTÁS VIVO', true, () => {
          // Se queda 3,5–6 s y vuelve con otro chispazo
          setTimeout(() => chispazo('EN VIVO', false, () => programar(6000 + Math.random() * 7000)),
            3500 + Math.random() * 2500);
        });
      }, espera);

      // El primero llega pronto (2,5–5 s) para que lo vea cualquiera que entre de paso;
      // luego, cada 6–13 s.
      programar(2500 + Math.random() * 2500);
    }
  }

  // ---------- NAVEGACIÓN ADELANTADA ----------
  // En Chrome y compañía lo hacen las speculation rules del <head>. En Safari y Firefox,
  // esto: en cuanto el dedo o el ratón tocan un enlace interno se va pidiendo la página,
  // que queda en la caché (vercel.json la deja cinco minutos) para cuando llega el clic.
  // El motor de Safari de finales de 2026 dice que sí, pero no conoce 'inline-speculation-rules' de la
  // CSP y las rechaza: se quedaba sin las dos cosas.
  const yaLoHaceElNavegador = window.HTMLScriptElement && HTMLScriptElement.supports &&
    HTMLScriptElement.supports('speculationrules') && !/^Apple/.test(navigator.vendor);
  const conn = navigator.connection || {};
  if (!yaLoHaceElNavegador && !conn.saveData && !/2g|3g/.test(conn.effectiveType || '')) {
    const pedidas = new Set([location.pathname]);
    const adelantar = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="/"]');
      if (!a || a.target || pedidas.has(a.pathname) || /^\/(api|assets)\//.test(a.pathname)) return;
      pedidas.add(a.pathname);
      fetch(a.pathname, { credentials: 'same-origin' }).catch(() => pedidas.delete(a.pathname));
    };
    // Con el dedo, solo si se queda quieto: si se mueve, es que está bajando por la página
    let espera = 0;
    document.addEventListener('touchstart', (e) => { espera = setTimeout(() => adelantar(e), 70); }, { passive: true });
    document.addEventListener('touchmove', () => clearTimeout(espera), { passive: true });
    document.addEventListener('mouseover', adelantar, { passive: true });
  }
})();
