-- Verificacion de 0016_roles.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('16000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0016@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0016'), now(), now()
from (values ('1', 'master'), ('2', 'administracion'), ('3', 'gestion'), ('4', 'secretaria'),
             ('5', 'principal'), ('6', 'otra-maestra'), ('7', 'reemplazo'), ('8', 'familia'),
             ('9', 'segundo-master'), ('a', 'tercer-master')) as t(n, quien);

set local role authenticated;

-- === Quien crea la escuela es su primer master ==========================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

-- Desde 0017 solo la administracion de la plataforma da de alta escuelas:
-- quien crea la de prueba lo es mientras dura el alta, y nada mas.
reset role;
insert into app.administradores_plataforma (perfil_id) values ('16000000-0000-4000-8000-000000000001');
set local role authenticated;

select set_config('prueba.escuela',
  public.crear_escuela('prueba-0016', 'Escuela de Prueba 0016')::text, true);

reset role;
delete from app.administradores_plataforma where perfil_id = '16000000-0000-4000-8000-000000000001';
set local role authenticated;

do $$
begin
  if (select count(*) from public.membresias m
      where m.escuela_id = current_setting('prueba.escuela')::uuid
        and m.perfil_id = auth.uid() and m.rol = 'admin_master') <> 1 then
    raise exception 'FALLO: quien crea la escuela no queda como master';
  end if;
  if not app.es_master(current_setting('prueba.escuela')::uuid)
     or not app.es_gestor(current_setting('prueba.escuela')::uuid)
     or not app.ve_familias(current_setting('prueba.escuela')::uuid)
     or not app.ve_economia(current_setting('prueba.escuela')::uuid) then
    raise exception 'FALLO: el master no vale como administracion, gestion y secretaria';
  end if;
end $$;

-- El master arma el equipo.
insert into public.membresias (escuela_id, perfil_id, rol) values
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000002', 'administracion'),
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000003', 'gestion'),
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000004', 'secretaria'),
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000005', 'maestro_guia'),
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000006', 'maestro_guia'),
  (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000007', 'maestro_especialidad');

with g as (
  insert into public.grupos (escuela_id, nombre, anio_cohorte, niveles)
  values (current_setting('prueba.escuela')::uuid, 'Multigrado 0016', 2024, array['3°', '4°', '5°'])
  returning id
)
select set_config('prueba.g1', (select id from g)::text, true);

-- === El equipo del grupo: una principal, otra maestra, un reemplazo =====

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo) values
  (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
   '16000000-0000-4000-8000-000000000005', 'guia'),
  (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
   '16000000-0000-4000-8000-000000000006', 'curso');

insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, hasta) values
  (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
   '16000000-0000-4000-8000-000000000007', 'reemplazo', current_date + 7);

do $$
begin
  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo)
  values (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
          '16000000-0000-4000-8000-000000000006', 'guia');
  raise exception 'FALLO: un grupo quedo con dos maestras principales';
exception when exclusion_violation then null;
end $$;

do $$
begin
  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo)
  values (current_setting('prueba.escuela')::uuid, current_setting('prueba.g1')::uuid,
          '16000000-0000-4000-8000-000000000004', 'reemplazo');
  raise exception 'FALLO: un reemplazo quedo sin fecha de termino';
exception when check_violation then null;
end $$;

-- Una familia con un nino en el grupo, y un informe emitido.
select public.sumar_familia(current_setting('prueba.escuela')::uuid, 'Familia R',
  jsonb_build_array(jsonb_build_object('nombre', 'Rayen', 'apellidos', 'R',
    'fecha_nacimiento', '2017-01-01', 'grupo_id', current_setting('prueba.g1'))),
  encode(sha256(convert_to('codigo-r-0016', 'UTF8')), 'hex'));

select set_config('prueba.nino',
  (select id::text from public.ninos_de_escuela(current_setting('prueba.escuela')::uuid)
    where nombre = 'Rayen'), true);

reset role;
insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, autor_id,
                                        titulo, fecha, contenido, estado, emitido_en)
values (current_setting('prueba.escuela')::uuid, current_setting('prueba.nino')::uuid,
        current_setting('prueba.g1')::uuid, 'Multigrado 0016',
        '16000000-0000-4000-8000-000000000005', 'Informe 0016', current_date,
        'Texto del informe.', 'emitido', now());
set local role authenticated;

-- === El master gestiona todo y NO lee lo pedagogico =====================

