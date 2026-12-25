// Escribe en las páginas hechas a mano las piezas comunes (ver piezas.cjs), entre
// marcas <!--[pieza]--> y <!--[/pieza]-->. Lo demás de cada página no lo toca.
const fs = require('fs');
const path = require('path');
const { PAGINAS, carga, cabecera, pie } = require('./piezas.cjs');

for (const [archivo, pagina] of Object.entries(PAGINAS)) {
  const ruta = path.join(__dirname, archivo);
  let html = fs.readFileSync(ruta, 'utf8');
  const salto = html.includes('\r\n') ? '\r\n' : '\n';

  const piezas = { carga: carga(pagina) };
  if (!pagina.suelta) Object.assign(piezas, { cabecera: cabecera(pagina.ruta), pie: pie() });

  for (const [nombre, contenido] of Object.entries(piezas)) {
    const hueco = new RegExp(`(<!--\\[${nombre}\\][^>]*-->)[\\s\\S]*?([ \\t]*<!--\\[/${nombre}\\]-->)`);
    if (!hueco.test(html)) throw new Error(`${archivo}: faltan las marcas <!--[${nombre}]--> … <!--[/${nombre}]-->`);
    html = html.replace(hueco, (m, abre, cierra) => abre + salto + contenido.replace(/\r?\n/g, salto) + salto + cierra);
  }
  fs.writeFileSync(ruta, html);
}
console.log(`paginas: piezas comunes al día en ${Object.keys(PAGINAS).length} páginas`);
