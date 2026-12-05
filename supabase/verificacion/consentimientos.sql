-- Verificacion de 0021_consentimientos.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 gestion · 3 y 4 apoderados de F1
--            5 apoderada de F2 · 6 apoderada de F3. Un grupo, un nino por familia.
-- Escuela B: 7 administracion, con su propio tipo.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('21000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0021@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0021'), now(), now()
from (values ('1', 'admin'), ('2', 'gestion'), ('3', 'mama'), ('4', 'papa'),
             ('5', 'dos'), ('6', 'tres'), ('7', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('21000000-0000-4000-8000-0000000000a1', 'prueba-0021-a', 'Prueba 0021 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('21000000-0000-4000-8000-0000000000b1', 'prueba-0021-b', 'Prueba 0021 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000001', 'administracion'),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000002', 'gestion'),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000003', 'familia'),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000004', 'familia'),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000005', 'familia'),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-000000000006', 'familia'),
  ('21000000-0000-4000-8000-0000000000b1', '21000000-0000-4000-8000-000000000007', 'administracion');

insert into public.grupos (id, escuela_id, nombre, anio_cohorte)
values ('21000000-0000-4000-8000-0000000000c1', '21000000-0000-4000-8000-0000000000a1', 'Grupo 0021', 2024);

insert into public.familias (id, escuela_id, nombre) values
  ('21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000a1', 'Familia Uno 0021'),
  ('21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-0000000000a1', 'Familia Dos 0021'),
  ('21000000-0000-4000-8000-0000000000f3', '21000000-0000-4000-8000-0000000000a1', 'Familia Tres 0021');

insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal) values
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-000000000003', true),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-000000000004', false),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-000000000005', true),
  ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-0000000000f3', '21000000-0000-4000-8000-000000000006', true);

insert into public.ninos (id, escuela_id, familia_id, grupo_id, nombre, apellidos, fecha_nacimiento)
select ('21000000-0000-4000-8000-0000000000d' || n)::uuid, '21000000-0000-4000-8000-0000000000a1',
       ('21000000-0000-4000-8000-0000000000f' || n)::uuid, '21000000-0000-4000-8000-0000000000c1',
       'Nino' || n, 'De F' || n, current_date - 3000
from (values ('1'), ('2'), ('3')) as t(n);

-- La escuela B tiene su propio tipo, para probar que no se cruzan.
insert into public.tipos_consentimiento (id, escuela_id, nombre)
values ('21000000-0000-4000-8000-0000000000e9', '21000000-0000-4000-8000-0000000000b1', 'Tipo de B');
insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
values ('21000000-0000-4000-8000-0000000000b1', '21000000-0000-4000-8000-0000000000e9',
        'Un texto de la otra escuela, de mas de veinte letras.');

set local role authenticated;

-- === Sin el consentimiento, no hay lista del curso =======================

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 0 then
    raise exception 'FALLO: hay lista del curso sin que la escuela la haya habilitado';
  end if;
end $$;

-- === Solo administracion escribe tipos y textos ==========================

do $$
declare
  v_quien text;
begin
  foreach v_quien in array array[
    '21000000-0000-4000-8000-000000000002',
    '21000000-0000-4000-8000-000000000003',
    '21000000-0000-4000-8000-000000000007'
  ] loop
    perform set_config('request.jwt.claims',
      format('{"sub":"%s","role":"authenticated"}', v_quien), true);
    begin
      insert into public.tipos_consentimiento (escuela_id, nombre)
      values ('21000000-0000-4000-8000-0000000000a1', 'Intruso');
      raise exception 'FALLO: % creo un tipo de consentimiento', v_quien;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

insert into public.tipos_consentimiento (id, escuela_id, nombre, efecto, es_compromiso) values
  ('21000000-0000-4000-8000-0000000000e1', '21000000-0000-4000-8000-0000000000a1', 'Lista del curso', 'lista_del_curso', false),
  ('21000000-0000-4000-8000-0000000000e2', '21000000-0000-4000-8000-0000000000a1', 'Uso de imagen', null, false),
  ('21000000-0000-4000-8000-0000000000e3', '21000000-0000-4000-8000-0000000000a1', 'Reglamento', null, true);

do $$
begin
  insert into public.tipos_consentimiento (escuela_id, nombre, efecto)
  values ('21000000-0000-4000-8000-0000000000a1', 'Otra lista', 'lista_del_curso');
  raise exception 'FALLO: dos tipos activos con el mismo efecto';
exception when unique_violation then null;
end $$;

