-- =====================================================================
-- 0012 — Administracion de la plataforma
-- Blueprint: .claude/PRPs/PRP-005-administracion-de-plataforma.md
--
-- Quien opera el SaaS necesita ver y gobernar lo que pasa ENTRE escuelas.
-- Es el unico rol que cruza la frontera de tenant, asi que:
--
-- 1. No lee por dentro los datos de una escuela. Ve cuentas, roles y
--    conteos. Para entrar a una escuela se asigna un rol en ella, y eso
--    queda en la auditoria de ESA escuela.
-- 2. Todo pasa por funciones plataforma_* que comprueban
--    app.es_admin_plataforma() y registran cada accion. Ninguna politica de
--    RLS se relaja. Sin service_role.
-- 3. El estado de plataforma vive en el esquema `app`, que la API no
--    expone. No son tablas de dominio. En `perfiles` no podian ir: cada
--    persona puede actualizar su propia fila.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Estado de plataforma (esquema app: sin API, sin privilegios)
-- ---------------------------------------------------------------------

create table app.administradores_plataforma (
  perfil_id     uuid primary key references public.perfiles(id) on delete cascade,
  agregado_por  uuid references public.perfiles(id) on delete set null,
  created_at    timestamptz not null default now()
);

create table app.cuentas_suspendidas (
  perfil_id       uuid primary key references public.perfiles(id) on delete cascade,
  motivo          text check (motivo is null or char_length(motivo) <= 300),
  suspendida_por  uuid references public.perfiles(id) on delete set null,
  created_at      timestamptz not null default now()
);

-- RLS activado y SIN politicas: nadie las toca por SQL directo. Solo las
-- funciones definer de abajo.
alter table app.administradores_plataforma enable row level security;
alter table app.cuentas_suspendidas        enable row level security;
revoke all on app.administradores_plataforma from public, anon, authenticated;
revoke all on app.cuentas_suspendidas        from public, anon, authenticated;

-- El primer administrador de la plataforma es quien creo la primera escuela.
insert into app.administradores_plataforma (perfil_id)
select m.perfil_id
from public.membresias m
where m.rol = 'administracion'
order by m.created_at
limit 1;


create or replace function app.esta_suspendida()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from app.cuentas_suspendidas s where s.perfil_id = auth.uid()
  );
$$;

create or replace function app.es_admin_plataforma()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from app.administradores_plataforma a where a.perfil_id = auth.uid()
  )
  and not app.esta_suspendida();
$$;

revoke execute on function app.esta_suspendida(), app.es_admin_plataforma() from public, anon;
grant  execute on function app.esta_suspendida(), app.es_admin_plataforma() to authenticated;


-- ---------------------------------------------------------------------
-- Suspension de cuentas y baja de escuelas
--
-- De estas tres funciones cuelgan todas las politicas del sistema. Con dos
-- condiciones mas, una cuenta suspendida deja de ser miembro de todo y una
-- escuela dada de baja deja de existir para sus miembros. Sin tocar una
-- sola politica.
-- ---------------------------------------------------------------------

create or replace function app.escuelas_del_usuario()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct m.escuela_id
  from public.membresias m
  join public.escuelas e on e.id = m.escuela_id and e.activa
  where m.perfil_id = auth.uid()
    and m.activa
    and m.desde <= current_date
    and (m.hasta is null or m.hasta >= current_date)
    and not app.esta_suspendida();
$$;

create or replace function app.es_miembro(p_escuela uuid)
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
    where m.escuela_id = p_escuela
      and m.perfil_id = auth.uid()
      and m.activa
      and m.desde <= current_date
      and (m.hasta is null or m.hasta >= current_date)
  )
  and not app.esta_suspendida();
$$;

create or replace function app.tiene_rol(
  p_escuela uuid,
  p_roles   public.rol_escuela[]
)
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
    where m.escuela_id = p_escuela
      and m.perfil_id = auth.uid()
      and m.rol = any(p_roles)
      and m.activa
      and m.desde <= current_date
      and (m.hasta is null or m.hasta >= current_date)
  )
  and not app.esta_suspendida();
$$;


