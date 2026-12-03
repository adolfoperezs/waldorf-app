-- =====================================================================
-- 0013 — Informes de desarrollo
--
-- La maestra escribe el informe de un nino, con su fecha; lo emite; lo
-- comparte con la familia. La familia lo ve en una linea de tiempo que
-- crece con los anios: la biografia escolar de su hijo (DOMAIN §3, Fase 4
-- del ROADMAP).
--
-- Clasificacion: SENSIBLE (docs/PRIVACY.md). De ahi salen las reglas:
--
-- - Lo escribe un maestro vigente del grupo del nino. Lo leen los maestros
--   de ese grupo y el colegio de maestros. La familia, solo lo compartido.
--   La administracion NO: no esta en la tabla de acceso del nivel Sensible.
-- - Las lecturas se auditan, y solo con metadatos (quien, cuando, que
--   informe): el contenido no se copia a la bitacora.
-- - Un informe emitido es inmutable (invariante 7). Una correccion es una
--   VERSION nueva, que reemplaza a la anterior.
-- - Sin privilegios de tabla para la API: todo pasa por funciones, que son
--   las que auditan. Las politicas quedan como segunda cerradura.
-- =====================================================================

-- ninos no tenia la llave compuesta que usan las FK entre tablas de dominio.
alter table public.ninos
  add constraint ninos_id_escuela_key unique (id, escuela_id);

-- `on delete restrict` se comprueba al instante y puede romper el borrado en
-- cascada de una escuela segun en que orden caigan las filas. `no action`
-- protege igual (no se borra una familia con ninos) pero mira al final.
alter table public.ninos
  drop constraint ninos_familia_fk,
  add constraint ninos_familia_fk foreign key (familia_id, escuela_id)
    references public.familias (id, escuela_id);


create type public.estado_informe as enum ('borrador', 'en_revision', 'emitido', 'compartido');

create table public.informes_desarrollo (
  id             uuid primary key default gen_random_uuid(),
  escuela_id     uuid not null references public.escuelas(id) on delete cascade,
  nino_id        uuid not null,
  -- El grupo y su nombre AL ESCRIBIRLO. El grupo cambia de nombre cada anio
  -- ("3° basico" pasa a "4° basico"); el informe tiene que seguir diciendo
  -- en que curso estaba el nino.
  grupo_id       uuid,
  grupo_nombre   text,
  anio_id        uuid,
  autor_id       uuid references public.perfiles(id) on delete set null,
  titulo         text not null check (char_length(btrim(titulo)) between 2 and 160),
  fecha          date not null,
  contenido      text not null default '' check (char_length(contenido) <= 30000),
  estado         public.estado_informe not null default 'borrador',
  version        int  not null default 1 check (version >= 1),
  reemplaza_a    uuid,
  emitido_en     timestamptz,
  compartido_en  timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, escuela_id),
  -- Sin `on delete`: un informe emitido es registro permanente; no se borra
  -- un nino que tiene informes.
  foreign key (nino_id, escuela_id) references public.ninos (id, escuela_id),
  foreign key (grupo_id, escuela_id)
    references public.grupos (id, escuela_id) on delete set null (grupo_id),
  foreign key (anio_id, escuela_id)
    references public.anios_escolares (id, escuela_id) on delete set null (anio_id),
  foreign key (reemplaza_a, escuela_id)
    references public.informes_desarrollo (id, escuela_id) on delete set null (reemplaza_a),
  -- No se emite un informe vacio.
  check (estado in ('borrador', 'en_revision') or char_length(btrim(contenido)) > 0)
);

comment on table public.informes_desarrollo is
  'Informe narrativo de desarrollo de un nino. Clasificacion: SENSIBLE. Emitido = inmutable. Lecturas auditadas, solo metadatos.';

create index informes_nino_idx on public.informes_desarrollo (nino_id, fecha desc);

create trigger informes_updated_at before update on public.informes_desarrollo
  for each row execute function app.set_updated_at();

-- Auditoria de escrituras: solo metadatos, nunca el texto del informe.
create trigger informes_desarrollo_auditoria
  after insert or update or delete on public.informes_desarrollo
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- Invariante 7: un informe emitido es inmutable.
--
-- En un trigger y no solo en las funciones: vale para cualquier camino,
-- tambien para un script o una funcion futura mal escrita. Lo unico que
-- cambia en un informe emitido es que pasa a compartido.
-- Se borra solo un borrador (o todo, cuando se borra la escuela entera).
-- ---------------------------------------------------------------------

