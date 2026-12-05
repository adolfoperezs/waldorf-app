-- Verificacion de 0024_cuidado.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 secretaria · 3 mama de F1 · 4 mama de F2
--            5 maestra guia de G1 · 6 reemplazo en G1 · 7 maestra de G2 · 8 gestion.
--            G1 tiene a N1 (de F1) y N2 (de F2). F1 consiente; F2 no.
-- Escuela B: 9 administracion.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('24000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0024@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0024'), now(), now()
from (values ('1', 'admin'), ('2', 'secretaria'), ('3', 'mama1'), ('4', 'mama2'),
             ('5', 'guia'), ('6', 'reemplazo'), ('7', 'otra'), ('8', 'gestion'),
             ('9', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('24000000-0000-4000-8000-0000000000a1', 'prueba-0024-a', 'Prueba 0024 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('24000000-0000-4000-8000-0000000000b1', 'prueba-0024-b', 'Prueba 0024 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000001', 'administracion'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000002', 'secretaria'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000003', 'familia'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000004', 'familia'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000005', 'maestro_guia'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000006', 'maestro_especialidad'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000007', 'maestro_guia'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-000000000008', 'gestion'),
  ('24000000-0000-4000-8000-0000000000b1', '24000000-0000-4000-8000-000000000009', 'administracion');

insert into public.grupos (id, escuela_id, nombre, anio_cohorte) values
  ('24000000-0000-4000-8000-0000000000c1', '24000000-0000-4000-8000-0000000000a1', 'Grupo Uno 0024', 2024),
  ('24000000-0000-4000-8000-0000000000c2', '24000000-0000-4000-8000-0000000000a1', 'Grupo Dos 0024', 2022);

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo) values
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000c1', '24000000-0000-4000-8000-000000000005', 'guia'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000c2', '24000000-0000-4000-8000-000000000007', 'guia');
insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, hasta) values
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000c1', '24000000-0000-4000-8000-000000000006', 'reemplazo', current_date + 7);

insert into public.familias (id, escuela_id, nombre) values
  ('24000000-0000-4000-8000-0000000000f1', '24000000-0000-4000-8000-0000000000a1', 'Familia Uno 0024'),
  ('24000000-0000-4000-8000-0000000000f2', '24000000-0000-4000-8000-0000000000a1', 'Familia Dos 0024');

insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal, relacion) values
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f1', '24000000-0000-4000-8000-000000000003', true, 'madre'),
  ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f2', '24000000-0000-4000-8000-000000000004', true, 'madre');

update public.perfiles set telefono = '+56 9 2400 0003'
where id = '24000000-0000-4000-8000-000000000003';

insert into public.familia_contactos (escuela_id, familia_id, nombre, relacion, telefono, puede_retirar, es_emergencia)
values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f1',
        'Abuela 0024', 'abuela', '+56 9 2400 0099', true, true);

insert into public.ninos (id, escuela_id, familia_id, grupo_id, nombre, apellidos, fecha_nacimiento) values
  ('24000000-0000-4000-8000-0000000000d1', '24000000-0000-4000-8000-0000000000a1',
   '24000000-0000-4000-8000-0000000000f1', '24000000-0000-4000-8000-0000000000c1', 'Nino1', 'De F1', current_date - 3000),
  ('24000000-0000-4000-8000-0000000000d2', '24000000-0000-4000-8000-0000000000a1',
   '24000000-0000-4000-8000-0000000000f2', '24000000-0000-4000-8000-0000000000c1', 'Nino2', 'De F2', current_date - 3100);

-- === Sin el consentimiento de cuidado, el modulo esta apagado ============

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'alergia', 'Picadura de abeja');
  raise exception 'FALLO: se anoto un antecedente sin que la escuela pida el consentimiento';
exception when invalid_parameter_value then null;
end $$;
reset role;

-- La escuela lo pide; F1 acepta, F2 no responde.
insert into public.tipos_consentimiento (id, escuela_id, nombre, efecto)
values ('24000000-0000-4000-8000-0000000000e1', '24000000-0000-4000-8000-0000000000a1',
        'Datos de cuidado 0024', 'cuidado');
insert into public.textos_consentimiento (id, escuela_id, tipo_id, texto)
values ('24000000-0000-4000-8000-000000000201', '24000000-0000-4000-8000-0000000000a1',
        '24000000-0000-4000-8000-0000000000e1',
        'Autorizo a la escuela a registrar los antecedentes de cuidado de mis hijos.');
insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por)
values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f1',
        '24000000-0000-4000-8000-0000000000e1', '24000000-0000-4000-8000-000000000201',
        true, '24000000-0000-4000-8000-000000000003');

set local role authenticated;

-- === La familia anota lo suyo ===========================================

