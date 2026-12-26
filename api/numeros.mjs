/**
 * Las cifras del contador, solo para quien tenga el enlace privado.
 *
 * GET  /api/numeros      la pantalla, sin un solo dato dentro
 * GET  /api/numeros?js   su código (la CSP no deja ponerlo dentro de la página)
 * POST /api/numeros      los datos, con la clave en la cabecera x-clave
 *
 * El enlace es /api/numeros#CLAVE. Lo de detrás de la almohadilla no viaja al servidor, así que no queda en ningún
 * registro: lo lee la pantalla, se lo guarda en ese navegador y lo manda en la cabecera.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { sql } from './_db.mjs';
import { ESTRENO, leer } from './_numeros.mjs';
import { HTML, JS } from './_pantalla.mjs';

/** El sha256 de la clave, que no está aquí ni en el repo (es público). Vacío: la puerta está cerrada para todos. */
const HUELLA = process.env.NUMEROS_HUELLA ?? '';

const DIA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function claveBuena(dada) {
	const buena = Buffer.from(HUELLA, 'hex');
	if (buena.length !== 32 || typeof dada !== 'string') return false;
	return timingSafeEqual(createHash('sha256').update(dada).digest(), buena);
}

export default async function handler(peticion, respuesta) {
	respuesta.setHeader('X-Robots-Tag', 'noindex, nofollow');
	respuesta.setHeader('Referrer-Policy', 'no-referrer');

	if (peticion.method === 'GET') {
		const codigo = 'js' in (peticion.query ?? {});
		respuesta.setHeader('Content-Type', codigo ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8');
		respuesta.status(200).send(codigo ? JS : HTML);
		return;
	}
	if (peticion.method !== 'POST') return respuesta.status(405).end();
	if (!claveBuena(peticion.headers['x-clave'])) return respuesta.status(403).json({ error: 'clave' });

	respuesta.setHeader('Cache-Control', 'private, no-store');
	try {
		const { desde, hasta } = typeof peticion.body === 'string' ? JSON.parse(peticion.body) : (peticion.body ?? {});
		if (!DIA.test(desde) || !DIA.test(hasta) || desde > hasta) return respuesta.status(400).json({ error: 'días' });
		respuesta.status(200).json(await leer((consulta, valores) => sql.query(consulta, valores), desde < ESTRENO ? ESTRENO : desde, hasta));
	} catch (error) {
		console.error('[numeros]', error?.message ?? error);
		respuesta.status(503).json({ error: 'base' });
	}
}