create or replace function app.proteger_informe()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.estado in ('emitido', 'compartido')
       and exists (select 1 from public.escuelas e where e.id = old.escuela_id) then
      raise exception 'Un informe emitido no se borra' using errcode = '23514';
    end if;
    return old;
  end if;

  if old.estado in ('emitido', 'compartido') then
    if (new.titulo, new.fecha, new.contenido, new.nino_id, new.version, new.grupo_nombre)
         is distinct from
       (old.titulo, old.fecha, old.contenido, old.nino_id, old.version, old.grupo_nombre)
       or new.autor_id is distinct from old.autor_id and new.autor_id is not null
       or new.emitido_en is distinct from old.emitido_en
       or not (new.estado = old.estado or (old.estado = 'emitido' and new.estado = 'compartido')) then
      raise exception 'Un informe emitido no se modifica: crea una version nueva'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger informes_inmutables
  before update or delete on public.informes_desarrollo
  for each row execute function app.proteger_informe();


-- ---------------------------------------------------------------------
-- Quien puede que
-- ---------------------------------------------------------------------

-- Escribir informes de un nino: ser maestro vigente de su grupo actual.
create or replace function app.puede_gestionar_informes(p_nino uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ninos n
    where n.id = p_nino
      and n.grupo_id is not null
      and app.es_miembro(n.escuela_id)
      and app.es_maestro_de_grupo(n.grupo_id)
  );
$$;

