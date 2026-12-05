-- =====================================================================
-- 0024 — Cuidado: alergias, tratamientos y vista de emergencia del curso
-- Blueprint: .claude/PRPs/PRP-010-cuidado.md
--
-- docs/PRIVACY.md: un antecedente de salud relevante para el cuidado diario
-- va en un modulo separado, con acceso propio, consentimiento explicito y
-- retencion acotada. Nunca como atributo del nino ni mezclado con el
-- registro pedagogico. Este es ese modulo.
--
--   antecedentes_de_cuidado    lo que el equipo necesita saber para cuidar
--   confirmaciones_de_cuidado  "lo de este nino esta al dia": solo se agrega
--
-- Nadie lee los antecedentes por la tabla salvo la propia familia. El equipo
-- del grupo y la administracion pasan por funciones que registran la consulta.
-- =====================================================================


-- ---------------------------------------------------------------------
-- El consentimiento que enciende el modulo
-- 'cuidado' se suma a 'lista_del_curso' (0021): sin un tipo activo con este
-- efecto nadie anota nada, y solo se anota para las familias que lo aceptan.
-- ---------------------------------------------------------------------
alter table public.tipos_consentimiento
  drop constraint tipos_consentimiento_efecto_check;
alter table public.tipos_consentimiento
  add constraint tipos_consentimiento_efecto_check
  check (efecto in ('lista_del_curso', 'cuidado'));


-- ¿Este nino es de una familia de quien llama? Para leer lo propio.
-- (Las columnas de ninos no se leen por la API: hace falta una funcion.)
create or replace function app.es_nino_de_mi_familia(p_nino uuid)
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
      and app.es_miembro(n.escuela_id)
      and n.familia_id in (select app.familias_del_usuario(n.escuela_id))
  );
$$;

