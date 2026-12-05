-- Verificacion de 0018_mi_cuenta.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('18000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0018@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0018'), now(), now()
from (values ('1', 'una'), ('2', 'otra'), ('3', 'visita')) as t(n, quien);

-- Una escuela de demostracion con su cuenta, sembrada como postgres.
insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('18000000-0000-4000-8000-0000000000a1', 'prueba-0018', 'Demo de Prueba 0018',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');
insert into public.membresias (escuela_id, perfil_id, rol)
values ('18000000-0000-4000-8000-0000000000a1', '18000000-0000-4000-8000-000000000003', 'familia');
insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion)
values ('18000000-0000-4000-8000-000000000003', '18000000-0000-4000-8000-0000000000a1',
        'familia', 'Familia', 'Lo que ve una familia.');

set local role authenticated;

-- === Cada persona lee y corrige lo suyo =================================

select set_config('request.jwt.claims',
  '{"sub":"18000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
declare
  v record;
begin
  select * into v from public.mi_perfil();
  if v.email is distinct from 'una-0018@ejemplo.cl' or v.nombre_completo <> 'una 0018' then
    raise exception 'FALLO: mi_perfil no devuelve lo propio';
  end if;

  perform public.actualizar_mi_perfil('  Una Persona  ', ' +56 9 1234 5678 ');
  select * into v from public.mi_perfil();
  if v.nombre_completo <> 'Una Persona' or v.telefono <> '+56 9 1234 5678' then
    raise exception 'FALLO: actualizar_mi_perfil no guardo nombre y telefono limpios';
  end if;
  if v.email is distinct from 'una-0018@ejemplo.cl' then
    raise exception 'FALLO: actualizar_mi_perfil toco el correo';
  end if;

  -- El telefono se puede borrar.
  perform public.actualizar_mi_perfil('Una Persona', '');
  select * into v from public.mi_perfil();
  if v.telefono is not null then
    raise exception 'FALLO: no se pudo borrar el telefono';
  end if;
end $$;

-- === Lo que no es un nombre ni un telefono se rechaza ====================

do $$
begin
  perform public.actualizar_mi_perfil('x', null);
  raise exception 'FALLO: acepto un nombre de una letra';
exception when invalid_parameter_value then null;
end $$;

do $$
begin
  perform public.actualizar_mi_perfil('Una Persona', 'llamame al fijo');
  raise exception 'FALLO: acepto un telefono que no es un numero';
exception when invalid_parameter_value then null;
end $$;

-- === perfiles ya no se escribe por la API: ni el correo, ni nada =========

do $$
begin
  update public.perfiles set email = 'otra-0018@ejemplo.cl' where id = auth.uid();
  raise exception 'FALLO: una persona cambio el correo de su perfil por la API';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  update public.perfiles set nombre_completo = 'Por la API' where id = auth.uid();
  raise exception 'FALLO: perfiles sigue siendo escribible por la API';
exception when insufficient_privilege then null;
end $$;

-- === Nadie toca el perfil de otra persona ================================

select set_config('request.jwt.claims',
  '{"sub":"18000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
declare
  v record;
begin
  select * into v from public.mi_perfil();
  if v.nombre_completo <> 'otra 0018' or v.email is distinct from 'otra-0018@ejemplo.cl' then
    raise exception 'FALLO: el cambio de una persona toco el perfil de otra';
  end if;
  if (select count(*) from public.mi_perfil()) <> 1 then
    raise exception 'FALLO: mi_perfil devuelve mas de un perfil';
  end if;
end $$;

-- === Una cuenta de demostracion no cambia sus datos ======================

select set_config('request.jwt.claims',
  '{"sub":"18000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  perform public.actualizar_mi_perfil('Visitante con otro nombre', null);
  raise exception 'FALLO: una cuenta de demostracion cambio su nombre';
exception when insufficient_privilege then null;
end $$;

-- === Sin sesion no hay nada ==============================================

reset role;
set local role anon;

do $$
begin
  perform public.mi_perfil();
  raise exception 'FALLO: mi_perfil se puede llamar sin sesion';
exception when insufficient_privilege then null;
end $$;

reset role;

select 'OK: todas las pruebas de 0018 pasaron' as resultado;

rollback;
