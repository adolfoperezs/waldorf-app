-- Verificacion de 0026_perfil_del_nino.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 secretaria · 3 mama de F1 · 4 mama de F2
--            5 maestra guia de G1 · 6 reemplazo en G1 · 7 maestra guia de G2
--            8 colegio de maestros.
--            N1 (F1) y N2 (F2) estan en G1. N3 (F1) esta en G2.
-- Escuela B: 9 administracion.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('26000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0026@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0026'), now(), now()
from (values ('1', 'admin'), ('2', 'secretaria'), ('3', 'mama1'), ('4', 'mama2'),
             ('5', 'guia'), ('6', 'reemplazo'), ('7', 'otra'), ('8', 'colegio'),
             ('9', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('26000000-0000-4000-8000-0000000000a1', 'prueba-0026-a', 'Prueba 0026 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('26000000-0000-4000-8000-0000000000b1', 'prueba-0026-b', 'Prueba 0026 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000001', 'administracion'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000002', 'secretaria'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000003', 'familia'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000004', 'familia'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000005', 'maestro_guia'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000006', 'maestro_especialidad'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000007', 'maestro_guia'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-000000000008', 'colegio_maestros'),
  ('26000000-0000-4000-8000-0000000000b1', '26000000-0000-4000-8000-000000000009', 'administracion');

insert into public.grupos (id, escuela_id, nombre, anio_cohorte) values
  ('26000000-0000-4000-8000-0000000000c1', '26000000-0000-4000-8000-0000000000a1', 'Grupo Uno 0026', 2024),
  ('26000000-0000-4000-8000-0000000000c2', '26000000-0000-4000-8000-0000000000a1', 'Grupo Dos 0026', 2022);

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo) values
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000c1', '26000000-0000-4000-8000-000000000005', 'guia'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000c2', '26000000-0000-4000-8000-000000000007', 'guia');
insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, hasta) values
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000c1', '26000000-0000-4000-8000-000000000006', 'reemplazo', current_date + 7);

insert into public.familias (id, escuela_id, nombre) values
  ('26000000-0000-4000-8000-0000000000f1', '26000000-0000-4000-8000-0000000000a1', 'Familia Uno 0026'),
  ('26000000-0000-4000-8000-0000000000f2', '26000000-0000-4000-8000-0000000000a1', 'Familia Dos 0026');

insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal, relacion) values
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000f1', '26000000-0000-4000-8000-000000000003', true, 'madre'),
  ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000f2', '26000000-0000-4000-8000-000000000004', true, 'madre');

insert into public.ninos (id, escuela_id, familia_id, grupo_id, nombre, apellidos, nombre_preferido, fecha_nacimiento) values
  ('26000000-0000-4000-8000-0000000000d1', '26000000-0000-4000-8000-0000000000a1',
   '26000000-0000-4000-8000-0000000000f1', '26000000-0000-4000-8000-0000000000c1', 'Nino1', 'De F1', 'Nino Uno', current_date - 3000),
  ('26000000-0000-4000-8000-0000000000d2', '26000000-0000-4000-8000-0000000000a1',
   '26000000-0000-4000-8000-0000000000f2', '26000000-0000-4000-8000-0000000000c1', 'Nino2', 'De F2', null, current_date - 3100),
  ('26000000-0000-4000-8000-0000000000d3', '26000000-0000-4000-8000-0000000000a1',
   '26000000-0000-4000-8000-0000000000f1', '26000000-0000-4000-8000-0000000000c2', 'Nino3', 'De F1', null, current_date - 4000);

set local role authenticated;

-- === El perfil: a cada quien lo suyo =====================================

-- Su familia: los datos, y solo de sus hijos.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
declare
  p record;
