-- =====================================================================
-- 0019 — Corregir familias y ninos: lo que hasta aqui solo se podia crear
-- Blueprint: .claude/PRPs/PRP-007-cimientos-de-operacion.md
--
-- Un nino se sumaba al crear su familia y nunca mas se podia tocar: ni
-- corregir un apellido mal escrito, ni cambiarlo de grupo, ni sumar a un
-- hermano, ni registrar que se fue. Una familia no se podia dar de baja.
--
-- Todo va por funciones SECURITY DEFINER y no por la tabla, por dos razones:
--   1. Desde 0008 las columnas de `ninos` no se leen por la API, y Postgres
--      exige poder leer una columna para filtrar por ella (`where egreso is
--      null`). Con la RLS sola, la administracion no podria ni dar un egreso.
--   2. Una baja son varias escrituras (la familia, sus ninos, sus enlaces,
--      las membresias) y tienen que ser una sola transaccion.
-- Como se saltan la RLS, cada funcion comprueba EXPLICITAMENTE que quien
-- llama es administracion de la escuela del registro. Si el registro no
-- existe o es de otra escuela, la respuesta es la misma: 42501.
--
-- Nada se borra. Un egreso es una fecha; una baja es `activa = false`. Los
-- plazos de conservacion son de docs/PRIVACY.md.
-- Las escrituras quedan en la auditoria por los triggers de cada tabla.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Auxiliares (solo se llaman desde las funciones de abajo)
-- ---------------------------------------------------------------------