select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  v_id uuid;
begin
  v_id := public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'alergia',
                                '  Picadura de abeja  ', 'Lleva autoinyector en la mochila');
  perform set_config('prueba.antecedente', v_id::text, true);

  if (select count(*) from public.antecedentes_de_cuidado) <> 1 then
    raise exception 'FALLO: la familia no ve su antecedente por la tabla';
  end if;
  if (select descripcion from public.antecedentes_de_cuidado) <> 'Picadura de abeja' then
    raise exception 'FALLO: la descripcion no quedo recortada';
  end if;

  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d2', 'alergia', 'Mani');
    raise exception 'FALLO: una familia anoto el cuidado del hijo de otra';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000ff', 'alergia', 'Mani');
    raise exception 'FALLO: se anoto el cuidado de un nino que no existe';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'diagnostico', 'Algo');
    raise exception 'FALLO: se acepto una clase que no existe';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'tratamiento',
                                  'Antibiotico', null, current_date - 2);
    raise exception 'FALLO: se acepto un tratamiento que ya termino';
  exception when invalid_parameter_value then null;
  end;

  -- Por la API la tabla no se escribe.
  begin
    insert into public.antecedentes_de_cuidado (escuela_id, nino_id, clase, descripcion)
    values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000d1',
            'alergia', 'Por la tabla');
    raise exception 'FALLO: se inserto un antecedente por la tabla';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.antecedentes_de_cuidado;
    raise exception 'FALLO: se borro un antecedente por la tabla';
  exception when insufficient_privilege then null;
  end;
end $$;

-- F2 no consintio: no anota, ni ve lo de F1.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.antecedentes_de_cuidado) <> 0 then
    raise exception 'FALLO: una familia ve los antecedentes de otra por la tabla';
  end if;
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d2', 'alergia', 'Mani');
    raise exception 'FALLO: se anoto sin el consentimiento de la familia';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.confirmar_cuidado('24000000-0000-4000-8000-0000000000d2');
    raise exception 'FALLO: se confirmo sin el consentimiento de la familia';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform * from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1');
    raise exception 'FALLO: una familia vio el cuidado de otra por la funcion';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.corregir_cuidado(current_setting('prueba.antecedente')::uuid, 'alergia', 'Cambiado');
    raise exception 'FALLO: una familia corrigio el antecedente de otra';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.quitar_cuidado(current_setting('prueba.antecedente')::uuid);
    raise exception 'FALLO: una familia quito el antecedente de otra';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')) <> 0 then
    raise exception 'FALLO: una familia abrio la vista de emergencia';
  end if;
end $$;

-- === Nadie mas lee por la tabla =========================================

do $$
declare
  v_quien text;
