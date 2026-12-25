/**
 * Recolector de métricas de enparalelopodcast.com
 *
 * Recoge lo que manda /assets/js/medir.js y lo guarda. Cuatro cosas básicas
 * —vista, scroll, clic, salida— más las propias del podcast: clic a
 * plataforma, escucha del clip de audio y conversiones.
 *
 *
 * VELOCIDAD: se contesta ANTES de tocar la base
 *
 * Esta petición sale de un móvil que está cargando la web. En Divéniz, la
 * versión que escribía antes de responder la medía Google en 2,4 s dentro de
 * la cadena crítica de pintado. Allí se arregló con fastcgi_finish_request:
 * contestar 204 y seguir trabajando con el navegador ya libre.
 *
 * Aquí el equivalente es waitUntil() de @vercel/functions. Sin él solo hay dos
 * salidas y las dos son malas: o el navegador espera a que escribamos, o la
 * función termina antes de la escritura y el evento se pierde en silencio.
 *
 *
 * LA COOKIE LA PONE EL SERVIDOR, NO EL NAVEGADOR
 *
 * Safari e iOS recortan a 7 días cualquier cookie escrita desde JavaScript con
 * document.cookie. Divéniz la escribe así, o sea que en iPhone su sección de
 * "quién vuelve" se reinicia cada semana sin que nada avise. En un podcast,
 * donde el tráfico de iOS es enorme, eso dejaría la mejor parte del panel
 * siendo mentira.
 *
 * Por eso la cookie del visitante viaja en la respuesta, con HttpOnly: las
 * cookies de servidor no sufren ese recorte, y de paso el identificador deja
 * de poder manipularse desde el navegador. Va firmada con HMAC, así que
 * tampoco se puede fabricar una a mano para envenenar los datos.
 *
 * La cookie de DECISIÓN sí la escribe el navegador: el banner tiene que poder
 * leerla antes de pintarse.
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { sql } from './_db.mjs';

/**
 * Quién vuelve: fase 3 del plan, con su aviso de cookies. Hasta entonces nadie ha podido aceptar nada,
 * así que no se lee ni se pone ninguna cookie, aunque llegue una con pinta de permiso.
 */
const RECURRENTES = false;

/** Lo que aceptamos. Cualquier otra cosa se descarta sin más. */
const TIPOS = new Set([
	'vista',
	'scroll',
	'clic',
	'salida',
	'plataforma', // clic a Spotify / YouTube / Apple
	'audio', // el clip de la portada
]);
const PLATAFORMAS = new Set(['youtube', 'spotify', 'apple', 'amazon', 'video']);

/** Los formularios, por el campo «origen» que llevan dentro. Uno que no esté aquí no se cuenta. */
const FORMULARIOS = new Set([
	'Comunidad (portada)',
	'Comunidad (página)',
	'Únete (portada)',
	'Solicitud de invitado',
	'Propuesta de patrocinio',
	'lelo',
]);

const COOKIE_DECISION = 'ep_c';
const COOKIE_VISITANTE = 'ep_v';

/** Media hora sin actividad y la siguiente página cuenta como otra visita. */
const MINUTOS_DE_VISITA = 30;
/** Un año, que es el máximo razonable que marca la AEPD. */
const DIAS_COOKIE = 365;

const MAX_EVENTOS = 20;
const MAX_CUERPO = 8192;

/**
 * Topes contra un bucle: la base es la misma que usa la app de horarios de Zuaina. Van en la memoria de
 * cada instancia, así que no paran a quien venga con muchas máquinas; para eso está el cortafuegos de
 * Vercel. Una página normal son dos o tres envíos.
 */
const ENVIOS_POR_MINUTO = 60;
const FILAS_POR_DIA = 20000;

const DISPOSITIVOS = new Set(['movil', 'tableta', 'ordenador']);

/** Lo que no es una persona con un navegador. El resto lo filtra medir.js */
const ROBOT = /bot|crawl|spider|lighthouse|headless|preview|curl|wget|python|axios|\bnode|go-http|java\//i;

