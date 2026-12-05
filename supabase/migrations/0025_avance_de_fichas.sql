-- =====================================================================
-- 0025 — Avance de fichas
-- Blueprint: .claude/PRPs/PRP-011-avance-de-fichas.md
--
--   rondas_de_fichas     "este anio se revisa todo de nuevo": desde que dia
--                        cuentan las confirmaciones de ficha y de cuidado
--   avance_de_fichas()   que le falta a cada familia, calculado en un solo
--                        lugar: para el panel por curso y para los avisos
--                        de la portada de cada familia
--
-- Las confirmaciones no se tocan: siguen siendo solo-agregar (0023, 0024).
-- La ronda decide cuales CUENTAN, no cuales existen.
-- =====================================================================


-- ---------------------------------------------------------------------
-- rondas_de_fichas — Clasificacion: institucional.
-- ---------------------------------------------------------------------

create table public.rondas_de_fichas (
  id          uuid primary key default gen_random_uuid(),
  escuela_id  uuid not null references public.escuelas(id) on delete cascade,
  -- Como la nombra la escuela: "Fichas 2027".
  nombre      text not null check (char_length(btrim(nombre)) between 2 and 80),
  -- Cuentan las confirmaciones hechas desde este dia (en la zona de la escuela).
  desde       date not null,
  -- Una fecha para comunicar, no un cierre: pasado el plazo se sigue confirmando.
  plazo       date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint rondas_de_fichas_plazo_despues check (plazo is null or plazo >= desde),
  constraint rondas_de_fichas_una_por_dia unique (escuela_id, desde)
);

comment on table public.rondas_de_fichas is
  'Clasificacion: institucional. Una vuelta de revision de fichas: desde que dia cuentan las confirmaciones.';

create trigger rondas_de_fichas_updated_at before update on public.rondas_de_fichas
  for each row execute function app.set_updated_at();

alter table public.rondas_de_fichas enable row level security;
revoke all on public.rondas_de_fichas from anon;

-- La leen todos los miembros: una familia necesita saber el plazo.
create policy rondas_de_fichas_select on public.rondas_de_fichas
  for select to authenticated
  using (app.es_miembro(escuela_id));

-- La abren y corrigen administracion y gestion.
create policy rondas_de_fichas_write on public.rondas_de_fichas
  for all to authenticated
  using (app.tiene_rol(escuela_id, array['administracion', 'gestion']::public.rol_escuela[]))
  with check (app.tiene_rol(escuela_id, array['administracion', 'gestion']::public.rol_escuela[]));

create trigger rondas_de_fichas_auditoria
  after insert or update or delete on public.rondas_de_fichas
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- La ronda vigente: la de `desde` mas reciente que ya empezo.
-- ---------------------------------------------------------------------

create or replace function app.ronda_vigente(p_escuela uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.id
  from public.rondas_de_fichas r
  where r.escuela_id = p_escuela and r.desde <= app.hoy_en_escuela(p_escuela)
  order by r.desde desc
  limit 1;
$$;

-- Desde que instante cuentan las confirmaciones. Sin ronda, desde siempre.
create or replace function app.fichas_desde(p_escuela uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select r.desde::timestamp at time zone e.zona_horaria
    from public.rondas_de_fichas r
    join public.escuelas e on e.id = r.escuela_id
    where r.id = app.ronda_vigente(p_escuela)
  ), '-infinity'::timestamptz);
$$;

revoke execute on function app.ronda_vigente(uuid), app.fichas_desde(uuid)
  from public, anon, authenticated;


-- La ronda vigente con el instante desde el que cuenta, para que la
-- aplicacion no tenga que calcular zonas horarias. Vacio si no hay ronda.
create or replace function public.ronda_de_fichas_vigente(p_escuela uuid)
returns table (
  id            uuid,
  nombre        text,
  desde         date,
  plazo         date,
  cuenta_desde  timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.nombre, r.desde, r.plazo, app.fichas_desde(p_escuela)
  from public.rondas_de_fichas r
  where r.id = app.ronda_vigente(p_escuela)
    and app.es_miembro(p_escuela);
$$;

comment on function public.ronda_de_fichas_vigente(uuid) is
  'La ronda de fichas vigente de la escuela y el instante desde el que cuentan las confirmaciones. Para cualquier miembro.';

revoke execute on function public.ronda_de_fichas_vigente(uuid) from public, anon;
grant  execute on function public.ronda_de_fichas_vigente(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- Que le falta a cada familia
--
-- Quien ve familias (administracion, gestion, secretaria) recibe todas las
-- familias activas. Un apoderado, solo las suyas. Cualquier otro, nada.
--
-- No lleva nombres ni nada de salud: ids, y si cada cosa esta o no al dia.
-- Los nombres se piden aparte, por las lecturas que ya se auditan.
-- ---------------------------------------------------------------------
create or replace function public.avance_de_fichas(p_escuela uuid)
returns table (
  familia_id                     uuid,
  -- La ultima confirmacion de la ficha, cuente o no en la ronda.
  ficha_confirmada_en            timestamptz,
  ficha_al_dia                   boolean,
  -- Pendientes y por renovar. Un "no acepto" es una respuesta.
  consentimientos_por_responder  integer,
  -- La escuela pide datos de cuidado y la familia los autorizo.
  cuidado_aplica                 boolean,
  -- Los ninos vigentes: [{ nino_id, grupo_id, cuidado_al_dia }].
  ninos                          jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_todas         boolean := app.ve_familias(p_escuela);
  v_desde         timestamptz;
  v_pide_cuidado  boolean;
begin
  if not v_todas and not app.es_miembro(p_escuela) then
    return;
  end if;

  v_desde := app.fichas_desde(p_escuela);
  v_pide_cuidado := app.escuela_pide(p_escuela, 'cuidado');

  return query
  select
    f.id,
    cf.confirmada_en,
    coalesce(cf.confirmada_en >= v_desde, false),
    (
      select count(*)::integer
      from public.tipos_consentimiento t
      where t.escuela_id = p_escuela and t.activo
        and app.texto_vigente(t.id) is not null
        and not exists (
          select 1
          from (
            select c.otorgado, c.texto_id
            from public.consentimientos c
            where c.familia_id = f.id and c.tipo_id = t.id
            order by c.respondido_en desc
            limit 1
          ) ultima
          where not ultima.otorgado or ultima.texto_id = app.texto_vigente(t.id)
        )
    ),
    v_pide_cuidado and app.consiente(f.id, 'cuidado'),
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'nino_id', n.id,
               'grupo_id', n.grupo_id,
               'cuidado_al_dia', exists (
                 select 1 from public.confirmaciones_de_cuidado cc
                 where cc.nino_id = n.id and cc.confirmada_en >= v_desde
               ))
             order by n.fecha_nacimiento, n.id)
      from public.ninos n
      where n.familia_id = f.id and n.egreso is null
    ), '[]'::jsonb)
  from public.familias f
  left join lateral (
    select x.confirmada_en
    from public.confirmaciones_de_ficha x
    where x.familia_id = f.id
    order by x.confirmada_en desc
    limit 1
  ) cf on true
  where f.escuela_id = p_escuela and f.activa
    and (v_todas or f.id in (select app.familias_del_usuario(p_escuela)));
end;
$$;

comment on function public.avance_de_fichas(uuid) is
  'Que le falta a cada familia: ficha, consentimientos y cuidado de sus hijos, segun la ronda vigente. Todas para quien ve familias; la propia para un apoderado.';

revoke execute on function public.avance_de_fichas(uuid) from public, anon;
grant  execute on function public.avance_de_fichas(uuid) to authenticated;