do $$
begin
  if (select count(*) from public.informes_de_grupo(current_setting('prueba.g1')::uuid)) <> 0
     or app.puede_leer_informe(current_setting('prueba.escuela')::uuid,
                               current_setting('prueba.nino')::uuid, 'emitido') then
    raise exception 'FALLO: el master lee los informes de desarrollo';
  end if;
  if (select count(*) from public.auditoria
      where escuela_id = current_setting('prueba.escuela')::uuid) = 0 then
    raise exception 'FALLO: el master no ve la auditoria de su escuela';
  end if;
  if public.exportar_escuela(current_setting('prueba.escuela')::uuid) is null then
    raise exception 'FALLO: el master no puede respaldar su escuela';
  end if;
end $$;

-- === Las maestras del grupo =============================================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000006","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.informes_de_grupo(current_setting('prueba.g1')::uuid)) <> 1
     or not app.puede_gestionar_informes(current_setting('prueba.nino')::uuid) then
    raise exception 'FALLO: la otra maestra del curso no ve ni escribe informes de su grupo';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000007","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.ninos_de_mi_grupo(current_setting('prueba.g1')::uuid)) <> 1 then
    raise exception 'FALLO: el reemplazo no ve a los ninos del grupo que cubre';
  end if;
  if (select count(*) from public.informes_de_grupo(current_setting('prueba.g1')::uuid)) <> 0
     or app.puede_gestionar_informes(current_setting('prueba.nino')::uuid)
     or app.puede_leer_informe(current_setting('prueba.escuela')::uuid,
                               current_setting('prueba.nino')::uuid, 'emitido') then
    raise exception 'FALLO: un reemplazo lee o escribe informes';
  end if;
end $$;

-- === Administracion: familias y economia, no el equipo ==================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
begin
  if not app.ve_economia(current_setting('prueba.escuela')::uuid)
     or app.es_master(current_setting('prueba.escuela')::uuid) then
    raise exception 'FALLO: la administracion no ve la economia, o se cree master';
  end if;
  if (select count(*) from public.auditoria
      where escuela_id = current_setting('prueba.escuela')::uuid) <> 0 then
    raise exception 'FALLO: la administracion lee la auditoria';
  end if;
end $$;

-- Si suma una familia...
insert into public.membresias (escuela_id, perfil_id, rol)
values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000008', 'familia');

-- ...pero no asigna roles del equipo, ni se hace master.
do $$
begin
  insert into public.membresias (escuela_id, perfil_id, rol)
  values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000008', 'gestion');
  raise exception 'FALLO: la administracion asigno un rol del equipo';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  insert into public.membresias (escuela_id, perfil_id, rol)
  values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000002', 'admin_master');
  raise exception 'FALLO: la administracion se hizo master';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  insert into public.invitaciones (escuela_id, rol, token_hash, creada_por)
  values (current_setting('prueba.escuela')::uuid, 'gestion',
          encode(sha256(convert_to('codigo-g-0016', 'UTF8')), 'hex'), auth.uid());
  raise exception 'FALLO: la administracion invito a alguien del equipo';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform public.exportar_escuela(current_setting('prueba.escuela')::uuid);
  raise exception 'FALLO: la administracion descargo el respaldo completo';
exception when insufficient_privilege then null;
end $$;

-- === Gestion: el ritmo y la comunidad, sin economia =====================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

insert into public.ciclos (escuela_id, nombre, modalidad, orden)
values (current_setting('prueba.escuela')::uuid, 'Ciclo 0016', 'escolar', 1);

update public.grupos set niveles = array['3°', '4°']
where id = current_setting('prueba.g1')::uuid;

do $$
begin
  if (select niveles from public.grupos where id = current_setting('prueba.g1')::uuid)
       <> array['3°', '4°'] then
    raise exception 'FALLO: gestion no pudo cambiar los niveles del grupo';
  end if;
  if (select count(*) from public.familias
      where escuela_id = current_setting('prueba.escuela')::uuid) <> 1
     or (select count(*) from public.ninos_de_escuela(current_setting('prueba.escuela')::uuid)) <> 1
     or (select count(*) from public.contactos_de_escuela(current_setting('prueba.escuela')::uuid)) = 0 then
    raise exception 'FALLO: gestion no lee familias, ninos o contactos';
  end if;
  if app.ve_economia(current_setting('prueba.escuela')::uuid)
     or app.es_master(current_setting('prueba.escuela')::uuid) then
    raise exception 'FALLO: gestion ve la economia o se cree master';
  end if;
end $$;

do $$
begin
  insert into public.familias (escuela_id, nombre)
  values (current_setting('prueba.escuela')::uuid, 'Familia de Gestion');
  raise exception 'FALLO: gestion creo una familia';
exception when insufficient_privilege then null;
end $$;

