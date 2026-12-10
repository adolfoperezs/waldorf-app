-- Verificacion de 0028_asistente.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 maestra guia · 3 familia · 4 gestion
--            5 colegio de maestros · 6 administracion (cuenta de demo)
-- Escuela B: 9 administracion.
--
-- Ojo: dentro de una transaccion now() no avanza: todas las consultas
-- nacen con la misma created_at, que cae en "hoy" y en "este mes".

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('29000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0028@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0028'), now(), now()
from (values ('1', 'admin'), ('2', 'maestra'), ('3', 'familia'), ('4', 'gestion'),
             ('5', 'colegio'), ('6', 'demo'), ('9', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('29000000-0000-4000-8000-0000000000a1', 'prueba-0028-a', 'Prueba 0028 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('29000000-0000-4000-8000-0000000000b1', 'prueba-0028-b', 'Prueba 0028 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000001', 'administracion'),
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000002', 'maestro_guia'),
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000003', 'familia'),
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000004', 'gestion'),
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000005', 'colegio_maestros'),
  ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000006', 'administracion'),
  ('29000000-0000-4000-8000-0000000000b1', '29000000-0000-4000-8000-000000000009', 'administracion');

insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion)
values ('29000000-0000-4000-8000-000000000006', '29000000-0000-4000-8000-0000000000a1',
        'admin-0028', 'Administracion de prueba', 'Cuenta de demostracion de la prueba 0028');


-- === Sin fila, apagado; y quien no es de la escuela no pasa ===============

set local role anon;
do $$
begin
  begin
    perform public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: una visita sin sesion abre una consulta';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.asistente_disponible('29000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: una visita sin sesion pregunta si hay asistente';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set local role authenticated;

-- La maestra, con la escuela sin configurar.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  if public.asistente_disponible('29000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: hay asistente en una escuela que no lo encendio';
  end if;
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is not null or v.motivo is distinct from 'apagado' then
    raise exception 'FALLO: sin configurar no responde "apagado" (%, %)', v.consulta, v.motivo;
  end if;

  begin
    perform public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000b1');
    raise exception 'FALLO: abre una consulta en una escuela a la que no pertenece';
  exception when insufficient_privilege then null;
  end;

  -- Encender no es de la maestra.
  begin
    perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
    raise exception 'FALLO: una maestra enciende el asistente';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Gestion configura documentos, pero no enciende.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
    raise exception 'FALLO: gestion enciende el asistente';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La cuenta de demo es administracion, y aun asi no enciende.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
    raise exception 'FALLO: una cuenta de demostracion enciende el asistente';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La administracion de otra escuela tampoco.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
    raise exception 'FALLO: la administracion de B enciende el asistente de A';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Administracion de A enciende.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
  if not exists (select 1 from public.asistente_de_escuela a
                 where a.escuela_id = '29000000-0000-4000-8000-0000000000a1' and a.activo) then
    raise exception 'FALLO: administracion enciende y la fila no queda activa';
  end if;

  -- La tabla no se escribe por la API: ni los topes ni los roles.
  begin
    update public.asistente_de_escuela set tope_mensual = 20000
    where escuela_id = '29000000-0000-4000-8000-0000000000a1';
    raise exception 'FALLO: administracion se sube el tope mensual por la API';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.asistente_de_escuela set roles = roles || 'familia'::public.rol_escuela
    where escuela_id = '29000000-0000-4000-8000-0000000000a1';
    raise exception 'FALLO: administracion cambia los roles por la API';
  exception when insufficient_privilege then null;
  end;
end $$;


-- === Documentos ==========================================================

-- La maestra no los escribe.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values ('29000000-0000-4000-8000-0000000000a1', 'De la maestra', 'No deberia entrar.');
    raise exception 'FALLO: una maestra carga un documento';
  exception when insufficient_privilege then null;
  end;
end $$;

-- La cuenta de demo, aunque es administracion, tampoco.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
begin
  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values ('29000000-0000-4000-8000-0000000000a1', 'De la demo', 'No deberia entrar.');
    raise exception 'FALLO: una cuenta de demostracion carga un documento';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Gestion si. Y no puede firmar por otro ni escribir en otra escuela.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
declare
  v_a  uuid := '29000000-0000-4000-8000-0000000000a1';
  n    integer;
begin
  insert into public.documentos_del_asistente (id, escuela_id, titulo, contenido, creado_por)
  values ('29000000-0000-4000-8000-0000000000d1', v_a, 'Proyecto educativo',
          'La escuela celebra la fiesta de San Juan en junio.',
          '29000000-0000-4000-8000-000000000001');
  if (select d.creado_por from public.documentos_del_asistente d
      where d.id = '29000000-0000-4000-8000-0000000000d1')
     is distinct from '29000000-0000-4000-8000-000000000004'::uuid then
    raise exception 'FALLO: un documento queda firmado por quien no lo cargo';
  end if;

  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values ('29000000-0000-4000-8000-0000000000b1', 'En otra escuela', 'No deberia entrar.');
    raise exception 'FALLO: gestion de A carga un documento en B';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.documentos_del_asistente set escuela_id = '29000000-0000-4000-8000-0000000000b1'
    where id = '29000000-0000-4000-8000-0000000000d1';
    raise exception 'FALLO: un documento se muda de escuela';
  exception when insufficient_privilege or check_violation then null;
  end;

  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values (v_a, 'Demasiado largo', repeat('a', 60001));
    raise exception 'FALLO: entra un documento de mas de 60.000 caracteres';
  exception when check_violation then null;
  end;

  -- Tres de 50.000 mas el primero caben; el cuarto se pasa de 200.000.
  insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
  select v_a, 'Largo ' || g, repeat('b', 50000) from generate_series(1, 3) g;
  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values (v_a, 'El que rebalsa', repeat('c', 50000));
    raise exception 'FALLO: los documentos activos pasan de 200.000 caracteres';
  exception when check_violation then null;
  end;

  -- Inactivo no cuenta; activarlo, si.
  insert into public.documentos_del_asistente (id, escuela_id, titulo, contenido, activo)
  values ('29000000-0000-4000-8000-0000000000d2', v_a, 'Guardado', repeat('d', 50000), false);
  begin
    update public.documentos_del_asistente set activo = true
    where id = '29000000-0000-4000-8000-0000000000d2';
    raise exception 'FALLO: activar un documento se salta el tope';
  exception when check_violation then null;
  end;

  delete from public.documentos_del_asistente
  where escuela_id = v_a and titulo like 'Largo %';
  n := (select count(*) from public.documentos_del_asistente where escuela_id = v_a);
  if n <> 2 then
    raise exception 'FALLO: gestion ve % documentos, esperaba 2', n;
  end if;
end $$;

-- La maestra los lee (el asistente esta encendido y su rol lo usa).
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.documentos_del_asistente) <> 2 then
    raise exception 'FALLO: la maestra no ve los documentos del asistente';
  end if;
  begin
    update public.documentos_del_asistente set titulo = 'Cambiado por la maestra'
    where id = '29000000-0000-4000-8000-0000000000d1';
    if found then
      raise exception 'FALLO: una maestra edita un documento';
    end if;
  exception when insufficient_privilege then null;
  end;
end $$;

-- La familia no: su rol no usa el asistente.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  if exists (select 1 from public.documentos_del_asistente) then
    raise exception 'FALLO: una familia lee los documentos del asistente';
  end if;
  if exists (select 1 from public.asistente_de_escuela) then
    raise exception 'FALLO: una familia lee la configuracion del asistente';
  end if;
  if public.asistente_disponible('29000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: el asistente aparece disponible para una familia';
  end if;
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is not null or v.motivo is distinct from 'sin_permiso' then
    raise exception 'FALLO: una familia abre una consulta (%, %)', v.consulta, v.motivo;
  end if;
end $$;

-- Otra escuela: cero filas, no un error.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.documentos_del_asistente)
     or exists (select 1 from public.asistente_de_escuela) then
    raise exception 'FALLO: la administracion de B ve el asistente de A';
  end if;
  if public.asistente_disponible('29000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: el asistente de A aparece disponible para B';
  end if;
  begin
    perform public.uso_del_asistente('29000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: la administracion de B ve el uso de A';
  exception when insufficient_privilege then null;
  end;
end $$;


-- === Consultas: abrir, cerrar y topes =====================================

-- La maestra abre una y la cierra.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  if not public.asistente_disponible('29000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: el asistente encendido no aparece para la maestra';
  end if;

  select * into v from public.asistente_abrir_consulta(
    '29000000-0000-4000-8000-0000000000a1', 'claude-haiku-5-5');
  if v.consulta is null then
    raise exception 'FALLO: la maestra no puede abrir una consulta (%)', v.motivo;
  end if;
  perform set_config('prueba.consulta', v.consulta::text, true);

  -- El registro no se lee ni se escribe por la API.
  begin
    perform 1 from public.consultas_al_asistente;
    raise exception 'FALLO: una maestra lee el registro de uso';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.consultas_al_asistente (escuela_id, perfil_id)
    values ('29000000-0000-4000-8000-0000000000a1', '29000000-0000-4000-8000-000000000002');
    raise exception 'FALLO: una maestra escribe el registro de uso';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.asistente_cerrar_consulta(v.consulta, 'abierta');
    raise exception 'FALLO: una consulta se "cierra" como abierta';
  exception when check_violation then null;
  end;
end $$;

-- Otra persona no cierra la consulta de la maestra.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if public.asistente_cerrar_consulta(current_setting('prueba.consulta')::uuid, 'respondida', 9, 9) then
    raise exception 'FALLO: administracion cierra la consulta de otra persona';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  if not public.asistente_cerrar_consulta(
       current_setting('prueba.consulta')::uuid, 'respondida', 1200, 300, 9000, -5) then
    raise exception 'FALLO: la maestra no puede cerrar su consulta';
  end if;
  if public.asistente_cerrar_consulta(current_setting('prueba.consulta')::uuid, 'fallida', 1, 1) then
    raise exception 'FALLO: una consulta se cierra dos veces';
  end if;
end $$;

reset role;
do $$
declare
  v_a  uuid := '29000000-0000-4000-8000-0000000000a1';
  f    public.consultas_al_asistente%rowtype;
begin
  select * into f from public.consultas_al_asistente c
  where c.id = current_setting('prueba.consulta')::uuid;
  if f.estado <> 'respondida' or f.tokens_entrada <> 1200 or f.tokens_salida <> 300
     or f.tokens_cache_lectura <> 9000 or f.tokens_cache_escritura <> 0
     or f.modelo <> 'claude-haiku-5-5' or f.cerrada_en is null then
    raise exception 'FALLO: la consulta cerrada no guardo lo que debia';
  end if;

  -- En la auditoria queda el alta, sin contenido.
  if not exists (
    select 1 from public.auditoria a
    where a.tabla = 'public.consultas_al_asistente' and a.registro_id = f.id
      and a.operacion = 'INSERT' and a.actor = '29000000-0000-4000-8000-000000000002'
      and a.datos_despues is null) then
    raise exception 'FALLO: la consulta no quedo en la auditoria como metadatos';
  end if;
  if exists (
    select 1 from public.auditoria a
    where a.tabla = 'public.documentos_del_asistente' and a.escuela_id = v_a
      and (a.datos_antes is not null or a.datos_despues is not null)) then
    raise exception 'FALLO: la auditoria copio el texto de un documento';
  end if;

  -- Tope diario: la maestra ya hizo una.
  update public.asistente_de_escuela set tope_diario_por_persona = 2 where escuela_id = v_a;
end $$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is null then
    raise exception 'FALLO: la segunda consulta del dia no pasa con tope de 2 (%)', v.motivo;
  end if;
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is not null or v.motivo is distinct from 'tope_diario' then
    raise exception 'FALLO: la tercera consulta del dia pasa con tope de 2 (%, %)', v.consulta, v.motivo;
  end if;
end $$;

-- El tope diario es por persona: el colegio de maestros todavia puede.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is null then
    raise exception 'FALLO: el tope diario de una persona frena a otra (%)', v.motivo;
  end if;
end $$;

-- Tope mensual: van 3 en la escuela.
reset role;
update public.asistente_de_escuela set tope_mensual = 3
where escuela_id = '29000000-0000-4000-8000-0000000000a1';

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is not null or v.motivo is distinct from 'tope_mensual' then
    raise exception 'FALLO: la escuela pasa su tope mensual (%, %)', v.consulta, v.motivo;
  end if;
end $$;

-- El uso: lo ve gestion, en totales. La maestra no.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
declare
  u record;
begin
  select * into u from public.uso_del_asistente('29000000-0000-4000-8000-0000000000a1');
  if u.consultas <> 3 or u.personas <> 2 or u.tokens_entrada <> 1200 or u.tokens_salida <> 300
     or u.tokens_cache_lectura <> 9000 then
    raise exception 'FALLO: el uso del mes no cuadra (% consultas, % personas, % de entrada)',
      u.consultas, u.personas, u.tokens_entrada;
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.uso_del_asistente('29000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: una maestra ve el uso del asistente';
  exception when insufficient_privilege then null;
  end;
end $$;


-- === La cuenta de demo lo usa; los roles son un dato ======================

reset role;
update public.asistente_de_escuela
set tope_mensual = 100, tope_diario_por_persona = 30,
    roles = roles || 'familia'::public.rol_escuela
where escuela_id = '29000000-0000-4000-8000-0000000000a1';

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is null then
    raise exception 'FALLO: una cuenta de demostracion no puede usar el asistente (%)', v.motivo;
  end if;
end $$;

-- Con 'familia' entre los roles, la familia pregunta y lee los documentos.
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is null then
    raise exception 'FALLO: con familia entre los roles, la familia no puede preguntar (%)', v.motivo;
  end if;
  if (select count(*) from public.documentos_del_asistente) <> 2 then
    raise exception 'FALLO: con familia entre los roles, la familia no lee los documentos';
  end if;
  begin
    insert into public.documentos_del_asistente (escuela_id, titulo, contenido)
    values ('29000000-0000-4000-8000-0000000000a1', 'De la familia', 'No deberia entrar.');
    raise exception 'FALLO: una familia carga un documento';
  exception when insufficient_privilege then null;
  end;
end $$;


-- === Apagar, lo viejo se borra, y borrar la escuela =======================

select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', false);
end $$;

select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is not null or v.motivo is distinct from 'apagado' then
    raise exception 'FALLO: apagado, el asistente sigue abriendo consultas (%, %)', v.consulta, v.motivo;
  end if;
  if exists (select 1 from public.documentos_del_asistente) then
    raise exception 'FALLO: apagado, la maestra sigue leyendo los documentos';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  perform public.encender_asistente('29000000-0000-4000-8000-0000000000a1', true);
end $$;

reset role;
do $$
declare
  v_a  uuid := '29000000-0000-4000-8000-0000000000a1';
  n    integer;
begin
  -- Apagar y encender no toca los topes ni los roles.
  if not exists (select 1 from public.asistente_de_escuela a
                 where a.escuela_id = v_a and a.activo and a.tope_mensual = 100
                   and 'familia' = any(a.roles)) then
    raise exception 'FALLO: apagar y encender cambio los topes o los roles';
  end if;

  n := (select count(*) from public.consultas_al_asistente where escuela_id = v_a);
  update public.consultas_al_asistente set created_at = now() - interval '181 days'
  where id = current_setting('prueba.consulta')::uuid;
end $$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"29000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare
  v record;
begin
  select * into v from public.asistente_abrir_consulta('29000000-0000-4000-8000-0000000000a1');
  if v.consulta is null then
    raise exception 'FALLO: el colegio de maestros no puede preguntar (%)', v.motivo;
  end if;
end $$;

reset role;
do $$
declare
  v_a  uuid := '29000000-0000-4000-8000-0000000000a1';
begin
  if exists (select 1 from public.consultas_al_asistente
             where id = current_setting('prueba.consulta')::uuid) then
    raise exception 'FALLO: las consultas de mas de 180 dias siguen en el registro';
  end if;

  if exists (select 1 from public.consultas_al_asistente
             where escuela_id = '29000000-0000-4000-8000-0000000000b1')
     or exists (select 1 from public.asistente_de_escuela
                where escuela_id = '29000000-0000-4000-8000-0000000000b1') then
    raise exception 'FALLO: hay rastro del asistente en una escuela que no lo uso';
  end if;

  delete from public.escuelas where id = v_a;
  if exists (select 1 from public.consultas_al_asistente where escuela_id = v_a)
     or exists (select 1 from public.documentos_del_asistente where escuela_id = v_a)
     or exists (select 1 from public.asistente_de_escuela where escuela_id = v_a) then
    raise exception 'FALLO: quedo algo del asistente de una escuela borrada';
  end if;
end $$;

select 'OK: todas las pruebas de 0028 pasaron' as resultado;

rollback;