/**
 * Secreto para firmar la cookie del visitante (fase 3).
 *
 * Si no está puesto se usa uno al azar que dura lo que la instancia: las cookies se invalidan antes y
 * la gente cuenta como nueva. Nunca uno escrito aquí, que el repositorio es público.
 */
const SECRETO = process.env.METRICAS_SECRETO ?? randomBytes(24).toString('hex');

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Quita lo que no esperamos y recorta. Nunca devuelve null, y nada con pinta de teléfono pasa de aquí. */
function limpiar(valor, largo = 48) {
	if (typeof valor !== 'string' || /(\d[\s.-]?){7}/.test(valor)) return '';
	return valor
		.replace(/[^\p{L}\p{N} \/_.:-]/gu, '')
		.trim()
		.slice(0, largo);
}

/**
 * Ruta interna válida.
 *
 * Este endpoint acepta peticiones sin cabecera Origin —las hay legítimas— así
 * que cualquiera puede mandar lo que quiera. Y limpiar() deja pasar los dos
 * puntos, con lo que un "javascript:..." llegaría entero hasta el panel, que
 * usa el nombre de la página como src de un iframe para el mapa de calor.
 *
 * Lo que no parezca una ruta nuestra se aparta en su propio cajón en vez de
 * tirarlo: el evento sigue contando, pero lo que alguien haya escrito en la
 * barra de direcciones no se guarda.
 */
function ruta(valor) {
	const limpio = limpiar(valor, 90);
	return /^\/([a-z0-9_-]+(\/[a-z0-9-]+)?)?$/i.test(limpio) ? limpio : '/desconocida';
}

/**
 * De dónde viene: una palabra sin números (las redes, los buscadores, los chats de IA o lo que pongamos
 * en un enlace nuestro con ?de=) o el dominio de una web. Un teléfono o un correo no pasan de aquí.
 */
function procedencia(valor) {
	if (typeof valor !== 'string' || !valor) return null;
	const limpio = limpiar(valor, 40).toLowerCase();
	return /^[a-z][a-z-]{1,19}$/.test(limpio) || /^[a-z0-9-]+(\.[a-z]{2,3})?\.[a-z]{2,}$/.test(limpio)
		? limpio
		: 'otro';
}

/** Un número, o un texto que lo sea. A un objeto raro, parseInt le pide su texto y ahí puede fallar todo. */
const numero = (valor) => (typeof valor === 'number' || typeof valor === 'string' ? Number.parseFloat(valor) : Number.NaN);

function entero(valor, minimo, maximo) {
	const n = Math.trunc(numero(valor));
	if (!Number.isFinite(n)) return null;
	return Math.max(minimo, Math.min(maximo, n));
}

function decimal(valor, minimo, maximo) {
	const n = numero(valor);
	if (!Number.isFinite(n)) return null;
	return Math.max(minimo, Math.min(maximo, n));
}

const hoy = () => new Date().toISOString().slice(0, 10);

/**
 * La sal del día: al azar, la misma para todas las instancias, y la nueva se escribe encima de la de ayer.
 *
 * Es lo que hace cierta la política de privacidad. Con la fecha y un secreto fijo, quien tuviera el
 * secreto y la base podía rehacer la huella de cualquier IP de cualquier día. Así no: la sal con la que
 * se hizo ya no existe.
 *
 * Una sola fila, una sola orden y la fecha la pone la base: una instancia que se quede atrás a
 * medianoche no puede volver a crear la de ayer. Las tablas, en sql/002-sal.sql.
 */
let sal = { dia: '', valor: '' };
async function salDeHoy() {
	if (sal.dia === hoy()) return sal.valor;
	await sql.query(
		'create table if not exists metricas.sal (unica boolean primary key check (unica), dia date not null, valor text not null)',
	);
	await sql.query(
		'create table if not exists metricas.envios (dia date, formulario text, cuantos integer not null, primary key (dia, formulario))',
	);
	[sal] = await sql.query(
		`insert into metricas.sal as s (unica, dia, valor) values (true, (now() at time zone 'utc')::date, $1)
		on conflict (unica) do update set
			valor = case when s.dia < excluded.dia then excluded.valor else s.valor end,
			dia = greatest(s.dia, excluded.dia)
		returning dia::text as dia, valor`,
		[randomBytes(24).toString('hex')],
	);
	return sal.valor;
}