do $$
begin
  insert into public.membresias (escuela_id, perfil_id, rol)
  values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000008', 'secretaria');
  raise exception 'FALLO: gestion asigno un rol';
exception when insufficient_privilege then null;
end $$;

-- === Secretaria: lee, no escribe ========================================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000004","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.familias
      where escuela_id = current_setting('prueba.escuela')::uuid) <> 1
     or (select count(*) from public.ninos_de_escuela(current_setting('prueba.escuela')::uuid)) <> 1
     or (select count(*) from public.contactos_de_escuela(current_setting('prueba.escuela')::uuid)) = 0
     or (select count(*) from public.membresias
         where escuela_id = current_setting('prueba.escuela')::uuid) < 7 then
    raise exception 'FALLO: secretaria no lee familias, ninos, contactos o miembros';
  end if;
  if app.ve_economia(current_setting('prueba.escuela')::uuid)
     or app.es_gestor(current_setting('prueba.escuela')::uuid)
     or (select count(*) from public.auditoria
         where escuela_id = current_setting('prueba.escuela')::uuid) <> 0 then
    raise exception 'FALLO: secretaria ve economia, auditoria o configura la escuela';
  end if;
end $$;

do $$
begin
  insert into public.ciclos (escuela_id, nombre, modalidad, orden)
  values (current_setting('prueba.escuela')::uuid, 'Ciclo de Secretaria', 'escolar', 2);
  raise exception 'FALLO: secretaria configuro un ciclo';
exception when insufficient_privilege then null;
end $$;

-- === Una familia sigue sin ver a las demas ==============================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000008","role":"authenticated"}', true);

do $$
begin
  if (select count(*) from public.familias
      where escuela_id = current_setting('prueba.escuela')::uuid) <> 0
     or (select count(*) from public.ninos_de_escuela(current_setting('prueba.escuela')::uuid)) <> 0
     or (select count(*) from public.contactos_de_escuela(current_setting('prueba.escuela')::uuid)) <> 0 then
    raise exception 'FALLO: una familia lee familias, ninos o contactos de la escuela';
  end if;
end $$;

-- === Al menos dos masters ===============================================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  delete from public.membresias
  where escuela_id = current_setting('prueba.escuela')::uuid
    and perfil_id = auth.uid() and rol = 'admin_master';
  raise exception 'FALLO: la escuela quedo sin master';
exception when check_violation then null;
end $$;

insert into public.membresias (escuela_id, perfil_id, rol)
values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-000000000009', 'admin_master');

do $$
begin
  update public.membresias set activa = false
  where escuela_id = current_setting('prueba.escuela')::uuid
    and perfil_id = '16000000-0000-4000-8000-000000000009' and rol = 'admin_master';
  raise exception 'FALLO: la escuela bajo de dos masters';
exception when check_violation then null;
end $$;

insert into public.membresias (escuela_id, perfil_id, rol)
values (current_setting('prueba.escuela')::uuid, '16000000-0000-4000-8000-00000000000a', 'admin_master');

-- Con tres, si se puede quitar a uno.
update public.membresias set activa = false
where escuela_id = current_setting('prueba.escuela')::uuid
  and perfil_id = '16000000-0000-4000-8000-000000000009' and rol = 'admin_master';

do $$
begin
  if (select count(*) from public.membresias
      where escuela_id = current_setting('prueba.escuela')::uuid
        and rol = 'admin_master' and activa) <> 2 then
    raise exception 'FALLO: con tres masters no se pudo quitar a uno';
  end if;
end $$;

-- === Un master de una escuela no es nadie en otra =======================

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
-- Desde 0017 solo la administracion de la plataforma da de alta escuelas:
-- quien crea la de prueba lo es mientras dura el alta, y nada mas.
reset role;
insert into app.administradores_plataforma (perfil_id) values ('16000000-0000-4000-8000-000000000008');
set local role authenticated;

select set_config('prueba.otra',
  public.crear_escuela('prueba-0016-otra', 'Otra Escuela 0016')::text, true);

reset role;
delete from app.administradores_plataforma where perfil_id = '16000000-0000-4000-8000-000000000008';
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
begin
  if app.es_master(current_setting('prueba.otra')::uuid)
     or app.ve_familias(current_setting('prueba.otra')::uuid)
     or (select count(*) from public.membresias
         where escuela_id = current_setting('prueba.otra')::uuid) <> 0 then
    raise exception 'FALLO: el master de una escuela ve o gestiona otra';
  end if;
end $$;

reset role;

select 'OK: todas las pruebas de 0016 pasaron' as resultado;

rollback;