-- Leer un informe: los maestros del grupo del nino, el colegio de maestros,
-- y la familia cuando esta compartido. La administracion no.
create or replace function app.puede_leer_informe(
  p_escuela uuid, p_nino uuid, p_estado public.estado_informe
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.es_miembro(p_escuela) and (
    app.tiene_rol(p_escuela, array['colegio_maestros']::public.rol_escuela[])
    or app.puede_gestionar_informes(p_nino)
    or (p_estado = 'compartido' and exists (
          select 1 from public.ninos n
          where n.id = p_nino
            and n.familia_id in (select app.familias_del_usuario(p_escuela))))
  );
$$;

revoke execute on function app.puede_gestionar_informes(uuid),
                           app.puede_leer_informe(uuid, uuid, public.estado_informe)
  from public, anon;
grant execute on function app.puede_gestionar_informes(uuid),
                          app.puede_leer_informe(uuid, uuid, public.estado_informe)
  to authenticated;


-- RLS. Las politicas dicen lo mismo que las funciones de abajo, pero la API
-- no tiene privilegios sobre la tabla: una lectura directa no se auditaria.
alter table public.informes_desarrollo enable row level security;
revoke all on public.informes_desarrollo from anon, authenticated;

create policy informes_select on public.informes_desarrollo
  for select to authenticated
  using (app.puede_leer_informe(escuela_id, nino_id, estado));

create policy informes_write on public.informes_desarrollo
  for all to authenticated
  using (autor_id = auth.uid() and estado = 'borrador' and app.puede_gestionar_informes(nino_id))
  with check (autor_id = auth.uid() and app.puede_gestionar_informes(nino_id));


-- ---------------------------------------------------------------------
-- Lecturas (auditadas)
-- ---------------------------------------------------------------------

-- Los ninos de un grupo, para su maestra: sin esto no sabe de quien escribe.
-- Nombre y apellidos, nada mas. Una lectura auditada por grupo.
create or replace function public.ninos_de_mi_grupo(p_grupo uuid)
returns table (id uuid, nombre text, apellidos text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
begin
  if v_escuela is null
     or not (app.es_miembro(v_escuela) and app.es_maestro_de_grupo(p_grupo)) then
    return;
  end if;

  perform app.registrar_lectura('ninos_de_grupo', p_grupo, v_escuela);

  return query
    select n.id, coalesce(n.nombre_preferido, n.nombre), n.apellidos
    from public.ninos n
    where n.grupo_id = p_grupo and n.egreso is null
    order by 2, 3;
end;
$$;

-- Los informes de los ninos de un grupo, sin el texto. Para sus maestros y
-- para el colegio de maestros.
create or replace function public.informes_de_grupo(p_grupo uuid)
returns table (
  id          uuid,
  nino_id     uuid,
  nino        text,
  titulo      text,
  fecha       date,
  estado      public.estado_informe,
  version     int,
  autor       text,
  es_mio      boolean,
  reemplazado boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
begin
  if v_escuela is null or not app.es_miembro(v_escuela)
     or not (app.es_maestro_de_grupo(p_grupo)
             or app.tiene_rol(v_escuela, array['colegio_maestros']::public.rol_escuela[])) then
    return;
  end if;

  perform app.registrar_lectura('informes_de_grupo', p_grupo, v_escuela);

  return query
    select i.id, i.nino_id,
           coalesce(n.nombre_preferido, n.nombre) || ' ' || n.apellidos,
           i.titulo, i.fecha, i.estado, i.version,
           p.nombre_completo,
           i.autor_id = auth.uid(),
           exists (select 1 from public.informes_desarrollo s where s.reemplaza_a = i.id)
    from public.informes_desarrollo i
    join public.ninos n on n.id = i.nino_id
    left join public.perfiles p on p.id = i.autor_id
    where n.grupo_id = p_grupo
    order by i.fecha desc, i.created_at desc;
end;
$$;

-- Un informe completo. Cero filas si no existe o no se puede leer.
create or replace function public.leer_informe(p_informe uuid)
returns table (
  id               uuid,
  escuela_id       uuid,
  nino_id          uuid,
  nino             text,
  grupo            text,
  titulo           text,
  fecha            date,
  contenido        text,
  estado           public.estado_informe,
  version          int,
  autor            text,
  emitido_en       timestamptz,
  compartido_en    timestamptz,
  reemplaza_a      uuid,
  reemplazado_por  uuid,
  puedo_editar     boolean,
  puedo_gestionar  boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.informes_desarrollo%rowtype;
  v_gestiona boolean;
begin
  select * into v from public.informes_desarrollo i where i.id = p_informe;
  if not found or not app.puede_leer_informe(v.escuela_id, v.nino_id, v.estado) then
    return;
  end if;

  perform app.registrar_lectura('informes_desarrollo', v.id, v.escuela_id);
  v_gestiona := app.puede_gestionar_informes(v.nino_id);

  return query
    select v.id, v.escuela_id, v.nino_id,
           coalesce(n.nombre_preferido, n.nombre) || ' ' || n.apellidos,
           v.grupo_nombre, v.titulo, v.fecha, v.contenido, v.estado, v.version,
           (select p.nombre_completo from public.perfiles p where p.id = v.autor_id),
           v.emitido_en, v.compartido_en, v.reemplaza_a,
           -- A la familia solo se le anuncia una version nueva ya compartida.
           (select s.id from public.informes_desarrollo s
             where s.reemplaza_a = v.id
               and app.puede_leer_informe(s.escuela_id, s.nino_id, s.estado)
             order by s.version desc limit 1),
           v_gestiona and v.estado = 'borrador' and v.autor_id = auth.uid(),
           v_gestiona
    from public.ninos n
    where n.id = v.nino_id;
end;
$$;

-- La linea de tiempo de la familia: los informes compartidos de sus hijos,
-- de todos los anios. Sin el texto.
create or replace function public.informes_de_mis_hijos(p_escuela uuid)
returns table (
  id       uuid,
  nino_id  uuid,
  nino     text,
  titulo   text,
  fecha    date,
  grupo    text,
  autor    text,
  version  int,
  vigente  boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.es_miembro(p_escuela) then
    return;
  end if;

  perform app.registrar_lectura('informes_de_familia', null, p_escuela);

  return query
    select i.id, i.nino_id, coalesce(n.nombre_preferido, n.nombre),
           i.titulo, i.fecha, i.grupo_nombre, p.nombre_completo, i.version,
           not exists (select 1 from public.informes_desarrollo s
                        where s.reemplaza_a = i.id and s.estado = 'compartido')
    from public.informes_desarrollo i
    join public.ninos n on n.id = i.nino_id
    left join public.perfiles p on p.id = i.autor_id
    where i.escuela_id = p_escuela
      and i.estado = 'compartido'
      and n.familia_id in (select app.familias_del_usuario(p_escuela))
    order by i.fecha desc, i.version desc;
end;
$$;


-- ---------------------------------------------------------------------
-- Escrituras
-- ---------------------------------------------------------------------

-- Crear un borrador (p_informe nulo) o guardar uno propio.
create or replace function public.guardar_informe(
  p_informe   uuid,
  p_nino      uuid,
  p_titulo    text,
  p_fecha     date,
  p_contenido text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nino public.ninos%rowtype;
  v_id   uuid;
begin
  if p_informe is null then
    select * into v_nino from public.ninos n where n.id = p_nino;
    if not found or not app.puede_gestionar_informes(p_nino) then
      raise exception 'No puedes escribir informes de este nino' using errcode = '42501';
    end if;

    insert into public.informes_desarrollo (
      escuela_id, nino_id, grupo_id, grupo_nombre, anio_id, autor_id, titulo, fecha, contenido
    )
    values (
      v_nino.escuela_id, v_nino.id, v_nino.grupo_id,
      (select g.nombre from public.grupos g where g.id = v_nino.grupo_id),
      (select a.id from public.anios_escolares a
        where a.escuela_id = v_nino.escuela_id and a.activo),
      auth.uid(), btrim(p_titulo), p_fecha, coalesce(p_contenido, '')
    )
    returning id into v_id;
    return v_id;
  end if;

  update public.informes_desarrollo i
     set titulo = btrim(p_titulo), fecha = p_fecha, contenido = coalesce(p_contenido, '')
   where i.id = p_informe
     and i.autor_id = auth.uid()
     and i.estado = 'borrador'
     and app.puede_gestionar_informes(i.nino_id)
  returning i.id into v_id;

  if v_id is null then
    raise exception 'Ese informe ya no se puede editar' using errcode = '42501';
  end if;
  return v_id;
end;
$$;

-- Emitir: desde aqui el informe es inmutable.
create or replace function public.emitir_informe(p_informe uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.informes_desarrollo i
     set estado = 'emitido', emitido_en = now()
   where i.id = p_informe
     and i.autor_id = auth.uid()
     and i.estado = 'borrador'
     and app.puede_gestionar_informes(i.nino_id);
  if not found then
    raise exception 'Ese informe no se puede emitir' using errcode = '42501';
  end if;
end;
$$;

-- Compartir con la familia un informe ya emitido.
create or replace function public.compartir_informe(p_informe uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.informes_desarrollo i
     set estado = 'compartido', compartido_en = now()
   where i.id = p_informe
     and i.estado = 'emitido'
     and app.puede_gestionar_informes(i.nino_id);
  if not found then
    raise exception 'Ese informe no se puede compartir' using errcode = '42501';
  end if;
end;
$$;

-- Corregir un informe emitido: un borrador nuevo que lo reemplaza.
create or replace function public.nueva_version_de_informe(p_informe uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v  public.informes_desarrollo%rowtype;
  v_id uuid;
begin
  select * into v from public.informes_desarrollo i where i.id = p_informe;
  if not found or v.estado not in ('emitido', 'compartido')
     or not app.puede_gestionar_informes(v.nino_id) then
    raise exception 'De ese informe no se puede hacer una version nueva' using errcode = '42501';
  end if;
  if exists (select 1 from public.informes_desarrollo s where s.reemplaza_a = v.id) then
    raise exception 'Ese informe ya tiene una version mas nueva' using errcode = '23505';
  end if;

  insert into public.informes_desarrollo (
    escuela_id, nino_id, grupo_id, grupo_nombre, anio_id, autor_id,
    titulo, fecha, contenido, version, reemplaza_a
  )
  values (
    v.escuela_id, v.nino_id, v.grupo_id, v.grupo_nombre, v.anio_id, auth.uid(),
    v.titulo, v.fecha, v.contenido, v.version + 1, v.id
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.eliminar_borrador_de_informe(p_informe uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.informes_desarrollo i
   where i.id = p_informe
     and i.autor_id = auth.uid()
     and i.estado = 'borrador'
     and app.puede_gestionar_informes(i.nino_id);
  if not found then
    raise exception 'Solo se borra un borrador propio' using errcode = '42501';
  end if;
end;
$$;


do $$
declare f text;
begin
  foreach f in array array[
    'public.ninos_de_mi_grupo(uuid)',
    'public.informes_de_grupo(uuid)',
    'public.leer_informe(uuid)',
    'public.informes_de_mis_hijos(uuid)',
    'public.guardar_informe(uuid, uuid, text, date, text)',
    'public.emitir_informe(uuid)',
    'public.compartir_informe(uuid)',
    'public.nueva_version_de_informe(uuid)',
    'public.eliminar_borrador_de_informe(uuid)'
  ]
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
