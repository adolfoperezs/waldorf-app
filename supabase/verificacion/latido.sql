-- Verificacion de 0020_latido.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

-- Sin sesion: es como la llama la ruta /salud.
set local role anon;

do $$
begin
  if public.latido() is not true then
    raise exception 'FALLO: latido no responde a una visita sin sesion';
  end if;
end $$;

-- Y sigue sin poder leer nada mas.
do $$
begin
  perform 1 from public.escuelas limit 1;
  raise exception 'FALLO: una visita sin sesion lee escuelas';
exception when insufficient_privilege then null;
end $$;

reset role;

select 'OK: todas las pruebas de 0020 pasaron' as resultado;

rollback;
