/**
 * Las cifras del contador, solo para quien tenga el enlace privado.
 *
 * GET  /cifras      la pantalla, sin un solo dato dentro
 * GET  /cifras?js   su código (la CSP no deja ponerlo dentro de la página)
 * POST /cifras      los datos, con la clave en la cabecera x-clave o en la cookie
 *
 * El enlace es /cifras#CLAVE (vercel.json trae /cifras hasta aquí). Lo de detrás de la almohadilla no viaja en la dirección,
 * así que no queda en ningún registro: lo lee la pantalla y lo manda en la cabecera. Si vale, aquí se pone una cookie que se
 * acuerda un año. La pone el servidor y no la pantalla porque Safari borra a los siete días lo que guarda el JavaScript.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { setTimeout as esperar } from 'node:timers/promises';
import { sql } from './_db.mjs';
import { ESTRENO, leer } from './_numeros.mjs';
import { HTML, JS } from './_pantalla.mjs';

/** El sha256 de la clave, que no está aquí ni en el repo (es público). Vacío: la puerta está cerrada para todos. */
const HUELLA = process.env.NUMEROS_HUELLA ?? '83bf38b2388f9fa2e5a29f8f2c3ac3a2cd364e234ed15348d4460452f83e4398';

const DIA = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function claveBuena(dada) {
	const buena = Buffer.from(HUELLA, 'hex');
	if (buena.length !== 32 || typeof dada !== 'string') return false;
	return timingSafeEqual(createHash('sha256').update(dada).digest(), buena);
}

/** La clave que valga: la del enlace o la de la cookie. Un enlace cortado no estropea lo que ya estaba guardado. */
function clave(peticion) {
	const guardada = /(?:^|;\s*)ep_cifras=([\w-]+)/.exec(peticion.headers.cookie ?? '')?.[1];
	return [peticion.headers['x-clave'], guardada].find(claveBuena);
}

/** El controlador de Neon no tiene tope: si la base no contesta, esperaría hasta que Vercel cortara, a los cinco minutos. */
const una = (consulta, valores) => sql.query(consulta, valores, { fetchOptions: { signal: AbortSignal.timeout(15_000) } });

/** Sin visitas, la base se duerme a los cinco minutos y la primera pregunta al despertar puede fallar. Aquí solo se lee: repetir no estropea nada. */
async function preguntar(consulta, valores) {
	for (const espera of [400, 1500]) {
		try {
			return await una(consulta, valores);
		} catch (error) {
			console.warn('[numeros] otra vez:', error?.message ?? error);
			await esperar(espera);
		}
	}
	return una(consulta, valores);
}

export default async function handler(peticion, respuesta) {
	respuesta.setHeader('X-Robots-Tag', 'noindex, nofollow');
	respuesta.setHeader('Referrer-Policy', 'no-referrer');
	respuesta.setHeader('Cache-Control', 'private, no-store');

	if (peticion.method === 'GET') {
		const codigo = 'js' in (peticion.query ?? {});
		respuesta.setHeader('Content-Type', codigo ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8');
		respuesta.status(200).send(codigo ? JS : HTML);
		return;
	}
	if (peticion.method !== 'POST') return respuesta.status(405).end();
	const buena = clave(peticion);
	if (!buena) return respuesta.status(403).json({ error: 'clave' });

	respuesta.setHeader('Set-Cookie', `ep_cifras=${buena}; Max-Age=31536000; Path=/cifras; HttpOnly; Secure; SameSite=Strict`);
	try {
		const { desde, hasta } = typeof peticion.body === 'string' ? JSON.parse(peticion.body) : (peticion.body ?? {});
		if (!DIA.test(desde) || !DIA.test(hasta) || desde > hasta) return respuesta.status(400).json({ error: 'días' });
		respuesta.status(200).json(await leer(preguntar, desde < ESTRENO ? ESTRENO : desde, hasta));
	} catch (error) {
		console.error('[numeros]', error?.message ?? error);
		respuesta.status(503).json({ error: 'base' });
	}
}