/**
 * Los códigos del día: el de la persona (IP y navegador) y el de cada página abierta. Sirven para contar
 * dentro de una jornada, no para saber quién es nadie: la IP no se guarda, y sin la sal no se puede
 * volver atrás ni juntar un día con otro.
 */
const codigo = (...partes) => createHash('sha256').update(partes.join('|')).digest('hex').slice(0, 12);

const cuentas = { minuto: 0, porIp: new Map(), dia: '', filas: 0 };

/** Se ha pasado del tope de este minuto. Las IP viven aquí, en memoria, un minuto. */
function vaEnBucle(ip) {
	const minuto = Math.floor(Date.now() / 60000);
	if (cuentas.minuto !== minuto) {
		cuentas.minuto = minuto;
		cuentas.porIp.clear();
	}
	const envios = (cuentas.porIp.get(ip) ?? 0) + 1;
	cuentas.porIp.set(ip, envios);
	return envios > ENVIOS_POR_MINUTO;
}

/** Caben estas filas en el tope de hoy. Si caben, las apunta. */
function caben(cuantas) {
	if (cuentas.dia !== hoy()) {
		cuentas.dia = hoy();
		cuentas.filas = 0;
	}
	if (cuentas.filas + cuantas > FILAS_POR_DIA) return false;
	cuentas.filas += cuantas;
	return true;
}

function leerCookies(peticion) {
	const crudo = peticion.headers.cookie ?? '';
	const salida = {};
	for (const trozo of crudo.split(';')) {
		const i = trozo.indexOf('=');
		if (i < 1) continue;
		const nombre = trozo.slice(0, i).trim();
		// Solo las nuestras: una ajena con un «%» suelto hacía fallar la petición entera
		if (nombre !== COOKIE_DECISION && nombre !== COOKIE_VISITANTE) continue;
		salida[nombre] = trozo.slice(i + 1).trim();
	}
	return salida;
}

function firmar(datos) {
	return createHmac('sha256', SECRETO).update(datos).digest('base64url').slice(0, 16);
}

function firmaValida(datos, firma) {
	const esperada = Buffer.from(firmar(datos));
	const recibida = Buffer.from(String(firma));
	if (esperada.length !== recibida.length) return false;
	return timingSafeEqual(esperada, recibida);
}

/**
 * Decide quién es el visitante y si esta es una visita nueva.
 *
 * Devuelve también la cookie que hay que mandar de vuelta, o la orden de
 * borrarla si ha retirado el consentimiento.
 */
function resolverVisitante(cookies, llega) {
	const acepta = RECURRENTES && cookies[COOKIE_DECISION] === 'si';

	if (!acepta) {
		// Al rechazar no basta con dejar de escribir: hay que retirar lo que
		// hubiera de antes.
		const habia = Boolean(cookies[COOKIE_VISITANTE]);
		return { visitante: null, cookie: habia ? `${COOKIE_VISITANTE}=; Max-Age=0; Path=/; SameSite=Lax; Secure` : null };
	}

	const ahora = Math.floor(Date.now() / 1000);
	const partes = (cookies[COOKIE_VISITANTE] ?? '').split('.');

	let id = partes[0] ?? '';
	let primera = Number(partes[1]);
	let ultima = Number(partes[2]);
	let visitas = Number(partes[3]);
	const firma = partes[4] ?? '';

	let diasDesde = null;

	const intacta =
		/^[a-z0-9]{10,16}$/.test(id) &&
		Number.isFinite(primera) &&
		Number.isFinite(ultima) &&
		Number.isFinite(visitas) &&
		firmaValida([id, primera, ultima, visitas].join('.'), firma);

	if (!intacta) {
		// Una cookie a medias, caducada o manipulada se trata como si no hubiera
		id = randomBytes(6).toString('hex');
		primera = ahora;
		visitas = 1;
	} else if (llega && ahora - ultima > MINUTOS_DE_VISITA * 60) {
		// Solo si abre una página: quien escucha un episodio de una hora y se va no ha vuelto
		visitas += 1;
		diasDesde = Math.floor((ahora - ultima) / 86400);
	}

	// Se refresca en cada petición, así que alguien que lea diez minutos y siga
	// a otra página no cuenta como visita nueva.
	const cuerpo = [id, primera, ahora, visitas].join('.');
	const valor = `${cuerpo}.${firmar(cuerpo)}`;

	return {
		visitante: { id, visitas, diasDesde },
		cookie:
			`${COOKIE_VISITANTE}=${valor}; Max-Age=${DIAS_COOKIE * 86400}` +
			`; Path=/; SameSite=Lax; Secure; HttpOnly`,
	};
}

