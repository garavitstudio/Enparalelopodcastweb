/**
 * Las preguntas que se le hacen a la medición, con las reglas que hacen que no mientan.
 *
 * - Una «página abierta» es una sesión con su vista. Lo que llegue sin ella no cuenta en ningún reparto: así
 *   ningún porcentaje puede pasar del 100 %.
 * - Una «visita» son las páginas del mismo código con menos de media hora entre dejar una y abrir la siguiente.
 * - Una «persona» es un navegador en una red durante un día: es aproximado, y entre días no se puede juntar.
 *   Sumar días es sumar «personas de cada día».
 * - De dónde viene una visita lo dice su primera página. «interno» en esa primera es alguien que seguía de antes.
 * - Los segundos, siempre la mediana: una media la dispara uno que se dejó la página abierta.
 * - Todo en hora de Madrid. Los días que se piden, los dos incluidos.
 * - Fuera lo de antes del estreno (pruebas de septiembre) y lo que se abre con ?de=prueba.
 */

export const ESTRENO = '2026-12-26';

const PAGINAS = `
with v as (
  select distinct on (sesion) sesion, huella, pagina, dispositivo, coalesce(origen, 'directo') as origen, ts
  from metricas.eventos
  where tipo = 'vista' and borrado_en is null and sesion is not null and huella is not null and pagina <> '/desconocida'
    and ts >= timestamp '${ESTRENO}' at time zone 'Europe/Madrid'
  order by sesion, ts, id
), r as (
  select sesion, max(ts) as fin,
    max(valor) filter (where tipo = 'salida') as segundos,
    max(valor) filter (where tipo = 'scroll') as bajada,
    max(valor) filter (where tipo = 'audio') as oido
  from metricas.eventos where borrado_en is null and sesion is not null group by sesion
), j as (
  select v.*, (v.ts at time zone 'Europe/Madrid')::date as dia, r.segundos, r.oido,
    case when r.segundos is null and r.bajada is null then null else coalesce(r.bajada, 0) end as bajada,
    max(r.fin) over (partition by v.huella order by v.ts, v.sesion rows between unbounded preceding and 1 preceding) as antes
  from v join r using (sesion)
  where v.origen <> 'prueba'
), todas as (
  select sesion, huella, pagina, dispositivo, origen, ts, dia, segundos, bajada, oido,
    huella || '-' || count(*) filter (where antes is null or ts > antes + interval '30 minutes') over (partition by huella order by ts, sesion) as visita
  from j
), p as (select * from todas where dia between $1::date and $2::date)
`;

