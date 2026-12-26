/**
 * Las preguntas que se le hacen a la medición, con las reglas que hacen que no mientan.
 *
 * - Una «página abierta» es una sesión con su vista. Lo que llegue sin ella no cuenta en ningún reparto: así
 *   ningún porcentaje puede pasar del 100 %.
 * - Una «visita» son las páginas del mismo código con menos de media hora entre dejar una y abrir la siguiente.
 * - Una «persona» es un navegador en una red durante un día: es aproximado, y entre días no se puede juntar.
 *   Sumar días es sumar «personas de cada día», y cada día tiene las de las visitas que empiezan en él. Su código
 *   cambia a medianoche universal (la una o las dos de Madrid, cuando menos gente se parte en dos).
 * - De dónde viene una visita lo dice su primera página. «interno» en esa primera es alguien que seguía de antes.
 * - Los segundos, siempre la mediana: una media la dispara uno que se dejó la página abierta.
 * - Todo en hora de Madrid. Los días que se piden, los dos incluidos.
 * - Fuera lo de antes del estreno (pruebas de septiembre) y las visitas en las que alguna página se abre con ?de=prueba.
 * - Las listas tienen tope: unas miles de direcciones inventadas harían la respuesta tan grande que Vercel la cortaría.
 * - Todo se pide de una vez, en una sola consulta: así las cifras son del mismo instante y cuadran entre ellas, y la
 *   base, que es la misma de otra app, trabaja una vez y no once.
 * - Lo de cada página abierta se junta en una fila, de una pasada, y no se vuelve a cruzar con los eventos. Postgres no
 *   sabe cuántas filas salen de un «with» y, si hay cruces, los hace comparando todo con todo: un mes tardaba nueve segundos.
 */

export const ESTRENO = '2026-12-26';

/** Desde dos días antes de lo que se pide: el código de una persona dura un día, y una visita no puede venir de más atrás. */
const PAGINAS = `
with e as (
  select id, ts, tipo, pagina, dispositivo, coalesce(origen, 'directo') as origen, sesion, huella, valor, etiqueta,
    tipo = 'vista' and huella is not null and pagina <> '/desconocida' as abre
  from metricas.eventos
  where borrado_en is null and sesion is not null
    and ts >= greatest(timestamp '${ESTRENO}', $1::date - interval '2 days') at time zone 'Europe/Madrid'
), r as (
  select sesion, max(ts) as fin, min(ts) filter (where abre) as ts,
    (array_agg(huella order by ts, id) filter (where abre))[1] as huella, (array_agg(pagina order by ts, id) filter (where abre))[1] as pagina,
    (array_agg(dispositivo order by ts, id) filter (where abre))[1] as dispositivo, (array_agg(origen order by ts, id) filter (where abre))[1] as origen,
    max(valor) filter (where tipo = 'salida') as segundos,
    max(valor) filter (where tipo = 'scroll') as bajada,
    max(valor) filter (where tipo = 'audio') as oido,
    array_agg(etiqueta) filter (where tipo = 'video') as videos,
    array_agg(etiqueta) filter (where tipo = 'plataforma') as salidas,
    array_agg(etiqueta) filter (where tipo = 'clic' and etiqueta <> 'fondo') as clics,
    (array_agg(etiqueta order by valor desc, id desc) filter (where tipo = 'scroll' and etiqueta is not null))[1] as hasta
  from e group by sesion having bool_or(abre)
), j as (
  select sesion, huella, pagina, dispositivo, origen, ts, (ts at time zone 'Europe/Madrid')::date as dia, segundos, oido, videos, salidas, clics, hasta,
    case when segundos is null and bajada is null then null else coalesce(bajada, 0) end as bajada,
    max(fin) over (partition by huella order by ts, sesion rows between unbounded preceding and 1 preceding) as antes
  from r
), t as (
  select sesion, huella, pagina, dispositivo, origen, ts, dia, segundos, bajada, oido, videos, salidas, clics, hasta,
    huella || '-' || count(*) filter (where antes is null or ts > antes + interval '30 minutes') over (partition by huella order by ts, sesion) as visita
  from j
), todas as (select * from t where visita not in (select visita from t where origen = 'prueba')
), p as (select * from todas where dia between $1::date and $2::date)
`;

