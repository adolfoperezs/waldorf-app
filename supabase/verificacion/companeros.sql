-- Verificacion de 0011_companeros_de_curso.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
values
  ('d0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'admin-0011@ejemplo.cl', 'x',
   '{"nombre_completo":"Administracion 0011"}', now(), now()),
  ('d0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'ana-0011@ejemplo.cl', 'x',
   '{"nombre_completo":"Ana Apoderada"}', now(), now()),
  ('d0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'bruno-0011@ejemplo.cl', 'x',
   '{"nombre_completo":"Bruno Apoderado"}', now(), now()),
  ('d0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'carla-0011@ejemplo.cl', 'x',
   '{"nombre_completo":"Carla de Otro Curso"}', now(), now()),
  ('d0000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'sinhijos-0011@ejemplo.cl', 'x',
   '{"nombre_completo":"Miembro Sin Hijos"}', now(), now());

set local role authenticated;

-- === Administracion: dos grupos, tres familias ==========================

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

-- Desde 0017 solo la administracion de la plataforma da de alta escuelas:
-- quien crea la de prueba lo es mientras dura el alta, y nada mas.
reset role;
insert into app.administradores_plataforma (perfil_id) values ('d0000000-0000-4000-8000-000000000001');
set local role authenticated;

select set_config('prueba.escuela',
  public.crear_escuela('prueba-0011', 'Escuela de Prueba 0011')::text, true);

reset role;
delete from app.administradores_plataforma where perfil_id = 'd0000000-0000-4000-8000-000000000001';
set local role authenticated;

with g as (
  insert into public.grupos (escuela_id, nombre, anio_cohorte)
  values (current_setting('prueba.escuela')::uuid, 'Tercero 0011', 2024) returning id
)
select set_config('prueba.g1', (select id from g)::text, true);

with g as (
  insert into public.grupos (escuela_id, nombre, anio_cohorte)
  values (current_setting('prueba.escuela')::uuid, 'Quinto 0011', 2022) returning id
)
select set_config('prueba.g2', (select id from g)::text, true);

insert into public.membresias (escuela_id, perfil_id, rol)
values
  (current_setting('prueba.escuela')::uuid, 'd0000000-0000-4000-8000-000000000002', 'familia'),
  (current_setting('prueba.escuela')::uuid, 'd0000000-0000-4000-8000-000000000003', 'familia'),
  (current_setting('prueba.escuela')::uuid, 'd0000000-0000-4000-8000-000000000004', 'familia'),
  (current_setting('prueba.escuela')::uuid, 'd0000000-0000-4000-8000-000000000005', 'familia');

-- Familia A: Isidora en tercero y Mateo en quinto. Familia B: Luz en
-- tercero. Familia C: Pedro en quinto.
select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia A',
  jsonb_build_array(
    jsonb_build_object('nombre', 'Isidora', 'apellidos', 'A', 'fecha_nacimiento', '2018-01-01',
                       'grupo_id', current_setting('prueba.g1')),
    jsonb_build_object('nombre', 'Mateo', 'apellidos', 'A', 'fecha_nacimiento', '2016-01-01',
                       'grupo_id', current_setting('prueba.g2'))),
  encode(sha256(convert_to('codigo-a-0011', 'UTF8')), 'hex'));

select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia B',
  jsonb_build_array(
    jsonb_build_object('nombre', 'Luz', 'apellidos', 'B', 'fecha_nacimiento', '2018-02-02',
                       'grupo_id', current_setting('prueba.g1'))),
  encode(sha256(convert_to('codigo-b-0011', 'UTF8')), 'hex'));

select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia C',
  jsonb_build_array(
    jsonb_build_object('nombre', 'Pedro', 'apellidos', 'C', 'fecha_nacimiento', '2016-03-03',
                       'grupo_id', current_setting('prueba.g2'))),
  encode(sha256(convert_to('codigo-c-0011', 'UTF8')), 'hex'));

