-- =====================================================================
-- 0026 — Perfil del nino
-- Blueprint: .claude/PRPs/PRP-012-perfil-del-nino.md
--
--   perfil_de_nino()    quien es quien mira frente a ese nino, y los datos
--                       que le tocan. Las secciones se piden despues por
--                       las consultas de siempre, que comprueban de nuevo.
--   enlaces_de_nino     las carpetas que la escuela ya usa (Drive u otra),
--                       cada una con el permiso de su seccion
--
-- No se guarda nada nuevo sobre el nino.
-- =====================================================================


-- ---------------------------------------------------------------------
-- ¿Quien llama ensena, de forma estable, en el grupo actual de este nino?
-- Un reemplazo no: es lo mismo que se exige para los informes (0016).
-- ---------------------------------------------------------------------
create or replace function app.ensena_al_nino(p_nino uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.ninos n
    where n.id = p_nino
      and n.egreso is null
      and n.grupo_id is not null
      and app.es_miembro(n.escuela_id)
      and app.ensena_en_grupo(n.grupo_id)
  );
$$;

revoke execute on function app.ensena_al_nino(uuid) from public, anon;
grant  execute on function app.ensena_al_nino(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- El perfil: una fila, o ninguna si quien llama no tiene nada que ver.
--
-- Lo abren: su familia, quien ve familias, el equipo vigente de su grupo
-- (tambien un reemplazo) y el colegio de maestros. Al equipo y al colegio,
-- solo de ninos que siguen en la escuela.
--
-- Nacimiento, ingreso, egreso y familia vuelven null para quien no ve la
-- seccion de datos: el equipo ve el nombre y el grupo, como hasta ahora.
-- ---------------------------------------------------------------------
create or replace function public.perfil_de_nino(p_nino uuid)
returns table (
  nino_id           uuid,
  nombre            text,
  apellidos         text,
  grupo_id          uuid,
  grupo_nombre      text,
  fecha_nacimiento  date,
  ingreso           date,
  egreso            date,
  familia_id        uuid,
  familia_nombre    text,
  -- Quien es quien mira, frente a este nino.
  es_mi_familia     boolean,
  ve_familias       boolean,
  administra        boolean,
  es_equipo         boolean,
  le_ensena         boolean,
  es_colegio        boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nino     public.ninos%rowtype;
  v_mia      boolean;
  v_ve       boolean;
  v_equipo   boolean;
  v_ensena   boolean;
  v_colegio  boolean;
  v_datos    boolean;
begin
  select * into v_nino from public.ninos n where n.id = p_nino;
  if v_nino.id is null or not app.es_miembro(v_nino.escuela_id) then
    return;
  end if;

  v_mia     := v_nino.familia_id in (select app.familias_del_usuario(v_nino.escuela_id));
  v_ve      := app.ve_familias(v_nino.escuela_id);
  v_equipo  := v_nino.egreso is null and v_nino.grupo_id is not null
               and app.es_maestro_de_grupo(v_nino.grupo_id);
  v_ensena  := app.ensena_al_nino(p_nino);
  v_colegio := v_nino.egreso is null
               and app.tiene_rol(v_nino.escuela_id, array['colegio_maestros']::public.rol_escuela[]);

  if not (v_mia or v_ve or v_equipo or v_colegio) then
    return;
  end if;

  perform app.registrar_lectura('perfil_de_nino', p_nino, v_nino.escuela_id);

  v_datos := v_mia or v_ve;

  return query
  select
    v_nino.id,
    coalesce(v_nino.nombre_preferido, v_nino.nombre),
    v_nino.apellidos,
    v_nino.grupo_id,
    g.nombre,
    case when v_datos then v_nino.fecha_nacimiento end,
    case when v_datos then v_nino.ingreso end,
    case when v_datos then v_nino.egreso end,
    case when v_datos then v_nino.familia_id end,
    case when v_datos then f.nombre end,
    v_mia,
    v_ve,
    app.tiene_rol(v_nino.escuela_id, array['administracion']::public.rol_escuela[]),
    v_equipo,
    v_ensena,
    v_colegio
  from (select 1) uno
  left join public.grupos g on g.id = v_nino.grupo_id
  left join public.familias f on f.id = v_nino.familia_id;
end;
$$;

comment on function public.perfil_de_nino(uuid) is
  'El perfil de un nino: quien es quien mira frente a el y los datos que le tocan. Lectura auditada. Vacio si no puede abrirlo.';

revoke execute on function public.perfil_de_nino(uuid) from public, anon;
grant  execute on function public.perfil_de_nino(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- enlaces_de_nino — Clasificacion: MENOR.
-- Punteros a las carpetas que la escuela ya usa. Cada enlace hereda el
-- permiso de su seccion; la familia no los ve.
-- ---------------------------------------------------------------------

create table public.enlaces_de_nino (
  id          uuid primary key default gen_random_uuid(),
  escuela_id  uuid not null references public.escuelas(id) on delete cascade,
  nino_id     uuid not null,
  -- No es vocabulario de la escuela: es de que seccion del perfil hereda el
  -- permiso. Por eso es un valor fijo, como `efecto` (0021).
  seccion     text not null check (seccion in ('administrativa', 'pedagogica')),
  titulo      text not null check (char_length(btrim(titulo)) between 2 and 80),
  -- Solo https, sin espacios. No se limita a un proveedor.
  url         text not null
              check (url ~ '^https://[^\s]+$' and char_length(url) between 12 and 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint enlaces_de_nino_nino_fk foreign key (nino_id, escuela_id)
    references public.ninos(id, escuela_id) on delete cascade
);

comment on table public.enlaces_de_nino is
  'Clasificacion: MENOR. Enlaces a las carpetas de un nino (Drive u otra). Cada uno hereda el permiso de su seccion del perfil.';

create index enlaces_de_nino_nino_idx on public.enlaces_de_nino (nino_id);
create index enlaces_de_nino_escuela_idx on public.enlaces_de_nino (escuela_id);

create trigger enlaces_de_nino_updated_at before update on public.enlaces_de_nino
  for each row execute function app.set_updated_at();

-- Un tope: el perfil no es un marcador de favoritos.
create or replace function app.limitar_enlaces_de_nino()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.enlaces_de_nino e where e.nino_id = new.nino_id) >= 10 then
    raise exception 'Un nino puede tener hasta 10 enlaces' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function app.limitar_enlaces_de_nino() from public, anon, authenticated;

create trigger enlaces_de_nino_limite
  before insert on public.enlaces_de_nino
  for each row execute function app.limitar_enlaces_de_nino();

alter table public.enlaces_de_nino enable row level security;
revoke all on public.enlaces_de_nino from anon;

-- Leen: los administrativos, quien ve familias. Los pedagogicos, quien
-- ensena en el grupo del nino y el colegio de maestros.
create policy enlaces_de_nino_select on public.enlaces_de_nino
  for select to authenticated
  using (
    (seccion = 'administrativa' and app.ve_familias(escuela_id))
    or (seccion = 'pedagogica' and (
      app.ensena_al_nino(nino_id)
      or app.tiene_rol(escuela_id, array['colegio_maestros']::public.rol_escuela[])
    ))
  );

-- Escriben: los administrativos, la administracion. Los pedagogicos, quien
-- ensena en el grupo del nino. Nadie escribe en la seccion que no lee.
create policy enlaces_de_nino_write on public.enlaces_de_nino
  for all to authenticated
  using (
    (seccion = 'administrativa'
      and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
    or (seccion = 'pedagogica' and app.ensena_al_nino(nino_id))
  )
  with check (
    (seccion = 'administrativa'
      and app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
    or (seccion = 'pedagogica' and app.ensena_al_nino(nino_id))
  );

-- Solo metadatos: una carpeta compartida "con quien tenga el enlace" hace
-- de la direccion una llave, y la bitacora no es lugar para llaves.
create trigger enlaces_de_nino_auditoria
  after insert or update or delete on public.enlaces_de_nino
  for each row execute function app.auditar('metadatos');
