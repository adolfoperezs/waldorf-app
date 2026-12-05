-- =====================================================================
-- 0020 — Latido: una consulta minima para saber si la base responde
-- Blueprint: .claude/PRPs/PRP-007-cimientos-de-operacion.md
--
-- La ruta /salud de la aplicacion la llama sin sesion. Sirve para dos cosas:
-- que un monitor avise si el sitio o la base se caen, y que el plan gratuito
-- de Supabase no pause el proyecto por falta de actividad en vacaciones.
--
-- No es una tabla y no lee ninguna: devuelve `true` y nada mas. Es la tercera
-- funcion que `anon` puede llamar (con vistas_de_demo y entrar_a_demo), y la
-- unica que no toca datos.
-- =====================================================================

create or replace function public.latido()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;

revoke execute on function public.latido() from public;
grant execute on function public.latido() to anon, authenticated;