begin
  -- administracion, secretaria, guia, reemplazo, otra maestra, gestion, otra escuela
  foreach v_quien in array array['1', '2', '5', '6', '7', '8', '9'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"24000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    if (select count(*) from public.antecedentes_de_cuidado) <> 0 then
      raise exception 'FALLO: la persona % lee antecedentes por la tabla', v_quien;
    end if;
  end loop;
end $$;

-- === cuidado_de_familia: la familia y la administracion =================

do $$
declare
  v_quien text;
begin
  -- secretaria, guia, reemplazo, gestion, otra escuela: no.
  foreach v_quien in array array['2', '5', '6', '8', '9'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"24000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    begin
      perform * from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1');
      raise exception 'FALLO: la persona % vio el cuidado de una familia', v_quien;
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform set_config('request.jwt.claims',
    '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
  if (select jsonb_array_length(antecedentes) from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) <> 1 then
    raise exception 'FALLO: la familia no ve su antecedente por la funcion';
  end if;

  perform set_config('request.jwt.claims',
    '{"sub":"24000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
  if (select jsonb_array_length(antecedentes) from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) <> 1
     or not (select consiente from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) then
    raise exception 'FALLO: la administracion no ve el cuidado de una familia que consiente';
  end if;
  if (select consiente from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f2')) then
    raise exception 'FALLO: F2 figura como si hubiera consentido';
  end if;
end $$;

-- === La vista de emergencia =============================================

do $$
declare
  v_quien text;
  v record;
begin
  -- secretaria, otra maestra, gestion, otra escuela: nada.
  foreach v_quien in array array['2', '7', '8', '9'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"24000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    if (select count(*) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')) <> 0 then
      raise exception 'FALLO: la persona % abrio la vista de emergencia de un grupo ajeno', v_quien;
    end if;
  end loop;

  -- administracion, guia y reemplazo: los dos ninos.
  foreach v_quien in array array['1', '5', '6'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"24000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    if (select count(*) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')) <> 2 then
      raise exception 'FALLO: la persona % no ve la vista de emergencia de su grupo', v_quien;
    end if;
  end loop;

  perform set_config('request.jwt.claims',
    '{"sub":"24000000-0000-4000-8000-000000000005","role":"authenticated"}', true);

  select * into v from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')
  where nino_id = '24000000-0000-4000-8000-0000000000d1';
  if jsonb_array_length(v.cuidado) <> 1
     or v.cuidado -> 0 ->> 'que_hacer' <> 'Lleva autoinyector en la mochila' then
    raise exception 'FALLO: la maestra no ve el antecedente de un nino de su grupo';
  end if;
  if v.apoderados -> 0 ->> 'telefono' <> '+56 9 2400 0003'
     or v.apoderados -> 0 ->> 'relacion' <> 'madre' then
    raise exception 'FALLO: la vista de emergencia no trae el telefono del apoderado';
  end if;
  if jsonb_array_length(v.contactos) <> 1
     or v.contactos -> 0 ->> 'telefono' <> '+56 9 2400 0099' then
    raise exception 'FALLO: la vista de emergencia no trae los contactos de la ficha';
  end if;

  -- F2 no consintio: null, que no es lo mismo que "no tiene nada".
  select * into v from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')
  where nino_id = '24000000-0000-4000-8000-0000000000d2';
  if v.cuidado is not null then
    raise exception 'FALLO: se muestra cuidado de una familia que no consintio';
  end if;

  -- La maestra no escribe.
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'cuidado', 'De la maestra');
    raise exception 'FALLO: una maestra anoto un antecedente';
  exception when insufficient_privilege then null;
  end;
end $$;

-- === Corregir, vencer y confirmar =======================================

select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  perform public.corregir_cuidado(current_setting('prueba.antecedente')::uuid, 'alergia',
                                  'Picadura de abeja y avispa', 'Autoinyector en la mochila');
  perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'tratamiento',
                                'Antibiotico al almuerzo', null, current_date + 1);
  perform public.confirmar_cuidado('24000000-0000-4000-8000-0000000000d1');

  if (select count(*) from public.confirmaciones_de_cuidado
      where nino_id = '24000000-0000-4000-8000-0000000000d1' and medio = 'en_linea'
        and confirmada_por = '24000000-0000-4000-8000-000000000003') <> 1 then
    raise exception 'FALLO: la confirmacion no quedo con quien y como';
  end if;
  begin
    insert into public.confirmaciones_de_cuidado (escuela_id, nino_id)
    values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000d1');
    raise exception 'FALLO: se inserto una confirmacion por la tabla';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La administracion carga el papel.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'cuidado', 'Usa lentes');
  perform public.confirmar_cuidado('24000000-0000-4000-8000-0000000000d1');
  if (select medio from public.confirmaciones_de_cuidado
      where nino_id = '24000000-0000-4000-8000-0000000000d1'
      order by confirmada_en desc limit 1) <> 'papel' then
    raise exception 'FALLO: la confirmacion de la administracion no quedo como papel';
  end if;
  -- Ni la administracion pasa por encima del consentimiento.
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d2', 'alergia', 'Mani');
    raise exception 'FALLO: la administracion anoto sin consentimiento de la familia';
  exception when invalid_parameter_value then null;
  end;
end $$;

-- Secretaria ve que se confirmo (para el panel de avance), no el contenido.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.confirmaciones_de_cuidado) <> 2 then
    raise exception 'FALLO: secretaria no ve las confirmaciones de cuidado';
  end if;
end $$;

-- La maestra no ve las confirmaciones por la tabla.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.confirmaciones_de_cuidado) <> 0 then
    raise exception 'FALLO: una maestra ve confirmaciones por la tabla';
  end if;
end $$;

reset role;

-- Un tratamiento vencido deja de mostrarse en la emergencia; la familia lo sigue viendo.
update public.antecedentes_de_cuidado set hasta = current_date - 1
where nino_id = '24000000-0000-4000-8000-0000000000d1' and clase = 'tratamiento';

-- La auditoria no guarda el contenido, y las lecturas quedaron.
do $$
begin
  if exists (select 1 from public.auditoria
             where tabla = 'public.antecedentes_de_cuidado'
               and (datos_antes is not null or datos_despues is not null)) then
    raise exception 'FALLO: la auditoria guardo el contenido de un antecedente de salud';
  end if;
  if (select count(*) from public.auditoria
      where tabla = 'public.antecedentes_de_cuidado' and operacion = 'INSERT'
        and escuela_id = '24000000-0000-4000-8000-0000000000a1') <> 3 then
    raise exception 'FALLO: los antecedentes no quedaron en la auditoria';
  end if;
  if not exists (select 1 from public.auditoria
                 where tabla = 'emergencia_de_grupo' and operacion = 'SELECT'
                   and registro_id = '24000000-0000-4000-8000-0000000000c1'
                   and actor = '24000000-0000-4000-8000-000000000006') then
    raise exception 'FALLO: la consulta de emergencia del reemplazo no quedo registrada';
  end if;
  if not exists (select 1 from public.auditoria
                 where tabla = 'cuidado_de_familia' and operacion = 'SELECT'
                   and registro_id = '24000000-0000-4000-8000-0000000000f1'
                   and actor = '24000000-0000-4000-8000-000000000001') then
    raise exception 'FALLO: la consulta de la administracion no quedo registrada';
  end if;
  -- Quien no pudo ver, no dejo rastro de haber visto.
  if exists (select 1 from public.auditoria
             where tabla = 'emergencia_de_grupo'
               and actor = '24000000-0000-4000-8000-000000000002') then
    raise exception 'FALLO: quedo una lectura de emergencia de quien no pudo leer';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select jsonb_array_length(cuidado) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')
      where nino_id = '24000000-0000-4000-8000-0000000000d1') <> 2 then
    raise exception 'FALLO: la emergencia muestra un tratamiento vencido (o esconde uno vigente)';
  end if;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if (select jsonb_array_length(antecedentes) from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) <> 3 then
    raise exception 'FALLO: la familia dejo de ver su tratamiento vencido';
  end if;
end $$;
reset role;

-- === La familia retira el consentimiento ================================

insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por)
values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f1',
        '24000000-0000-4000-8000-0000000000e1', '24000000-0000-4000-8000-000000000201',
        false, '24000000-0000-4000-8000-000000000003');

