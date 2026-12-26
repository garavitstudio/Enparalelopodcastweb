/** La pantalla de las cifras. Va como una función normal y se manda su texto: así la revisa cualquier editor. */

function pantalla() {
	const $ = (etiqueta, clase, texto) => {
		const e = document.createElement(etiqueta);
		if (clase) e.className = clase;
		if (texto != null) e.textContent = texto;
		return e;
	};
	const zona = document.getElementById('cifras'), aviso = document.getElementById('aviso');

	// La clave viene detrás de la almohadilla, y quien se acuerda de ella es el servidor, con una cookie. En el móvil se deja en la
	// dirección, para que el icono de la pantalla de inicio la lleve dentro; en el ordenador se quita, que la barra se ve entera,
	// pero cuando el servidor ya ha contestado: si no, recargar mientras la base se despierta dejaba sin clave a quien la traía.
	const clave = location.hash.slice(1);
	// Pegar el enlace entero en una pestaña que ya está aquí solo cambia la almohadilla, y el navegador no recarga
	addEventListener('hashchange', () => location.reload());

	// Sin lo que todo objeto trae de serie: con ?de=constructor salía una función escrita en la pantalla
	const ORIGENES = {
		__proto__: null, directo: 'No se sabe (directo)', interno: 'Volvieron a una pestaña abierta', google: 'Google, el buscador', 'google-news': 'Google Noticias', 'google-otros': 'Google, otros',
		instagram: 'Instagram', facebook: 'Facebook', meta: 'Facebook o Instagram', whatsapp: 'WhatsApp', telegram: 'Telegram', tiktok: 'TikTok', youtube: 'YouTube', spotify: 'Spotify', twitter: 'X (Twitter)',
		linkedin: 'LinkedIn', threads: 'Threads', correo: 'Un correo', bing: 'Bing', duckduckgo: 'DuckDuckGo', chatgpt: 'ChatGPT', gemini: 'Gemini', perplexity: 'Perplexity', copilot: 'Copilot', claude: 'Claude', otro: 'Otros',
	};
	const DESTINOS = {
		spotify: 'Spotify, a un episodio', 'spotify-programa': 'Spotify, al programa', youtube: 'YouTube, a un episodio', 'youtube-programa': 'YouTube, al canal',
		apple: 'Apple Podcasts, a un episodio', 'apple-programa': 'Apple Podcasts', amazon: 'Amazon Music, a un episodio', 'amazon-programa': 'Amazon Music', instagram: 'Vuestro Instagram',
	};
	const PAGINAS = { '/': 'Portada', '/episodios': 'Todos los episodios', '/nosotros': 'Nosotros', '/comunidad': 'Comunidad', '/invitados': 'Invitados', '/patrocinadores': 'Marcas', '/privacidad': 'Privacidad', '/cookies': 'Cookies', '/aviso-legal': 'Aviso legal', '/404': 'Página que no existe' };
	const SECCIONES = [['hero', 'Lo de arriba'], ['copy-dolor', '«La vida no es corta»'], ['comunidad', 'Comunidad'], ['nosotros-preview', 'Vosotros dos'], ['episodios', 'Los episodios'], ['invitados-preview', 'Sé un invitado'], ['marcas', 'Marcas'], ['waveform-section', 'El audio'], ['join', 'El formulario del final']];

	const n = (x) => Number(x || 0).toLocaleString('es-ES');
	const plural = (x, uno, varios) => `${n(x)} ${x === 1 ? uno : varios}`;
	const tiempo = (s) => (s == null ? '—' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
	const enMadrid = (d) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
	const mas = (dia, cuantos) => { const d = new Date(dia + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + cuantos); return d.toISOString().slice(0, 10); };
	const fecha = (dia, como) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-ES', Object.assign({ day: 'numeric', month: 'long', timeZone: 'UTC' }, como));
	const corto = (dia) => fecha(dia, { month: 'short' }).replace('.', '');

	// Los títulos se leen de la propia web: así nunca se quedan viejos
	const leer = (ruta) => fetch(ruta).then((r) => r.text()).catch(() => '').then((t) => new DOMParser().parseFromString(t, 'text/html'));
	const pedirTitulos = () => Promise.all([leer('/'), leer('/episodios')]).then(([portada, todos]) => {
		const porFicha = {}, porVideo = { __proto__: null };
		// En el carrusel de la portada puede haber un vídeo que no tenga ficha
		portada.querySelectorAll('.episode-card[data-ytid]').forEach((c) => {
			const titulo = c.querySelector('.episode-title');
			if (titulo) porVideo[c.getAttribute('data-ytid')] = titulo.textContent.trim();
		});
		todos.querySelectorAll('.ep-card').forEach((c) => {
			const ficha = c.querySelector('a[href^="/episodios/"]'), titulo = c.querySelector('.ep-card-title'), foto = /images\/episodios\/([\w-]{11})-\d/.exec(c.innerHTML);
			if (!ficha || !titulo) return;
			porFicha[ficha.getAttribute('href')] = titulo.textContent.trim();
			if (foto) porVideo[foto[1]] = titulo.textContent.trim();
		});
		return { porFicha, porVideo };
	});
	let titulos = pedirTitulos();

	function bloque(titulo, nota) {
		const s = $('section', 'bloque');
		s.append($('h2', '', titulo));
		if (nota) s.append($('p', 'nota', nota));
		zona.append(s);
		return s;
	}

	const abiertas = new Set(); // las que se han desplegado siguen así cuando la pantalla se pone al día sola
	/** Una lista con su barra. Cada fila: [nombre, número, lo que se lee, detalle]. La barra más larga es la mayor, o «tope» si se da. */
	function lista(titulo, filas, nota, tope) {
		const s = bloque(titulo, nota);
		if (!filas.length) { s.append($('p', 'vacio', 'Todavía nada en estos días.')); return; }
		const mayor = tope || Math.max(...filas.map((f) => f[1])), ol = $('ol'), corta = filas.length > 8 && !abiertas.has(titulo);
		filas.forEach(([nombre, valor, lee, detalle], i) => {
			const li = $('li'), linea = $('div', 'linea'), barra = $('i');
			linea.append($('span', '', nombre), $('b', '', lee || n(valor)));
			barra.style.width = `${Math.max(valor / mayor * 100, valor ? 1 : 0)}%`;
			li.append(linea, barra);
			if (detalle) li.append($('small', '', detalle));
			if (i > 7 && corta) li.hidden = true;
			ol.append(li);
		});
		s.append(ol);
		if (corta) {
			const b = $('button', 'mas', `Ver las ${filas.length}`);
			b.onclick = () => { abiertas.add(titulo); ol.querySelectorAll('[hidden]').forEach((x) => { x.hidden = false; }); b.remove(); };
			s.append(b);
		}
	}

	function grafica(d) {
		const por = {}, dias = []; d.dias.forEach((x) => { por[x.dia] = x; });
		for (let x = d.desde < d.estreno ? d.estreno : d.desde; x <= d.hasta; x = mas(x, 1)) dias.push(por[x] || { dia: x, visitas: 0, personas: 0 });
		const paso = dias.length > 371 ? 28 : dias.length > 35 ? 7 : 1, tramos = [];
		// De hoy hacia atrás, para que la última barra esté entera. La que se queda a medias es la primera, y se dice
		for (let i = dias.length; i > 0; i -= paso) { const t = dias.slice(Math.max(0, i - paso), i); tramos.unshift({ de: t[0].dia, a: t[t.length - 1].dia, visitas: t.reduce((s, x) => s + x.visitas, 0), personas: t.reduce((s, x) => s + x.personas, 0) }); }
		if (tramos.length < 2) return;
		const s = bloque(`Visitas, ${paso > 7 ? 'cada cuatro semanas' : paso > 1 ? 'semana a semana' : 'día a día'}`, dias.length % paso ? `La primera barra no llega a ${paso > 7 ? 'cuatro semanas' : 'una semana'}: son los primeros días.` : ''); s.classList.add('todo');
		const dice = $('p', 'dice'), caja = $('div', 'columnas'), mayor = Math.max(1, ...tramos.map((t) => t.visitas));
		const cuales = (t) => (t.de === t.a ? corto(t.a) : `del ${corto(t.de)} al ${corto(t.a)}`);
		const marcar = (t, c) => {
			caja.querySelectorAll('.es').forEach((x) => x.classList.remove('es')); c.classList.add('es');
			dice.textContent = '';
			dice.append($('b', '', plural(t.visitas, 'visita', 'visitas')), ` · ${plural(t.personas, 'persona', 'personas')} · ${cuales(t)}`);
		};
		tramos.forEach((t) => {
			const c = $('button', 'columna'), barra = $('i');
			c.setAttribute('aria-label', `${cuales(t)}: ${plural(t.visitas, 'visita', 'visitas')}`);
			barra.style.height = `${t.visitas / mayor * 100}%`; c.append(barra);
			['pointerenter', 'focus', 'click'].forEach((e) => c.addEventListener(e, () => marcar(t, c)));
			caja.append(c);
		});
		// En «28 días» una barra es más fina que el dedo: arrastrándolo se pasa de una a otra
		caja.addEventListener('pointermove', (e) => { const c = document.elementFromPoint(e.clientX, e.clientY), i = c ? [...caja.children].indexOf(c.closest('.columna')) : -1; if (i >= 0) marcar(tramos[i], caja.children[i]); });
		const pie = $('div', 'pie'); pie.append($('span', '', corto(tramos[0].de)), $('span', '', d.hasta === enMadrid(new Date()) ? 'hoy' : corto(d.hasta)));
		s.append(dice, caja, pie); marcar(tramos[tramos.length - 1], caja.lastChild);
	}

	function pintar(d, t) {
		zona.textContent = '';
		const r = d.resumen[0], visitas = r.visitas, personas = d.dias.reduce((s, x) => s + x.personas, 0);
		// Solo el día: con la hora se podría saber qué visita es de quién mandó un formulario
		const ultima = d.salud[0].ultima, desdeCuando = ultima || d.estreno, hace = Math.round((Date.parse(enMadrid(new Date())) - Date.parse(desdeCuando)) / 864e5);
		// Lo de ahora: los últimos siete días, se mire lo que se mire
		const alDia = d.dias.filter((x) => x.dia > mas(d.hasta, -7)).reduce((s, x) => s + x.visitas, 0) / 7, sobra = d.hasta >= mas(d.estreno, 6) && alDia > 100;
		aviso.className = hace > 2 || sobra ? 'mal' : ''; aviso.textContent = hace > 2 ? `Ojo: puede estar parado. ${ultima ? 'La última visita es del' : 'No llega ninguna visita desde el'} ${fecha(desdeCuando)}.` : !ultima ? 'Todavía no ha entrado nadie.' : `Contando. Última visita: ${['hoy', 'ayer', 'anteayer'][Math.max(hace, 0)]}.`;
		if (visitas && d.desde === d.estreno) aviso.textContent += ` Se cuenta desde el ${fecha(d.estreno)}.`;
		if (sobra) aviso.textContent += ` Vais por ${n(Math.round(alDia))} visitas al día: toca pasar el contador a su propia base de datos. Díselo a Claude.`;

		if (!visitas) { bloque('Ninguna visita en estos días', `Se cuentan desde el ${fecha(d.estreno, { year: 'numeric' })}. En cuanto entre alguien, aquí verás qué mira, de dónde viene y hasta dónde baja.`).classList.add('todo'); return; }

		// Al cerrar una pestaña el iPhone no avisa, y de quien se va antes de diez segundos no se sabe nada. Y con dos datos, uno raro manda
		const cabeza = $('section', 'todo'), grande = $('div', 'grande'), otras = $('dl'), pocas = r.se_sabe < 5;
		grande.append($('b', '', n(visitas)), $('span', '', visitas === 1 ? 'visita' : 'visitas'));
		[['Personas', n(personas), 'Sumando las de cada día'], ['Se quedan', pocas ? '—' : tiempo(r.segundos), pocas ? 'Aún son pocas visitas para saberlo' : r.se_sabe < visitas ? `La mitad más y la mitad menos, en las ${n(r.se_sabe)} visitas en que se sabe` : 'La mitad está más, la otra mitad menos'], ['Desde el móvil', `${Math.round(r.movil / visitas * 100)} %`, `${n(r.ordenador)} con ordenador${r.tableta ? ` y ${n(r.tableta)} con tableta` : ''}`], ['Páginas por visita', n(r.paginas_por_visita), '']].forEach(([que, cuanto, nota]) => {
			const c = $('div'); c.append($('dt', '', que), $('dd', '', cuanto)); if (nota) c.append($('small', '', nota)); otras.append(c);
		});
		cabeza.append(grande, otras); zona.append(cabeza);

		grafica(d);
		const nombre = (p) => t.porFicha[p] || PAGINAS[p] || p;
		lista('Las fichas de episodio más vistas', d.episodios.map((x) => [nombre(x.pagina), x.personas, '', `${plural(x.lo_ponen, 'lo pone', 'lo ponen')} aquí · ${plural(x.se_van_a_oirlo, 'se va', 'se van')} a oírlo fuera · se quedan ${tiempo(x.segundos)}`]), 'Personas que abren la página de ese episodio.');
		lista('Los episodios que más se ponen', d.videos.map((x) => [t.porVideo[x.video] || `Vídeo ${x.video}`, x.personas]), 'Personas que le dan a reproducir en cualquier sitio de la web.');
		lista('De dónde vienen', d.origenes.map((x) => [ORIGENES[x.origen] || x.origen, x.visitas, `${Math.round(x.visitas / visitas * 100)} %`, plural(x.visitas, 'visita', 'visitas')]), 'WhatsApp, Spotify y YouTube no lo dicen casi nunca, y caen en «No se sabe».', visitas || 1);
		lista('A dónde se van', d.salidas.map((x) => [DESTINOS[x.adonde] || x.adonde, x.personas]), 'Personas que pulsan un enlace a otra plataforma.');
		const total = d.secciones.reduce((s, x) => s + x.aqui, 0), en = {}; d.secciones.forEach((x) => { en[x.seccion] = x.aqui; });
		lista('Hasta dónde bajan en la portada', total ? SECCIONES.map(([id, que], i) => { const llegan = SECCIONES.slice(i).reduce((s, [x]) => s + (en[x] || 0), 0); return [que, llegan, `${Math.round(llegan / total * 100)} %`]; }).slice(1) : [], total ? `Se sabe hasta dónde bajaron en ${plural(total, 'apertura', 'aperturas')} de la portada: cuántas llegan a cada parte.` : '', total || 1);
		lista('Las demás páginas', d.paginas.filter((x) => !/^\/episodios\//.test(x.pagina)).map((x) => [nombre(x.pagina), x.personas, '', `Se quedan ${tiempo(x.segundos)}`]), 'Personas que las abren.');
		lista('Lo que más pulsan', d.pulsan.map((x) => [x.que, x.personas, '', `En ${nombre(x.pagina)}`]), 'Personas, no clics.');
		lista('Formularios enviados', d.formularios.map((x) => [x.formulario, x.enviados]));
		const a = d.audio[0]; if (a.les_suena) { const s = bloque('El audio de la portada'); s.append($('p', '', `Le ha sonado a ${plural(a.les_suena, 'visita', 'visitas')}; ${plural(a.le_dan, 'le dio', 'le dieron')} al play. Lo normal es oír el ${a.oyen} %.`)); }
	}

	const DIAS = [['7 días', 6], ['28 días', 27], ['Todo', 0]], filtro = document.getElementById('dias');
	let turno = 0, elegido = 0, pedido = 0;
	async function pedir(cual) {
		elegido = cual; pedido = Date.now();
		const este = ++turno, hasta = enMadrid(new Date());
		filtro.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === cual)));
		zona.classList.add('esperando');
		const preguntar = () => fetch('/cifras', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'x-clave': clave }, body: JSON.stringify({ desde: DIAS[cual][1] ? mas(hasta, -DIAS[cual][1]) : '2026-12-26', hasta }) });
		try {
			// Al volver a la pantalla, el móvil puede tardar un momento en tener red
			const r = await preguntar().catch(() => new Promise((ya) => setTimeout(ya, 2000)).then(preguntar));
			if (este !== turno) return;
			if (r.status === 403) { aviso.className = 'mal'; aviso.textContent = 'Falta la clave o ya no vale. Escanea otra vez el código o abre el enlace entero.'; zona.textContent = ''; return; }
			if (!r.ok) throw r;
			if (clave && !matchMedia('(pointer: coarse)').matches) history.replaceState(null, '', location.pathname);
			const d = await r.json(); let t = await titulos;
			if (!Object.keys(t.porFicha).length) t = await (titulos = pedirTitulos()); // al abrir no llegaron
			if (este === turno) pintar(d, t);
		} catch (error) { if (este === turno) { pedido = 0; aviso.className = 'mal'; aviso.textContent = 'No se han podido leer las cifras. Prueba otra vez en un minuto.'; zona.textContent = ''; } } finally { if (este === turno) zona.classList.remove('esperando'); }
	}
	DIAS.forEach(([que], i) => { const b = $('button', '', que); b.type = 'button'; b.onclick = () => pedir(i); filtro.append(b); });
	pedir(0);
	// Una pestaña que lleva abierta un rato no debe seguir enseñando lo de antes como si fuera de ahora
	document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - pedido > 3e5) pedir(elegido); });
	addEventListener('online', () => { if (!pedido) pedir(elegido); }); // la última vez falló
}

