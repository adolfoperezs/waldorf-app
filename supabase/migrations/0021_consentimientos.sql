-- =====================================================================
-- 0021 — Consentimientos y compromisos
-- Blueprint: .claude/PRPs/PRP-008-consentimientos.md
--
-- docs/PRIVACY.md: el consentimiento es un dato, no una casilla. Queda quien
-- lo otorgo, cuando y que version del texto acepto.
--
--   tipos_consentimiento   lo que la escuela pide (dato de la escuela)
--   textos_consentimiento  las versiones del texto de cada tipo
--   consentimientos        las respuestas: solo se agregan, nunca se editan
--
-- Y la lista del curso (0011) pasa a depender de uno de ellos.
-- =====================================================================


-- ---------------------------------------------------------------------
-- tipos_consentimiento — Clasificacion: operacional.
-- ---------------------------------------------------------------------

create table public.tipos_consentimiento (
  id             uuid primary key default gen_random_uuid(),
  escuela_id     uuid not null references public.escuelas(id) on delete cascade,
  nombre         text not null check (char_length(btrim(nombre)) between 2 and 120),
  descripcion    text check (descripcion is null or char_length(descripcion) <= 500),
  -- Un compromiso solo se acepta (es un acuse); un consentimiento se acepta
  -- o se rechaza, y se cambia cuando la familia quiera.
  es_compromiso  boolean not null default false,
  -- Lo unico que el codigo conoce de un tipo. No es vocabulario pedagogico
  -- sino comportamiento del sistema: por eso es un valor fijo y no una tabla.
  efecto         text check (efecto in ('lista_del_curso')),
  activo         boolean not null default true,
  orden          integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (escuela_id, nombre),
  unique (id, escuela_id)
);

comment on table public.tipos_consentimiento is
  'Clasificacion: operacional. Los consentimientos y compromisos que la escuela pide a sus familias.';

-- Un solo tipo activo por efecto: si no, no se sabria cual manda.
create unique index tipos_consentimiento_un_efecto
  on public.tipos_consentimiento (escuela_id, efecto)
  where efecto is not null and activo;

create trigger tipos_consentimiento_updated_at before update on public.tipos_consentimiento
  for each row execute function app.set_updated_at();

alter table public.tipos_consentimiento enable row level security;
revoke all on public.tipos_consentimiento from anon;

create policy tipos_consentimiento_select on public.tipos_consentimiento
  for select to authenticated
  using (app.es_miembro(escuela_id));

create policy tipos_consentimiento_write on public.tipos_consentimiento
  for all to authenticated
  using (app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  with check (app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]));

create trigger tipos_consentimiento_auditoria
  after insert or update or delete on public.tipos_consentimiento
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- textos_consentimiento — Clasificacion: operacional.
-- La version vigente de un tipo es la de numero mas alto.
-- ---------------------------------------------------------------------

create table public.textos_consentimiento (
  id             uuid primary key default gen_random_uuid(),
  escuela_id     uuid not null references public.escuelas(id) on delete cascade,
  tipo_id        uuid not null,
  version        integer not null check (version >= 1),
  texto          text not null check (char_length(btrim(texto)) between 20 and 20000),
  publicado_por  uuid references public.perfiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint textos_consentimiento_tipo_fk foreign key (tipo_id, escuela_id)
    references public.tipos_consentimiento(id, escuela_id) on delete cascade,
  unique (tipo_id, version),
  unique (id, escuela_id)
);

comment on table public.textos_consentimiento is
  'Clasificacion: operacional. Versiones del texto de cada consentimiento. Inmutables una vez respondidas.';

create trigger textos_consentimiento_updated_at before update on public.textos_consentimiento
  for each row execute function app.set_updated_at();

-- La version y quien publica no los decide quien llama.
create or replace function app.numerar_texto_de_consentimiento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.version := coalesce(
    (select max(t.version) from public.textos_consentimiento t where t.tipo_id = new.tipo_id), 0
  ) + 1;
  new.publicado_por := auth.uid();
  return new;