begin
  select * into p from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1');
  if p.nino_id is null then
    raise exception 'FALLO: la familia no abre el perfil de su hijo';
  end if;
  if p.nombre <> 'Nino Uno' or p.grupo_nombre <> 'Grupo Uno 0026' then
    raise exception 'FALLO: el perfil no trae el nombre preferido o el grupo';
  end if;
  if not p.es_mi_familia or p.ve_familias or p.administra or p.es_equipo or p.le_ensena or p.es_colegio then
    raise exception 'FALLO: la familia no aparece solo como familia frente a su hijo';
  end if;
  if p.fecha_nacimiento is null or p.familia_nombre <> 'Familia Uno 0026' then
    raise exception 'FALLO: la familia no ve los datos de su hijo';
  end if;
  if exists (select 1 from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d2')) then
    raise exception 'FALLO: una familia abrio el perfil de un nino de otra';
  end if;
end $$;

-- Secretaria: los datos, sin administrar.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  p record;
begin
  select * into p from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1');
  if not p.ve_familias or p.administra or p.es_mi_familia or p.le_ensena then
    raise exception 'FALLO: secretaria no aparece como quien ve familias';
  end if;
  if p.fecha_nacimiento is null or p.familia_id is null then
    raise exception 'FALLO: secretaria no ve los datos del nino';
  end if;
end $$;

-- La administracion administra.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if not (select administra and ve_familias from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1')) then
    raise exception 'FALLO: la administracion no aparece como tal';
  end if;
end $$;

-- La maestra guia: nombre y grupo, nada mas. Y solo de su grupo.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
declare
  p record;
begin
  select * into p from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1');
  if not p.es_equipo or not p.le_ensena or p.ve_familias or p.es_mi_familia then
    raise exception 'FALLO: la maestra guia no aparece como quien le ensena';
  end if;
  if p.fecha_nacimiento is not null or p.familia_id is not null or p.familia_nombre is not null
     or p.ingreso is not null then
    raise exception 'FALLO: la maestra ve datos administrativos del nino';
  end if;
  if p.nombre is null or p.grupo_id is null then
    raise exception 'FALLO: la maestra no ve el nombre y el grupo';
  end if;
  if exists (select 1 from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d3')) then
    raise exception 'FALLO: una maestra abrio el perfil de un nino de otro grupo';
  end if;
end $$;

-- El reemplazo es del equipo, pero no le ensena.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
declare
  p record;
begin
  select * into p from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1');
  if not p.es_equipo or p.le_ensena then
    raise exception 'FALLO: el reemplazo no aparece como equipo sin ensenar';
  end if;
end $$;

-- El colegio de maestros abre a cualquier nino vigente, sin datos.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
do $$
declare
  p record;
begin
  select * into p from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d3');
  if not p.es_colegio or p.es_equipo or p.fecha_nacimiento is not null then
    raise exception 'FALLO: el colegio de maestros no aparece como tal, o ve datos';
  end if;
end $$;

-- Otra escuela, nada.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1')) then
    raise exception 'FALLO: otra escuela abrio el perfil de un nino';
  end if;
end $$;

-- === Enlaces: cada uno con el permiso de su seccion ======================

-- La administracion escribe los administrativos, no los pedagogicos.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
insert into public.enlaces_de_nino (id, escuela_id, nino_id, seccion, titulo, url)
values ('26000000-0000-4000-8000-000000000501', '26000000-0000-4000-8000-0000000000a1',
        '26000000-0000-4000-8000-0000000000d1', 'administrativa', 'Carpeta de matricula',
        'https://ejemplo.cl/carpetas/matricula-0026');
do $$
begin
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'pedagogica', 'Intruso', 'https://ejemplo.cl/x-0026');
    raise exception 'FALLO: la administracion agrego un enlace pedagogico';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'administrativa', 'Sin candado', 'http://ejemplo.cl/x-0026');
    raise exception 'FALLO: se acepto un enlace que no es https';
  exception when check_violation then null;
  end;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'administrativa', 'Con espacio', 'https://ejemplo.cl/una carpeta');
    raise exception 'FALLO: se acepto un enlace con espacios';
  exception when check_violation then null;
  end;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'otra', 'Seccion inventada', 'https://ejemplo.cl/x-0026');
    raise exception 'FALLO: se acepto una seccion que no existe';
  -- La RLS la rechaza antes de llegar a la CHECK: cualquiera de las dos vale.
  exception when check_violation or insufficient_privilege then null;
  end;
  begin
    -- Un nino de esta escuela con el id de otra: la FK compuesta lo impide.
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000b1', '26000000-0000-4000-8000-0000000000d1',
            'administrativa', 'Cruzado', 'https://ejemplo.cl/x-0026');
    raise exception 'FALLO: se anoto un enlace cruzando escuelas';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
end $$;

-- La maestra guia escribe los pedagogicos de su grupo, y nada mas.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
insert into public.enlaces_de_nino (id, escuela_id, nino_id, seccion, titulo, url)
values ('26000000-0000-4000-8000-000000000502', '26000000-0000-4000-8000-0000000000a1',
        '26000000-0000-4000-8000-0000000000d1', 'pedagogica', 'Cuadernos y dibujos',
        'https://ejemplo.cl/carpetas/cuadernos-0026');
do $$
declare
  v_filas integer;
begin
  if (select count(*) from public.enlaces_de_nino) <> 1
     or not exists (select 1 from public.enlaces_de_nino where seccion = 'pedagogica') then
    raise exception 'FALLO: la maestra no ve exactamente el enlace pedagogico';
  end if;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'administrativa', 'Intruso', 'https://ejemplo.cl/x-0026');
    raise exception 'FALLO: la maestra agrego un enlace administrativo';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d3',
            'pedagogica', 'De otro grupo', 'https://ejemplo.cl/x-0026');
    raise exception 'FALLO: la maestra agrego un enlace a un nino de otro grupo';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.enlaces_de_nino set seccion = 'administrativa'
    where id = '26000000-0000-4000-8000-000000000502';
    raise exception 'FALLO: la maestra paso su enlace a la seccion administrativa';
  exception when insufficient_privilege then null;
  end;
  -- El administrativo ni lo ve: no puede cambiarlo.
  update public.enlaces_de_nino set titulo = 'Cambiado'
  where id = '26000000-0000-4000-8000-000000000501';
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then
    raise exception 'FALLO: la maestra cambio un enlace administrativo';
  end if;
end $$;