export const JS = `(${pantalla.toString()})();`;

export const HTML = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#080808"><meta name="color-scheme" content="dark"><title>Cifras · En Paralelo</title>
<link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml"><link rel="icon" href="/assets/images/favicon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/assets/images/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="Cifras"><script src="/cifras?js" defer></script>
<style>
@font-face{font-family:Outfit;font-weight:300 900;font-display:swap;src:url(/assets/fonts/outfit.woff2) format("woff2")}
@font-face{font-family:Inter;font-weight:300 600;font-display:swap;src:url(/assets/fonts/inter.woff2) format("woff2")}
*{box-sizing:border-box;margin:0}
body{background:#080808;color:#f4f4f4;font:400 16px/1.5 Inter,system-ui,sans-serif;padding:28px 16px 64px}
main{max-width:1080px;margin:auto}
h1,h2{font-family:Outfit,system-ui,sans-serif;font-weight:700;line-height:1.15;text-wrap:balance}
h1{font-size:clamp(28px,7vw,40px)} h2{font-size:19px}
#aviso{color:#b8b8b8;margin-top:8px;min-height:24px;font-size:15px} #aviso.mal{color:#ffb4a8}
#dias{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0} #dias+.nota{margin:-8px 0 18px}
button{font:inherit;color:inherit;cursor:pointer}
#dias button,.mas{background:none;border:1px solid #3a3a3a;border-radius:99px;padding:9px 16px;font-size:15px;min-height:44px}
#dias button[aria-pressed=true]{background:#ffed4a;border-color:#ffed4a;color:#111;font-weight:600}
button:focus-visible{outline:2px solid #ffed4a;outline-offset:2px}
#cifras{transition:opacity .2s} #cifras.esperando{opacity:.45}
section{background:#121212;border:1px solid #232323;border-radius:16px;padding:18px;margin-bottom:14px;break-inside:avoid}
.grande{display:flex;flex-wrap:wrap;align-items:baseline} .grande b{font:700 60px/1 Outfit,system-ui,sans-serif;margin-right:10px} .grande span{color:#b8b8b8;font-size:18px}
dl{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px} dt{color:#b8b8b8;font-size:14px} dd{font:600 24px/1.25 Outfit,system-ui,sans-serif}
small,.nota,.vacio{overflow-wrap:anywhere;word-break:break-word;color:#a6a6a6;font-size:14px;line-height:1.4;display:block} .nota{margin-top:4px} .vacio{margin-top:14px}
ol{list-style:none;padding:0;margin-top:16px;display:grid;gap:14px} ol [hidden]{display:none}
.linea{display:flex;justify-content:space-between;gap:16px;align-items:baseline} .linea span{overflow-wrap:anywhere;font-size:15px;line-height:1.4} .linea b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
li{overflow:hidden} li i{display:block;height:6px;border-radius:0 4px 4px 0;background:#ffed4a;margin:6px 0 4px}
.mas{margin-top:16px}
.dice{margin-top:10px;color:#b8b8b8;font-size:15px} .dice b{color:#f4f4f4;font-weight:600}
.columnas{touch-action:pan-y pinch-zoom;display:flex;align-items:flex-end;gap:2px;height:140px;margin-top:14px;border-bottom:1px solid #333}
.columna{flex:1 1 0;min-width:0;height:100%;background:none;border:0;padding:0;display:flex;align-items:flex-end;justify-content:center}
.columna i{display:block;width:100%;max-width:24px;background:#8d8433;border-radius:4px 4px 0 0} .columna.es i{background:#ffed4a}
.pie{display:flex;justify-content:space-between;color:#a6a6a6;font-size:13px;margin-top:6px}
section>p:not([class]){margin-top:10px}
@media(min-width:760px){body{padding:48px 32px 80px} #cifras{columns:2;column-gap:14px} .todo{column-span:all} dl{grid-template-columns:repeat(4,1fr)}}
@media(prefers-reduced-motion:reduce){#cifras{transition:none}}
</style></head>
<body><main><h1>Lo que mira la gente</h1><p id="aviso" role="status">Leyendo las cifras…</p><div id="dias" role="group" aria-label="Qué días"></div><p class="nota">Quien vuelve otro día cuenta otra vez como persona, y dos iPhone (o dos Android) en la misma wifi pueden contar como una.</p><div id="cifras"></div>
<noscript><p>Para ver las cifras hace falta JavaScript.</p></noscript></main></body></html>`;
