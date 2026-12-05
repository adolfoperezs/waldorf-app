-- Verificacion de 0023_ficha_de_familia.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 secretaria · 3 mama y 4 papa de F1
--            5 mama de F2 · 6 maestra guia.
-- Escuela B: 7 administracion, con su familia FB y un contacto.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('23000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0023@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0023'), now(), now()
from (values ('1', 'admin'), ('2', 'secretaria'), ('3', 'mama'), ('4', 'papa'),
             ('5', 'dos'), ('6', 'maestra'), ('7', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('23000000-0000-4000-8000-0000000000a1', 'prueba-0023-a', 'Prueba 0023 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('23000000-0000-4000-8000-0000000000b1', 'prueba-0023-b', 'Prueba 0023 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000001', 'administracion'),
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000002', 'secretaria'),
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000003', 'familia'),
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000004', 'familia'),
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000005', 'familia'),
  ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-000000000006', 'maestro_guia'),
  ('23000000-0000-4000-8000-0000000000b1', '23000000-0000-4000-8000-000000000007', 'administracion');

insert into public.familias (id, escuela_id, nombre) values
  ('23000000-0000-4000-8000-0000000000f1', '23000000-0000-4000-8000-0000000000a1', 'Familia Uno 0023'),
  ('23000000-0000-4000-8000-0000000000f2', '23000000-0000-4000-8000-0000000000a1', 'Familia Dos 0023'),
  ('23000000-0000-4000-8000-0000000000f9', '23000000-0000-4000-8000-0000000000b1', 'Familia de B 0023');

insert into public.familia_miembros (id, escuela_id, familia_id, perfil_id, principal) values
  ('23000000-0000-4000-8000-000000000301', '23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1', '23000000-0000-4000-8000-000000000003', true),
  ('23000000-0000-4000-8000-000000000302', '23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1', '23000000-0000-4000-8000-000000000004', false),
  ('23000000-0000-4000-8000-000000000303', '23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f2', '23000000-0000-4000-8000-000000000005', true);

-- El papa de F1 dejo su telefono; la mama no.
update public.perfiles set telefono = '+56 9 1111 2222'
where id = '23000000-0000-4000-8000-000000000004';

insert into public.familia_contactos (id, escuela_id, familia_id, nombre, relacion, telefono, es_emergencia)
values ('23000000-0000-4000-8000-0000000000c9', '23000000-0000-4000-8000-0000000000b1',
        '23000000-0000-4000-8000-0000000000f9', 'Contacto de B', 'tia', '+56 9 9999 0000', true);

set local role authenticated;

-- === La familia escribe lo suyo, y solo lo suyo ==========================

select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

insert into public.familia_contactos (id, escuela_id, familia_id, nombre, relacion, telefono, puede_retirar, es_emergencia)
values ('23000000-0000-4000-8000-0000000000c1', '23000000-0000-4000-8000-0000000000a1',
        '23000000-0000-4000-8000-0000000000f1', 'Abuela Uno', 'abuela', null, true, false);

do $$
begin
  if (select count(*) from public.familia_contactos) <> 1 then
    raise exception 'FALLO: la familia no ve exactamente su contacto';
  end if;

  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f2',
            'Intruso', 'nadie', true);
    raise exception 'FALLO: una familia anoto un contacto en otra familia';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
    values ('23000000-0000-4000-8000-0000000000b1', '23000000-0000-4000-8000-0000000000f9',
            'Intruso', 'nadie', true);
    raise exception 'FALLO: una familia anoto un contacto en otra escuela';
  exception when insufficient_privilege then null;
  end;

  -- La escuela del contacto es la de su familia: no se cruza.
  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
    values ('23000000-0000-4000-8000-0000000000b1', '23000000-0000-4000-8000-0000000000f1',
            'Cruzado', 'nadie', true);
    raise exception 'FALLO: un contacto quedo con la escuela de otra';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;

  -- Un contacto esta para algo.
  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
            'Sin motivo', 'vecino');
    raise exception 'FALLO: se anoto un contacto que no retira ni es de emergencia';
  exception when check_violation then null;
  end;

  -- A uno de emergencia hay que poder llamarlo.
  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, es_emergencia)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
            'Sin numero', 'vecino', true);
    raise exception 'FALLO: contacto de emergencia sin telefono';
  exception when check_violation then null;
  end;

  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, telefono, es_emergencia)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
            'Mal numero', 'vecino', 'llamame', true);
    raise exception 'FALLO: se acepto un telefono que no es un telefono';
  exception when check_violation then null;
  end;
end $$;

-- El otro apoderado de la misma familia corrige y quita.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
declare
  v_filas integer;
