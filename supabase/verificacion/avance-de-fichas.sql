-- Verificacion de 0025_avance_de_fichas.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 secretaria · 3 mama de F1 · 4 mama de F2
--            5 maestra guia de G1 · 6 gestion.
--            F1 tiene a N1 (G1) y N3 (G2). F2 tiene a N2 (G1).
-- Escuela B: 9 administracion.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('25000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0025@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0025'), now(), now()
from (values ('1', 'admin'), ('2', 'secretaria'), ('3', 'mama1'), ('4', 'mama2'),
             ('5', 'guia'), ('6', 'gestion'), ('9', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('25000000-0000-4000-8000-0000000000a1', 'prueba-0025-a', 'Prueba 0025 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('25000000-0000-4000-8000-0000000000b1', 'prueba-0025-b', 'Prueba 0025 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000001', 'administracion'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000002', 'secretaria'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000003', 'familia'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000004', 'familia'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000005', 'maestro_guia'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-000000000006', 'gestion'),
  ('25000000-0000-4000-8000-0000000000b1', '25000000-0000-4000-8000-000000000009', 'administracion');

insert into public.grupos (id, escuela_id, nombre, anio_cohorte) values
  ('25000000-0000-4000-8000-0000000000c1', '25000000-0000-4000-8000-0000000000a1', 'Grupo Uno 0025', 2024),
  ('25000000-0000-4000-8000-0000000000c2', '25000000-0000-4000-8000-0000000000a1', 'Grupo Dos 0025', 2022);

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo) values
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000c1', '25000000-0000-4000-8000-000000000005', 'guia');

insert into public.familias (id, escuela_id, nombre) values
  ('25000000-0000-4000-8000-0000000000f1', '25000000-0000-4000-8000-0000000000a1', 'Familia Uno 0025'),
  ('25000000-0000-4000-8000-0000000000f2', '25000000-0000-4000-8000-0000000000a1', 'Familia Dos 0025');

insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal, relacion) values
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000f1', '25000000-0000-4000-8000-000000000003', true, 'madre'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000f2', '25000000-0000-4000-8000-000000000004', true, 'madre');

update public.perfiles set telefono = '+56 9 2500 0003'
where id = '25000000-0000-4000-8000-000000000003';

insert into public.ninos (id, escuela_id, familia_id, grupo_id, nombre, apellidos, fecha_nacimiento) values
  ('25000000-0000-4000-8000-0000000000d1', '25000000-0000-4000-8000-0000000000a1',
   '25000000-0000-4000-8000-0000000000f1', '25000000-0000-4000-8000-0000000000c1', 'Nino1', 'De F1', current_date - 3000),
  ('25000000-0000-4000-8000-0000000000d2', '25000000-0000-4000-8000-0000000000a1',
   '25000000-0000-4000-8000-0000000000f2', '25000000-0000-4000-8000-0000000000c1', 'Nino2', 'De F2', current_date - 3100),
  ('25000000-0000-4000-8000-0000000000d3', '25000000-0000-4000-8000-0000000000a1',
   '25000000-0000-4000-8000-0000000000f1', '25000000-0000-4000-8000-0000000000c2', 'Nino3', 'De F1', current_date - 4000);

-- La escuela pide dos cosas: datos de cuidado, y uso de imagen.
insert into public.tipos_consentimiento (id, escuela_id, nombre, efecto) values
  ('25000000-0000-4000-8000-0000000000e1', '25000000-0000-4000-8000-0000000000a1', 'Datos de cuidado 0025', 'cuidado'),
  ('25000000-0000-4000-8000-0000000000e2', '25000000-0000-4000-8000-0000000000a1', 'Imagen 0025', null);
insert into public.textos_consentimiento (id, escuela_id, tipo_id, texto) values
  ('25000000-0000-4000-8000-000000000201', '25000000-0000-4000-8000-0000000000a1',
   '25000000-0000-4000-8000-0000000000e1', 'Autorizo a la escuela a registrar los antecedentes de cuidado de mis hijos.'),
  ('25000000-0000-4000-8000-000000000202', '25000000-0000-4000-8000-0000000000a1',
   '25000000-0000-4000-8000-0000000000e2', 'Autorizo el uso de fotos de las actividades de la escuela.');