set local role authenticated;

-- El equipo y la administracion dejan de ver, de inmediato.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select cuidado from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')
      where nino_id = '24000000-0000-4000-8000-0000000000d1') is not null then
    raise exception 'FALLO: la maestra sigue viendo el cuidado tras retirarse el consentimiento';
  end if;
  -- Los telefonos siguen: no dependen de ese consentimiento.
  if (select jsonb_array_length(contactos) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')
      where nino_id = '24000000-0000-4000-8000-0000000000d1') <> 1 then
    raise exception 'FALLO: retirar el consentimiento de cuidado escondio los contactos';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if (select jsonb_array_length(antecedentes) from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) <> 0 then
    raise exception 'FALLO: la administracion sigue viendo el cuidado tras retirarse el consentimiento';
  end if;
end $$;

-- La familia sigue viendo lo suyo, ya no agrega, y puede borrarlo.
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if (select jsonb_array_length(antecedentes) from public.cuidado_de_familia('24000000-0000-4000-8000-0000000000f1')) <> 3 then
    raise exception 'FALLO: la familia dejo de ver lo suyo al retirar el consentimiento';
  end if;
  begin
    perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'alergia', 'Otra');
    raise exception 'FALLO: se anoto despues de retirar el consentimiento';
  exception when invalid_parameter_value then null;
  end;

  perform public.quitar_cuidado(current_setting('prueba.antecedente')::uuid);
  if (select count(*) from public.antecedentes_de_cuidado) <> 2 then
    raise exception 'FALLO: la familia no pudo borrar su antecedente';
  end if;
end $$;

reset role;

-- === Nino egresado, y borrar la escuela =================================

do $$
begin
  if exists (select 1 from public.auditoria
             where tabla = 'public.antecedentes_de_cuidado' and operacion = 'DELETE'
               and (datos_antes is not null or datos_despues is not null)) then
    raise exception 'FALLO: al borrar, la auditoria guardo el contenido del antecedente';
  end if;

  -- Vuelve a consentir, y el nino egresa: ya no se anota.
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por)
  values ('24000000-0000-4000-8000-0000000000a1', '24000000-0000-4000-8000-0000000000f1',
          '24000000-0000-4000-8000-0000000000e1', '24000000-0000-4000-8000-000000000201',
          true, '24000000-0000-4000-8000-000000000003');
  update public.ninos set egreso = current_date where id = '24000000-0000-4000-8000-0000000000d1';
end $$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  perform public.anotar_cuidado('24000000-0000-4000-8000-0000000000d1', 'alergia', 'Tardia');
  raise exception 'FALLO: se anoto el cuidado de un nino egresado';
exception when invalid_parameter_value then null;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"24000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.emergencia_de_grupo('24000000-0000-4000-8000-0000000000c1')) <> 1 then
    raise exception 'FALLO: un nino egresado sigue en la vista de emergencia';
  end if;
end $$;
reset role;

do $$
begin
  delete from public.escuelas where id = '24000000-0000-4000-8000-0000000000a1';
  if exists (select 1 from public.antecedentes_de_cuidado
             where escuela_id = '24000000-0000-4000-8000-0000000000a1')
     or exists (select 1 from public.confirmaciones_de_cuidado
                where escuela_id = '24000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: quedaron datos de cuidado de una escuela borrada';
  end if;
end $$;

select 'OK: todas las pruebas de 0024 pasaron' as resultado;

rollback;