begin
  update public.familia_contactos set telefono = '+56 9 3333 4444', es_emergencia = true
  where id = '23000000-0000-4000-8000-0000000000c1';
  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'FALLO: el otro apoderado no pudo corregir el contacto';
  end if;

  -- Ni moverlo a otra familia.
  begin
    update public.familia_contactos set familia_id = '23000000-0000-4000-8000-0000000000f2'
    where id = '23000000-0000-4000-8000-0000000000c1';
    raise exception 'FALLO: se movio un contacto a otra familia';
  exception when insufficient_privilege then null;
  end;
end $$;

-- === Quien no es de la familia =========================================

-- Otra familia de la misma escuela: ni ve ni toca.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare
  v_filas integer;
begin
  if (select count(*) from public.familia_contactos) <> 0 then
    raise exception 'FALLO: una familia ve los contactos de otra';
  end if;
  update public.familia_contactos set nombre = 'Cambiado'
  where id = '23000000-0000-4000-8000-0000000000c1';
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: una familia cambio el contacto de otra';
  end if;
  delete from public.familia_contactos where id = '23000000-0000-4000-8000-0000000000c1';
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: una familia borro el contacto de otra';
  end if;

  begin
    perform * from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: una familia vio a los apoderados de otra por la funcion';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.anotar_parentesco('23000000-0000-4000-8000-000000000301', 'madre');
    raise exception 'FALLO: una familia anoto el parentesco en otra';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: una familia confirmo la ficha de otra';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La maestra todavia no ve contactos: los vera en la vista de emergencia.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.familia_contactos) <> 0 then
    raise exception 'FALLO: una maestra ve los contactos por la tabla';
  end if;
  begin
    perform * from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: una maestra vio a los apoderados por la funcion';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Secretaria lee, con telefonos, y no escribe.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.familia_contactos) <> 1 then
    raise exception 'FALLO: secretaria no ve los contactos de su escuela (o ve los de otra)';
  end if;
  if (select telefono from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1')
      where perfil_id = '23000000-0000-4000-8000-000000000004') is distinct from '+56 9 1111 2222' then
    raise exception 'FALLO: secretaria no ve el telefono de un apoderado';
  end if;
  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
            'De secretaria', 'nadie', true);
    raise exception 'FALLO: secretaria anoto un contacto';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: secretaria confirmo una ficha';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La administracion de otra escuela no ve nada de esta.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.familia_contactos
             where escuela_id = '23000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: otra escuela ve los contactos';
  end if;
  begin
    perform * from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: otra escuela vio a los apoderados';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: otra escuela confirmo la ficha';
  exception when insufficient_privilege then null;
  end;
end $$;

-- === Apoderados: el telefono del otro no se muestra ====================

select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  if (select count(*) from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1')) <> 2 then
    raise exception 'FALLO: la mama no ve a los dos apoderados de su familia';
  end if;

  select * into v from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1')
  where perfil_id = '23000000-0000-4000-8000-000000000004';
  if v.telefono is not null or not v.tiene_telefono or v.soy_yo then
    raise exception 'FALLO: la mama ve el telefono del papa (o no sabe que lo dejo)';
  end if;

  select * into v from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1')
  where perfil_id = '23000000-0000-4000-8000-000000000003';
  if not v.soy_yo or v.tiene_telefono then
    raise exception 'FALLO: la mama no se reconoce a si misma en la lista';
  end if;
end $$;

-- === Confirmar: dice que falta ==========================================

do $$
begin
  if public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1') <> 'falta_parentesco' then
    raise exception 'FALLO: se confirmo una ficha sin parentescos';
  end if;

  begin
    perform public.anotar_parentesco('23000000-0000-4000-8000-000000000301', 'x');
    raise exception 'FALLO: se acepto un parentesco de una letra';
  exception when invalid_parameter_value then null;
  end;

  -- Anota el suyo y el del otro apoderado.
  perform public.anotar_parentesco('23000000-0000-4000-8000-000000000301', '  madre ');
  perform public.anotar_parentesco('23000000-0000-4000-8000-000000000302', 'padre');
  if (select relacion from public.apoderados_de_familia('23000000-0000-4000-8000-0000000000f1')
      where soy_yo) <> 'madre' then
    raise exception 'FALLO: el parentesco no quedo guardado y recortado';
  end if;

  if public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1') <> 'ok' then
    raise exception 'FALLO: no se confirmo una ficha completa';
  end if;
  if (select count(*) from public.confirmaciones_de_ficha
      where familia_id = '23000000-0000-4000-8000-0000000000f1'
        and medio = 'en_linea'
        and confirmada_por = '23000000-0000-4000-8000-000000000003') <> 1 then
    raise exception 'FALLO: la confirmacion no quedo con quien y como';
  end if;

  -- Por la API no se escribe ni se borra una confirmacion.
  begin
    insert into public.confirmaciones_de_ficha (escuela_id, familia_id)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: se inserto una confirmacion por la tabla';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.confirmaciones_de_ficha
    where familia_id = '23000000-0000-4000-8000-0000000000f1';
    raise exception 'FALLO: se borro una confirmacion';
  exception when insufficient_privilege then null;
  end;
end $$;

-- F2: con parentesco pero sin ningun telefono a quien llamar.
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  perform public.anotar_parentesco('23000000-0000-4000-8000-000000000303', 'madre');
  if public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f2') <> 'falta_telefono' then
    raise exception 'FALLO: se confirmo una ficha sin telefono de emergencia';
  end if;
  if exists (select 1 from public.confirmaciones_de_ficha
             where familia_id = '23000000-0000-4000-8000-0000000000f2') then
    raise exception 'FALLO: quedo una confirmacion de una ficha incompleta';
  end if;

  insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, telefono, es_emergencia)
  values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f2',
          'Tio Dos', 'tio', '+56 9 5555 6666', true);
  if public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f2') <> 'ok' then
    raise exception 'FALLO: un contacto de emergencia no basto para confirmar';
  end if;

  -- No ve la confirmacion de la otra familia.
  if (select count(*) from public.confirmaciones_de_ficha) <> 1 then
    raise exception 'FALLO: una familia ve las confirmaciones de otra';
  end if;
