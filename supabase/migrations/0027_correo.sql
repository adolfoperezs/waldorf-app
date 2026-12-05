-- =====================================================================
-- 0027 — Correo del sistema y recordatorio de fichas
-- Blueprint: .claude/PRPs/PRP-013-correo-y-recordatorio-de-fichas.md
--
--   app.claves_de_tarea      la huella de la clave de cada tarea programada
--   correos                  la cola y el registro de envios
--   rondas_de_fichas         + recordar_cada_dias
--   recordar_fichas()        "recordar ahora", para administracion y gestion
--   tarea_recordatorios()    lo que la tarea diaria encola por las rondas
--   tarea_correos_tomar()    lo que la tarea diaria se lleva para enviar
--   tarea_correos_marcar()   como le fue con cada uno
--
-- La tarea diaria no atiende a ningun usuario y aun asi no usa la llave de
-- servicio: habla con la base por tres funciones que exigen una clave propia,
-- que solo sirve para leer la cola y marcar envios.
-- =====================================================================


-- ---------------------------------------------------------------------
-- La clave de las tareas programadas (esquema app: sin API)
--
-- La base guarda la huella, nunca la clave. La carga quien administra la
-- base, una vez (docs/SETUP.md). Sin fila, ninguna tarea pasa.
-- ---------------------------------------------------------------------

create table app.claves_de_tarea (
  tarea       text primary key check (tarea ~ '^[a-z_]{3,40}$'),
  huella      text not null check (huella ~ '^[0-9a-f]{64}$'),
  updated_at  timestamptz not null default now()
);

comment on table app.claves_de_tarea is
  'Huella sha-256 de la clave de cada tarea programada. Sin API. La clave vive en el entorno de la aplicacion.';

alter table app.claves_de_tarea enable row level security;
revoke all on app.claves_de_tarea from public, anon, authenticated;

