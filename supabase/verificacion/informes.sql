-- Verificacion de 0013_informes.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('f0000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0013@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0013'), now(), now()
from (values (1, 'admin'), (2, 'maestra'), (3, 'otra-maestra'), (4, 'colegio'),
             (5, 'familia-a'), (6, 'familia-b')) as t(n, quien);

set local role authenticated;

-- === Administracion arma la escuela =====================================

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

-- Desde 0017 solo la administracion de la plataforma da de alta escuelas:
-- quien crea la de prueba lo es mientras dura el alta, y nada mas.
reset role;
insert into app.administradores_plataforma (perfil_id) values ('f0000000-0000-4000-8000-000000000001');
set local role authenticated;

select set_config('prueba.escuela',
  public.crear_escuela('prueba-0013', 'Escuela de Prueba 0013')::text, true);

reset role;
delete from app.administradores_plataforma where perfil_id = 'f0000000-0000-4000-8000-000000000001';
set local role authenticated;

with g as (
  insert into public.grupos (escuela_id, nombre, anio_cohorte)
  values (current_setting('prueba.escuela')::uuid, 'Tercero 0013', 2024) returning id
)
select set_config('prueba.g1', (select id from g)::text, true);

with g as (
  insert into public.grupos (escuela_id, nombre, anio_cohorte)
  values (current_setting('prueba.escuela')::uuid, 'Quinto 0013', 2022) returning id
)
select set_config('prueba.g2', (select id from g)::text, true);

insert into public.membresias (escuela_id, perfil_id, rol) values
  (current_setting('prueba.escuela')::uuid, 'f0000000-0000-4000-8000-000000000002', 'maestro_guia'),
  (current_setting('prueba.escuela')::uuid, 'f0000000-0000-4000-8000-000000000003', 'maestro_guia'),
  (current_setting('prueba.escuela')::uuid, 'f0000000-0000-4000-8000-000000000004', 'colegio_maestros'),
  (current_setting('prueba.escuela')::uuid, 'f0000000-0000-4000-8000-000000000005', 'familia'),
  (current_setting('prueba.escuela')::uuid, 'f0000000-0000-4000-8000-000000000006', 'familia');

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo) values
  (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
   'f0000000-0000-4000-8000-000000000002', 'guia'),
  (current_setting('prueba.escuela')::uuid, current_setting('prueba.g2')::uuid,
   'f0000000-0000-4000-8000-000000000003', 'guia');

select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia A',
  jsonb_build_array(jsonb_build_object('nombre', 'Mateo', 'apellidos', 'A',
    'fecha_nacimiento', '2017-01-01', 'grupo_id', current_setting('prueba.g1'))),
  encode(sha256(convert_to('codigo-a-0013', 'UTF8')), 'hex'));
select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia B',
  jsonb_build_array(jsonb_build_object('nombre', 'Luz', 'apellidos', 'B',
    'fecha_nacimiento', '2017-02-02', 'grupo_id', current_setting('prueba.g1'))),
  encode(sha256(convert_to('codigo-b-0013', 'UTF8')), 'hex'));

select set_config('prueba.mateo',
  (select id::text from public.ninos_de_escuela(current_setting('prueba.escuela')::uuid)
    where nombre = 'Mateo'), true);

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select public.aceptar_invitacion('codigo-a-0013');
select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
select public.aceptar_invitacion('codigo-b-0013');

-- === La maestra del grupo ve a sus ninos y escribe un borrador ==========

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.ninos_de_mi_grupo(current_setting('prueba.g1')::uuid)) <> 2 then
    raise exception 'FALLO: la maestra no ve a los ninos de su grupo';
  end if;
  if (select count(*) from public.ninos_de_mi_grupo(current_setting('prueba.g2')::uuid)) <> 0 then
    raise exception 'FALLO: una maestra ve a los ninos de otro grupo';
  end if;
end $$;

select set_config('prueba.informe', public.guardar_informe(
  null, current_setting('prueba.mateo')::uuid, 'Informe de fin de ano', '2026-12-01', '')::text, true);

-- Vacio no se emite.
do $$
begin
  perform public.emitir_informe(current_setting('prueba.informe')::uuid);
  raise exception 'FALLO: se emitio un informe vacio';
exception when check_violation then null;
end $$;

select public.guardar_informe(current_setting('prueba.informe')::uuid, null,
  'Informe de fin de ano', '2026-12-01', 'Mateo ha crecido en confianza.');

-- La tabla no se toca por la API: ni leerla ni escribirla.
do $$
begin
  perform contenido from public.informes_desarrollo;
  raise exception 'FALLO: el texto de un informe se lee directo de la tabla';
exception when insufficient_privilege then null;
end $$;

-- === Nadie mas lee el borrador, salvo el colegio de maestros ============

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.leer_informe(current_setting('prueba.informe')::uuid)) <> 0
     or (select count(*) from public.informes_de_grupo(current_setting('prueba.g1')::uuid)) <> 0 then
    raise exception 'FALLO: la maestra de otro grupo lee el informe';
  end if;
  perform public.guardar_informe(null, current_setting('prueba.mateo')::uuid, 'Intruso', '2026-12-01', 'x');
  raise exception 'FALLO: la maestra de otro grupo escribio un informe';