end $$;

-- === La administracion: la ficha en papel ===============================

select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
  values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
          'Vecina Uno', 'vecina', true);
  perform public.anotar_parentesco('23000000-0000-4000-8000-000000000302', 'papa');

  if public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f1') <> 'ok' then
    raise exception 'FALLO: la administracion no pudo confirmar la ficha en papel';
  end if;
  if (select medio from public.confirmaciones_de_ficha
      where familia_id = '23000000-0000-4000-8000-0000000000f1'
      order by confirmada_en desc limit 1) <> 'papel' then
    raise exception 'FALLO: la confirmacion de la administracion no quedo como papel';
  end if;
  if (select count(*) from public.confirmaciones_de_ficha) <> 3 then
    raise exception 'FALLO: la administracion no ve todas las confirmaciones de su escuela';
  end if;
end $$;

reset role;

-- === Auditoria, tope y familia dada de baja ============================

do $$
begin
  if (select count(*) from public.auditoria
      where escuela_id = '23000000-0000-4000-8000-0000000000a1'
        and tabla = 'public.familia_contactos' and operacion = 'INSERT') <> 3 then
    raise exception 'FALLO: los contactos no quedaron en la auditoria';
  end if;
  if (select count(*) from public.auditoria
      where escuela_id = '23000000-0000-4000-8000-0000000000a1'
        and tabla = 'public.confirmaciones_de_ficha' and operacion = 'INSERT') <> 3 then
    raise exception 'FALLO: las confirmaciones no quedaron en la auditoria';
  end if;

  -- Hasta 12 personas por familia: F1 tiene 2, entran 10 mas y la 13 no.
  insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
  select '23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
         'Persona ' || g, 'conocido', true
  from generate_series(1, 10) as g;
  begin
    insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, puede_retirar)
    values ('23000000-0000-4000-8000-0000000000a1', '23000000-0000-4000-8000-0000000000f1',
            'La trece', 'conocido', true);
    raise exception 'FALLO: se anotaron mas de 12 personas en una familia';
  exception when check_violation then null;
  end;

  update public.familias set activa = false where id = '23000000-0000-4000-8000-0000000000f2';
end $$;

-- Una familia dada de baja ya no escribe ni confirma (su historia se lee).
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"23000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare
  v_filas integer;
begin
  update public.familia_contactos set nombre = 'Despues de la baja'
  where familia_id = '23000000-0000-4000-8000-0000000000f2';
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: una familia dada de baja cambio su ficha';
  end if;
  begin
    perform public.confirmar_ficha_de_familia('23000000-0000-4000-8000-0000000000f2');
    raise exception 'FALLO: una familia dada de baja confirmo su ficha';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- La escuela entera se puede borrar con sus fichas (leccion de 0022).
do $$
begin
  delete from public.escuelas where id = '23000000-0000-4000-8000-0000000000a1';
  if exists (select 1 from public.familia_contactos
             where escuela_id = '23000000-0000-4000-8000-0000000000a1')
     or exists (select 1 from public.confirmaciones_de_ficha
                where escuela_id = '23000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: quedaron fichas de una escuela borrada';
  end if;
  if not exists (select 1 from public.familia_contactos
                 where id = '23000000-0000-4000-8000-0000000000c9') then
    raise exception 'FALLO: borrar una escuela se llevo los contactos de otra';
  end if;
end $$;

select 'OK: todas las pruebas de 0023 pasaron' as resultado;

rollback;