// ---------------------------------------------------------------------------

export default async function handler(peticion, respuesta) {
	respuesta.setHeader('X-Robots-Tag', 'noindex');
	// Solo desde la propia web. Se aceptan las peticiones sin Origin porque
	// las hay legítimas (sendBeacon al cerrar la página, en algunos
	// navegadores, no la manda).
	const origen = peticion.headers.origin;
	if (origen) {
		try {
			if (new URL(origen).host !== peticion.headers.host) {
				respuesta.status(403).end();
				return;
			}
		} catch {
			respuesta.status(403).end();
			return;
		}
	}

	// Los navegadores de hoy dicen además desde dónde se pide, y eso no lo puede fingir otra web
	const sitio = peticion.headers['sec-fetch-site'];
	if (sitio && sitio !== 'same-origin') {
		respuesta.status(403).end();
		return;
	}

	if (peticion.method !== 'POST') {
		respuesta.status(405).end();
		return;
	}

	// Quien pide que no le sigan no se mide. Lo mira medir.js, y aquí otra vez: hay extensiones que solo
	// ponen la cabecera
	const navegador = peticion.headers['user-agent'] ?? '';
	const seOpone = peticion.headers.dnt === '1' || peticion.headers['sec-gpc'] === '1';
	if (seOpone || !navegador || ROBOT.test(navegador)) {
		respuesta.status(204).end();
		return;
	}

	const ip = (peticion.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
	if (vaEnBucle(ip)) {
		respuesta.status(429).end();
		return;
	}

	if (Number(peticion.headers['content-length']) > MAX_CUERPO) {
		respuesta.status(413).end();
		return;
	}
	let datos;
	try {
		datos = peticion.body; // Vercel lo interpreta aquí, y falla si dice que es JSON y está roto
		if (Buffer.isBuffer(datos)) datos = datos.toString('utf8');
		const texto = typeof datos === 'string' ? datos : JSON.stringify(datos ?? null);
		if (Buffer.byteLength(texto) > MAX_CUERPO) {
			respuesta.status(413).end();
			return;
		}
		datos = JSON.parse(texto);
	} catch {
		respuesta.status(400).end();
		return;
	}
	if (!datos || typeof datos !== 'object') {
		respuesta.status(400).end();
		return;
	}

	// Se acepta un evento suelto o un paquete de varios
	const entrada = Array.isArray(datos.eventos) ? datos.eventos : [datos];
	const llega = entrada.some((evento) => evento?.e === 'vista');
	const { visitante, cookie } = resolverVisitante(leerCookies(peticion), llega);
	const ahora = new Date();

	const filas = [];
	const formularios = [];
	for (const evento of entrada.slice(0, MAX_EVENTOS)) {
		if (!evento || typeof evento !== 'object') continue;

		// Un formulario enviado no es una fila: solo suma uno en la cuenta de ese día. Con la hora, la
		// página o la sesión bastaría mirar cuándo llegó el correo para saber quién hizo esa visita.
		if (evento.e === 'conversion') {
			if (FORMULARIOS.has(evento.k)) formularios.push(evento.k);
			continue;
		}

		const tipo = limpiar(evento.e, 12);
		if (!TIPOS.has(tipo)) continue;

		const fila = {
			tipo,
			ts: ahora.toISOString(),
			pagina: ruta(evento.p ?? '/'),
			dispositivo: DISPOSITIVOS.has(evento.d) ? evento.d : null,
			origen: procedencia(evento.o),
			sesion: typeof evento.s === 'string' && /^[a-z0-9]{4,12}$/.test(evento.s) ? evento.s : null,
			huella: null, // este y el de la sesión se calculan al guardar, con la sal del día
			visitante: null,
			visita_num: null,
			dias_desde: null,
			valor: null,
			etiqueta: null,
			pos_x: null,
			pos_y: null,
			fijo: false,
		};

		// Solo se firma si esa persona ha aceptado. Es lo único que permite
		// distinguir diez visitas de una persona de diez personas distintas.
		if (visitante) {
			fila.visitante = visitante.id;
			fila.visita_num = visitante.visitas;
			if (tipo === 'vista' && visitante.diasDesde != null) {
				fila.dias_desde = visitante.diasDesde;
			}
		}

		if (tipo === 'scroll') fila.valor = entero(evento.v, 0, 100);
		if (tipo === 'salida') fila.valor = entero(evento.g, 0, 3600);
		if (tipo === 'audio') fila.valor = entero(evento.v, 0, 100);
		if (fila.valor === null && (tipo === 'scroll' || tipo === 'salida' || tipo === 'audio')) continue;

		if (tipo === 'plataforma' && !PLATAFORMAS.has(evento.k)) continue;
		if (tipo === 'clic' || tipo === 'plataforma') fila.etiqueta = limpiar(evento.k, 40) || null;
		if (tipo === 'audio') fila.etiqueta = 'clip';

		if (tipo === 'clic') {
			fila.pos_x = decimal(evento.x, 0, 100);
			fila.pos_y = decimal(evento.y, 0, 100);
			fila.fijo = Boolean(evento.f);
		}

		filas.push(fila);
	}

	if (cookie) respuesta.setHeader('Set-Cookie', cookie);

	// A partir de aquí el navegador ya no espera nada. Todo lo que toca la
	// base va detrás de esta línea, a propósito.
	respuesta.status(204).end();

	const cuantas = filas.length + formularios.length;
	if (cuantas === 0 || !sql || !caben(cuantas)) return;

	waitUntil(
		guardar(filas, formularios, ip, navegador)
			.catch((error) => {
				cuentas.filas = Math.max(0, cuentas.filas - cuantas); // no han entrado: no gastan el tope
				throw error;
			})
			.then(limpieza)
			// Que falle la medición nunca debe romper nada. Se deja constancia y se sigue.
			.catch((error) => console.error('[metricas] no se pudo guardar:', error?.message ?? error)),
	);
}

/** Una vez al día y por instancia, fuera lo que cumple dos años: es lo que dice la política de privacidad. */
let limpiado = '';
async function limpieza() {
	if (limpiado === sal.dia) return;
	limpiado = sal.dia;
	await sql.query("delete from metricas.eventos where ts < now() - interval '2 years'");
}

async function guardar(filas, formularios, ip, navegador) {
	const clave = await salDeHoy();

	for (const formulario of formularios) {
		await sql.query(
			`insert into metricas.envios as e (dia, formulario, cuantos) values ((now() at time zone 'utc')::date, $1, 1)
			on conflict (dia, formulario) do update set cuantos = e.cuantos + 1`,
			[formulario],
		);
	}

	if (filas.length === 0) return;
	const huella = codigo(ip, navegador, clave);
	for (const fila of filas) {
		fila.huella = huella;
		fila.sesion = fila.sesion && codigo(fila.sesion, clave);
	}

	const columnas = [
		'ts',
		'tipo',
		'pagina',
		'dispositivo',
		'origen',
		'sesion',
		'huella',
		'visitante',
		'visita_num',
		'dias_desde',
		'valor',
		'etiqueta',
		'pos_x',
		'pos_y',
		'fijo',
	];

	const valores = [];
	const grupos = filas.map((fila) => {
		const huecos = columnas.map((columna) => {
			valores.push(fila[columna]);
			return `$${valores.length}`;
		});
		return `(${huecos.join(',')})`;
	});

	// Un solo INSERT con todas las filas: una ida y vuelta, no una por evento
	await sql.query(
		`insert into metricas.eventos (${columnas.join(',')}) values ${grupos.join(',')}`,
		valores,
	);
}