-- Un tipo sin texto no se puede responder, y no habilita la lista.
select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 0 then
    raise exception 'FALLO: un tipo sin texto habilito la lista';
  end if;
  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e1', true);
  raise exception 'FALLO: se respondio un consentimiento sin texto';
exception when invalid_parameter_value then null;
end $$;

-- La administracion publica los textos. La version no la decide quien llama.
select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

insert into public.textos_consentimiento (id, escuela_id, tipo_id, version, texto) values
  ('21000000-0000-4000-8000-000000000101', '21000000-0000-4000-8000-0000000000a1',
   '21000000-0000-4000-8000-0000000000e1', 99, 'Acepto aparecer en la lista del curso de mi hijo.'),
  ('21000000-0000-4000-8000-000000000102', '21000000-0000-4000-8000-0000000000a1',
   '21000000-0000-4000-8000-0000000000e2', 99, 'Autorizo el uso de la imagen de mis hijos en redes.'),
  ('21000000-0000-4000-8000-000000000103', '21000000-0000-4000-8000-0000000000a1',
   '21000000-0000-4000-8000-0000000000e3', 99, 'Lei el reglamento de la escuela y me comprometo.');

do $$
declare v record;
begin
  select * into v from public.textos_consentimiento where id = '21000000-0000-4000-8000-000000000101';
  if v.version <> 1 or v.publicado_por is distinct from '21000000-0000-4000-8000-000000000001' then
    raise exception 'FALLO: la version o quien publica las decidio quien llamo';
  end if;
  -- Mientras nadie responda, el texto se corrige sin crear versiones.
  update public.textos_consentimiento
  set texto = 'Acepto que mi familia aparezca en la lista del curso.'
  where id = '21000000-0000-4000-8000-000000000101';
  if (select version from public.textos_consentimiento
      where id = '21000000-0000-4000-8000-000000000101') <> 1 then
    raise exception 'FALLO: corregir un texto sin respuestas cambio su version';
  end if;
end $$;

-- === La lista existe, y muestra solo a quienes aceptaron =================

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
declare r record;
begin
  -- Nadie respondio todavia: cada familia ve solo a su hijo.
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 1 then
    raise exception 'FALLO: sin respuestas, una familia deberia ver solo a su hijo';
  end if;
  select * into r from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1');
  if not r.es_mio then
    raise exception 'FALLO: el unico nino visible deberia ser el propio';
  end if;

  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e1', true);
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select public.responder_consentimiento(
  '21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-0000000000e1', true);

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
select public.responder_consentimiento(
  '21000000-0000-4000-8000-0000000000f3', '21000000-0000-4000-8000-0000000000e1', false);

do $$
begin
  -- F3 dijo que no: no aparece para los demas, pero ve a quienes aceptaron
  -- (mirar la lista no exige aparecer en ella) y a su propio hijo.
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 3 then
    raise exception 'FALLO: quien no acepto deberia ver a su hijo y a los dos que aceptaron';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 2 then
    raise exception 'FALLO: F1 deberia ver a su hijo y al de F2';
  end if;
  if exists (select 1 from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')
             where nino_id = '21000000-0000-4000-8000-0000000000d3') then
    raise exception 'FALLO: aparece en la lista una familia que no acepto';
  end if;
end $$;

-- === Revocar es responder que no. Lo hace cualquier integrante ===========

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
select public.responder_consentimiento(
  '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e1', false);

do $$
begin
  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e1', false);
  raise exception 'FALLO: se registro dos veces la misma respuesta';
exception when invalid_parameter_value then null;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000005","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 1 then
    raise exception 'FALLO: tras revocar F1, F2 deberia ver solo a su hijo';
  end if;
end $$;

-- === Un compromiso solo se acepta ========================================

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  begin
    perform public.responder_consentimiento(
      '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e3', false);
    raise exception 'FALLO: se rechazo un compromiso en linea';
  exception when invalid_parameter_value then null; end;

  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e3', true);
end $$;

-- === Nadie responde por otra familia =====================================

do $$
begin
  begin
    perform public.responder_consentimiento(
      '21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-0000000000e2', true);
    raise exception 'FALLO: una apoderada respondio por otra familia';
  exception when insufficient_privilege then null; end;

  begin
    perform public.registrar_consentimiento_en_papel(
      '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e2', true, current_date - 1);
    raise exception 'FALLO: una apoderada registro una respuesta en papel';
  exception when insufficient_privilege then null; end;

  -- El tipo de otra escuela no sirve para esta.
  begin
    perform public.responder_consentimiento(
      '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e9', true);
    raise exception 'FALLO: se respondio con un tipo de otra escuela';
  exception when invalid_parameter_value then null; end;