-- Quien lee que.
do $$
declare
  v_caso record;
  v_n    integer;
begin
  for v_caso in
    select * from (values
      ('1', 1, 'administrativa', 'la administracion'),
      ('2', 1, 'administrativa', 'secretaria'),
      ('3', 0, null,             'la familia'),
      ('6', 0, null,             'el reemplazo'),
      ('7', 0, null,             'la maestra de otro grupo'),
      ('8', 1, 'pedagogica',     'el colegio de maestros'),
      ('9', 0, null,             'otra escuela')
    ) as t(quien, cuantos, seccion, nombre)
  loop
    perform set_config('request.jwt.claims',
      '{"sub":"26000000-0000-4000-8000-00000000000' || v_caso.quien || '","role":"authenticated"}', true);
    select count(*) into v_n from public.enlaces_de_nino;
    if v_n <> v_caso.cuantos then
      raise exception 'FALLO: % ve % enlaces y debia ver %', v_caso.nombre, v_n, v_caso.cuantos;
    end if;
    if v_caso.seccion is not null
       and exists (select 1 from public.enlaces_de_nino e where e.seccion <> v_caso.seccion) then
      raise exception 'FALLO: % ve enlaces de una seccion que no le toca', v_caso.nombre;
    end if;
  end loop;
end $$;

-- Secretaria y el reemplazo leen o no, pero no escriben.
do $$
declare
  v_quien text;
begin
  foreach v_quien in array array['2', '3', '6', '8', '9'] loop
    perform set_config('request.jwt.claims',
      '{"sub":"26000000-0000-4000-8000-00000000000' || v_quien || '","role":"authenticated"}', true);
    begin
      insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
      values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
              case when v_quien in ('6', '8') then 'pedagogica' else 'administrativa' end,
              'Intruso', 'https://ejemplo.cl/x-0026');
      raise exception 'FALLO: la persona % agrego un enlace', v_quien;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

-- Hasta 10 por nino: hay 2, entran 8 mas y el siguiente no.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
  select '26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
         'administrativa', 'Carpeta ' || g, 'https://ejemplo.cl/carpetas/0026-' || g
  from generate_series(1, 8) as g;
  begin
    insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
    values ('26000000-0000-4000-8000-0000000000a1', '26000000-0000-4000-8000-0000000000d1',
            'administrativa', 'La once', 'https://ejemplo.cl/carpetas/0026-11');
    raise exception 'FALLO: un nino paso de 10 enlaces';
  exception when check_violation then null;
  end;
end $$;

-- === Un nino que egresa sale de la vista del equipo ======================

reset role;
update public.ninos set egreso = current_date where id = '26000000-0000-4000-8000-0000000000d1';
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1')) then
    raise exception 'FALLO: la maestra abre el perfil de un nino egresado';
  end if;
  if exists (select 1 from public.enlaces_de_nino) then
    raise exception 'FALLO: la maestra sigue viendo los enlaces de un nino egresado';
  end if;
end $$;

-- Su familia y la escuela lo siguen viendo, con la fecha de egreso.
select set_config('request.jwt.claims',
  '{"sub":"26000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if (select egreso from public.perfil_de_nino('26000000-0000-4000-8000-0000000000d1')) is null then
    raise exception 'FALLO: la familia no ve el perfil de su hijo egresado';
  end if;
end $$;

reset role;

do $$
begin
  -- 9 perfiles abiertos con exito: mama (1), secretaria (1), admin (1), guia (1),
  -- reemplazo (1), colegio (1), y tras el egreso la mama (1). Los intentos
  -- fallidos no dejan rastro de lectura.
  if (select count(*) from public.auditoria
      where escuela_id = '26000000-0000-4000-8000-0000000000a1'
        and tabla = 'perfil_de_nino' and operacion = 'SELECT') <> 7 then
    raise exception 'FALLO: las lecturas del perfil no quedaron bien en la auditoria: %',
      (select count(*) from public.auditoria
       where escuela_id = '26000000-0000-4000-8000-0000000000a1' and tabla = 'perfil_de_nino');
  end if;

  if (select count(*) from public.auditoria
      where escuela_id = '26000000-0000-4000-8000-0000000000a1'
        and tabla = 'public.enlaces_de_nino' and operacion = 'INSERT') <> 10 then
    raise exception 'FALLO: los enlaces no quedaron en la auditoria';
  end if;
  if exists (select 1 from public.auditoria
             where escuela_id = '26000000-0000-4000-8000-0000000000a1'
               and tabla = 'public.enlaces_de_nino'
               and (datos_antes is not null or datos_despues is not null)) then
    raise exception 'FALLO: la auditoria guardo la direccion de una carpeta';
  end if;

  delete from public.escuelas where id = '26000000-0000-4000-8000-0000000000a1';
  if exists (select 1 from public.enlaces_de_nino
             where escuela_id = '26000000-0000-4000-8000-0000000000a1') then
    raise exception 'FALLO: quedaron enlaces de una escuela borrada';
  end if;
end $$;

select 'OK: todas las pruebas de 0026 pasaron' as resultado;

rollback;