exception when insufficient_privilege then null;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.leer_informe(current_setting('prueba.informe')::uuid)) <> 0 then
    raise exception 'FALLO: la administracion lee un informe de desarrollo';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.leer_informe(current_setting('prueba.informe')::uuid)) <> 1 then
    raise exception 'FALLO: el colegio de maestros no lee el informe';
  end if;
  perform public.emitir_informe(current_setting('prueba.informe')::uuid);
  raise exception 'FALLO: emitio alguien que no es la autora';
exception when insufficient_privilege then null;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.leer_informe(current_setting('prueba.informe')::uuid)) <> 0
     or (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: la familia ve un borrador';
  end if;
end $$;

-- === Emitido: inmutable, y todavia no lo ve la familia ==================

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select public.emitir_informe(current_setting('prueba.informe')::uuid);

do $$
begin
  perform public.guardar_informe(current_setting('prueba.informe')::uuid, null,
    'Cambiado', '2026-12-01', 'Otro texto');
  raise exception 'FALLO: se edito un informe emitido';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform public.eliminar_borrador_de_informe(current_setting('prueba.informe')::uuid);
  raise exception 'FALLO: se borro un informe emitido';
exception when insufficient_privilege then null;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: la familia ve un informe emitido pero no compartido';
  end if;
end $$;

-- === Compartido: lo ve SU familia, no la otra ===========================

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select public.compartir_informe(current_setting('prueba.informe')::uuid);

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare r record;
begin
  select * into r from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid);
  if r.titulo <> 'Informe de fin de ano' or r.grupo <> 'Tercero 0013' or not r.vigente then
    raise exception 'FALLO: la linea de tiempo de la familia no trae el informe: %', row_to_json(r);
  end if;
  if (select contenido from public.leer_informe(current_setting('prueba.informe')::uuid))
       <> 'Mateo ha crecido en confianza.' then
    raise exception 'FALLO: la familia no lee el informe compartido';
  end if;
  if (select puedo_gestionar from public.leer_informe(current_setting('prueba.informe')::uuid)) then
    raise exception 'FALLO: la familia aparece como quien gestiona el informe';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.leer_informe(current_setting('prueba.informe')::uuid)) <> 0
     or (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: una familia lee el informe del hijo de otra';
  end if;
end $$;

-- === Corregir: una version nueva, la anterior queda reemplazada =========

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

select set_config('prueba.v2',
  public.nueva_version_de_informe(current_setting('prueba.informe')::uuid)::text, true);
select public.guardar_informe(current_setting('prueba.v2')::uuid, null,
  'Informe de fin de ano', '2026-12-01', 'Mateo ha crecido en confianza y en lectura.');

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  -- La version nueva en borrador no se le anuncia a la familia.
  if (select reemplazado_por from public.leer_informe(current_setting('prueba.informe')::uuid)) is not null
     or not (select vigente from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)) then
    raise exception 'FALLO: la familia se entera de un borrador de correccion';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select public.emitir_informe(current_setting('prueba.v2')::uuid);
select public.compartir_informe(current_setting('prueba.v2')::uuid);

select set_config('request.jwt.claims',
  '{"sub":"f0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)) <> 2
     or (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)
          where vigente and version = 2) <> 1
     or (select count(*) from public.informes_de_mis_hijos(current_setting('prueba.escuela')::uuid)
          where not vigente and version = 1) <> 1 then
    raise exception 'FALLO: las versiones no quedan como vigente y reemplazada';
  end if;
  if (select reemplazado_por from public.leer_informe(current_setting('prueba.informe')::uuid))
       <> current_setting('prueba.v2')::uuid then
    raise exception 'FALLO: el informe viejo no apunta a su version nueva';
  end if;
end $$;

-- === La bitacora: lecturas registradas, y nunca el texto ================

reset role;

do $$
begin
  if (select count(*) from public.auditoria
      where tabla = 'informes_desarrollo' and operacion = 'SELECT'
        and escuela_id = current_setting('prueba.escuela')::uuid) < 3 then
    raise exception 'FALLO: las lecturas de informes no quedaron en la auditoria';
  end if;
  if exists (select 1 from public.auditoria
             where tabla = 'public.informes_desarrollo'
               and (datos_antes is not null or datos_despues is not null)) then
    raise exception 'FALLO: el contenido de un informe se copio a la auditoria';
  end if;
end $$;

-- El trigger protege tambien de un UPDATE hecho por fuera de las funciones.
do $$
begin
  update public.informes_desarrollo set contenido = 'reescrito'
  where id = current_setting('prueba.informe')::uuid;
  raise exception 'FALLO: un UPDATE directo reescribio un informe emitido';
exception when check_violation then null;
end $$;

-- Y borrar la escuela entera sigue siendo posible.
delete from public.escuelas where id = current_setting('prueba.escuela')::uuid;

select 'OK: todas las pruebas de 0013 pasaron' as resultado;

rollback;