-- Se llama a mano, como postgres. Recibe la huella y no la clave, para que
-- la clave no pase por una consulta ni quede en un registro.
create or replace function app.fijar_clave_de_tarea(p_tarea text, p_huella text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into app.claves_de_tarea (tarea, huella)
  values (p_tarea, lower(p_huella))
  on conflict (tarea) do update set huella = excluded.huella, updated_at = now();
$$;

revoke execute on function app.fijar_clave_de_tarea(text, text) from public, anon, authenticated;

create or replace function app.es_tarea(p_tarea text, p_clave text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(char_length(p_clave) >= 32, false)
     and exists (
       select 1 from app.claves_de_tarea c
       where c.tarea = p_tarea
         and c.huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')
     );
$$;

revoke execute on function app.es_tarea(text, text) from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- La ronda dice si se recuerda sola
-- ---------------------------------------------------------------------

alter table public.rondas_de_fichas
  add column recordar_cada_dias smallint
    check (recordar_cada_dias is null or recordar_cada_dias between 2 and 30);

comment on column public.rondas_de_fichas.recordar_cada_dias is
  'Cada cuantos dias recordar por correo a las familias con pendientes. Null: la ronda no recuerda sola.';


-- ---------------------------------------------------------------------
-- El avance de todas las familias, sin mirar quien llama.
--
-- Es el calculo de 0025, movido aqui para que tambien lo use la tarea.
-- avance_de_fichas() sigue decidiendo a quien le muestra que.
-- ---------------------------------------------------------------------

create or replace function app.avance_de_familias(p_escuela uuid)
returns table (
  familia_id                     uuid,
  ficha_confirmada_en            timestamptz,
  ficha_al_dia                   boolean,
  consentimientos_por_responder  integer,
  cuidado_aplica                 boolean,
  ninos                          jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_desde         timestamptz := app.fichas_desde(p_escuela);
  v_pide_cuidado  boolean := app.escuela_pide(p_escuela, 'cuidado');
begin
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
  where f.escuela_id = p_escuela and f.activa;
end;
$$;

revoke execute on function app.avance_de_familias(uuid) from public, anon, authenticated;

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
  v_todas  boolean := app.ve_familias(p_escuela);
begin
  if not v_todas and not app.es_miembro(p_escuela) then
    return;
  end if;

  return query
  select a.familia_id, a.ficha_confirmada_en, a.ficha_al_dia,
         a.consentimientos_por_responder, a.cuidado_aplica, a.ninos
  from app.avance_de_familias(p_escuela) a
  where v_todas or a.familia_id in (select app.familias_del_usuario(p_escuela));
end;
$$;


-- ---------------------------------------------------------------------
-- ¿A esta persona se le puede escribir por esta escuela?
-- Miembro vigente de una escuela activa, con correo, no suspendida. Y nunca
-- una cuenta de demostracion: sus direcciones no existen.
-- ---------------------------------------------------------------------
create or replace function app.recibe_correo(p_escuela uuid, p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1
      from public.membresias m
      join public.escuelas e on e.id = m.escuela_id and e.activa
      where m.escuela_id = p_escuela and m.perfil_id = p_perfil
        and m.activa and m.desde <= current_date
        and (m.hasta is null or m.hasta >= current_date)
    )
    and exists (select 1 from auth.users u where u.id = p_perfil and u.email is not null)
    and not exists (select 1 from app.cuentas_suspendidas s where s.perfil_id = p_perfil)
    and not exists (select 1 from app.cuentas_demo d where d.perfil_id = p_perfil);
$$;

revoke execute on function app.recibe_correo(uuid, uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Las personas a las que hoy se les podria recordar la ficha, y que les
-- falta. Una persona de dos familias aparece una vez.
-- ---------------------------------------------------------------------
create or replace function app.pendientes_de_fichas(p_escuela uuid)
returns table (perfil_id uuid, ficha boolean, consentimientos boolean, cuidado boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select x.perfil_id, x.ficha, x.consentimientos, x.cuidado
  from (
    select m.perfil_id,
           bool_or(not a.ficha_al_dia) as ficha,
           bool_or(a.consentimientos_por_responder > 0) as consentimientos,
           bool_or(a.cuidado_aplica and exists (
             select 1 from jsonb_array_elements(a.ninos) n
             where not (n ->> 'cuidado_al_dia')::boolean
           )) as cuidado
    from app.avance_de_familias(p_escuela) a
    join public.familia_miembros m on m.familia_id = a.familia_id
    where app.recibe_correo(p_escuela, m.perfil_id)
    group by m.perfil_id
  ) x
  where x.ficha or x.consentimientos or x.cuidado;
$$;

revoke execute on function app.pendientes_de_fichas(uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- correos — Clasificacion: PERSONAL.
-- La cola y el registro de lo que el sistema envia. No guarda la direccion
-- ni el texto: a quien, por que, y los datos minimos para armarlo.
-- ---------------------------------------------------------------------

create table public.correos (
  id            uuid primary key default gen_random_uuid(),
  escuela_id    uuid not null references public.escuelas(id) on delete cascade,
  perfil_id     uuid not null references public.perfiles(id) on delete cascade,
  -- Que plantilla del codigo lo arma. No es vocabulario de la escuela.
  motivo        text not null check (motivo in ('recordatorio_de_fichas')),
  -- A que se refiere: en un recordatorio, la ronda.
  referencia    uuid,
  -- Lo minimo para armar el texto. En un recordatorio: que pasos faltan.
  datos         jsonb not null default '{}'::jsonb,
  estado        text not null default 'pendiente'
                check (estado in ('pendiente', 'enviando', 'enviado', 'fallido', 'vencido', 'cancelado')),
  intentos      smallint not null default 0,
  -- Quien lo pidio. Null: la tarea diaria.
  encolado_por  uuid references public.perfiles(id) on delete set null,
  -- Un recordatorio que no pudo salir en dos dias ya no sirve.
  vence_en      timestamptz not null,
  tomado_en     timestamptz,
  enviado_en    timestamptz,
  -- Un codigo corto del despacho. Nunca el mensaje del servidor de correo.
  error         text check (error is null or error ~ '^[a-z_]{2,40}$'),
  created_at    timestamptz not null default now()
);

comment on table public.correos is
  'Clasificacion: PERSONAL. Cola y registro de los correos del sistema. Sin direccion ni texto. Solo la escriben las funciones.';

create index correos_estado_idx on public.correos (estado, created_at);
create index correos_escuela_idx on public.correos (escuela_id, motivo, referencia);
create index correos_perfil_idx on public.correos (perfil_id, motivo, referencia);

alter table public.correos enable row level security;
revoke all on public.correos from anon, authenticated;
grant select on public.correos to authenticated;

-- La ven administracion y gestion. Nadie la escribe por la API.
create policy correos_select on public.correos
  for select to authenticated
  using (app.tiene_rol(escuela_id, array['administracion', 'gestion']::public.rol_escuela[]));

-- Solo el alta, y solo metadatos: que se pidio un correo, para quien y quien
-- lo pidio. Los cambios de estado son del despacho y viven en la propia fila.
create trigger correos_auditoria
  after insert on public.correos
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- Encolar los recordatorios de una escuela.
--
-- p_cada_dias: no se le vuelve a escribir a quien recibio uno hace menos.
-- p_por: quien lo pide. Null es la tarea diaria, que ademas espera esos
--        dias desde el inicio de la ronda y respeta el tope de 6.
-- ---------------------------------------------------------------------
create or replace function app.encolar_recordatorios(
  p_escuela uuid, p_cada_dias integer, p_por uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ronda  public.rondas_de_fichas%rowtype;
  v_n      integer;
begin
  select r.* into v_ronda
  from public.rondas_de_fichas r
  where r.id = app.ronda_vigente(p_escuela);

  if v_ronda.id is null then
    return 0;
  end if;
  if p_por is null and v_ronda.desde > app.hoy_en_escuela(p_escuela) - p_cada_dias then
    return 0;
  end if;

  insert into public.correos (escuela_id, perfil_id, motivo, referencia, datos, encolado_por, vence_en)
  select p_escuela, p.perfil_id, 'recordatorio_de_fichas', v_ronda.id,
         jsonb_build_object('ficha', p.ficha, 'consentimientos', p.consentimientos, 'cuidado', p.cuidado),
         p_por, now() + interval '2 days'
  from app.pendientes_de_fichas(p_escuela) p
  where not exists (
      select 1 from public.correos c
      where c.perfil_id = p.perfil_id and c.escuela_id = p_escuela
        and c.motivo = 'recordatorio_de_fichas' and c.referencia = v_ronda.id
        and (
          c.estado in ('pendiente', 'enviando')
          -- "Hace menos de N dias", con medio dia de holgura: la tarea no
          -- corre todos los dias a la misma hora exacta.
          or (c.estado = 'enviado'
              and c.enviado_en > now() - make_interval(days => p_cada_dias) + interval '12 hours')
        )
    )
    and (
      p_por is not null
      or (select count(*) from public.correos c
          where c.perfil_id = p.perfil_id and c.escuela_id = p_escuela
            and c.motivo = 'recordatorio_de_fichas' and c.referencia = v_ronda.id
            and c.estado = 'enviado' and c.encolado_por is null) < 6
    );

  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function app.encolar_recordatorios(uuid, integer, uuid) from public, anon, authenticated;


-- "Recordar ahora": administracion y gestion. A lo mas uno por persona al dia.
create or replace function public.recordar_fichas(p_escuela uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.tiene_rol(p_escuela, array['administracion', 'gestion']::public.rol_escuela[]) then
    raise exception 'Solo administracion y gestion envian recordatorios' using errcode = '42501';
  end if;
  return app.encolar_recordatorios(p_escuela, 1, auth.uid());
end;
$$;

comment on function public.recordar_fichas(uuid) is
  'Encola un recordatorio de fichas para cada persona con cuenta de una familia con pendientes. Devuelve cuantos.';

revoke execute on function public.recordar_fichas(uuid) from public, anon;
grant  execute on function public.recordar_fichas(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- Las tres funciones de la tarea. Las puede llamar cualquiera: lo que
-- abre la puerta es la clave, no la sesion (la tarea no tiene sesion).
-- ---------------------------------------------------------------------

-- Lo que las rondas piden recordar hoy, en todas las escuelas.
create or replace function public.tarea_recordatorios(p_clave text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total  integer := 0;
  r        record;
begin
  if not app.es_tarea('correos', p_clave) then
    raise exception 'Clave de tarea invalida' using errcode = '42501';
  end if;

  for r in
    select x.escuela_id, x.recordar_cada_dias
    from public.rondas_de_fichas x
    join public.escuelas e on e.id = x.escuela_id and e.activa
    where x.recordar_cada_dias is not null
      and x.id = app.ronda_vigente(x.escuela_id)
  loop
    v_total := v_total + app.encolar_recordatorios(r.escuela_id, r.recordar_cada_dias, null);
  end loop;

  return v_total;
end;
$$;

-- Ordena la cola y entrega lo que hay que enviar ahora.
create or replace function public.tarea_correos_tomar(p_clave text, p_limite integer default 40)
returns table (
  id       uuid,
  para     text,
  nombre   text,
  escuela  text,
  slug     text,
  idioma   text,
  motivo   text,
  datos    jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.es_tarea('correos', p_clave) then
    raise exception 'Clave de tarea invalida' using errcode = '42501';
  end if;

  -- Lo viejo se va: la cola no es un archivo.
  delete from public.correos c where c.created_at < now() - interval '180 days';

  -- Un envio que quedo a medias (la tarea se corto) vuelve a la cola.
  update public.correos c
  set estado = case when c.intentos >= 3 then 'fallido' else 'pendiente' end,
      error  = case when c.intentos >= 3 then 'sin_respuesta' else c.error end
  where c.estado = 'enviando' and c.tomado_en < now() - interval '30 minutes';

  update public.correos c
  set estado = 'vencido'
  where c.estado = 'pendiente' and c.vence_en < now();

  -- Un recordatorio que ya no hace falta: cambio la ronda, la familia se
  -- puso al dia, o a esa persona ya no se le escribe.
  update public.correos c
  set estado = 'cancelado'
  where c.estado = 'pendiente' and c.motivo = 'recordatorio_de_fichas'
    and (
      c.referencia is distinct from app.ronda_vigente(c.escuela_id)
      or not exists (
        select 1 from app.pendientes_de_fichas(c.escuela_id) p
        where p.perfil_id = c.perfil_id
      )
    );

  return query
  with tomados as (
    select c.id
    from public.correos c
    where c.estado = 'pendiente'
    order by c.created_at, c.id
    limit greatest(1, least(coalesce(p_limite, 40), 200))
    for update skip locked
  ),
  marcados as (
    update public.correos c
    set estado = 'enviando', tomado_en = now(), intentos = c.intentos + 1
    from tomados t
    where c.id = t.id
    returning c.id, c.escuela_id, c.perfil_id, c.motivo, c.referencia, c.datos
  )
  select m.id, u.email::text, p.nombre_completo, e.nombre, e.slug, e.idioma, m.motivo,
         m.datos || case
           when m.motivo = 'recordatorio_de_fichas'
           then jsonb_build_object('ronda', r.nombre, 'plazo', r.plazo)
           else '{}'::jsonb
         end
  from marcados m
  join auth.users u on u.id = m.perfil_id
  join public.perfiles p on p.id = m.perfil_id
  join public.escuelas e on e.id = m.escuela_id
  left join public.rondas_de_fichas r on r.id = m.referencia;
end;
$$;

-- Como le fue a la tarea con un correo que se llevo.
create or replace function public.tarea_correos_marcar(
  p_clave text, p_id uuid, p_enviado boolean, p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.es_tarea('correos', p_clave) then
    raise exception 'Clave de tarea invalida' using errcode = '42501';
  end if;

  update public.correos c
  set estado = case
                 when p_enviado then 'enviado'
                 when c.intentos >= 3 then 'fallido'
                 else 'pendiente'
               end,
      enviado_en = case when p_enviado then now() end,
      error = case
                when p_enviado then null
                when p_error ~ '^[a-z_]{2,40}$' then p_error
                else 'error'
              end
  where c.id = p_id and c.estado = 'enviando';
end;
$$;

comment on function public.tarea_recordatorios(text) is
  'Tarea diaria: encola los recordatorios que piden las rondas. Exige la clave de la tarea.';
comment on function public.tarea_correos_tomar(text, integer) is
  'Tarea diaria: ordena la cola y entrega los correos por enviar, con la direccion. Exige la clave de la tarea.';
comment on function public.tarea_correos_marcar(text, uuid, boolean, text) is
  'Tarea diaria: registra si un correo salio. Exige la clave de la tarea.';

revoke execute on function public.tarea_recordatorios(text),
                           public.tarea_correos_tomar(text, integer),
                           public.tarea_correos_marcar(text, uuid, boolean, text)
  from public;
grant  execute on function public.tarea_recordatorios(text),
                           public.tarea_correos_tomar(text, integer),
                           public.tarea_correos_marcar(text, uuid, boolean, text)
  to anon, authenticated;