end;
$$;

create trigger textos_consentimiento_numerar
  before insert on public.textos_consentimiento
  for each row execute function app.numerar_texto_de_consentimiento();

-- Lo que una familia ya respondio no se reescribe: el registro dice "acepto
-- la version 2", y la version 2 tiene que seguir diciendo lo mismo. Mientras
-- nadie haya respondido, se puede corregir (o borrar) sin crear versiones.
create or replace function app.proteger_texto_respondido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.consentimientos c where c.texto_id = old.id) then
    raise exception 'Este texto ya tiene respuestas: publica una version nueva'
      using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    if new.tipo_id is distinct from old.tipo_id
       or new.version is distinct from old.version
       or new.escuela_id is distinct from old.escuela_id then
      raise exception 'De un texto solo se corrige el contenido' using errcode = '23514';
    end if;
    return new;
  end if;
  return old;
end;
$$;

create trigger textos_consentimiento_proteger
  before update or delete on public.textos_consentimiento
  for each row execute function app.proteger_texto_respondido();

alter table public.textos_consentimiento enable row level security;
revoke all on public.textos_consentimiento from anon;

create policy textos_consentimiento_select on public.textos_consentimiento
  for select to authenticated
  using (app.es_miembro(escuela_id));

create policy textos_consentimiento_write on public.textos_consentimiento
  for all to authenticated
  using (app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]))
  with check (app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]));

create trigger textos_consentimiento_auditoria
  after insert or update or delete on public.textos_consentimiento
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- consentimientos — Clasificacion: personal.
-- Solo se agregan. El estado de una familia frente a un tipo es su ultima
-- respuesta; revocar es responder "no".
-- ---------------------------------------------------------------------

create table public.consentimientos (
  id               uuid primary key default gen_random_uuid(),
  escuela_id       uuid not null references public.escuelas(id) on delete cascade,
  familia_id       uuid not null,
  tipo_id          uuid not null,
  texto_id         uuid not null,
  otorgado         boolean not null,
  -- en_linea: lo respondio un integrante de la familia con su sesion.
  -- papel: lo registro administracion desde el documento firmado.
  medio            text not null default 'en_linea' check (medio in ('en_linea', 'papel')),
  -- En linea, quien lo otorgo. En papel, quien lo registro.
  respondido_por   uuid references public.perfiles(id) on delete set null,
  -- La hora del reloj y no la de la transaccion: "la ultima respuesta" tiene
  -- que ser inequivoca aunque dos se registren en la misma transaccion.
  respondido_en    timestamptz not null default clock_timestamp(),
  -- La fecha que lleva el papel firmado.
  fecha_del_papel  date,
  created_at       timestamptz not null default now(),
  constraint consentimientos_familia_fk foreign key (familia_id, escuela_id)
    references public.familias(id, escuela_id),
  constraint consentimientos_tipo_fk foreign key (tipo_id, escuela_id)
    references public.tipos_consentimiento(id, escuela_id),
  constraint consentimientos_texto_fk foreign key (texto_id, escuela_id)
    references public.textos_consentimiento(id, escuela_id),
  constraint consentimientos_papel check ((medio = 'papel') = (fecha_del_papel is not null))
);

comment on table public.consentimientos is
  'Clasificacion: personal. Respuestas de las familias. Solo se agregan: no se editan ni se borran.';

create index consentimientos_ultima_idx
  on public.consentimientos (familia_id, tipo_id, respondido_en desc);
create index consentimientos_escuela_idx on public.consentimientos (escuela_id);

alter table public.consentimientos enable row level security;
revoke all on public.consentimientos from anon;
-- Por la API solo se lee. Las respuestas entran por las dos funciones de abajo.
revoke insert, update, delete, truncate on public.consentimientos from authenticated;

create policy consentimientos_select on public.consentimientos
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (
      app.es_miembro(escuela_id)
      and familia_id in (select app.familias_del_usuario(escuela_id))
    )
  );

create trigger consentimientos_auditoria
  after insert or update or delete on public.consentimientos
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- Auxiliares
-- ---------------------------------------------------------------------