end $$;

do $$
declare
  v_quien text;
begin
  -- Ni gestion ni la administracion de otra escuela registran nada.
  foreach v_quien in array array[
    '21000000-0000-4000-8000-000000000002', '21000000-0000-4000-8000-000000000007'
  ] loop
    perform set_config('request.jwt.claims',
      format('{"sub":"%s","role":"authenticated"}', v_quien), true);
    begin
      perform public.registrar_consentimiento_en_papel(
        '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e2', true, current_date - 1);
      raise exception 'FALLO: % registro una respuesta en papel', v_quien;
    exception when insufficient_privilege then null; end;
    begin
      perform public.responder_consentimiento(
        '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e2', true);
      raise exception 'FALLO: % respondio por una familia', v_quien;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;

-- === La administracion registra lo firmado en papel ======================

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  perform public.registrar_consentimiento_en_papel(
    '21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-0000000000e2', true, current_date - 3);

  begin
    perform public.registrar_consentimiento_en_papel(
      '21000000-0000-4000-8000-0000000000f3', '21000000-0000-4000-8000-0000000000e2', true, current_date + 2);
    raise exception 'FALLO: acepto un papel con fecha futura';
  exception when invalid_parameter_value then null; end;

  -- En papel si se puede retirar un compromiso.
  perform public.registrar_consentimiento_en_papel(
    '21000000-0000-4000-8000-0000000000f1', '21000000-0000-4000-8000-0000000000e3', false, current_date - 1);
end $$;

-- === Un texto respondido no se reescribe: version nueva ==================

do $$
begin
  begin
    update public.textos_consentimiento set texto = 'Otro texto completamente distinto al firmado.'
    where id = '21000000-0000-4000-8000-000000000101';
    raise exception 'FALLO: se reescribio un texto que ya tenia respuestas';
  exception when check_violation then null; end;

  begin
    delete from public.textos_consentimiento where id = '21000000-0000-4000-8000-000000000101';
    raise exception 'FALLO: se borro un texto que ya tenia respuestas';
  exception when check_violation then null; end;

  insert into public.textos_consentimiento (id, escuela_id, tipo_id, texto)
  values ('21000000-0000-4000-8000-000000000201', '21000000-0000-4000-8000-0000000000a1',
          '21000000-0000-4000-8000-0000000000e1', 'Acepto aparecer en la lista del curso, version dos.');
  if (select version from public.textos_consentimiento
      where id = '21000000-0000-4000-8000-000000000201') <> 2 then
    raise exception 'FALLO: la version nueva no es la 2';
  end if;
end $$;

-- Lo aceptado con la version anterior sigue valiendo hasta que la familia
-- conteste de nuevo; y la respuesta nueva queda con la version nueva.
select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000006","role":"authenticated"}', true);

do $$
begin
  if not exists (select 1 from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')
                 where nino_id = '21000000-0000-4000-8000-0000000000d2') then
    raise exception 'FALLO: una version nueva del texto anulo lo ya aceptado';
  end if;
  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f3', '21000000-0000-4000-8000-0000000000e1', true);
end $$;

-- === Las respuestas no se editan ni se borran por la API =================

do $$
begin
  begin
    update public.consentimientos set otorgado = true
    where familia_id = '21000000-0000-4000-8000-0000000000f3';
    raise exception 'FALLO: se edito una respuesta por la API';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.consentimientos where familia_id = '21000000-0000-4000-8000-0000000000f3';
    raise exception 'FALLO: se borro una respuesta por la API';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado)
    values ('21000000-0000-4000-8000-0000000000a1', '21000000-0000-4000-8000-0000000000f3',
            '21000000-0000-4000-8000-0000000000e2', '21000000-0000-4000-8000-000000000102', true);
    raise exception 'FALLO: se inserto una respuesta por la API, sin pasar por la funcion';
  exception when insufficient_privilege then null; end;
end $$;

-- === Cada quien ve lo que le toca ========================================

