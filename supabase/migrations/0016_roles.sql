-- =====================================================================
-- 0016 — Roles de gestion y equipo del grupo
-- Blueprint: .claude/PRPs/PRP-006-roles-y-equipo-del-grupo.md
--
-- Los estamentos que Kimun tiene de verdad (requerimientos RF-A01 a A03):
--
--   admin_master    gestiona todo: personas, roles, auditoria, respaldo.
--                   NO lee lo pedagogico (informes de desarrollo).
--   administracion  familias y ninos, acuerdos y aportes. Ya no asigna roles
--                   al equipo: solo invita y gestiona familias.
--   gestion         calendario, epocas, encuentros, grupos, comisiones,
--                   campanas. Lee familias y contactos. No ve economia.
--   secretaria      lee familias, ninos, contactos y miembros. No escribe.
--
-- Las 57 politicas pasan por app.tiene_rol o app.es_gestor, asi que casi
-- todo el cambio vive en esas dos funciones. Solo se reescriben las
-- politicas cuyo alcance cambia.
--
-- Y el equipo de un grupo: una maestra principal (guia, una sola: el
-- invariante 4 no cambia), otras maestras del curso, especialistas y
-- reemplazos con fecha de termino.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Las dos funciones de las que cuelga todo
-- ---------------------------------------------------------------------

-- El master vale donde se pide administracion, gestion o secretaria. NUNCA
-- donde se pide un rol pedagogico, de familia o de comision: por eso no lee
-- informes, que piden colegio_maestros o ser maestro del grupo.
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
      and (
        m.rol = any(p_roles)
        or (m.rol = 'admin_master'
            and p_roles && array['administracion','gestion','secretaria']::public.rol_escuela[])
      )
      and m.activa
      and m.desde <= current_date
      and (m.hasta is null or m.hasta >= current_date)
  )
  and not app.esta_suspendida();
$$;

