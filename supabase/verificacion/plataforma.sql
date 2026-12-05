-- Verificacion de 0012_plataforma.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
values
  ('e0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'plataforma-0012@ejemplo.cl', 'x',
   '{"nombre_completo":"Plataforma 0012"}', now(), now()),
  ('e0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'admin-0012@ejemplo.cl', 'x',
   '{"nombre_completo":"Administracion 0012"}', now(), now()),
  ('e0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'familia-0012@ejemplo.cl', 'x',
   '{"nombre_completo":"Familia 0012"}', now(), now());

-- La primera administradora de plataforma se siembra como postgres: es
-- justamente lo que nadie puede hacerse a si mismo por la API.
insert into app.administradores_plataforma (perfil_id)
values ('e0000000-0000-4000-8000-000000000001');

set local role authenticated;

-- === Una escuela con su administracion y una familia ====================

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

-- Desde 0017 solo la administracion de la plataforma da de alta escuelas:
-- quien crea la de prueba lo es mientras dura el alta, y nada mas.
reset role;
insert into app.administradores_plataforma (perfil_id) values ('e0000000-0000-4000-8000-000000000002');
set local role authenticated;

select set_config('prueba.escuela',
  public.crear_escuela('prueba-0012', 'Escuela de Prueba 0012')::text, true);

reset role;
delete from app.administradores_plataforma where perfil_id = 'e0000000-0000-4000-8000-000000000002';
set local role authenticated;

insert into public.membresias (escuela_id, perfil_id, rol)
values (current_setting('prueba.escuela')::uuid, 'e0000000-0000-4000-8000-000000000003', 'familia');

-- La administracion de UNA escuela no es administracion de plataforma.
do $$
begin
  if public.soy_admin_plataforma() then
    raise exception 'FALLO: la administracion de una escuela se cree de plataforma';
  end if;
  if (select count(*) from public.plataforma_personas()) <> 0
     or (select count(*) from public.plataforma_escuelas()) <> 0
     or (select count(*) from public.plataforma_bitacora()) <> 0 then
    raise exception 'FALLO: alguien que no es de plataforma lista personas, escuelas o la bitacora';
  end if;
end $$;

do $$
begin
  perform public.plataforma_suspender('e0000000-0000-4000-8000-000000000003');
  raise exception 'FALLO: alguien que no es de plataforma suspendio una cuenta';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform public.plataforma_admin_agregar('e0000000-0000-4000-8000-000000000002');
  raise exception 'FALLO: alguien se hizo administrador de plataforma a si mismo';
exception when insufficient_privilege then null;
end $$;

-- Las tablas de plataforma no se tocan por SQL directo.
do $$
begin
  insert into app.administradores_plataforma (perfil_id)
  values ('e0000000-0000-4000-8000-000000000002');
  raise exception 'FALLO: se escribio directo en administradores_plataforma';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform 1 from app.cuentas_suspendidas;
  raise exception 'FALLO: se leyo directo cuentas_suspendidas';
exception when insufficient_privilege then null;
end $$;

-- Pero si respalda SU escuela (portabilidad).
do $$
declare v jsonb;
begin
  v := public.exportar_escuela(current_setting('prueba.escuela')::uuid);
  if v ->> 'formato' <> 'waldorf-respaldo/1'
     or jsonb_array_length(v -> 'tablas' -> 'membresias') <> 2
     or jsonb_array_length(v -> 'personas') <> 2
     or not (v -> 'tablas') ? 'ninos' then
    raise exception 'FALLO: el respaldo de la escuela no trae lo esperado';
  end if;
end $$;

-- === La familia no respalda nada ========================================

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  perform public.exportar_escuela(current_setting('prueba.escuela')::uuid);
  raise exception 'FALLO: una familia respaldo la escuela';
exception when insufficient_privilege then null;
end $$;

-- === Administracion de plataforma =======================================

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  if not public.soy_admin_plataforma() then
    raise exception 'FALLO: la administradora de plataforma no se reconoce';
  end if;
  if (select count(*) from public.plataforma_personas() where email like '%-0012@ejemplo.cl') <> 3 then
    raise exception 'FALLO: plataforma no lista a las personas';
  end if;
  if (select miembros from public.plataforma_escuelas() where slug = 'prueba-0012') <> 2 then
    raise exception 'FALLO: plataforma no cuenta los miembros de la escuela';
  end if;

  -- Sin puerta trasera: no es miembro, no ve la escuela por dentro.
  if (select count(*) from public.escuelas where slug = 'prueba-0012') <> 0
     or (select count(*) from public.membresias
         where escuela_id = current_setting('prueba.escuela')::uuid) <> 0 then
    raise exception 'FALLO: plataforma lee una escuela por dentro sin ser miembro';
  end if;
