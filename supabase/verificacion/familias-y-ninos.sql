-- Verificacion de 0019_familias_y_ninos.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Personas: 1 administracion de A · 2 gestion de A · 3 apoderada de F1
--           4 apoderado de F1 y de F2 · 5 administracion de B

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('19000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0019@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0019'), now(), now()
from (values ('1', 'admin'), ('2', 'gestion'), ('3', 'mama'), ('4', 'papa'), ('5', 'ajena'))
  as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('19000000-0000-4000-8000-0000000000a1', 'prueba-0019-a', 'Prueba 0019 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('19000000-0000-4000-8000-0000000000b1', 'prueba-0019-b', 'Prueba 0019 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('19000000-0000-4000-8000-0000000000a1', '19000000-0000-4000-8000-000000000001', 'administracion'),
  ('19000000-0000-4000-8000-0000000000a1', '19000000-0000-4000-8000-000000000002', 'gestion'),
  ('19000000-0000-4000-8000-0000000000a1', '19000000-0000-4000-8000-000000000003', 'familia'),
  ('19000000-0000-4000-8000-0000000000a1', '19000000-0000-4000-8000-000000000004', 'familia'),
  ('19000000-0000-4000-8000-0000000000b1', '19000000-0000-4000-8000-000000000005', 'administracion');

insert into public.familias (id, escuela_id, nombre) values
  ('19000000-0000-4000-8000-0000000000f1', '19000000-0000-4000-8000-0000000000a1', 'Familia Uno 0019'),
  ('19000000-0000-4000-8000-0000000000f2', '19000000-0000-4000-8000-0000000000a1', 'Familia Dos 0019'),
  ('19000000-0000-4000-8000-0000000000f3', '19000000-0000-4000-8000-0000000000b1', 'Familia Ajena 0019');

insert into public.familia_miembros (id, escuela_id, familia_id, perfil_id, principal) values
  ('19000000-0000-4000-8000-0000000000c3', '19000000-0000-4000-8000-0000000000a1',
   '19000000-0000-4000-8000-0000000000f1', '19000000-0000-4000-8000-000000000003', true),
  ('19000000-0000-4000-8000-0000000000c4', '19000000-0000-4000-8000-0000000000a1',
   '19000000-0000-4000-8000-0000000000f1', '19000000-0000-4000-8000-000000000004', false),
  ('19000000-0000-4000-8000-0000000000c5', '19000000-0000-4000-8000-0000000000a1',
   '19000000-0000-4000-8000-0000000000f2', '19000000-0000-4000-8000-000000000004', true);

insert into public.ninos (id, escuela_id, familia_id, nombre, apellidos, fecha_nacimiento, ingreso) values
  ('19000000-0000-4000-8000-0000000000d1', '19000000-0000-4000-8000-0000000000a1',
   '19000000-0000-4000-8000-0000000000f1', 'Ana', 'Uno', current_date - 3000, current_date - 400),
  ('19000000-0000-4000-8000-0000000000d3', '19000000-0000-4000-8000-0000000000b1',
   '19000000-0000-4000-8000-0000000000f3', 'Otro', 'Ajeno', current_date - 3000, current_date - 400);

insert into public.invitaciones (id, escuela_id, rol, token_hash, familia_id)
values ('19000000-0000-4000-8000-0000000000e1', '19000000-0000-4000-8000-0000000000a1',
        'familia', repeat('19', 32), '19000000-0000-4000-8000-0000000000f1');

set local role authenticated;

-- === Quien no es administracion de la escuela no toca nada ===============
-- Gestion (lee familias, no las escribe), una apoderada y la administracion
-- de OTRA escuela: las ocho funciones responden 42501, y nada cambia.

do $$
declare
  v_quien text;
  v_hecho text;
begin
  foreach v_quien in array array[
    '19000000-0000-4000-8000-000000000002',
    '19000000-0000-4000-8000-000000000003',
    '19000000-0000-4000-8000-000000000005'
  ] loop
    perform set_config('request.jwt.claims',
      format('{"sub":"%s","role":"authenticated"}', v_quien), true);

    v_hecho := null;
    begin
      perform public.sumar_nino('19000000-0000-4000-8000-0000000000f1', 'Intruso', 'Uno', current_date - 2500);
      v_hecho := 'sumar_nino';
    exception when insufficient_privilege then null; end;
    begin
      perform public.actualizar_nino('19000000-0000-4000-8000-0000000000d1', 'Cambiada', 'Uno', null, current_date - 3000, null);
      v_hecho := 'actualizar_nino';
    exception when insufficient_privilege then null; end;
    begin
      perform public.egresar_nino('19000000-0000-4000-8000-0000000000d1', current_date - 1);
      v_hecho := 'egresar_nino';
    exception when insufficient_privilege then null; end;
    begin
      perform public.reincorporar_nino('19000000-0000-4000-8000-0000000000d1');
      v_hecho := 'reincorporar_nino';
    exception when insufficient_privilege then null; end;
    begin
      perform public.quitar_de_familia('19000000-0000-4000-8000-0000000000c4');
      v_hecho := 'quitar_de_familia';
    exception when insufficient_privilege then null; end;
    begin
      perform public.dar_de_baja_familia('19000000-0000-4000-8000-0000000000f1');
      v_hecho := 'dar_de_baja_familia';
    exception when insufficient_privilege then null; end;
    begin
      perform public.reactivar_familia('19000000-0000-4000-8000-0000000000f1');
      v_hecho := 'reactivar_familia';
    exception when insufficient_privilege then null; end;

    if v_hecho is not null then
      raise exception 'FALLO: % dejo pasar a quien no es administracion (%)', v_hecho, v_quien;
    end if;
    if (select count(*) from public.ninos_egresados('19000000-0000-4000-8000-0000000000a1')) <> 0 then
      raise exception 'FALLO: ninos_egresados respondio a quien no es administracion (%)', v_quien;
    end if;
  end loop;
end $$;

-- Un registro que no existe responde igual que uno ajeno.
select set_config('request.jwt.claims',
  '{"sub":"19000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  perform public.egresar_nino('19000000-0000-4000-8000-0000000000d3', current_date - 1);
  raise exception 'FALLO: la administracion de A egreso a un nino de B';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform public.dar_de_baja_familia('19000000-0000-4000-8000-00000000dead');
  raise exception 'FALLO: una familia inexistente no respondio 42501';
exception when insufficient_privilege then null;
end $$;

reset role;
do $$
begin
  if (select nombre from public.ninos where id = '19000000-0000-4000-8000-0000000000d1') <> 'Ana'
     or (select egreso from public.ninos where id = '19000000-0000-4000-8000-0000000000d1') is not null
     or (select egreso from public.ninos where id = '19000000-0000-4000-8000-0000000000d3') is not null
     or (select count(*) from public.ninos where escuela_id = '19000000-0000-4000-8000-0000000000a1') <> 1
     or (select count(*) from public.familia_miembros where familia_id = '19000000-0000-4000-8000-0000000000f1') <> 2
     or not (select activa from public.familias where id = '19000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALLO: un intento rechazado dejo cambios';
  end if;
end $$;
set local role authenticated;

-- === La administracion suma, corrige, egresa y reincorpora ===============

do $$
declare
  v_hoy  date := (now() at time zone 'America/Santiago')::date;
  v_nino uuid;
  v      record;
begin
  v_nino := public.sumar_nino('19000000-0000-4000-8000-0000000000f1', '  Beto ', ' Uno  ', v_hoy - 2000);
  select * into v from public.ninos_de_escuela('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino;
  if v.nombre <> 'Beto' or v.apellidos <> 'Uno' or v.grupo_id is not null then
    raise exception 'FALLO: sumar_nino no guardo al hermano limpio';
  end if;

  perform public.actualizar_nino(v_nino, 'Alberto', 'Uno Dos', ' Beto ', v_hoy - 2001, null);
  select * into v from public.ninos_de_escuela('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino;
  if v.nombre <> 'Alberto' or v.apellidos <> 'Uno Dos' or v.nombre_preferido <> 'Beto'
     or v.fecha_nacimiento <> v_hoy - 2001 then
    raise exception 'FALLO: actualizar_nino no corrigio los datos';
  end if;

  -- El nombre preferido se puede borrar.
  perform public.actualizar_nino(v_nino, 'Alberto', 'Uno Dos', '  ', v_hoy - 2001, null);
  select * into v from public.ninos_de_escuela('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino;
  if v.nombre_preferido is not null then
    raise exception 'FALLO: no se pudo borrar el nombre preferido';
  end if;

  -- Egreso: sale de las listas y aparece entre los egresados.
  perform public.egresar_nino(v_nino, v_hoy);
  if exists (select 1 from public.ninos_de_escuela('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino) then
    raise exception 'FALLO: un nino egresado sigue en la lista';
  end if;
  select * into v from public.ninos_egresados('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino;
  if v.egreso is distinct from v_hoy or v.familia_nombre <> 'Familia Uno 0019' or not v.familia_activa then
    raise exception 'FALLO: ninos_egresados no muestra el egreso';
  end if;

  begin
    perform public.egresar_nino(v_nino, v_hoy);
    raise exception 'FALLO: se egreso dos veces al mismo nino';
  exception when invalid_parameter_value then null; end;

  perform public.reincorporar_nino(v_nino);
  if not exists (select 1 from public.ninos_de_escuela('19000000-0000-4000-8000-0000000000a1') n where n.id = v_nino) then
    raise exception 'FALLO: reincorporar_nino no lo devolvio a la lista';
  end if;

  begin
    perform public.reincorporar_nino(v_nino);
    raise exception 'FALLO: se reincorporo a un nino que no habia egresado';
  exception when invalid_parameter_value then null; end;
end $$;

-- === Datos que no son de un nino, y fechas imposibles ====================

do $$
declare
  v_hoy date := (now() at time zone 'America/Santiago')::date;
begin
  begin
    perform public.sumar_nino('19000000-0000-4000-8000-0000000000f1', '   ', 'Uno', v_hoy - 2000);
    raise exception 'FALLO: acepto un nino sin nombre';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.sumar_nino('19000000-0000-4000-8000-0000000000f1', 'Futuro', 'Uno', v_hoy + 1);
    raise exception 'FALLO: acepto una fecha de nacimiento futura';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.actualizar_nino('19000000-0000-4000-8000-0000000000d1', 'Ana', 'Uno', null, v_hoy - 20000, null);
    raise exception 'FALLO: acepto un nino de mas de 25 anos';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.egresar_nino('19000000-0000-4000-8000-0000000000d1', v_hoy + 1);
    raise exception 'FALLO: acepto un egreso futuro';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.egresar_nino('19000000-0000-4000-8000-0000000000d1', v_hoy - 401);
    raise exception 'FALLO: acepto un egreso anterior al ingreso';
  exception when invalid_parameter_value then null; end;
end $$;

-- === Las escrituras quedan en la auditoria ===============================

reset role;
do $$
begin
  if (select count(*) from public.auditoria
      where escuela_id = '19000000-0000-4000-8000-0000000000a1' and tabla = 'ninos'
        and actor = '19000000-0000-4000-8000-000000000001') < 5 then
    raise exception 'FALLO: los cambios sobre ninos no quedaron en la auditoria';
  end if;
  if not exists (select 1 from public.auditoria
      where escuela_id = '19000000-0000-4000-8000-0000000000a1' and tabla = 'ninos_egresados'
        and actor = '19000000-0000-4000-8000-000000000001') then
    raise exception 'FALLO: leer los egresados no quedo en la auditoria';
  end if;
end $$;
set local role authenticated;

-- === Quitar a una persona de una familia =================================
-- 4 esta en F1 y en F2: al salir de F1 sigue entrando como familia.
-- 3 solo esta en F1: al salir, deja de entrar.

select public.quitar_de_familia('19000000-0000-4000-8000-0000000000c4');

reset role;
do $$
begin
  if exists (select 1 from public.familia_miembros where id = '19000000-0000-4000-8000-0000000000c4') then
    raise exception 'FALLO: quitar_de_familia no quito el vinculo';
  end if;
  if not (select activa from public.membresias
          where perfil_id = '19000000-0000-4000-8000-000000000004' and rol = 'familia') then
    raise exception 'FALLO: quien sigue en otra familia perdio su entrada';
  end if;
end $$;
set local role authenticated;

select public.quitar_de_familia('19000000-0000-4000-8000-0000000000c3');

reset role;
do $$
begin
  if (select activa from public.membresias
      where perfil_id = '19000000-0000-4000-8000-000000000003' and rol = 'familia') then
    raise exception 'FALLO: quien ya no esta en ninguna familia sigue entrando';
  end if;
  -- Para la prueba de baja: 3 vuelve a F1.
  insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal)
  values ('19000000-0000-4000-8000-0000000000a1', '19000000-0000-4000-8000-0000000000f1',
          '19000000-0000-4000-8000-000000000003', true);
  update public.membresias set activa = true
  where perfil_id = '19000000-0000-4000-8000-000000000003' and rol = 'familia';
end $$;
set local role authenticated;

-- === Dar de baja una familia y reactivarla ===============================

select public.dar_de_baja_familia('19000000-0000-4000-8000-0000000000f1');

do $$
begin
  perform public.dar_de_baja_familia('19000000-0000-4000-8000-0000000000f1');
  raise exception 'FALLO: se dio de baja dos veces a la misma familia';
exception when invalid_parameter_value then null;
end $$;

do $$
begin
  perform public.sumar_nino('19000000-0000-4000-8000-0000000000f1', 'Tarde', 'Uno', current_date - 2000);
  raise exception 'FALLO: se sumo un nino a una familia dada de baja';
exception when invalid_parameter_value then null;
end $$;

do $$
begin
  perform public.reincorporar_nino('19000000-0000-4000-8000-0000000000d1');
  raise exception 'FALLO: se reincorporo a un nino de una familia dada de baja';
exception when invalid_parameter_value then null;
end $$;

reset role;
do $$
declare
  v_hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if (select activa from public.familias where id = '19000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALLO: la familia sigue activa';
  end if;
  if exists (select 1 from public.ninos
             where familia_id = '19000000-0000-4000-8000-0000000000f1' and egreso is distinct from v_hoy) then
    raise exception 'FALLO: la baja no egreso a todos los ninos hoy';
  end if;
  if (select revocada_en from public.invitaciones where id = '19000000-0000-4000-8000-0000000000e1') is null then
    raise exception 'FALLO: la baja no revoco el enlace pendiente';
  end if;
  if (select activa from public.membresias
      where perfil_id = '19000000-0000-4000-8000-000000000003' and rol = 'familia') then
    raise exception 'FALLO: una apoderada de la familia dada de baja sigue entrando';
  end if;
  -- Nada se borra.
  if (select count(*) from public.ninos where familia_id = '19000000-0000-4000-8000-0000000000f1') <> 2
     or not exists (select 1 from public.familia_miembros where familia_id = '19000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALLO: la baja borro datos';
  end if;
  -- La otra familia y la otra escuela, intactas.
  if not (select activa from public.familias where id = '19000000-0000-4000-8000-0000000000f2')
     or not (select activa from public.membresias
             where perfil_id = '19000000-0000-4000-8000-000000000004' and rol = 'familia')
     or (select egreso from public.ninos where id = '19000000-0000-4000-8000-0000000000d3') is not null then
    raise exception 'FALLO: la baja toco a otra familia';
  end if;
end $$;
set local role authenticated;

-- Con la sesion de la apoderada: ya no ve a sus hijos.
select set_config('request.jwt.claims',
  '{"sub":"19000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.ninos where familia_id = '19000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALLO: una apoderada dada de baja sigue viendo a sus hijos';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"19000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select public.reactivar_familia('19000000-0000-4000-8000-0000000000f1');

do $$
begin
  perform public.reactivar_familia('19000000-0000-4000-8000-0000000000f1');
  raise exception 'FALLO: se reactivo una familia que no estaba de baja';
exception when invalid_parameter_value then null;
end $$;

-- Los ninos no vuelven solos: se reincorporan uno a uno.
select public.reincorporar_nino('19000000-0000-4000-8000-0000000000d1');

reset role;
do $$
begin
  if not (select activa from public.familias where id = '19000000-0000-4000-8000-0000000000f1') then
    raise exception 'FALLO: reactivar_familia no la activo';
  end if;
  if not (select activa from public.membresias
          where perfil_id = '19000000-0000-4000-8000-000000000003' and rol = 'familia') then
    raise exception 'FALLO: reactivar_familia no devolvio la entrada a su apoderada';
  end if;
  if (select count(*) from public.ninos
      where familia_id = '19000000-0000-4000-8000-0000000000f1' and egreso is null) <> 1 then
    raise exception 'FALLO: tras reactivar debia volver solo el nino reincorporado';
  end if;
end $$;

select 'OK: todas las pruebas de 0019 pasaron' as resultado;

rollback;