create or replace function app.exigir_administracion(p_escuela uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_escuela is null
     or app.esta_suspendida()
     or not app.tiene_rol(p_escuela, array['administracion']::public.rol_escuela[]) then
    raise exception 'Solo la administracion de la escuela puede hacer esto'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function app.hoy_en_escuela(p_escuela uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone e.zona_horaria)::date
  from public.escuelas e where e.id = p_escuela;
$$;

create or replace function app.validar_datos_de_nino(
  p_nombre text, p_apellidos text, p_preferido text, p_nacimiento date, p_hoy date
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if char_length(btrim(coalesce(p_nombre, ''))) not between 1 and 80
     or char_length(btrim(coalesce(p_apellidos, ''))) not between 1 and 120
     or char_length(btrim(coalesce(p_preferido, ''))) > 80 then
    raise exception 'Revisa el nombre y los apellidos' using errcode = '22023';
  end if;
  if p_nacimiento is null or p_nacimiento >= p_hoy or p_nacimiento < p_hoy - interval '25 years' then
    raise exception 'Revisa la fecha de nacimiento' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function
  app.exigir_administracion(uuid),
  app.hoy_en_escuela(uuid),
  app.validar_datos_de_nino(text, text, text, date, date)
  from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Ninos
-- ---------------------------------------------------------------------

-- Un hermano que entra despues, o un nino que falto al sumar la familia.
create or replace function public.sumar_nino(
  p_familia          uuid,
  p_nombre           text,
  p_apellidos        text,
  p_fecha_nacimiento date,
  p_grupo            uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_activa  boolean;
  v_hoy     date;
  v_nino    uuid;
begin
  select f.escuela_id, f.activa into v_escuela, v_activa
  from public.familias f where f.id = p_familia;
  perform app.exigir_administracion(v_escuela);

  if not v_activa then
    raise exception 'La familia esta dada de baja' using errcode = '22023';
  end if;

  v_hoy := app.hoy_en_escuela(v_escuela);
  perform app.validar_datos_de_nino(p_nombre, p_apellidos, null, p_fecha_nacimiento, v_hoy);

  -- Si el grupo es de otra escuela, la clave foranea compuesta lo rechaza.
  insert into public.ninos (
    escuela_id, familia_id, grupo_id, nombre, apellidos, fecha_nacimiento, ingreso
  )
  values (
    v_escuela, p_familia, p_grupo, btrim(p_nombre), btrim(p_apellidos),
    p_fecha_nacimiento, v_hoy
  )
  returning id into v_nino;

  return v_nino;
end;
$$;


-- Corregir sus datos o cambiarlo de grupo.
create or replace function public.actualizar_nino(
  p_nino             uuid,
  p_nombre           text,
  p_apellidos        text,
  p_nombre_preferido text,
  p_fecha_nacimiento date,
  p_grupo            uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
begin
  select n.escuela_id into v_escuela from public.ninos n where n.id = p_nino;
  perform app.exigir_administracion(v_escuela);
  perform app.validar_datos_de_nino(
    p_nombre, p_apellidos, p_nombre_preferido, p_fecha_nacimiento,
    app.hoy_en_escuela(v_escuela));

  update public.ninos
  set nombre           = btrim(p_nombre),
      apellidos        = btrim(p_apellidos),
      nombre_preferido = nullif(btrim(coalesce(p_nombre_preferido, '')), ''),
      fecha_nacimiento = p_fecha_nacimiento,
      grupo_id         = p_grupo
  where id = p_nino;
end;
$$;


-- El nino deja la escuela. No se borra: queda con su fecha de egreso y
-- sale de las listas (todas las lecturas filtran `egreso is null`).
create or replace function public.egresar_nino(p_nino uuid, p_fecha date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_ingreso date;
  v_egreso  date;
begin
  select n.escuela_id, n.ingreso, n.egreso into v_escuela, v_ingreso, v_egreso
  from public.ninos n where n.id = p_nino;
  perform app.exigir_administracion(v_escuela);

  if v_egreso is not null then
    raise exception 'Ya tiene fecha de egreso' using errcode = '22023';
  end if;
  if p_fecha is null
     or p_fecha > app.hoy_en_escuela(v_escuela)
     or (v_ingreso is not null and p_fecha < v_ingreso) then
    raise exception 'La fecha de egreso no puede ser futura ni anterior al ingreso'
      using errcode = '22023';
  end if;

  update public.ninos set egreso = p_fecha where id = p_nino;
end;
$$;


-- Deshacer un egreso (un error, o un nino que vuelve).
create or replace function public.reincorporar_nino(p_nino uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_egreso  date;
  v_activa  boolean;
begin
  select n.escuela_id, n.egreso, f.activa into v_escuela, v_egreso, v_activa
  from public.ninos n
  join public.familias f on f.id = n.familia_id
  where n.id = p_nino;
  perform app.exigir_administracion(v_escuela);

  if v_egreso is null then
    raise exception 'No tiene fecha de egreso' using errcode = '22023';
  end if;
  if not v_activa then
    raise exception 'Su familia esta dada de baja: reactivala primero'
      using errcode = '22023';
  end if;

  update public.ninos set egreso = null where id = p_nino;
end;
$$;


-- Los que ya no estan, para poder deshacer un egreso. Solo administracion.
-- Es una lectura de datos de ninos: queda en la auditoria.
create or replace function public.ninos_egresados(p_escuela uuid)
returns table (
  id uuid, familia_id uuid, nombre text, apellidos text, egreso date,
  familia_nombre text, familia_activa boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if app.esta_suspendida()
     or not app.tiene_rol(p_escuela, array['administracion']::public.rol_escuela[]) then
    return;
  end if;

  perform app.registrar_lectura('ninos_egresados', null, p_escuela);

  return query
    select n.id, n.familia_id, n.nombre, n.apellidos, n.egreso, f.nombre, f.activa
    from public.ninos n
    join public.familias f on f.id = n.familia_id
    where n.escuela_id = p_escuela
      and n.egreso is not null
    order by n.egreso desc, n.apellidos, n.nombre;
end;
$$;


-- ---------------------------------------------------------------------
-- Familias
-- ---------------------------------------------------------------------

-- Sacar a una persona de una familia. Si no le queda otra familia activa en
-- la escuela, deja de ser miembro como familia (sus otros roles no se tocan).
create or replace function public.quitar_de_familia(p_miembro uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_perfil  uuid;
begin
  select fm.escuela_id, fm.perfil_id into v_escuela, v_perfil
  from public.familia_miembros fm where fm.id = p_miembro;
  perform app.exigir_administracion(v_escuela);

  delete from public.familia_miembros where id = p_miembro;

  if not exists (
    select 1
    from public.familia_miembros fm
    join public.familias f on f.id = fm.familia_id
    where fm.perfil_id = v_perfil and fm.escuela_id = v_escuela and f.activa
  ) then
    update public.membresias
    set activa = false
    where escuela_id = v_escuela and perfil_id = v_perfil
      and rol = 'familia' and activa;
  end if;
end;
$$;


-- La familia deja la escuela: sus ninos egresan hoy, sus enlaces pendientes
-- se revocan y sus integrantes dejan de entrar como familia (salvo que
-- tengan otra familia activa). No se borra nada.
create or replace function public.dar_de_baja_familia(p_familia uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_activa  boolean;
  v_hoy     date;
begin
  select f.escuela_id, f.activa into v_escuela, v_activa
  from public.familias f where f.id = p_familia;
  perform app.exigir_administracion(v_escuela);

  if not v_activa then
    raise exception 'La familia ya esta dada de baja' using errcode = '22023';
  end if;

  v_hoy := app.hoy_en_escuela(v_escuela);

  update public.familias set activa = false where id = p_familia;

  update public.ninos
  set egreso = greatest(v_hoy, coalesce(ingreso, v_hoy))
  where familia_id = p_familia and egreso is null;

  update public.invitaciones
  set revocada_en = now()
  where familia_id = p_familia and aceptada_en is null and revocada_en is null;

  update public.membresias m
  set activa = false
  where m.escuela_id = v_escuela and m.rol = 'familia' and m.activa
    and m.perfil_id in (
      select fm.perfil_id from public.familia_miembros fm where fm.familia_id = p_familia
    )
    and not exists (
      select 1
      from public.familia_miembros otra
      join public.familias f on f.id = otra.familia_id
      where otra.perfil_id = m.perfil_id and otra.escuela_id = v_escuela
        and f.activa and f.id <> p_familia
    );
end;
$$;


-- Deshacer una baja. Sus integrantes vuelven a entrar; los ninos se
-- reincorporan uno a uno, porque puede que no vuelvan todos.
create or replace function public.reactivar_familia(p_familia uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_activa  boolean;
begin
  select f.escuela_id, f.activa into v_escuela, v_activa
  from public.familias f where f.id = p_familia;
  perform app.exigir_administracion(v_escuela);

  if v_activa then
    raise exception 'La familia no esta dada de baja' using errcode = '22023';
  end if;

  update public.familias set activa = true where id = p_familia;

  insert into public.membresias (escuela_id, perfil_id, rol)
  select v_escuela, fm.perfil_id, 'familia'
  from public.familia_miembros fm
  where fm.familia_id = p_familia
  on conflict (escuela_id, perfil_id, rol) do update set activa = true;
end;
$$;


revoke execute on function
  public.sumar_nino(uuid, text, text, date, uuid),
  public.actualizar_nino(uuid, text, text, text, date, uuid),
  public.egresar_nino(uuid, date),
  public.reincorporar_nino(uuid),
  public.ninos_egresados(uuid),
  public.quitar_de_familia(uuid),
  public.dar_de_baja_familia(uuid),
  public.reactivar_familia(uuid)
  from public, anon;

grant execute on function
  public.sumar_nino(uuid, text, text, date, uuid),
  public.actualizar_nino(uuid, text, text, text, date, uuid),
  public.egresar_nino(uuid, date),
  public.reincorporar_nino(uuid),
  public.ninos_egresados(uuid),
  public.quitar_de_familia(uuid),
  public.dar_de_baja_familia(uuid),
  public.reactivar_familia(uuid)
  to authenticated;