-- Una cuenta suspendida tampoco crea escuelas. El resto, igual que en 0001.
create or replace function public.crear_escuela(
  p_slug         text,
  p_nombre       text,
  p_pais         char(2) default 'CL',
  p_zona_horaria text    default 'America/Santiago',
  p_idioma       text    default 'es',
  p_moneda       char(3) default 'CLP',
  p_hemisferio   text    default 'sur'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor   uuid := auth.uid();
  v_escuela uuid;
begin
  if v_actor is null then
    raise exception 'Se requiere una sesion iniciada para crear una escuela'
      using errcode = '42501';
  end if;

  if app.esta_suspendida() then
    raise exception 'Esta cuenta esta suspendida' using errcode = '42501';
  end if;

  if not exists (select 1 from public.perfiles pe where pe.id = v_actor) then
    raise exception 'El perfil del usuario no existe'
      using errcode = '42501';
  end if;

  insert into public.escuelas (
    slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio
  )
  values (
    lower(btrim(p_slug)), btrim(p_nombre), upper(p_pais), p_zona_horaria,
    p_idioma, upper(p_moneda), p_hemisferio
  )
  returning id into v_escuela;

  insert into public.membresias (escuela_id, perfil_id, rol)
  values (v_escuela, v_actor, 'administracion');

  return v_escuela;
end;
$$;


-- ---------------------------------------------------------------------
-- Bitacora de la plataforma
--
-- Cada accion de plataforma deja una fila en auditoria. Si toca una escuela
-- lleva su escuela_id, y entonces la ve tambien la administracion de esa
-- escuela (auditoria_select): asi no hay puerta trasera invisible.
-- ---------------------------------------------------------------------

create or replace function app.registrar_plataforma(
  p_accion   text,
  p_registro uuid  default null,
  p_escuela  uuid  default null,
  p_datos    jsonb default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.auditoria (escuela_id, tabla, registro_id, operacion, actor, datos_despues)
  values (p_escuela, 'plataforma', p_registro, p_accion, auth.uid(), p_datos);
$$;

revoke execute on function app.registrar_plataforma(text, uuid, uuid, jsonb)
  from public, anon, authenticated;

-- Exigir el rol, en un solo lugar.
create or replace function app.exigir_admin_plataforma()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.es_admin_plataforma() then
    raise exception 'Solo la administracion de la plataforma' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function app.exigir_admin_plataforma() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Lecturas
-- A quien no es administracion de plataforma le devuelven vacio, como el
-- resto del sistema: cero filas, no un error.
-- ---------------------------------------------------------------------

create or replace function public.soy_admin_plataforma()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.es_admin_plataforma();
$$;

-- Escuelas con conteos. Conteos, no contenido.
create or replace function public.plataforma_escuelas()
returns table (
  id          uuid,
  slug        text,
  nombre      text,
  pais        text,
  activa      boolean,
  creada      timestamptz,
  miembros    int,
  familias    int,
  ninos       int,
  grupos      int,
  soy_miembro boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id, e.slug, e.nombre, e.pais::text, e.activa, e.created_at,
    (select count(distinct m.perfil_id) from public.membresias m
      where m.escuela_id = e.id and m.activa)::int,
    (select count(*) from public.familias f where f.escuela_id = e.id and f.activa)::int,
    (select count(*) from public.ninos n where n.escuela_id = e.id and n.egreso is null)::int,
    (select count(*) from public.grupos g where g.escuela_id = e.id and g.activo)::int,
    exists (select 1 from public.membresias m
             where m.escuela_id = e.id and m.perfil_id = auth.uid() and m.activa)
  from public.escuelas e
  where app.es_admin_plataforma()
  order by e.created_at;
$$;

-- Personas con sus roles. Lleva correos: cada consulta queda en la bitacora.
create or replace function public.plataforma_personas()
returns table (
  perfil_id       uuid,
  nombre          text,
  email           text,
  creada          timestamptz,
  ultimo_ingreso  timestamptz,
  suspendida      boolean,
  motivo          text,
  es_admin        boolean,
  membresias      jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.es_admin_plataforma() then
    return;
  end if;

  perform app.registrar_plataforma('CONSULTAR_PERSONAS');

  return query
    select
      p.id,
      p.nombre_completo,
      p.email,
      p.created_at,
      u.last_sign_in_at,
      s.perfil_id is not null,
      s.motivo,
      a.perfil_id is not null,
      coalesce(
        (select jsonb_agg(jsonb_build_object(
                  'id', m.id, 'escuela_id', e.id, 'escuela', e.nombre,
                  'rol', m.rol, 'activa', m.activa and e.activa)
                order by e.nombre, m.rol)
         from public.membresias m
         join public.escuelas e on e.id = m.escuela_id
         where m.perfil_id = p.id),
        '[]'::jsonb)
    from public.perfiles p
    left join auth.users u on u.id = p.id
    left join app.cuentas_suspendidas s on s.perfil_id = p.id
    left join app.administradores_plataforma a on a.perfil_id = p.id
    order by p.nombre_completo;
end;
$$;

-- La bitacora: quien hizo que y cuando. Sin el contenido de las filas.
create or replace function public.plataforma_bitacora(p_limite int default 100)
returns table (
  ocurrido_en  timestamptz,
  escuela      text,
  tabla        text,
  operacion    text,
  actor        text
)
language sql
stable
security definer
set search_path = ''
as $$
  select au.ocurrido_en, e.nombre, au.tabla, au.operacion, p.nombre_completo
  from public.auditoria au
  left join public.escuelas e on e.id = au.escuela_id
  left join public.perfiles p on p.id = au.actor
  where app.es_admin_plataforma()
  order by au.ocurrido_en desc
  limit least(greatest(coalesce(p_limite, 100), 1), 500);
$$;


-- ---------------------------------------------------------------------
-- Acciones
-- ---------------------------------------------------------------------

create or replace function public.plataforma_suspender(p_perfil uuid, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();
  if p_perfil = auth.uid() then
    raise exception 'Nadie se suspende a si mismo' using errcode = '22023';
  end if;

  insert into app.cuentas_suspendidas (perfil_id, motivo, suspendida_por)
  values (p_perfil, nullif(btrim(p_motivo), ''), auth.uid())
  on conflict (perfil_id) do update
    set motivo = excluded.motivo, suspendida_por = excluded.suspendida_por;

  perform app.registrar_plataforma('SUSPENDER_CUENTA', p_perfil);
end;
$$;

create or replace function public.plataforma_reactivar(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();
  delete from app.cuentas_suspendidas where perfil_id = p_perfil;
  perform app.registrar_plataforma('REACTIVAR_CUENTA', p_perfil);
end;
$$;

-- Dar de baja o reactivar una escuela. No borra nada.
create or replace function public.plataforma_estado_escuela(p_escuela uuid, p_activa boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();
  update public.escuelas set activa = p_activa where id = p_escuela;
  if not found then
    raise exception 'Esa escuela no existe' using errcode = 'P0002';
  end if;
  perform app.registrar_plataforma(
    case when p_activa then 'REACTIVAR_ESCUELA' else 'DAR_DE_BAJA_ESCUELA' end,
    p_escuela, p_escuela);
end;
$$;

-- Asignar un rol en una escuela. Asi es tambien como la administracion de
-- plataforma entra a una escuela: a la vista, en la auditoria de esa escuela.
create or replace function public.plataforma_asignar_rol(
  p_perfil  uuid,
  p_escuela uuid,
  p_rol     public.rol_escuela
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();

  insert into public.membresias (escuela_id, perfil_id, rol)
  values (p_escuela, p_perfil, p_rol)
  on conflict (escuela_id, perfil_id, rol)
  do update set activa = true, hasta = null;

  perform app.registrar_plataforma('ASIGNAR_ROL', p_perfil, p_escuela,
    jsonb_build_object('rol', p_rol));
end;
$$;

create or replace function public.plataforma_quitar_rol(p_membresia uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_m public.membresias%rowtype;
begin
  perform app.exigir_admin_plataforma();

  update public.membresias set activa = false where id = p_membresia
  returning * into v_m;
  if not found then
    raise exception 'Esa membresia no existe' using errcode = 'P0002';
  end if;

  perform app.registrar_plataforma('QUITAR_ROL', v_m.perfil_id, v_m.escuela_id,
    jsonb_build_object('rol', v_m.rol));
end;
$$;

create or replace function public.plataforma_admin_agregar(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();
  insert into app.administradores_plataforma (perfil_id, agregado_por)
  values (p_perfil, auth.uid())
  on conflict (perfil_id) do nothing;
  perform app.registrar_plataforma('AGREGAR_ADMIN_PLATAFORMA', p_perfil);
end;
$$;

-- Nadie se quita a si mismo: asi siempre queda al menos una persona.
create or replace function public.plataforma_admin_quitar(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.exigir_admin_plataforma();
  if p_perfil = auth.uid() then
    raise exception 'Nadie se quita a si mismo' using errcode = '22023';
  end if;
  delete from app.administradores_plataforma where perfil_id = p_perfil;
  perform app.registrar_plataforma('QUITAR_ADMIN_PLATAFORMA', p_perfil);
end;
$$;


-- ---------------------------------------------------------------------
-- exportar_escuela — el respaldo
--
-- Todas las tablas de dominio de UNA escuela, en JSON. Recorre el catalogo:
-- una tabla nueva con escuela_id entra sola al respaldo, sin tocar esto.
--
-- La puede pedir la administracion de plataforma y la administracion de la
-- propia escuela: una escuela puede llevarse sus datos cuando quiera
-- (docs/PRIVACY.md, Portabilidad). Lleva datos de ninos: cada exportacion
-- queda en la auditoria de la escuela.
--
-- No incluye la bitacora de auditoria (puede ser enorme y no es dato de la
-- escuela para restaurar).
-- ---------------------------------------------------------------------

create or replace function public.exportar_escuela(p_escuela uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tabla   text;
  v_filas   jsonb;
  v_tablas  jsonb := '{}'::jsonb;
  v_escuela jsonb;
begin
  if not (app.es_admin_plataforma()
          or app.tiene_rol(p_escuela, array['administracion']::public.rol_escuela[])) then
    raise exception 'No tienes permiso para respaldar esta escuela' using errcode = '42501';
  end if;

  select to_jsonb(e) into v_escuela from public.escuelas e where e.id = p_escuela;
  if v_escuela is null then
    raise exception 'Esa escuela no existe' using errcode = 'P0002';
  end if;

  for v_tabla in
    select c.relname
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    join pg_catalog.pg_attribute a
      on a.attrelid = c.oid and a.attname = 'escuela_id' and a.attnum > 0 and not a.attisdropped
    where n.nspname = 'public' and c.relkind = 'r' and c.relname <> 'auditoria'
    order by c.relname
  loop
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from public.%I t where t.escuela_id = $1',
      v_tabla)
    into v_filas using p_escuela;
    v_tablas := v_tablas || jsonb_build_object(v_tabla, v_filas);
  end loop;

  perform app.registrar_plataforma('EXPORTAR_ESCUELA', p_escuela, p_escuela);

  return jsonb_build_object(
    'formato', 'waldorf-respaldo/1',
    'generado_en', now(),
    'escuela', v_escuela,
    'personas', coalesce(
      (select jsonb_agg(jsonb_build_object(
                'id', p.id, 'nombre_completo', p.nombre_completo,
                'email', p.email, 'telefono', p.telefono))
       from public.perfiles p
       where exists (select 1 from public.membresias m
                      where m.perfil_id = p.id and m.escuela_id = p_escuela)),
      '[]'::jsonb),
    'tablas', v_tablas
  );
end;
$$;


-- ---------------------------------------------------------------------
-- Privilegios: nada para anon, todo lo publico para authenticated (cada
-- funcion comprueba el rol por dentro).
-- ---------------------------------------------------------------------

do $$
declare f text;
begin
  foreach f in array array[
    'public.soy_admin_plataforma()',
    'public.plataforma_escuelas()',
    'public.plataforma_personas()',
    'public.plataforma_bitacora(int)',
    'public.plataforma_suspender(uuid, text)',
    'public.plataforma_reactivar(uuid)',
    'public.plataforma_estado_escuela(uuid, boolean)',
    'public.plataforma_asignar_rol(uuid, uuid, public.rol_escuela)',
    'public.plataforma_quitar_rol(uuid)',
    'public.plataforma_admin_agregar(uuid)',
    'public.plataforma_admin_quitar(uuid)',
    'public.exportar_escuela(uuid)'
  ]
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
