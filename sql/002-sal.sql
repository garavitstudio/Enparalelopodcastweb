-- Lo que añade la medición de visitas a 001-metricas.sql. No hay que aplicarlo a mano: lo crea
-- api/registrar.mjs la primera vez que guarda algo (salDeHoy).

-- La sal con la que se calculan los códigos de cada día. Una sola fila: la de hoy se escribe encima de
-- la de ayer, y con ella se pierde la posibilidad de rehacer los códigos de ayer.
create table if not exists metricas.sal (
  unica boolean primary key check (unica),
  dia   date not null,
  valor text not null
);

-- Los formularios enviados: cuántos cada día y de cuáles. Sin hora, página, origen ni sesión, a
-- propósito: con eso y la hora del correo se sabría quién hizo una visita.
create table if not exists metricas.envios (
  dia        date,
  formulario text,
  cuantos    integer not null,
  primary key (dia, formulario)
);