-- F1 acepta el cuidado y dice que no a la imagen. F2 no responde nada.
insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por) values
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000f1',
   '25000000-0000-4000-8000-0000000000e1', '25000000-0000-4000-8000-000000000201', true,
   '25000000-0000-4000-8000-000000000003'),
  ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000f1',
   '25000000-0000-4000-8000-0000000000e2', '25000000-0000-4000-8000-000000000202', false,
   '25000000-0000-4000-8000-000000000003');

-- F1 confirmo su ficha y el cuidado de N1 hace 40 dias. N3, nunca.
insert into public.confirmaciones_de_ficha (escuela_id, familia_id, confirmada_por, confirmada_en)
values ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000f1',
        '25000000-0000-4000-8000-000000000003', now() - interval '40 days');
insert into public.confirmaciones_de_cuidado (escuela_id, nino_id, confirmada_por, confirmada_en)
values ('25000000-0000-4000-8000-0000000000a1', '25000000-0000-4000-8000-0000000000d1',
        '25000000-0000-4000-8000-000000000003', now() - interval '40 days');

set local role authenticated;

-- === Sin ronda, cuenta cualquier confirmacion ============================

select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  f1 record;
  f2 record;
begin
  if (select count(*) from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')) <> 2 then
    raise exception 'FALLO: secretaria no ve el avance de las dos familias';
  end if;
  if exists (select 1 from public.ronda_de_fichas_vigente('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: hay ronda vigente sin haber abierto ninguna';
  end if;

  select * into f1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
  where familia_id = '25000000-0000-4000-8000-0000000000f1';
  select * into f2 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
  where familia_id = '25000000-0000-4000-8000-0000000000f2';

  if not f1.ficha_al_dia or f1.ficha_confirmada_en is null then
    raise exception 'FALLO: sin ronda, la ficha confirmada de F1 no cuenta';
  end if;
  if f1.consentimientos_por_responder <> 0 then
    raise exception 'FALLO: a F1 le faltan consentimientos y respondio los dos (un no es una respuesta)';
  end if;
  if not f1.cuidado_aplica then
    raise exception 'FALLO: F1 autorizo el cuidado y no le aplica';
  end if;
  if jsonb_array_length(f1.ninos) <> 2 then
    raise exception 'FALLO: F1 no trae a sus dos hijos';
  end if;
  if not exists (select 1 from jsonb_array_elements(f1.ninos) n
                 where n->>'nino_id' = '25000000-0000-4000-8000-0000000000d1'
                   and n->>'grupo_id' = '25000000-0000-4000-8000-0000000000c1'
                   and (n->>'cuidado_al_dia')::boolean) then
    raise exception 'FALLO: el cuidado confirmado de N1 no cuenta';
  end if;
  if not exists (select 1 from jsonb_array_elements(f1.ninos) n
                 where n->>'nino_id' = '25000000-0000-4000-8000-0000000000d3'
                   and not (n->>'cuidado_al_dia')::boolean) then
    raise exception 'FALLO: N3 aparece con el cuidado confirmado y nadie lo confirmo';
  end if;

  if f2.ficha_al_dia or f2.ficha_confirmada_en is not null then
    raise exception 'FALLO: F2 aparece con la ficha confirmada';
  end if;
  if f2.consentimientos_por_responder <> 2 then
    raise exception 'FALLO: a F2 le faltan dos consentimientos y dice %', f2.consentimientos_por_responder;
  end if;
  if f2.cuidado_aplica then
    raise exception 'FALLO: a F2 le aplica el cuidado sin haberlo autorizado';
  end if;
end $$;

-- === Quien ve que ========================================================

-- Un apoderado, solo su familia.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')) <> 1
     or not exists (select 1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
                    where familia_id = '25000000-0000-4000-8000-0000000000f2') then
    raise exception 'FALLO: un apoderado no ve exactamente el avance de su familia';
  end if;
end $$;

-- La maestra no ve el avance de nadie.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: la maestra ve el avance de fichas';
  end if;
end $$;

-- La administracion de otra escuela, tampoco.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: otra escuela ve el avance de fichas';
  end if;
end $$;

-- === Una version nueva del texto deja el consentimiento por renovar ======

reset role;
insert into public.textos_consentimiento (id, escuela_id, tipo_id, texto)
values ('25000000-0000-4000-8000-000000000203', '25000000-0000-4000-8000-0000000000a1',
        '25000000-0000-4000-8000-0000000000e1', 'Autorizo el registro de antecedentes de cuidado. Version dos.');
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
declare
  f1 record;
begin
  select * into f1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
  where familia_id = '25000000-0000-4000-8000-0000000000f1';
  if f1.consentimientos_por_responder <> 1 then
    raise exception 'FALLO: el consentimiento por renovar de F1 no cuenta como pendiente';
  end if;
  -- Lo aceptado sigue valiendo hasta que la familia responda de nuevo.
  if not f1.cuidado_aplica then
    raise exception 'FALLO: una version nueva del texto apago el cuidado de F1';
  end if;
end $$;

-- === Las rondas: quien las abre ==========================================

-- Secretaria, la maestra y la familia no.
do $$
declare
  v_quien text;
begin
  foreach v_quien in array array['2', '3', '5'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"25000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    begin
      insert into public.rondas_de_fichas (escuela_id, nombre, desde)
      values ('25000000-0000-4000-8000-0000000000a1', 'Intrusa', current_date - 1);
      raise exception 'FALLO: la persona % abrio una ronda', v_quien;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

-- La administracion de otra escuela, tampoco.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  insert into public.rondas_de_fichas (escuela_id, nombre, desde)
  values ('25000000-0000-4000-8000-0000000000a1', 'De otra escuela', current_date - 1);
  raise exception 'FALLO: otra escuela abrio una ronda';
exception when insufficient_privilege then null;
end $$;

-- Gestion abre una que empezo hace 10 dias.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
insert into public.rondas_de_fichas (id, escuela_id, nombre, desde, plazo)
values ('25000000-0000-4000-8000-000000000401', '25000000-0000-4000-8000-0000000000a1',
        'Fichas 0025', current_date - 10, current_date + 20);

do $$
begin
  begin
    insert into public.rondas_de_fichas (escuela_id, nombre, desde, plazo)
    values ('25000000-0000-4000-8000-0000000000a1', 'Plazo al reves', current_date - 5, current_date - 6);
    raise exception 'FALLO: se acepto un plazo anterior al inicio';
  exception when check_violation then null;
  end;
  begin
    insert into public.rondas_de_fichas (escuela_id, nombre, desde)
    values ('25000000-0000-4000-8000-0000000000a1', 'Repetida', current_date - 10);
    raise exception 'FALLO: dos rondas empiezan el mismo dia';
  exception when unique_violation then null;
  end;
  begin
    insert into public.rondas_de_fichas (escuela_id, nombre, desde)
    values ('25000000-0000-4000-8000-0000000000a1', ' ', current_date - 3);
    raise exception 'FALLO: se acepto una ronda sin nombre';
  exception when check_violation then null;
  end;
end $$;

-- La administracion programa otra para dentro de 5 dias: todavia no rige.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
insert into public.rondas_de_fichas (id, escuela_id, nombre, desde)
values ('25000000-0000-4000-8000-000000000402', '25000000-0000-4000-8000-0000000000a1',
        'Fichas futuras 0025', current_date + 5);

-- === Con ronda, lo confirmado antes deja de contar =======================

do $$
declare
  f1 record;
  r  record;
begin
  select * into r from public.ronda_de_fichas_vigente('25000000-0000-4000-8000-0000000000a1');
  if r.id is distinct from '25000000-0000-4000-8000-000000000401' then
    raise exception 'FALLO: la ronda vigente no es la que ya empezo';
  end if;
  if r.plazo <> current_date + 20 or r.cuenta_desde > now() - interval '8 days'
     or r.cuenta_desde < now() - interval '12 days' then
    raise exception 'FALLO: la ronda vigente no dice bien desde cuando cuenta';
  end if;

  select * into f1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
  where familia_id = '25000000-0000-4000-8000-0000000000f1';
  if f1.ficha_al_dia then
    raise exception 'FALLO: una confirmacion anterior a la ronda sigue contando';
  end if;
  if f1.ficha_confirmada_en is null then
    raise exception 'FALLO: la ronda borro la fecha de la ultima confirmacion';
  end if;
  if exists (select 1 from jsonb_array_elements(f1.ninos) n where (n->>'cuidado_al_dia')::boolean) then
    raise exception 'FALLO: un cuidado confirmado antes de la ronda sigue contando';
  end if;
end $$;

-- La familia lee la ronda (necesita el plazo) pero no la cambia.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  v_filas integer;
begin
  if (select count(*) from public.rondas_de_fichas) <> 2 then
    raise exception 'FALLO: la familia no ve las rondas de su escuela';
  end if;
  if not exists (select 1 from public.ronda_de_fichas_vigente('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: la familia no ve la ronda vigente';
  end if;
  update public.rondas_de_fichas set plazo = null;
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: la familia cambio una ronda';
  end if;
  delete from public.rondas_de_fichas;
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: la familia borro una ronda';
  end if;

  -- Vuelve a confirmar: ahora si cuenta.
  if public.confirmar_ficha_de_familia('25000000-0000-4000-8000-0000000000f1') <> 'ok' then
    raise exception 'FALLO: la familia no pudo confirmar su ficha';
  end if;
  perform public.confirmar_cuidado('25000000-0000-4000-8000-0000000000d1');
end $$;

-- Otra escuela no ve las rondas de esta.
select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.rondas_de_fichas) then
    raise exception 'FALLO: otra escuela ve las rondas';
  end if;
  if exists (select 1 from public.ronda_de_fichas_vigente('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: otra escuela ve la ronda vigente';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
declare
  f1 record;
  v_filas integer;
begin
  select * into f1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')
  where familia_id = '25000000-0000-4000-8000-0000000000f1';
  if not f1.ficha_al_dia then
    raise exception 'FALLO: la ficha confirmada dentro de la ronda no cuenta';
  end if;
  if not exists (select 1 from jsonb_array_elements(f1.ninos) n
                 where n->>'nino_id' = '25000000-0000-4000-8000-0000000000d1'
                   and (n->>'cuidado_al_dia')::boolean) then
    raise exception 'FALLO: el cuidado confirmado dentro de la ronda no cuenta';
  end if;

  -- Gestion corrige el plazo de la ronda.
  update public.rondas_de_fichas set plazo = current_date + 30
  where id = '25000000-0000-4000-8000-000000000401';
  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'FALLO: gestion no pudo corregir la ronda';
  end if;
end $$;

-- === Familias de baja y ninos egresados no entran ========================

reset role;
update public.ninos set egreso = current_date where id = '25000000-0000-4000-8000-0000000000d3';
update public.familias set activa = false where id = '25000000-0000-4000-8000-0000000000f2';
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub":"25000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
declare
  f1 record;
begin
  if (select count(*) from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1')) <> 1 then
    raise exception 'FALLO: una familia de baja sigue en el avance';
  end if;
  select * into f1 from public.avance_de_fichas('25000000-0000-4000-8000-0000000000a1');
  if jsonb_array_length(f1.ninos) <> 1 then
    raise exception 'FALLO: un nino egresado sigue en el avance';
  end if;

  -- Borrar la ronda vuelve a "cuenta todo".
  delete from public.rondas_de_fichas where id = '25000000-0000-4000-8000-000000000401';
  if exists (select 1 from public.ronda_de_fichas_vigente('25000000-0000-4000-8000-0000000000a1')) then
    raise exception 'FALLO: una ronda programada cuenta como vigente';
  end if;
end $$;

reset role;

do $$
begin
  if (select count(*) from public.auditoria
      where escuela_id = '25000000-0000-4000-8000-0000000000a1'
        and tabla = 'public.rondas_de_fichas') <> 4 then
    raise exception 'FALLO: las rondas no quedaron en la auditoria (2 altas, 1 cambio, 1 baja)';
  end if;

  delete from public.escuelas where id = '25000000-0000-4000-8000-0000000000a1';
  if exists (select 1 from public.rondas_de_fichas
             where escuela_id = '25000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: quedaron rondas de una escuela borrada';
  end if;
end $$;

select 'OK: todas las pruebas de 0025 pasaron' as resultado;

rollback;