-- El texto vigente de un tipo: su version mas alta. Null si no tiene ninguno.
create or replace function app.texto_vigente(p_tipo uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.id from public.textos_consentimiento t
  where t.tipo_id = p_tipo
  order by t.version desc
  limit 1;
$$;

-- ¿La escuela usa este efecto? Tiene un tipo activo con texto publicado.
create or replace function app.escuela_pide(p_escuela uuid, p_efecto text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tipos_consentimiento t
    where t.escuela_id = p_escuela and t.efecto = p_efecto and t.activo
      and exists (select 1 from public.textos_consentimiento x where x.tipo_id = t.id)
  );
$$;

-- ¿La ultima respuesta de la familia al tipo activo con este efecto es "si"?
create or replace function app.consiente(p_familia uuid, p_efecto text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select c.otorgado
    from public.consentimientos c
    join public.tipos_consentimiento t on t.id = c.tipo_id
    where c.familia_id = p_familia and t.efecto = p_efecto and t.activo
    order by c.respondido_en desc
    limit 1
  ), false);
$$;

revoke execute on function
  app.numerar_texto_de_consentimiento(),
  app.proteger_texto_respondido(),
  app.texto_vigente(uuid),
  app.escuela_pide(uuid, text),
  app.consiente(uuid, text)
  from public, anon, authenticated;


