-- Verificacion de 0014_demo.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
values
  ('14000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'visita-0014@ejemplo.cl', null,
   '{"nombre_completo":"Visita 0014"}', now(), now()),
  ('14000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'real-0014@ejemplo.cl', 'x',
   '{"nombre_completo":"Persona Real 0014"}', now(), now());

-- Dos escuelas: la de demostracion y una de verdad.
insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values
  ('14000000-0000-4000-8000-0000000000a1', 'prueba-0014', 'Demo de Prueba 0014',
   'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
  ('14000000-0000-4000-8000-0000000000b1', 'prueba-0014-real', 'Escuela Real 0014',
   'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('14000000-0000-4000-8000-0000000000a1', '14000000-0000-4000-8000-000000000001', 'familia'),
  ('14000000-0000-4000-8000-0000000000b1', '14000000-0000-4000-8000-000000000002', 'administracion');

insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion)
values ('14000000-0000-4000-8000-000000000001', '14000000-0000-4000-8000-0000000000a1',
        'familia', 'Familia', 'Lo que ve una familia.');

-- === Nadie declara de demostracion a una cuenta de otra escuela ==========

do $$
begin
  insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion)
  values ('14000000-0000-4000-8000-000000000002', '14000000-0000-4000-8000-0000000000a1',
          'administracion', 'Administracion', '');
  raise exception 'FALLO: una cuenta de una escuela real quedo como cuenta de demostracion';
exception when insufficient_privilege then null;
end $$;

-- === Una cuenta de demostracion no sale de su escuela ====================

do $$
begin
  insert into public.membresias (escuela_id, perfil_id, rol)
  values ('14000000-0000-4000-8000-0000000000b1', '14000000-0000-4000-8000-000000000001', 'familia');
  raise exception 'FALLO: una cuenta de demostracion entro a una escuela real';
exception when insufficient_privilege then null;
end $$;

-- Tampoco creando una escuela propia.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"14000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  perform public.crear_escuela('prueba-0014-propia', 'Escuela de la Visita 0014');
  raise exception 'FALLO: una cuenta de demostracion creo una escuela';
exception when insufficient_privilege then null;
end $$;

reset role;

-- === Sin sesion: se ven las vistas y se puede entrar =====================

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
begin
  if (select count(*) from public.vistas_de_demo()
      where escuela_slug = 'prueba-0014' and papel = 'familia') <> 1 then
    raise exception 'FALLO: la vista de demostracion no aparece sin sesion';
  end if;
  if (select count(*) from public.vistas_de_demo() where escuela_slug = 'prueba-0014-real') <> 0 then
    raise exception 'FALLO: una escuela real aparece como demostracion';
  end if;
  if (select count(*) from public.entrar_a_demo('prueba-0014', 'no-existe')) <> 0
     or (select count(*) from public.entrar_a_demo('prueba-0014-real', 'familia')) <> 0
     or (select count(*) from public.entrar_a_demo('prueba-0014-real', 'administracion')) <> 0 then
    raise exception 'FALLO: entrar_a_demo entrega algo para una vista que no existe';
  end if;
end $$;

-- La tabla no se lee por fuera de las funciones.
do $$
begin
  perform 1 from app.cuentas_demo;
  raise exception 'FALLO: anon lee app.cuentas_demo';
exception when insufficient_privilege then null;
end $$;

select set_config('prueba.correo', d.email, true),
       set_config('prueba.clave1', d.clave, true)
from public.entrar_a_demo('prueba-0014', 'familia') d;

select set_config('prueba.clave2', d.clave, true)
from public.entrar_a_demo('prueba-0014', 'familia') d;

reset role;

do $$
declare
  v_hash text;
  v_meta jsonb;
  v_confirmado timestamptz;
begin
  if current_setting('prueba.correo') <> 'visita-0014@ejemplo.cl' then
    raise exception 'FALLO: entrar_a_demo devolvio otro correo';
  end if;
  if char_length(current_setting('prueba.clave1')) < 40
     or current_setting('prueba.clave1') = current_setting('prueba.clave2') then
    raise exception 'FALLO: la clave no es nueva en cada entrada';
  end if;

  select u.encrypted_password, u.raw_app_meta_data, u.email_confirmed_at
    into v_hash, v_meta, v_confirmado
  from auth.users u where u.id = '14000000-0000-4000-8000-000000000001';

  if v_hash is distinct from extensions.crypt(current_setting('prueba.clave2'), v_hash) then
    raise exception 'FALLO: la clave devuelta no abre la cuenta';
  end if;
  if v_hash = extensions.crypt(current_setting('prueba.clave1'), v_hash) then
    raise exception 'FALLO: la clave anterior sigue sirviendo';
  end if;
  if v_confirmado is null or (v_meta ->> 'demo') is distinct from 'true' then
    raise exception 'FALLO: la cuenta no quedo confirmada o sin la marca de demostracion';
  end if;

  -- La cuenta real no se toco.
  if (select u.encrypted_password from auth.users u
      where u.id = '14000000-0000-4000-8000-000000000002') <> 'x'
     or (select u.raw_app_meta_data ->> 'demo' from auth.users u
         where u.id = '14000000-0000-4000-8000-000000000002') is not null then
    raise exception 'FALLO: entrar_a_demo toco una cuenta que no es de demostracion';
  end if;
end $$;

-- === Una demostracion desactivada o una cuenta suspendida no abren =======

insert into app.cuentas_suspendidas (perfil_id) values ('14000000-0000-4000-8000-000000000001');

do $$
begin
  if (select count(*) from public.vistas_de_demo() where escuela_slug = 'prueba-0014') <> 0
     or (select count(*) from public.entrar_a_demo('prueba-0014', 'familia')) <> 0 then
    raise exception 'FALLO: una cuenta de demostracion suspendida sigue abriendo';
  end if;
end $$;

delete from app.cuentas_suspendidas where perfil_id = '14000000-0000-4000-8000-000000000001';
update public.escuelas set activa = false where id = '14000000-0000-4000-8000-0000000000a1';

do $$
begin
  if (select count(*) from public.vistas_de_demo() where escuela_slug = 'prueba-0014') <> 0
     or (select count(*) from public.entrar_a_demo('prueba-0014', 'familia')) <> 0 then
    raise exception 'FALLO: una demostracion desactivada sigue abriendo';
  end if;
end $$;

select 'OK: todas las pruebas de 0014 pasaron' as resultado;

rollback;