revoke execute on function app.es_nino_de_mi_familia(uuid) from public, anon;
grant  execute on function app.es_nino_de_mi_familia(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- antecedentes_de_cuidado — Clasificacion: SENSIBLE (salud de menores).
-- ---------------------------------------------------------------------

create table public.antecedentes_de_cuidado (
  id              uuid primary key default gen_random_uuid(),
  escuela_id      uuid not null references public.escuelas(id) on delete cascade,
  nino_id         uuid not null,
  -- Como se ordena la vista de emergencia. No es vocabulario pedagogico
  -- sino comportamiento del sistema: valor fijo, como `efecto` en 0021.
  clase           text not null check (clase in ('alergia', 'tratamiento', 'cuidado')),
  -- Que es, en palabras de la familia. No un diagnostico: lo que hay que saber.
  descripcion     text not null check (char_length(btrim(descripcion)) between 2 and 300),
  -- Que hace el equipo si pasa algo.
  que_hacer       text check (que_hacer is null or char_length(btrim(que_hacer)) between 2 and 500),
  -- Un tratamiento con termino deja de mostrarse solo.
  hasta           date,
  registrado_por  uuid references public.perfiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint antecedentes_de_cuidado_nino_fk foreign key (nino_id, escuela_id)
    references public.ninos(id, escuela_id) on delete cascade
);

comment on table public.antecedentes_de_cuidado is
  'Clasificacion: SENSIBLE. Salud de menores: alergias, tratamientos y cuidados. Modulo separado del registro pedagogico. Lecturas auditadas, solo metadatos.';

create index antecedentes_de_cuidado_nino_idx on public.antecedentes_de_cuidado (nino_id);
create index antecedentes_de_cuidado_escuela_idx on public.antecedentes_de_cuidado (escuela_id);

create trigger antecedentes_de_cuidado_updated_at before update on public.antecedentes_de_cuidado
  for each row execute function app.set_updated_at();

alter table public.antecedentes_de_cuidado enable row level security;
revoke all on public.antecedentes_de_cuidado from anon;
-- Por la API solo se lee, y solo lo propio. Se escribe por las funciones de abajo.
revoke insert, update, delete, truncate on public.antecedentes_de_cuidado from authenticated;

-- La unica lectura directa: la familia, lo de sus hijos. Ni la administracion
-- ni el equipo del grupo tienen politica: entran por funciones auditadas.
create policy antecedentes_de_cuidado_select on public.antecedentes_de_cuidado
  for select to authenticated
  using (app.es_nino_de_mi_familia(nino_id));

-- Solo metadatos: la bitacora no puede ser un segundo lugar donde vive el
-- dato de salud.
create trigger antecedentes_de_cuidado_auditoria
  after insert or update or delete on public.antecedentes_de_cuidado
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- confirmaciones_de_cuidado — Clasificacion: MENOR.
-- "Lo de este nino esta al dia", tambien cuando no hay nada que anotar:
-- distingue "no tiene alergias" de "nadie contesto".
-- ---------------------------------------------------------------------

create table public.confirmaciones_de_cuidado (
  id              uuid primary key default gen_random_uuid(),
  escuela_id      uuid not null references public.escuelas(id) on delete cascade,
  nino_id         uuid not null,
  medio           text not null default 'en_linea' check (medio in ('en_linea', 'papel')),
  confirmada_por  uuid references public.perfiles(id) on delete set null,
  confirmada_en   timestamptz not null default clock_timestamp(),
  constraint confirmaciones_de_cuidado_nino_fk foreign key (nino_id, escuela_id)
    references public.ninos(id, escuela_id) on delete cascade
);

comment on table public.confirmaciones_de_cuidado is
  'Clasificacion: MENOR. Cada vez que la familia confirma que el cuidado de un nino esta al dia. Solo se agrega.';

create index confirmaciones_de_cuidado_ultima_idx
  on public.confirmaciones_de_cuidado (nino_id, confirmada_en desc);
create index confirmaciones_de_cuidado_escuela_idx on public.confirmaciones_de_cuidado (escuela_id);

alter table public.confirmaciones_de_cuidado enable row level security;
revoke all on public.confirmaciones_de_cuidado from anon;
revoke insert, update, delete, truncate on public.confirmaciones_de_cuidado from authenticated;

-- Que un nino tenga su cuidado confirmado no dice nada de su salud: lo ve
-- tambien quien ve familias, para el panel de avance de fichas.
create policy confirmaciones_de_cuidado_select on public.confirmaciones_de_cuidado
  for select to authenticated
  using (app.ve_familias(escuela_id) or app.es_nino_de_mi_familia(nino_id));

create trigger confirmaciones_de_cuidado_auditoria
  after insert or update or delete on public.confirmaciones_de_cuidado
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- Quien puede escribir el cuidado de un nino
--
-- La familia (vigente) o la administracion, y solo si el nino sigue en la
-- escuela. Devuelve escuela y familia; lanza 42501 si no corresponde.
-- Un nino que no existe y uno ajeno responden igual.
-- ---------------------------------------------------------------------
create or replace function app.contexto_de_cuidado(
  p_nino    uuid,
  out v_escuela uuid,
  out v_familia uuid
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_egreso date;
begin
  select n.escuela_id, n.familia_id, n.egreso into v_escuela, v_familia, v_egreso
  from public.ninos n where n.id = p_nino;

  if v_escuela is null
     or app.esta_suspendida()
     or not (
       app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[])
       or app.integra_familia(v_familia)
     ) then
    raise exception 'No puedes cambiar el cuidado de este nino' using errcode = '42501';
  end if;

  if v_egreso is not null then
    raise exception 'El nino ya no esta en la escuela' using errcode = '22023';
  end if;
end;
$$;

-- El consentimiento explicito: la escuela lo pide y la familia lo acepto.
create or replace function app.exigir_consentimiento_de_cuidado(p_escuela uuid, p_familia uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.escuela_pide(p_escuela, 'cuidado') or not app.consiente(p_familia, 'cuidado') then
    raise exception 'Falta el consentimiento de la familia para registrar datos de cuidado'
      using errcode = '22023';
  end if;
end;
$$;

-- Lo comun a anotar y corregir.
create or replace function app.validar_cuidado(
  p_escuela     uuid,
  p_clase       text,
  p_descripcion text,
  p_que_hacer   text,
  p_hasta       date
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_clase is null or p_clase not in ('alergia', 'tratamiento', 'cuidado')
     or p_descripcion is null or char_length(btrim(p_descripcion)) not between 2 and 300
     or (nullif(btrim(coalesce(p_que_hacer, '')), '') is not null
         and char_length(btrim(p_que_hacer)) not between 2 and 500)
     or (p_hasta is not null and p_hasta < app.hoy_en_escuela(p_escuela)) then
    raise exception 'Revisa los datos del antecedente' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function
  app.contexto_de_cuidado(uuid),
  app.exigir_consentimiento_de_cuidado(uuid, uuid),
  app.validar_cuidado(uuid, text, text, text, date)
  from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Escribir
-- ---------------------------------------------------------------------

create or replace function public.anotar_cuidado(
  p_nino        uuid,
  p_clase       text,
  p_descripcion text,
  p_que_hacer   text default null,
  p_hasta       date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ctx record;
  v_id  uuid;
begin
  select * into v_ctx from app.contexto_de_cuidado(p_nino);
  perform app.exigir_consentimiento_de_cuidado(v_ctx.v_escuela, v_ctx.v_familia);
  perform app.validar_cuidado(v_ctx.v_escuela, p_clase, p_descripcion, p_que_hacer, p_hasta);

  -- Un tope: lo que el equipo tiene que leer de un vistazo no puede ser una ficha clinica.
  if (select count(*) from public.antecedentes_de_cuidado a where a.nino_id = p_nino) >= 15 then
    raise exception 'Demasiados antecedentes para un nino' using errcode = '23514';
  end if;

  insert into public.antecedentes_de_cuidado
    (escuela_id, nino_id, clase, descripcion, que_hacer, hasta, registrado_por)
  values
    (v_ctx.v_escuela, p_nino, p_clase, btrim(p_descripcion),
     nullif(btrim(coalesce(p_que_hacer, '')), ''), p_hasta, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;


create or replace function public.corregir_cuidado(
  p_id          uuid,
  p_clase       text,
  p_descripcion text,
  p_que_hacer   text default null,
  p_hasta       date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nino uuid;
  v_ctx  record;
begin
  select a.nino_id into v_nino from public.antecedentes_de_cuidado a where a.id = p_id;
  -- Con v_nino nulo, contexto_de_cuidado responde 42501: igual que si fuera ajeno.
  select * into v_ctx from app.contexto_de_cuidado(v_nino);
  perform app.exigir_consentimiento_de_cuidado(v_ctx.v_escuela, v_ctx.v_familia);
  perform app.validar_cuidado(v_ctx.v_escuela, p_clase, p_descripcion, p_que_hacer, p_hasta);

  update public.antecedentes_de_cuidado
  set clase = p_clase,
      descripcion = btrim(p_descripcion),
      que_hacer = nullif(btrim(coalesce(p_que_hacer, '')), ''),
      hasta = p_hasta,
      registrado_por = auth.uid()
  where id = p_id;
end;
$$;


-- Quitar es borrar: un antecedente que ya no aplica no se conserva.
-- No pide consentimiento ni que el nino siga en la escuela: borrar lo propio
-- se puede siempre.
create or replace function public.quitar_cuidado(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_familia uuid;
begin
  select n.escuela_id, n.familia_id into v_escuela, v_familia
  from public.antecedentes_de_cuidado a
  join public.ninos n on n.id = a.nino_id
  where a.id = p_id;

  if v_escuela is null
     or app.esta_suspendida()
     or not (
       app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[])
       or app.integra_familia(v_familia)
     ) then
    raise exception 'No puedes cambiar el cuidado de este nino' using errcode = '42501';
  end if;

  delete from public.antecedentes_de_cuidado where id = p_id;
end;
$$;


-- "Lo de este nino esta al dia", con o sin antecedentes.
create or replace function public.confirmar_cuidado(p_nino uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ctx record;
begin
  select * into v_ctx from app.contexto_de_cuidado(p_nino);
  perform app.exigir_consentimiento_de_cuidado(v_ctx.v_escuela, v_ctx.v_familia);

  insert into public.confirmaciones_de_cuidado (escuela_id, nino_id, medio, confirmada_por)
  values (
    v_ctx.v_escuela, p_nino,
    case when app.integra_familia(v_ctx.v_familia) then 'en_linea' else 'papel' end,
    auth.uid()
  );
end;
$$;


-- ---------------------------------------------------------------------
-- Leer
-- ---------------------------------------------------------------------

-- El cuidado de los ninos de una familia: para la propia familia y para la
-- administracion que carga el papel. Una lectura auditada por familia.
--
-- La familia ve siempre lo suyo. La administracion, solo mientras la familia
-- consienta: si retira el consentimiento, `antecedentes` viene vacio.
create or replace function public.cuidado_de_familia(p_familia uuid)
returns table (
  nino_id        uuid,
  nombre         text,
  antecedentes   jsonb,
  confirmada_en  timestamptz,
  confirmada_por text,
  medio          text,
  consiente      boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela   uuid;
  v_mia       boolean;
  v_consiente boolean;
begin
  select f.escuela_id into v_escuela from public.familias f where f.id = p_familia;
  v_mia := v_escuela is not null
    and app.es_miembro(v_escuela)
    and p_familia in (select app.familias_del_usuario(v_escuela));

  if v_escuela is null
     or app.esta_suspendida()
     or not (v_mia or app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[])) then
    raise exception 'No puedes ver el cuidado de esta familia' using errcode = '42501';
  end if;

  v_consiente := app.escuela_pide(v_escuela, 'cuidado') and app.consiente(p_familia, 'cuidado');

  perform app.registrar_lectura('cuidado_de_familia', p_familia, v_escuela);

  return query
  select
    n.id,
    coalesce(n.nombre_preferido, n.nombre),
    case when v_mia or v_consiente then coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'clase', a.clase, 'descripcion', a.descripcion,
               'que_hacer', a.que_hacer, 'hasta', a.hasta)
             order by array_position(array['alergia', 'tratamiento', 'cuidado'], a.clase), a.created_at)
      from public.antecedentes_de_cuidado a where a.nino_id = n.id
    ), '[]'::jsonb) else '[]'::jsonb end,
    c.confirmada_en,
    p.nombre_completo,
    c.medio,
    v_consiente
  from public.ninos n
  left join lateral (
    select cc.confirmada_en, cc.confirmada_por, cc.medio
    from public.confirmaciones_de_cuidado cc
    where cc.nino_id = n.id
    order by cc.confirmada_en desc
    limit 1
  ) c on true
  left join public.perfiles p on p.id = c.confirmada_por
  where n.familia_id = p_familia and n.egreso is null
  order by n.fecha_nacimiento;
end;
$$;

comment on function public.cuidado_de_familia(uuid) is
  'Antecedentes de cuidado de los ninos de una familia. Para la familia y la administracion. Lectura auditada.';


-- La vista de emergencia de un curso (RF-B08): que cuidado necesita cada
-- nino y a quien llamar. Para el equipo vigente del grupo —incluido un
-- reemplazo— y la administracion. Una lectura auditada por grupo.
--
-- Segunda excepcion acotada de privacidad, junto a la lista del curso
-- (docs/PRIVACY.md): es el unico lugar donde el equipo ve telefonos.
--
-- `cuidado` viene null si la familia no consiente: "no autorizo" no es lo
-- mismo que "no tiene nada".
create or replace function public.emergencia_de_grupo(p_grupo uuid)
returns table (
  nino_id        uuid,
  nombre         text,
  apellidos      text,
  cuidado        jsonb,
  confirmada_en  timestamptz,
  apoderados     jsonb,
  contactos      jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
  v_hoy     date;
  v_pide    boolean;
begin
  if v_escuela is null
     or app.esta_suspendida()
     or not app.es_miembro(v_escuela)
     or not (
       app.es_maestro_de_grupo(p_grupo)
       or app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[])
     ) then
    return;
  end if;

  v_hoy  := app.hoy_en_escuela(v_escuela);
  v_pide := app.escuela_pide(v_escuela, 'cuidado');

  perform app.registrar_lectura('emergencia_de_grupo', p_grupo, v_escuela);

  return query
  select
    n.id,
    coalesce(n.nombre_preferido, n.nombre),
    n.apellidos,
    case when v_pide and app.consiente(n.familia_id, 'cuidado') then coalesce((
      select jsonb_agg(jsonb_build_object(
               'clase', a.clase, 'descripcion', a.descripcion,
               'que_hacer', a.que_hacer, 'hasta', a.hasta)
             order by array_position(array['alergia', 'tratamiento', 'cuidado'], a.clase), a.created_at)
      from public.antecedentes_de_cuidado a
      where a.nino_id = n.id and (a.hasta is null or a.hasta >= v_hoy)
    ), '[]'::jsonb) end,
    (select max(cc.confirmada_en) from public.confirmaciones_de_cuidado cc where cc.nino_id = n.id),
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'nombre', p.nombre_completo, 'relacion', fm.relacion, 'telefono', p.telefono)
             order by fm.principal desc, p.nombre_completo)
      from public.familia_miembros fm
      join public.perfiles p on p.id = fm.perfil_id
      where fm.familia_id = n.familia_id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'nombre', c.nombre, 'relacion', c.relacion, 'telefono', c.telefono,
               'puede_retirar', c.puede_retirar, 'es_emergencia', c.es_emergencia)
             order by c.es_emergencia desc, c.nombre)
      from public.familia_contactos c
      where c.familia_id = n.familia_id
    ), '[]'::jsonb)
  from public.ninos n
  where n.grupo_id = p_grupo and n.egreso is null
  order by 2, 3;
end;
$$;

comment on function public.emergencia_de_grupo(uuid) is
  'Vista de emergencia de un curso: cuidado de cada nino, apoderados y contactos con telefono. Equipo del grupo y administracion. Lectura auditada.';


revoke execute on function
  public.anotar_cuidado(uuid, text, text, text, date),
  public.corregir_cuidado(uuid, text, text, text, date),
  public.quitar_cuidado(uuid),
  public.confirmar_cuidado(uuid),
  public.cuidado_de_familia(uuid),
  public.emergencia_de_grupo(uuid)
  from public, anon;
grant execute on function
  public.anotar_cuidado(uuid, text, text, text, date),
  public.corregir_cuidado(uuid, text, text, text, date),
  public.quitar_cuidado(uuid),
  public.confirmar_cuidado(uuid),
  public.cuidado_de_familia(uuid),
  public.emergencia_de_grupo(uuid)
  to authenticated;
