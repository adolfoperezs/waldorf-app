-- =====================================================================
-- 0017 — Solo la administracion de la plataforma da de alta escuelas
-- Blueprint: .claude/PRPs/PRP-007-cimientos-de-operacion.md
--
-- Hasta aqui cualquier persona con cuenta podia crear una escuela y quedar
-- como su administracion. Servia para partir; con datos reales es una puerta
-- abierta: cualquiera podia crear una escuela con el nombre de otra.
--
-- Desde ahora crear_escuela exige app.es_admin_plataforma() (0012). Quien la
-- crea sigue quedando como su primer administrador master: asi puede invitar
-- a las personas de la escuela, darle el rol de master a dos de ellas y
-- retirarse (membresias_cuidar_masters lo permite cuando quedan dos).
--
-- En una base vacia no hay administracion de plataforma ni forma de serlo por
-- la API, a proposito. La primera se siembra una sola vez como postgres:
-- ver docs/SETUP.md, "Primer administrador de la plataforma".
-- =====================================================================

create or replace function public.crear_escuela(
  p_slug         text,
  p_nombre       text,
  p_pais         character default 'CL'::bpchar,
  p_zona_horaria text default 'America/Santiago'::text,
  p_idioma       text default 'es'::text,
  p_moneda       character default 'CLP'::bpchar,
  p_hemisferio   text default 'sur'::text
)
returns uuid
language plpgsql
security definer
set search_path to ''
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

  if not app.es_admin_plataforma() then
    raise exception 'Solo la administracion de la plataforma da de alta escuelas'
      using errcode = '42501';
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

comment on function public.crear_escuela(text, text, character, text, text, character, text) is
  'Alta de una escuela. Solo la administracion de la plataforma (0017). Quien la crea queda como su primer administrador master.';