do $$
begin
  -- La familia F3: solo lo suyo.
  if exists (select 1 from public.consentimientos
             where familia_id <> '21000000-0000-4000-8000-0000000000f3') then
    raise exception 'FALLO: una familia ve las respuestas de otra';
  end if;
  if (select count(*) from public.consentimientos) <> 2 then
    raise exception 'FALLO: F3 deberia ver sus dos respuestas (no y despues si)';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  -- Gestion ve el avance de toda la escuela: 8 respuestas.
  if (select count(*) from public.consentimientos) <> 8 then
    raise exception 'FALLO: gestion deberia ver las 8 respuestas de la escuela, ve %',
      (select count(*) from public.consentimientos);
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.consentimientos) <> 0
     or exists (select 1 from public.tipos_consentimiento
                where escuela_id = '21000000-0000-4000-8000-0000000000a1')
     or exists (select 1 from public.textos_consentimiento
                where escuela_id = '21000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: otra escuela ve consentimientos, tipos o textos ajenos';
  end if;
end $$;

-- === El registro dice quien, como y que version ==========================

reset role;
do $$
declare v record;
begin
  -- F1 y la lista: acepto la mama, revoco el papa.
  if (select array_agg(respondido_por order by respondido_en)
      from public.consentimientos
      where familia_id = '21000000-0000-4000-8000-0000000000f1'
        and tipo_id = '21000000-0000-4000-8000-0000000000e1')
     is distinct from array['21000000-0000-4000-8000-000000000003',
                            '21000000-0000-4000-8000-000000000004']::uuid[] then
    raise exception 'FALLO: el registro no dice quien respondio cada vez';
  end if;

  select * into v from public.consentimientos
  where familia_id = '21000000-0000-4000-8000-0000000000f2'
    and tipo_id = '21000000-0000-4000-8000-0000000000e2';
  if v.medio <> 'papel' or v.fecha_del_papel <> current_date - 3
     or v.respondido_por is distinct from '21000000-0000-4000-8000-000000000001' then
    raise exception 'FALLO: la respuesta en papel no guardo medio, fecha y quien la registro';
  end if;

  -- La respuesta nueva de F3 quedo con la version 2.
  if not exists (select 1 from public.consentimientos
                 where familia_id = '21000000-0000-4000-8000-0000000000f3'
                   and texto_id = '21000000-0000-4000-8000-000000000201' and otorgado) then
    raise exception 'FALLO: la respuesta nueva no quedo ligada a la version vigente';
  end if;

  if (select count(*) from public.auditoria
      where escuela_id = '21000000-0000-4000-8000-0000000000a1'
        and tabla = 'public.consentimientos' and operacion = 'INSERT') <> 8 then
    raise exception 'FALLO: las respuestas no quedaron en la auditoria';
  end if;
end $$;
set local role authenticated;

-- === Si la escuela desactiva el tipo, la lista se apaga ==================

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
update public.tipos_consentimiento set activo = false
where id = '21000000-0000-4000-8000-0000000000e1';

select set_config('request.jwt.claims',
  '{"sub":"21000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.companeros_de_curso('21000000-0000-4000-8000-0000000000a1')) <> 0 then
    raise exception 'FALLO: la lista sigue encendida con el tipo desactivado';
  end if;
  perform public.responder_consentimiento(
    '21000000-0000-4000-8000-0000000000f2', '21000000-0000-4000-8000-0000000000e1', false);
  raise exception 'FALLO: se respondio un tipo desactivado';
exception when invalid_parameter_value then null;
end $$;

reset role;

-- === 0022: la escuela entera se puede borrar, con sus respuestas =========
-- Dentro de la escuela un texto respondido no se borra (probado arriba);
-- cuando se va la escuela, su cascada no puede quedar trabada por ese candado.

do $$
begin
  if not exists (select 1 from public.consentimientos
                 where escuela_id = '21000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: la prueba de borrado necesita respuestas y no hay';
  end if;
  begin
    delete from public.textos_consentimiento
    where id in (select texto_id from public.consentimientos
                 where escuela_id = '21000000-0000-4000-8000-0000000000a1' limit 1);
    raise exception 'FALLO: se borro un texto respondido con la escuela viva';
  exception when check_violation then null;
  end;

  delete from public.escuelas where id = '21000000-0000-4000-8000-0000000000a1';

  if exists (select 1 from public.consentimientos
             where escuela_id = '21000000-0000-4000-8000-0000000000a1')
     or exists (select 1 from public.textos_consentimiento
                where escuela_id = '21000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: quedaron consentimientos de una escuela borrada';
  end if;
  if not exists (select 1 from public.textos_consentimiento
                 where escuela_id = '21000000-0000-4000-8000-0000000000b1') then
    raise exception 'FALLO: borrar una escuela se llevo los textos de otra';
  end if;
end $$;

select 'OK: todas las pruebas de 0021 y 0022 pasaron' as resultado;

rollback;
