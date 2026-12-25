/**
 * Notas de una propuesta privada: CERRADA desde el 2026-12-25.
 *
 * La propuesta se retiró el 2026-09-29 y ninguna página la llama, pero la dirección seguía abierta y
 * las claves de sus lectores están en este fichero, en un repositorio público: cualquiera podía leer
 * las notas, o escribir encima.
 *
 * Aquí no se borra nada: las notas siguen en la base, en el esquema `propuesta`. El código de antes
 * está en git (88e6558). Si algún día hace falta otra vez, las claves van en variables de entorno.
 */
export default function handler(peticion, respuesta) {
	respuesta.setHeader('X-Robots-Tag', 'noindex, nofollow');
	respuesta.setHeader('Cache-Control', 'no-store');
	respuesta.status(410).json({ error: 'Esta dirección ya no está en uso.' });
}