-- Quien configura el ritmo y la comunidad: ahora tambien gestion.
create or replace function app.es_gestor(p_escuela uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.tiene_rol(
    p_escuela,
    array['administracion','colegio_maestros','gestion']::public.rol_escuela[]
  );
$$;

-- Quien gestiona personas, roles, auditoria y respaldo.
create or replace function app.es_master(p_escuela uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.tiene_rol(p_escuela, array['admin_master']::public.rol_escuela[]);
$$;

-- Quien lee familias, ninos y contactos de toda la escuela.
create or replace function app.ve_familias(p_escuela uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.tiene_rol(
    p_escuela,
    array['administracion','gestion','secretaria']::public.rol_escuela[]
  );
$$;

-- Quien ensena de forma estable en un grupo: cualquier maestra vigente
-- menos un reemplazo. Es lo que se exige para los informes.
create or replace function app.ensena_en_grupo(p_grupo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.grupo_maestros gm
    where gm.grupo_id = p_grupo
      and gm.perfil_id = auth.uid()
      and gm.tipo <> 'reemplazo'
      and gm.desde <= current_date
      and (gm.hasta is null or gm.hasta >= current_date)
  );
$$;

revoke execute on function app.es_master(uuid), app.ve_familias(uuid), app.ensena_en_grupo(uuid)
  from public, anon;
grant  execute on function app.es_master(uuid), app.ve_familias(uuid), app.ensena_en_grupo(uuid)
  to authenticated;


-- ---------------------------------------------------------------------
-- 2. Personas y roles: solo el master. La administracion, solo familias.
-- ---------------------------------------------------------------------

drop policy membresias_admin on public.membresias;
create policy membresias_admin on public.membresias
  for all to authenticated
  using (
    app.es_master(escuela_id)
    or (rol = 'familia'
        and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  )
  with check (
    app.es_master(escuela_id)
    or (rol = 'familia'
        and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  );

-- Invitar es conceder una membresia por adelantado: misma regla.
drop policy invitaciones_admin on public.invitaciones;
create policy invitaciones_admin on public.invitaciones
  for all to authenticated
  using (
    app.es_master(escuela_id)
    or (rol = 'familia'
        and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  )
  with check (
    app.es_master(escuela_id)
    or (rol = 'familia'
        and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  );

-- Quien es quien en la escuela: gestores y quienes leen familias.
drop policy membresias_select_gestor on public.membresias;
create policy membresias_select_gestor on public.membresias
  for select to authenticated
  using (app.es_gestor(escuela_id) or app.ve_familias(escuela_id));

-- La auditoria de la escuela la consulta el master (RF-A04).
drop policy auditoria_select on public.auditoria;
create policy auditoria_select on public.auditoria
  for select to authenticated
  using (escuela_id is not null and app.es_master(escuela_id));


-- ---------------------------------------------------------------------
-- 3. Leer familias y ninos: administracion, gestion y secretaria
--    (escribir sigue siendo solo de administracion: familias_write,
--    familia_miembros_write y ninos_write no cambian)
-- ---------------------------------------------------------------------

drop policy familias_select on public.familias;
create policy familias_select on public.familias
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (app.es_miembro(escuela_id)
        and id in (select app.familias_del_usuario(familias.escuela_id)))
  );

drop policy familia_miembros_select on public.familia_miembros;
create policy familia_miembros_select on public.familia_miembros
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (app.es_miembro(escuela_id)
        and familia_id in (select app.familias_del_usuario(familia_miembros.escuela_id)))
  );

drop policy ninos_select on public.ninos;
create policy ninos_select on public.ninos
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (grupo_id is not null and app.es_miembro(escuela_id) and app.es_maestro_de_grupo(grupo_id))
    or (app.es_miembro(escuela_id)
        and familia_id in (select app.familias_del_usuario(ninos.escuela_id)))
  );

create or replace function public.ninos_de_escuela(p_escuela uuid)
returns table (
  id uuid, familia_id uuid, grupo_id uuid, nombre text, apellidos text,
  nombre_preferido text, fecha_nacimiento date
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nino record;
begin
  if not app.ve_familias(p_escuela) then
    return;
  end if;

  for v_nino in
    select n.id, n.familia_id, n.grupo_id, n.nombre, n.apellidos,
           n.nombre_preferido, n.fecha_nacimiento
    from public.ninos n
    where n.escuela_id = p_escuela
      and n.egreso is null
    order by n.apellidos, n.nombre
  loop
    perform app.registrar_lectura('ninos', v_nino.id, p_escuela);
    id := v_nino.id;
    familia_id := v_nino.familia_id;
    grupo_id := v_nino.grupo_id;
    nombre := v_nino.nombre;
    apellidos := v_nino.apellidos;
    nombre_preferido := v_nino.nombre_preferido;
    fecha_nacimiento := v_nino.fecha_nacimiento;
    return next;
  end loop;
end;
$$;

create or replace function public.contactos_de_escuela(p_escuela uuid)
returns table (perfil_id uuid, email text, telefono text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct p.id, p.email, p.telefono
  from public.perfiles p
  join public.membresias m
    on m.perfil_id = p.id and m.escuela_id = p_escuela and m.activa
  where app.ve_familias(p_escuela);
$$;

-- Los nombres de los miembros: gestores, quienes leen familias, y la
-- propia familia entre si.
create or replace function app.puede_ver_perfil(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_perfil = auth.uid()
      or exists (
        select 1 from public.membresias m
        where m.perfil_id = p_perfil
          and m.activa
          and (app.es_gestor(m.escuela_id) or app.ve_familias(m.escuela_id))
      )
      or exists (
        select 1
        from public.familia_miembros yo
        join public.familia_miembros otro on otro.familia_id = yo.familia_id
        where yo.perfil_id = auth.uid()
          and otro.perfil_id = p_perfil
          and app.es_miembro(yo.escuela_id)
      );
$$;


-- ---------------------------------------------------------------------
-- 4. Informes: los escribe quien ensena en el grupo, no un reemplazo
-- ---------------------------------------------------------------------

create or replace function app.puede_gestionar_informes(p_nino uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ninos n
    where n.id = p_nino
      and n.grupo_id is not null
      and app.es_miembro(n.escuela_id)
      and app.ensena_en_grupo(n.grupo_id)
  );
$$;

create or replace function public.informes_de_grupo(p_grupo uuid)
returns table (
  id uuid, nino_id uuid, nino text, titulo text, fecha date,
  estado public.estado_informe, version integer, autor text,
  es_mio boolean, reemplazado boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
begin
  if v_escuela is null or not app.es_miembro(v_escuela)
     or not (app.ensena_en_grupo(p_grupo)
             or app.tiene_rol(v_escuela, array['colegio_maestros']::public.rol_escuela[])) then
    return;
  end if;

  perform app.registrar_lectura('informes_de_grupo', p_grupo, v_escuela);

  return query
    select i.id, i.nino_id,
           coalesce(n.nombre_preferido, n.nombre) || ' ' || n.apellidos,
           i.titulo, i.fecha, i.estado, i.version,
           p.nombre_completo,
           i.autor_id = auth.uid(),
           exists (select 1 from public.informes_desarrollo s where s.reemplaza_a = i.id)
    from public.informes_desarrollo i
    join public.ninos n on n.id = i.nino_id
    left join public.perfiles p on p.id = i.autor_id
    where n.grupo_id = p_grupo
    order by i.fecha desc, i.created_at desc;
end;
$$;


-- ---------------------------------------------------------------------
-- 5. Quien crea una escuela es su primer master
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.crear_escuela(p_slug text, p_nombre text, p_pais character DEFAULT 'CL'::bpchar, p_zona_horaria text DEFAULT 'America/Santiago'::text, p_idioma text DEFAULT 'es'::text, p_moneda character DEFAULT 'CLP'::bpchar, p_hemisferio text DEFAULT 'sur'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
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
  values (v_escuela, v_actor, 'admin_master');

  return v_escuela;
end;
$$;


-- ---------------------------------------------------------------------
-- 6. El respaldo completo lo descarga el master (o la plataforma)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.exportar_escuela(p_escuela uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_tabla   text;
  v_filas   jsonb;
  v_tablas  jsonb := '{}'::jsonb;
  v_escuela jsonb;
begin
  if not (app.es_admin_plataforma()
          or app.es_master(p_escuela)) then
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
-- 7. Al menos dos masters (RF-A03)
--
-- Una escuela nunca queda sin master, y quitar uno exige que queden dos.
-- Con uno solo (una escuela recien creada) no se puede quitar: primero se
-- suma el segundo. La interfaz avisa mientras falte el respaldo.
-- ---------------------------------------------------------------------

create or replace function app.cuidar_masters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quedan int;
begin
  -- Solo importa cuando un master vigente deja de serlo.
  if not (old.rol = 'admin_master' and old.activa
          and (old.hasta is null or old.hasta >= current_date)) then
    return null;
  end if;
  if tg_op = 'UPDATE'
     and new.rol = 'admin_master' and new.activa
     and new.escuela_id = old.escuela_id
     and (new.hasta is null or new.hasta >= current_date) then
    return null;
  end if;

  -- El candado ordena dos bajas simultaneas. Y si la escuela ya no existe,
  -- es que se esta borrando entera: no hay nada que cuidar.
  perform 1 from public.escuelas e where e.id = old.escuela_id for update;
  if not found then
    return null;
  end if;

  select count(*) into v_quedan
  from public.membresias m
  where m.escuela_id = old.escuela_id
    and m.rol = 'admin_master'
    and m.activa
    and (m.hasta is null or m.hasta >= current_date);

  if v_quedan < 2 then
    raise exception 'La escuela necesita al menos dos administradores master: suma a otra persona antes de quitar a esta'
      using errcode = '23514';
  end if;

  return null;
end;
$$;

revoke execute on function app.cuidar_masters() from public, anon, authenticated;

create trigger membresias_cuidar_masters
  after update or delete on public.membresias
  for each row execute function app.cuidar_masters();


-- ---------------------------------------------------------------------
-- 8. El equipo del grupo y los niveles que reune
-- ---------------------------------------------------------------------

-- Un reemplazo siempre tiene fecha de termino: es lo que lo distingue.
alter table public.grupo_maestros
  add constraint grupo_maestros_reemplazo_con_termino
  check (tipo <> 'reemplazo' or hasta is not null);

comment on column public.grupo_maestros.tipo is
  'guia: la maestra principal, una vigente por grupo. curso: otra maestra del curso. especialidad: con materia. reemplazo: con fecha de termino, no escribe informes.';

-- Un grupo multigrado reune varios niveles ("3°", "4°", "5°"). Texto libre
-- de la escuela: no hay una lista de niveles en el codigo.
alter table public.grupos
  add column niveles text[] not null default '{}'
  check (cardinality(niveles) <= 12);

comment on column public.grupos.niveles is
  'Niveles que reune el grupo, si es multigrado. Vacio si es de un solo nivel.';


-- ---------------------------------------------------------------------
-- 9. Datos: quien era administracion pasa a ser master. No pierde nada:
--    el master vale donde se pide administracion.
-- ---------------------------------------------------------------------

update public.membresias set rol = 'admin_master' where rol = 'administracion';