-- La administracion no tiene hijos: la funcion no le devuelve nada (para
-- ver a todos tiene ninos_de_escuela).
do $$
begin
  if (select count(*) from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: alguien sin hijos recibe una lista de curso';
  end if;
end $$;

-- Desde 0021 la lista del curso existe solo si la escuela la pide como
-- consentimiento, y muestra a las familias que aceptaron. Aqui la escuela la
-- habilita; mas abajo las tres familias aceptan. Las reglas del
-- consentimiento se prueban en consentimientos.sql.
with t as (
  insert into public.tipos_consentimiento (escuela_id, nombre, efecto)
  values (current_setting('prueba.escuela')::uuid, 'Lista del curso 0011', 'lista_del_curso')
  returning id
)
select set_config('prueba.tipo', (select id from t)::text, true);

with x as (
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (current_setting('prueba.escuela')::uuid, current_setting('prueba.tipo')::uuid,
          'Acepto que mi familia aparezca en la lista del curso.')
  returning id
)
select set_config('prueba.texto', (select id from x)::text, true);

-- === Cada familia acepta su invitacion ==================================

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select public.aceptar_invitacion('codigo-b-0011');

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
select public.aceptar_invitacion('codigo-c-0011');

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select public.aceptar_invitacion('codigo-a-0011');

reset role;
insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado)
select f.escuela_id, f.id, current_setting('prueba.tipo')::uuid,
       current_setting('prueba.texto')::uuid, true
from public.familias f
where f.escuela_id = current_setting('prueba.escuela')::uuid;
set local role authenticated;

-- === Ana (familia A): ve tercero y quinto, con sus apoderados ===========

do $$
declare r record;
begin
  if (select count(*) from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)) <> 4 then
    raise exception 'FALLO: Ana deberia ver 2 ninos en tercero y 2 en quinto';
  end if;

  select * into r from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)
  where nombre = 'Luz';
  if r.es_mio or r.apoderados <> array['Bruno Apoderado'] or r.grupo_id <> current_setting('prueba.g1')::uuid then
    raise exception 'FALLO: la companera Luz no viene con su apoderado: %', row_to_json(r);
  end if;

  select * into r from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)
  where nombre = 'Isidora';
  if not r.es_mio or r.apoderados <> array['Ana Apoderada'] then
    raise exception 'FALLO: la hija propia no viene marcada: %', row_to_json(r);
  end if;
end $$;

-- Las tablas siguen cerradas: la lista no abre un camino lateral.
do $$
begin
  perform nombre from public.ninos;
  raise exception 'FALLO: el nombre de un nino se lee directo de la tabla';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  if (select count(*) from public.perfiles where nombre_completo = 'Bruno Apoderado') <> 0 then
    raise exception 'FALLO: una familia lee el perfil de otra por la tabla';
  end if;
end $$;

-- === Bruno (familia B): solo tercero ====================================

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)) <> 2 then
    raise exception 'FALLO: Bruno deberia ver solo a los 2 ninos de tercero';
  end if;
  if exists (select 1 from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)
             where nombre in ('Mateo', 'Pedro')) then
    raise exception 'FALLO: una familia de tercero ve ninos de quinto';
  end if;
end $$;

-- === Un miembro sin hijos: nada =========================================

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: un miembro sin hijos ve una lista de curso';
  end if;
end $$;

-- === La bitacora tiene las lecturas, una por grupo ======================

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  if (select count(distinct registro_id) from public.auditoria
      where tabla = 'companeros_de_curso' and operacion = 'SELECT'
        and escuela_id = current_setting('prueba.escuela')::uuid) <> 2 then
    raise exception 'FALLO: las lecturas de la lista del curso no quedaron en la auditoria';
  end if;
end $$;

-- === A quien se da de baja: ni ve ni aparece ============================

update public.membresias set activa = false
where perfil_id = 'd0000000-0000-4000-8000-000000000003'
  and escuela_id = current_setting('prueba.escuela')::uuid;

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: alguien sin membresia vigente sigue viendo la lista';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"d0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  if (select apoderados from public.companeros_de_curso(current_setting('prueba.escuela')::uuid)
      where nombre = 'Luz') <> '{}'::text[] then
    raise exception 'FALLO: un apoderado dado de baja sigue apareciendo en la lista';
  end if;
end $$;

reset role;

select 'OK: todas las pruebas de 0011 pasaron' as resultado;

rollback;