-- Lo comun a las dos formas de responder: que el tipo este vigente, que la
-- respuesta tenga sentido y que no repita la anterior.
create or replace function app.anotar_consentimiento(
  p_familia  uuid,
  p_tipo     uuid,
  p_otorgado boolean,
  p_medio    text,
  p_fecha    date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela    uuid;
  v_activa     boolean;
  v_tipo       public.tipos_consentimiento;
  v_texto      uuid;
  v_ultima     public.consentimientos;
begin
  select f.escuela_id, f.activa into v_escuela, v_activa
  from public.familias f where f.id = p_familia;

  select * into v_tipo from public.tipos_consentimiento t
  where t.id = p_tipo and t.escuela_id = v_escuela;

  if v_tipo.id is null or not v_tipo.activo or not coalesce(v_activa, false)
     or p_otorgado is null then
    raise exception 'Ese consentimiento no esta disponible' using errcode = '22023';
  end if;

  v_texto := app.texto_vigente(p_tipo);
  if v_texto is null then
    raise exception 'Ese consentimiento todavia no tiene texto' using errcode = '22023';
  end if;

  select * into v_ultima from public.consentimientos c
  where c.familia_id = p_familia and c.tipo_id = p_tipo
  order by c.respondido_en desc
  limit 1;

  -- Un compromiso solo se acepta. Retirarlo es una conversacion con la
  -- escuela, que lo registra en papel.
  if v_tipo.es_compromiso and not p_otorgado and p_medio = 'en_linea' then
    raise exception 'Un compromiso no se rechaza en linea' using errcode = '22023';
  end if;

  if v_ultima.id is not null
     and v_ultima.otorgado = p_otorgado
     and v_ultima.texto_id = v_texto then
    raise exception 'Esa ya es la respuesta registrada' using errcode = '22023';
  end if;

  insert into public.consentimientos (
    escuela_id, familia_id, tipo_id, texto_id, otorgado, medio, respondido_por, fecha_del_papel
  )
  values (
    v_escuela, p_familia, p_tipo, v_texto, p_otorgado, p_medio, auth.uid(), p_fecha
  );
end;
$$;

revoke execute on function app.anotar_consentimiento(uuid, uuid, boolean, text, date)
  from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Responder
-- ---------------------------------------------------------------------

-- La familia responde con su sesion. Cualquiera de sus integrantes.
create or replace function public.responder_consentimiento(
  p_familia  uuid,
  p_tipo     uuid,
  p_otorgado boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
begin
  select f.escuela_id into v_escuela from public.familias f where f.id = p_familia;

  if v_escuela is null
     or app.esta_suspendida()
     or not app.tiene_rol(v_escuela, array['familia']::public.rol_escuela[])
     or p_familia not in (select app.familias_del_usuario(v_escuela)) then
    raise exception 'Solo un integrante de la familia puede responder'
      using errcode = '42501';
  end if;

  perform app.anotar_consentimiento(p_familia, p_tipo, p_otorgado, 'en_linea', null);
end;
$$;


-- Administracion registra lo que la familia firmo en papel.
create or replace function public.registrar_consentimiento_en_papel(
  p_familia  uuid,
  p_tipo     uuid,
  p_otorgado boolean,
  p_fecha    date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
begin
  select f.escuela_id into v_escuela from public.familias f where f.id = p_familia;
  perform app.exigir_administracion(v_escuela);

  if p_fecha is null or p_fecha > app.hoy_en_escuela(v_escuela) then
    raise exception 'Revisa la fecha del documento' using errcode = '22023';
  end if;

  perform app.anotar_consentimiento(p_familia, p_tipo, p_otorgado, 'papel', p_fecha);
end;
$$;

revoke execute on function
  public.responder_consentimiento(uuid, uuid, boolean),
  public.registrar_consentimiento_en_papel(uuid, uuid, boolean, date)
  from public, anon;
grant execute on function
  public.responder_consentimiento(uuid, uuid, boolean),
  public.registrar_consentimiento_en_papel(uuid, uuid, boolean, date)
  to authenticated;


-- ---------------------------------------------------------------------
-- La lista del curso depende del consentimiento (0011, docs/PRIVACY.md)
--
-- - Sin un tipo activo con efecto 'lista_del_curso' y texto, no hay lista:
--   asi es como la escuela la habilita o no (RF-D08).
-- - Aparecen solo los ninos de familias cuya ultima respuesta es "si".
--   Cada familia ve siempre a sus propios hijos.
-- Lo demas, igual que en 0011: solo nombres, solo el grupo propio, solo
-- membresias vigentes, una fila de auditoria por grupo consultado.
-- ---------------------------------------------------------------------

create or replace function public.companeros_de_curso(p_escuela uuid)
returns table (
  grupo_id    uuid,
  nino_id     uuid,
  nombre      text,
  apellidos   text,
  es_mio      boolean,
  apoderados  text[]
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grupo uuid;
begin
  if not app.es_miembro(p_escuela) then
    return;
  end if;

  if not app.escuela_pide(p_escuela, 'lista_del_curso') then
    return;
  end if;

  for v_grupo in
    select distinct n.grupo_id
    from public.ninos n
    where n.escuela_id = p_escuela
      and n.egreso is null
      and n.grupo_id is not null
      and n.familia_id in (select app.familias_del_usuario(p_escuela))
  loop
    perform app.registrar_lectura('companeros_de_curso', v_grupo, p_escuela);

    return query
      select
        n.grupo_id,
        n.id,
        coalesce(n.nombre_preferido, n.nombre),
        n.apellidos,
        n.familia_id in (select app.familias_del_usuario(p_escuela)),
        coalesce(
          (select array_agg(p.nombre_completo order by fm.principal desc, p.nombre_completo)
           from public.familia_miembros fm
           join public.perfiles p on p.id = fm.perfil_id
           where fm.familia_id = n.familia_id
             and exists (
               select 1 from public.membresias m
               where m.perfil_id = fm.perfil_id
                 and m.escuela_id = p_escuela
                 and m.activa
             )),
          '{}'::text[]
        )
      from public.ninos n
      where n.escuela_id = p_escuela
        and n.grupo_id = v_grupo
        and n.egreso is null
        and (
          n.familia_id in (select app.familias_del_usuario(p_escuela))
          or app.consiente(n.familia_id, 'lista_del_curso')
        )
      order by coalesce(n.nombre_preferido, n.nombre), n.apellidos;
  end loop;
end;
$$;

revoke execute on function public.companeros_de_curso(uuid) from public, anon;
grant  execute on function public.companeros_de_curso(uuid) to authenticated;
