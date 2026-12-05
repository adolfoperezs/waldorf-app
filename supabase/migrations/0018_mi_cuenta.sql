-- =====================================================================
-- 0018 — Mi cuenta: cada persona corrige su nombre y su telefono
-- Blueprint: .claude/PRPs/PRP-007-cimientos-de-operacion.md
--
-- Hasta aqui nadie podia corregir su propio nombre ni dejar un telefono:
-- no habia pantalla. Y por debajo habia un hueco: `authenticated` tenia
-- UPDATE sobre TODAS las columnas de su fila de perfiles, incluido `email`,
-- que es el correo que la administracion ve en Miembros. Una persona podia
-- escribir ahi el correo de otra.
--
-- Desde ahora perfiles no se escribe por la API. Lo propio se cambia con
-- actualizar_mi_perfil, que valida y solo toca nombre y telefono. El correo
-- de la cuenta lo lleva Supabase Auth y no se cambia desde aqui.
-- =====================================================================

revoke update on public.perfiles from authenticated;
drop policy perfiles_update_propio on public.perfiles;


-- Lo propio, incluido lo que no se lee por la API desde 0008 (correo y
-- telefono no son legibles ni siquiera para su titular).
create or replace function public.mi_perfil()
returns table (nombre_completo text, email text, telefono text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nombre_completo, p.email, p.telefono
  from public.perfiles p
  where p.id = auth.uid();
$$;

comment on function public.mi_perfil() is
  'Nombre, correo y telefono de quien consulta. Solo lo propio.';


create or replace function public.actualizar_mi_perfil(p_nombre text, p_telefono text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor    uuid := auth.uid();
  v_nombre   text := btrim(coalesce(p_nombre, ''));
  v_telefono text := nullif(btrim(coalesce(p_telefono, '')), '');
begin
  if v_actor is null then
    raise exception 'Se requiere una sesion iniciada' using errcode = '42501';
  end if;

  if app.esta_suspendida() then
    raise exception 'Esta cuenta esta suspendida' using errcode = '42501';
  end if;

  -- Las cuentas de la demostracion son de todos los que la visitan: nadie
  -- les cambia el nombre (0014).
  if exists (select 1 from app.cuentas_demo c where c.perfil_id = v_actor) then
    raise exception 'Las cuentas de demostracion no cambian sus datos'
      using errcode = '42501';
  end if;

  if char_length(v_nombre) not between 2 and 120 then
    raise exception 'El nombre debe tener entre 2 y 120 caracteres'
      using errcode = '22023';
  end if;

  -- Digitos y espacios, con + opcional: cabe un numero de cualquier pais.
  if v_telefono is not null and v_telefono !~ '^\+?[0-9][0-9 ]{5,19}$' then
    raise exception 'El telefono no tiene un formato valido' using errcode = '22023';
  end if;

  update public.perfiles
  set nombre_completo = v_nombre, telefono = v_telefono
  where id = v_actor;
end;
$$;

comment on function public.actualizar_mi_perfil(text, text) is
  'Cambia el nombre y el telefono de quien llama. Nunca el correo ni otra fila.';

revoke execute on function public.mi_perfil(), public.actualizar_mi_perfil(text, text)
  from public, anon;
grant execute on function public.mi_perfil(), public.actualizar_mi_perfil(text, text)
  to authenticated;
