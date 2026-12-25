// Pone al día contenido/episodios.json con lo que ya está publicado en el RSS del podcast.
//
//   npm run episodios
//
// Del RSS salen la fecha con su hora, el índice con minutos, el audio y el enlace de cada
// episodio en Spotify. Lo que no se puede sacar solo (quién es el invitado, a qué se
// dedica, el resumen) se escribe a mano: un episodio nuevo entra como "borrador" y no
// tiene página hasta que se rellena y se quita esa marca.
//
// Los que se dejan fuera a propósito van en contenido/episodios-sin-ficha.json.
const fs = require('fs');
const path = require('path');

const DATOS = path.join(__dirname, 'contenido', 'episodios.json');
const FUERA = path.join(__dirname, 'contenido', 'episodios-sin-ficha.json');
const RSS = 'https://anchor.fm/s/10643c02c/podcast/rss';
const CANAL = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCvwrwd0VutaABh5mhha_MEQ';

const entidades = s => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const campo = (xml, etiqueta) => {
  const m = xml.match(new RegExp(`<${etiqueta}(?:\\s[^>]*)?>([\\s\\S]*?)</${etiqueta}>`));
  return m ? entidades(m[1].replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '').trim()) : '';
};
const segundos = t => t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
const llano = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();

// Hora de España con su desfase: 2026-07-28T06:00:00+02:00
function fechaLocal(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset',
  }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${p.timeZoneName.replace('GMT', '') || '+00:00'}`;
}

// El índice viene escrito a mano y de mil formas: con guion o sin él, con la hora de dos o
// de tres partes, uno por línea o todo seguido. Se buscan los minutos y lo que hay entre
// uno y el siguiente es el título.
function capitulos(html, duracion) {
  let texto = entidades(html.replace(/<\/(p|li|div|h\d)>|<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, ''));
  const inicio = texto.search(/[ÍI]NDICE/i);
  texto = inicio >= 0 ? texto.slice(inicio) : texto;
  const marcas = [...texto.matchAll(/(?<![\d:])(\d{1,2}:[0-5]?\d(?::\d{2})?)(?![\d:])/g)];
  const lista = [];
  marcas.forEach((m, i) => {
    const titulo = texto.slice(m.index + m[0].length, marcas[i + 1] ? marcas[i + 1].index : texto.length)
      .split('\n')[0]
      .replace(/\p{Extended_Pictographic}|\uFE0F|\u200B/gu, '')
      .replace(/^[\s.\-–—:)]+|[\s.,(\-–—]+$/g, '').replace(/\s+/g, ' ');
    const t = segundos(m[1]);
    const antes = lista.length ? lista[lista.length - 1][0] : -1;
    if (titulo.length > 1 && t > antes && t < duracion) lista.push([t, titulo]);
  });
  return lista;
}

async function pedir(url) {
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`${r.status} en ${url}`);
  return r;
}

module.exports = { capitulos, fechaLocal, campo, segundos };

if (require.main === module) (async () => {
  const episodios = JSON.parse(fs.readFileSync(DATOS, 'utf8'));
  const fuera = fs.existsSync(FUERA) ? JSON.parse(fs.readFileSync(FUERA, 'utf8')) : [];
  const rss = await (await pedir(RSS)).text();
  let youtube = '';
  try { youtube = await (await pedir(CANAL)).text(); } catch (e) { console.log('  YouTube no responde: los nuevos irán sin su id'); }
  const videos = youtube.split('<entry>').slice(1).map(v => ({ id: campo(v, 'yt:videoId'), titulo: llano(campo(v, 'title')) }));

  let nuevos = 0, tocados = 0;
  for (const item of rss.split('<item>').slice(1).map(x => x.split('</item>')[0])) {
    const guid = campo(item, 'guid');
    if (fuera.some(f => f.guid === guid)) continue;
    let ep = episodios.find(e => e.guid === guid);
    const antes = JSON.stringify(ep);

    if (!ep) {
      const titulo = campo(item, 'title');
      const video = videos.find(v => v.titulo === llano(titulo));
      ep = {
        id: video ? video.id : null, guid, borrador: true, slug: llano(titulo).split(' ').slice(0, 7).join('-'),
        invitado: null, rolInvitado: null, titulo, tituloSeo: titulo.slice(0, 48), resumen: '',
        fecha: '', duracionSeg: segundos(campo(item, 'itunes:duration')), capitulos: [], transcripcion: null,
      };
      episodios.push(ep);
      nuevos++;
      console.log(`  nuevo, falta rellenarlo: «${titulo}»${video ? '' : ' (y poner el id de YouTube)'}`);
    }

    ep.fecha = fechaLocal(new Date(campo(item, 'pubDate')));
    // "corregir" arregla a mano lo que el índice publicado escribe mal, por ejemplo un nombre
    const indice = capitulos(campo(item, 'description'), ep.duracionSeg)
      .map(([t, titulo]) => [t, Object.entries(ep.corregir || {}).reduce((s, [mal, bien]) => s.replace(mal, bien), titulo)]);
    // Alguna vez se ha publicado un episodio con el índice de otro: ese no se usa
    const copiado = episodios.find(o => o !== ep && indice.length > 5 && JSON.stringify((o.capitulos || []).slice(1, 6)) === JSON.stringify(indice.slice(1, 6)));
    if (copiado && copiado.capitulos !== ep.capitulos) {
      console.log(`  ojo: «${ep.titulo}» lleva publicado el índice de «${copiado.titulo}»`);
    // "indicePropio": el publicado no cuadra con lo que se oye y aquí se ha rehecho. No se pisa
    } else if (indice.length > 2 && !ep.indicePropio) ep.capitulos = indice;
    ep.audio = (item.match(/<enclosure[^>]* url="([^"]+)"/) || [])[1] || null;
    if (!ep.spotify) {
      try { ep.spotify = (await pedir(campo(item, 'link'))).url.split('?')[0]; } catch (e) { /* se queda el enlace al programa */ }
    }
    if (antes && antes !== JSON.stringify(ep)) tocados++;
  }

  episodios.sort((a, b) => b.fecha.localeCompare(a.fecha));
  fs.writeFileSync(DATOS, JSON.stringify(episodios, null, 2) + '\n');
  console.log(`${episodios.length} episodios · ${nuevos} nuevos · ${tocados} con datos al día`);
  if (nuevos) console.log('Rellena los borradores en contenido/episodios.json, quita "borrador" y ejecuta npm run publicar.');
})();