end $$;

do $$
begin
  perform public.plataforma_suspender('e0000000-0000-4000-8000-000000000001');
  raise exception 'FALLO: alguien se suspendio a si mismo';
exception when invalid_parameter_value then null;
end $$;

do $$
begin
  perform public.plataforma_admin_quitar('e0000000-0000-4000-8000-000000000001');
  raise exception 'FALLO: la ultima administradora se quito a si misma';
exception when invalid_parameter_value then null;
end $$;

-- Suspende a la familia.
select public.plataforma_suspender('e0000000-0000-4000-8000-000000000003', 'Prueba');

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.escuelas) <> 0 then
    raise exception 'FALLO: una cuenta suspendida sigue viendo su escuela';
  end if;
  perform public.crear_escuela('escuela-de-suspendida', 'No deberia existir');
  raise exception 'FALLO: una cuenta suspendida creo una escuela';
exception when insufficient_privilege then null;
end $$;

-- La reactiva y vuelve a ver.
select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.plataforma_reactivar('e0000000-0000-4000-8000-000000000003');

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.escuelas where slug = 'prueba-0012') <> 1 then
    raise exception 'FALLO: una cuenta reactivada no recupera su escuela';
  end if;
end $$;

-- === Dar de baja la escuela: desaparece para sus miembros ===============

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.plataforma_estado_escuela(current_setting('prueba.escuela')::uuid, false);

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.escuelas where slug = 'prueba-0012') <> 0
     or (select count(*) from public.membresias
         where escuela_id = current_setting('prueba.escuela')::uuid
           and perfil_id <> 'e0000000-0000-4000-8000-000000000002') <> 0 then
    raise exception 'FALLO: una escuela dada de baja sigue visible para su administracion';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.plataforma_estado_escuela(current_setting('prueba.escuela')::uuid, true);

-- === Entrar a una escuela: asignandose un rol, y queda a la vista =======

select public.plataforma_asignar_rol(
  'e0000000-0000-4000-8000-000000000001',
  current_setting('prueba.escuela')::uuid, 'colegio_maestros');

do $$
begin
  if (select count(*) from public.escuelas where slug = 'prueba-0012') <> 1 then
    raise exception 'FALLO: con un rol asignado, plataforma no entra a la escuela';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.auditoria
      where escuela_id = current_setting('prueba.escuela')::uuid
        and tabla = 'plataforma' and operacion = 'ASIGNAR_ROL') <> 1 then
    raise exception 'FALLO: la escuela no ve en su auditoria que plataforma se asigno un rol';
  end if;
  if (select count(*) from public.auditoria
      where escuela_id = current_setting('prueba.escuela')::uuid
        and tabla = 'plataforma' and operacion = 'DAR_DE_BAJA_ESCUELA') <> 1 then
    raise exception 'FALLO: la baja de la escuela no quedo en su auditoria';
  end if;
end $$;

-- === Quitar el rol ======================================================

select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select public.plataforma_quitar_rol(
  (select (m ->> 'id')::uuid
   from public.plataforma_personas() p, jsonb_array_elements(p.membresias) m
   where p.perfil_id = 'e0000000-0000-4000-8000-000000000001'
     and m ->> 'rol' = 'colegio_maestros'));

do $$
begin
  if (select count(*) from public.escuelas where slug = 'prueba-0012') <> 0 then
    raise exception 'FALLO: tras quitarse el rol, plataforma sigue dentro de la escuela';
  end if;
end $$;

-- === 0017: solo la administracion de la plataforma da de alta escuelas ===

-- Una cuenta comun, aunque administre una escuela, no crea otra.
select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  perform public.crear_escuela('prueba-0017-ajena', 'No deberia existir');
  raise exception 'FALLO: una cuenta que no es de plataforma creo una escuela';
exception when insufficient_privilege then null;
end $$;

-- La administracion de la plataforma si, y queda como su primer master.
select set_config('request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
declare
  v_escuela uuid;
begin
  v_escuela := public.crear_escuela('prueba-0017', 'Escuela de Prueba 0017');
  if (select count(*) from public.membresias m
      where m.escuela_id = v_escuela and m.perfil_id = auth.uid()
        and m.rol = 'admin_master') <> 1 then
    raise exception 'FALLO: quien da de alta la escuela no queda como master';
  end if;
end $$;

reset role;

do $$
begin
  if (select count(*) from public.escuelas where slug = 'prueba-0017-ajena') <> 0 then
    raise exception 'FALLO: quedo creada la escuela de una cuenta comun';
  end if;
end $$;

select 'OK: todas las pruebas de 0012 y 0017 pasaron' as resultado;

rollback;