/** Cada una recibe el primer día y el último. La primera página de una persona o de una visita se busca en todo, no solo en esos días. */
export const PREGUNTAS = {
	dias: `${PAGINAS}, a as (
    select min(dia) as dia, 1 as persona, 0 as visita, 0 as pagina from todas group by huella
    union all select min(dia), 0, 1, 0 from todas group by visita
    union all select dia, 0, 0, 1 from todas)
  select dia::text, sum(persona)::int as personas, sum(visita)::int as visitas, sum(pagina)::int as paginas
  from a where dia between $1::date and $2::date group by dia order by dia`,

	resumen: `${PAGINAS}, visitas as (select visita, count(*)::int as paginas, max(dispositivo) as aparato, sum(segundos)::int as segundos, bool_or(bajada > 25 or segundos >= 5) as hace_algo
    from todas group by visita having min(dia) between $1::date and $2::date)
  select count(*)::int as visitas,
    round(percentile_cont(0.5) within group (order by segundos))::int as segundos,
    round(avg(paginas), 1)::float as paginas_por_visita,
    count(*) filter (where aparato = 'movil')::int as movil, count(*) filter (where aparato = 'tableta')::int as tableta,
    count(*) filter (where aparato = 'ordenador')::int as ordenador, count(*) filter (where hace_algo)::int as con_senal
  from visitas`,

	origenes: `${PAGINAS} select origen, count(*)::int as visitas
  from (select distinct on (visita) visita, origen, dia from todas order by visita, ts, sesion) x
  where dia between $1::date and $2::date group by origen order by visitas desc, origen`,

	episodios: `${PAGINAS} select p.pagina, count(distinct p.huella)::int as personas, count(*)::int as veces,
    count(distinct p.huella) filter (where x.pone)::int as lo_ponen, count(distinct p.huella) filter (where x.va)::int as se_van_a_oirlo,
    round(percentile_cont(0.5) within group (order by p.segundos))::int as segundos
  from p left join lateral (
    select bool_or(e.tipo = 'video') as pone, bool_or(e.tipo = 'plataforma' and e.etiqueta <> 'instagram' and e.etiqueta not like '%-programa') as va
    from metricas.eventos e where e.sesion = p.sesion and e.tipo in ('video', 'plataforma') and e.borrado_en is null) x on true
  where p.pagina like '/episodios/%' group by p.pagina order by personas desc, veces desc, p.pagina`,

	videos: `${PAGINAS} select e.etiqueta as video, count(distinct p.huella)::int as personas
  from metricas.eventos e join p using (sesion) where e.tipo = 'video' and e.borrado_en is null group by 1 order by 2 desc, 1`,

	paginas: `${PAGINAS} select pagina, count(distinct huella)::int as personas, count(*)::int as veces,
    round(percentile_cont(0.5) within group (order by segundos))::int as segundos, count(bajada)::int as con_final,
    count(*) filter (where bajada >= 50)::int as mitad, count(*) filter (where bajada >= 100)::int as entera
  from p group by pagina order by personas desc, veces desc, pagina`,

	secciones: `${PAGINAS}, l as (
    select p.sesion, (array_agg(e.etiqueta order by e.valor desc, e.id desc))[1] as hasta from metricas.eventos e join p using (sesion)
    where p.pagina = '/' and e.tipo = 'scroll' and e.etiqueta is not null and e.borrado_en is null group by p.sesion)
  select hasta as seccion, count(*)::int as aqui from l group by 1 order by 2 desc, 1`,

	salidas: `${PAGINAS} select e.etiqueta as adonde, count(distinct p.huella)::int as personas
  from metricas.eventos e join p using (sesion) where e.tipo = 'plataforma' and e.borrado_en is null group by 1 order by 2 desc, 1`,

	pulsan: `${PAGINAS} select p.pagina, e.etiqueta as que, count(distinct p.huella)::int as personas, count(*)::int as veces
  from metricas.eventos e join p using (sesion)
  where e.tipo = 'clic' and e.borrado_en is null and e.etiqueta is not null and e.etiqueta <> 'fondo' group by 1, 2 order by 3 desc, 4 desc, 1, 2 limit 40`,

	audio: `${PAGINAS} select count(distinct visita)::int as les_suena, count(distinct visita) filter (where pulsa)::int as le_dan, round(percentile_cont(0.5) within group (order by oido))::int as oyen
  from (select p.visita, p.oido, exists (select 1 from metricas.eventos e where e.sesion = p.sesion and e.tipo = 'clic' and e.etiqueta = 'Reproducir' and e.borrado_en is null) as pulsa
    from p where p.oido is not null and p.pagina = '/') x`,

	formularios: `select formulario, sum(cuantos)::int as enviados from metricas.envios
  where dia between $1::date and $2::date and dia >= date '${ESTRENO}' group by 1 order by 2 desc, 1`,

	salud: `${PAGINAS} select (select (max(ts) at time zone 'Europe/Madrid')::date::text from metricas.eventos where tipo = 'vista' and borrado_en is null) as ultima,
    count(*) filter (where bajada is null)::int as sin_final, count(*)::int as paginas from p`,
};

/** Todas, de una en una: la misma conexión con varias a la vez se ha quedado colgada en otro proyecto. */
export async function leer(preguntar, desde, hasta) {
	const todo = { desde, hasta, estreno: ESTRENO };
	for (const [nombre, consulta] of Object.entries(PREGUNTAS)) todo[nombre] = await preguntar(consulta, [desde, hasta]);
	return todo;
}