/** Lo que se saca de ahí, cada cosa con su nombre. La primera página de una visita se busca también antes de los días pedidos. */
export const PREGUNTAS = {
	dias: `select dia::text, count(distinct huella)::int as personas, sum(visitas)::int as visitas, sum(paginas)::int as paginas
  from (select min(dia) as dia, huella, 1 as visitas, 0 as paginas from todas group by visita, huella
    union all select dia, null, 0, 1 from todas) a
  where dia between $1::date and $2::date group by dia order by dia`,

	resumen: `select count(*)::int as visitas,
    round(percentile_cont(0.5) within group (order by segundos))::int as segundos, count(segundos)::int as se_sabe,
    round(avg(paginas), 1)::float as paginas_por_visita,
    count(*) filter (where aparato = 'movil')::int as movil, count(*) filter (where aparato = 'tableta')::int as tableta,
    count(*) filter (where aparato = 'ordenador')::int as ordenador, count(*) filter (where hace_algo)::int as con_senal
  from (select count(*)::int as paginas, max(dispositivo) as aparato, sum(segundos)::int as segundos, bool_or(bajada > 25 or segundos >= 5) as hace_algo
    from todas group by visita having min(dia) between $1::date and $2::date) a`,

	origenes: `select origen, count(*)::int as visitas
  from (select distinct on (visita) visita, origen, dia from todas order by visita, ts, sesion) a
  where dia between $1::date and $2::date group by origen order by visitas desc, origen limit 200`,

	// Irse a oírlo: los iconos del pie (YouTube y Spotify, al programa) no lo son. Los de Apple y Amazon de una ficha también van al programa, y sí lo son
	episodios: `select pagina, count(distinct huella)::int as personas, count(*)::int as veces,
    count(distinct huella) filter (where videos is not null)::int as lo_ponen,
    count(distinct huella) filter (where salidas && array['spotify', 'youtube', 'apple', 'apple-programa', 'amazon', 'amazon-programa'])::int as se_van_a_oirlo,
    round(percentile_cont(0.5) within group (order by segundos))::int as segundos
  from p where pagina like '/episodios/%' group by pagina order by personas desc, veces desc, pagina limit 200`,

	videos: `select video, count(distinct huella)::int as personas from p, unnest(videos) as video group by 1 order by 2 desc, 1 limit 200`,

	paginas: `select pagina, count(distinct huella)::int as personas, count(*)::int as veces,
    round(percentile_cont(0.5) within group (order by segundos))::int as segundos, count(bajada)::int as con_final,
    count(*) filter (where bajada >= 50)::int as mitad, count(*) filter (where bajada >= 100)::int as entera
  from p group by pagina order by personas desc, veces desc, pagina limit 200`,

	secciones: `select hasta as seccion, count(*)::int as aqui from p where pagina = '/' and hasta is not null group by 1 order by 2 desc, 1`,

	salidas: `select adonde, count(distinct huella)::int as personas from p, unnest(salidas) as adonde group by 1 order by 2 desc, 1`,

	pulsan: `select pagina, que, count(distinct huella)::int as personas, count(*)::int as veces
  from p, unnest(clics) as que group by 1, 2 order by 3 desc, 4 desc, 1, 2 limit 40`,

	audio: `select count(*)::int as les_suena, count(*) filter (where pulsa)::int as le_dan, round(percentile_cont(0.5) within group (order by oido))::int as oyen
  from (select max(oido) as oido, bool_or('Reproducir' = any(clics)) as pulsa
    from p where oido is not null and pagina = '/' group by visita) a`,

	formularios: `select formulario, sum(cuantos)::int as enviados from metricas.envios
  where dia between $1::date and $2::date and dia >= date '${ESTRENO}' group by 1 order by 2 desc, 1`,

	// La última visita de estos días y, si no hay, la de antes: solo de ahí para atrás, que lo de estos días ya está mirado y puede ser una prueba nuestra
	salud: `select coalesce((select max(dia) from todas), (select (max(ts) at time zone 'Europe/Madrid')::date from metricas.eventos
      where tipo = 'vista' and borrado_en is null and origen is distinct from 'prueba' and pagina <> '/desconocida' and ts >= timestamp '${ESTRENO}' at time zone 'Europe/Madrid'
        and ts < greatest(timestamp '${ESTRENO}', $1::date - interval '2 days') at time zone 'Europe/Madrid'))::text as ultima,
    count(*) filter (where bajada is null)::int as sin_final, count(*)::int as paginas from p`,
};

const TODO = `${PAGINAS}select ${Object.entries(PREGUNTAS)
	.map(([nombre, consulta]) => `(select coalesce(json_agg(x), '[]') from (${consulta}) x) as ${nombre}`)
	.join(',\n')}`;

/** Recibe el primer día y el último, y devuelve una lista de filas por cada pregunta. */
export async function leer(preguntar, desde, hasta) {
	const [todo] = await preguntar(TODO, [desde, hasta]);
	return { desde, hasta, estreno: ESTRENO, ...todo };
}
