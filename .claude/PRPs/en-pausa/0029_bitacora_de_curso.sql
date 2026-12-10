-- =====================================================================
-- 0028 — Bitacora de curso
-- Blueprint: .claude/PRPs/PRP-014-bitacora-de-curso.md
--
--   campos_de_bitacora      el formato de la escuela: que se anota y su guia
--   entradas_de_bitacora    lo que el equipo de un grupo anota cada dia
--
-- Las entradas son nivel SENSIBLE (docs/PRIVACY.md): en texto libre aparecen
-- ninos. Por eso, como los informes (0013):
--   - las lee el equipo vigente del grupo y el colegio de maestros. La
--     administracion y el master, no;
--   - la API no tiene privilegios sobre la tabla: todo pasa por funciones,
--     que dejan cada lectura en la auditoria, sin el contenido;
--   - las politicas quedan como segunda cerradura.
-- =====================================================================


-- ---------------------------------------------------------------------
-- campos_de_bitacora — Clasificacion: OPERACIONAL.
-- Que se anota en una entrada. Es dato de la escuela, no del codigo.
-- No se borran: se dejan de usar, para que una entrada antigua siga
-- diciendo a que respondia cada texto.
-- ---------------------------------------------------------------------

create table public.campos_de_bitacora (
  id          uuid primary key default gen_random_uuid(),
  escuela_id  uuid not null references public.escuelas(id) on delete cascade,
  nombre      text not null check (char_length(btrim(nombre)) between 2 and 60),
  -- La "carta de navegacion": que mirar, que conviene anotar aqui.
  guia        text check (guia is null or char_length(guia) <= 300),
  orden       int  not null default 0,
  activo      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, escuela_id)
);

comment on table public.campos_de_bitacora is
  'Clasificacion: OPERACIONAL. El formato de la bitacora de la escuela: los campos de una entrada y su guia. No se borran, se desactivan.';

create unique index campos_de_bitacora_nombre_idx
  on public.campos_de_bitacora (escuela_id, lower(btrim(nombre)));

create trigger campos_de_bitacora_updated_at before update on public.campos_de_bitacora
  for each row execute function app.set_updated_at();

-- Una entrada tiene que caber en la pantalla de un telefono.
create or replace function app.limitar_campos_de_bitacora()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.activo and (
       select count(*) from public.campos_de_bitacora c
       where c.escuela_id = new.escuela_id and c.activo and c.id <> new.id
     ) >= 12 then
    raise exception 'La bitacora admite hasta 12 campos en uso' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function app.limitar_campos_de_bitacora() from public, anon, authenticated;

create trigger campos_de_bitacora_limite
  before insert or update on public.campos_de_bitacora
  for each row execute function app.limitar_campos_de_bitacora();

alter table public.campos_de_bitacora enable row level security;
revoke all on public.campos_de_bitacora from anon;
revoke delete on public.campos_de_bitacora from authenticated;

create policy campos_de_bitacora_select on public.campos_de_bitacora
  for select to authenticated
  using (app.es_miembro(escuela_id));

-- El formato lo definen administracion, gestion y el colegio de maestros.
create policy campos_de_bitacora_insert on public.campos_de_bitacora
  for insert to authenticated
  with check (app.es_gestor(escuela_id));

create policy campos_de_bitacora_update on public.campos_de_bitacora
  for update to authenticated
  using (app.es_gestor(escuela_id))
  with check (app.es_gestor(escuela_id));

create trigger campos_de_bitacora_auditoria
  after insert or update or delete on public.campos_de_bitacora
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- entradas_de_bitacora — Clasificacion: SENSIBLE.
-- ---------------------------------------------------------------------

create table public.entradas_de_bitacora (
  id           uuid primary key default gen_random_uuid(),
  escuela_id   uuid not null references public.escuelas(id) on delete cascade,
  grupo_id     uuid not null,
  fecha        date not null,
  autor_id     uuid references public.perfiles(id) on delete set null,
  -- Texto libre, como en el ritmo de la semana. Sirve para filtrar.
  materia      text check (materia is null or char_length(materia) between 2 and 60),
  sin_novedad  boolean not null default false,
  -- { "<id del campo>": "texto" }. Lo valida el trigger de abajo.
  valores      jsonb not null default '{}'::jsonb check (jsonb_typeof(valores) = 'object'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, escuela_id),
  -- Sin `on delete`: la bitacora es registro del grupo; no se borra un grupo
  -- que tiene historia.
  foreign key (grupo_id, escuela_id) references public.grupos (id, escuela_id),
  -- "Sin novedad" es exactamente una entrada sin texto.
  check (sin_novedad = (valores = '{}'::jsonb))
);

comment on table public.entradas_de_bitacora is
  'Clasificacion: SENSIBLE. Lo que el equipo de un grupo anota cada dia. Se corrige 7 dias; despues es registro. Lecturas auditadas, solo metadatos.';

create index entradas_de_bitacora_grupo_idx on public.entradas_de_bitacora (grupo_id, fecha desc);
create index entradas_de_bitacora_escuela_idx on public.entradas_de_bitacora (escuela_id);

-- Un "sin novedad" por persona, grupo y dia.
create unique index entradas_de_bitacora_sin_novedad_idx
  on public.entradas_de_bitacora (grupo_id, fecha, autor_id) where sin_novedad;

create trigger entradas_de_bitacora_updated_at before update on public.entradas_de_bitacora
  for each row execute function app.set_updated_at();

-- Lo que una entrada puede traer, por cualquier camino.
create or replace function app.validar_entrada_de_bitacora()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  k  text;
  v  jsonb;
  n  integer := 0;
begin
  new.materia := nullif(btrim(new.materia), '');

  for k, v in select * from jsonb_each(new.valores) loop
    n := n + 1;
    if jsonb_typeof(v) <> 'string'
       or char_length(btrim(v #>> '{}')) not between 1 and 2000 then
      raise exception 'Cada campo de la bitacora lleva entre 1 y 2000 caracteres'
        using errcode = '23514';
    end if;
    if not exists (
         select 1 from public.campos_de_bitacora c
         where c.id::text = k and c.escuela_id = new.escuela_id
       ) then
      raise exception 'Ese campo no es del formato de esta escuela' using errcode = '23514';
    end if;
  end loop;

  if n > 24 then
    raise exception 'Demasiados campos en una entrada' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function app.validar_entrada_de_bitacora() from public, anon, authenticated;

create trigger entradas_de_bitacora_validar
  before insert or update on public.entradas_de_bitacora
  for each row execute function app.validar_entrada_de_bitacora();

-- Se corrige durante 7 dias. Despues es registro: ni se edita ni se borra
-- (salvo que se borre la escuela entera). Que el autor quede en null cuando
-- se borra su cuenta no es una correccion.
create or replace function app.proteger_entrada_de_bitacora()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_cerrada  boolean := old.created_at < now() - interval '7 days';
begin
  if tg_op = 'DELETE' then
    if v_cerrada and exists (select 1 from public.escuelas e where e.id = old.escuela_id) then
      raise exception 'Una entrada de mas de 7 dias no se borra' using errcode = '23514';
    end if;
    return old;
  end if;

  if (new.escuela_id, new.grupo_id, new.created_at)
       is distinct from (old.escuela_id, old.grupo_id, old.created_at)
     or (new.autor_id is distinct from old.autor_id and new.autor_id is not null) then
    raise exception 'El grupo y la autoria de una entrada no cambian' using errcode = '23514';
  end if;

  if v_cerrada
     and (new.fecha, new.materia, new.sin_novedad, new.valores)
           is distinct from (old.fecha, old.materia, old.sin_novedad, old.valores) then
    raise exception 'Una entrada de mas de 7 dias no se corrige' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger entradas_de_bitacora_proteger
  before update or delete on public.entradas_de_bitacora
  for each row execute function app.proteger_entrada_de_bitacora();

-- Auditoria de escrituras: solo metadatos, nunca el texto.
create trigger entradas_de_bitacora_auditoria
  after insert or update or delete on public.entradas_de_bitacora
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- Quien lee la bitacora de un grupo: su equipo vigente (tambien un
-- reemplazo) y el colegio de maestros.
-- ---------------------------------------------------------------------
create or replace function app.puede_leer_bitacora(p_escuela uuid, p_grupo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.es_miembro(p_escuela) and (
    app.es_maestro_de_grupo(p_grupo)
    or app.tiene_rol(p_escuela, array['colegio_maestros']::public.rol_escuela[])
  );
$$;

revoke execute on function app.puede_leer_bitacora(uuid, uuid) from public, anon;
grant  execute on function app.puede_leer_bitacora(uuid, uuid) to authenticated;

alter table public.entradas_de_bitacora enable row level security;
revoke all on public.entradas_de_bitacora from anon, authenticated;

create policy entradas_de_bitacora_select on public.entradas_de_bitacora
  for select to authenticated
  using (app.puede_leer_bitacora(escuela_id, grupo_id));

create policy entradas_de_bitacora_write on public.entradas_de_bitacora
  for all to authenticated
  using (autor_id = auth.uid() and app.es_miembro(escuela_id) and app.es_maestro_de_grupo(grupo_id))
  with check (autor_id = auth.uid() and app.es_miembro(escuela_id) and app.es_maestro_de_grupo(grupo_id));


-- ---------------------------------------------------------------------
-- Leer (auditado)
-- ---------------------------------------------------------------------

-- Las entradas de un grupo entre dos dias, la mas reciente primero.
create or replace function public.bitacora_de_grupo(p_grupo uuid, p_desde date, p_hasta date)
returns table (
  id                 uuid,
  fecha              date,
  autor              text,
  es_mia             boolean,
  materia            text,
  sin_novedad        boolean,
  valores            jsonb,
  -- La escribi yo, sigo en el equipo y no pasaron 7 dias.
  se_puede_corregir  boolean,
  creada_en          timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela  uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
  v_equipo   boolean;
begin
  if v_escuela is null or p_desde is null or p_hasta is null
     or not app.puede_leer_bitacora(v_escuela, p_grupo) then
    return;
  end if;

  v_equipo := app.es_maestro_de_grupo(p_grupo);
  perform app.registrar_lectura('bitacora_de_grupo', p_grupo, v_escuela);

  return query
    select e.id, e.fecha, p.nombre_completo, coalesce(e.autor_id = auth.uid(), false),
           e.materia, e.sin_novedad, e.valores,
           coalesce(e.autor_id = auth.uid(), false) and v_equipo
             and e.created_at >= now() - interval '7 days',
           e.created_at
    from public.entradas_de_bitacora e
    left join public.perfiles p on p.id = e.autor_id
    where e.grupo_id = p_grupo
      -- Un anio de una vez, como mucho.
      and e.fecha between greatest(p_desde, p_hasta - 366) and p_hasta
    order by e.fecha desc, e.created_at desc, e.id;
end;
$$;

comment on function public.bitacora_de_grupo(uuid, date, date) is
  'La bitacora de un grupo entre dos dias. Para su equipo vigente y el colegio de maestros. Lectura auditada.';

revoke execute on function public.bitacora_de_grupo(uuid, date, date) from public, anon;
grant  execute on function public.bitacora_de_grupo(uuid, date, date) to authenticated;


-- ---------------------------------------------------------------------
-- Escribir
-- ---------------------------------------------------------------------

-- Anota una entrada, o corrige una propia. Devuelve su id.
create or replace function public.guardar_entrada_de_bitacora(
  p_grupo        uuid,
  p_fecha        date,
  p_materia      text,
  p_sin_novedad  boolean,
  p_valores      jsonb,
  p_id           uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela  uuid := (select g.escuela_id from public.grupos g where g.id = p_grupo);
  v_hoy      date;
  v_valores  jsonb := '{}'::jsonb;
  v_id       uuid;
begin
  if v_escuela is null
     or not (app.es_miembro(v_escuela) and app.es_maestro_de_grupo(p_grupo)) then
    raise exception 'Solo el equipo del grupo anota en su bitacora' using errcode = '42501';
  end if;

  v_hoy := app.hoy_en_escuela(v_escuela);
  if p_fecha is null or p_fecha > v_hoy or p_fecha < v_hoy - 14 then
    raise exception 'Se anota el dia de hoy o hasta 14 dias atras' using errcode = '23514';
  end if;

  -- Lo vacio no se guarda. En una entrada nueva solo entran campos en uso.
  if not coalesce(p_sin_novedad, false) and jsonb_typeof(p_valores) = 'object' then
    select coalesce(jsonb_object_agg(x.key, btrim(x.value #>> '{}')), '{}'::jsonb)
    into v_valores
    from jsonb_each(p_valores) x
    where jsonb_typeof(x.value) = 'string' and btrim(x.value #>> '{}') <> ''
      and (p_id is not null or exists (
            select 1 from public.campos_de_bitacora c
            where c.id::text = x.key and c.escuela_id = v_escuela and c.activo));
  end if;

  if not coalesce(p_sin_novedad, false) and v_valores = '{}'::jsonb then
    raise exception 'La entrada esta vacia: escribe algo o marca "sin novedad"'
      using errcode = '23514';
  end if;

  if p_id is null then
    insert into public.entradas_de_bitacora
      (escuela_id, grupo_id, fecha, autor_id, materia, sin_novedad, valores)
    values (v_escuela, p_grupo, p_fecha, auth.uid(), p_materia,
            coalesce(p_sin_novedad, false), v_valores)
    returning entradas_de_bitacora.id into v_id;
  else
    update public.entradas_de_bitacora e
    set fecha = p_fecha, materia = p_materia,
        sin_novedad = coalesce(p_sin_novedad, false), valores = v_valores
    where e.id = p_id and e.grupo_id = p_grupo and e.autor_id = auth.uid()
    returning e.id into v_id;
    if v_id is null then
      raise exception 'Solo quien escribio una entrada la corrige' using errcode = '42501';
    end if;
  end if;

  return v_id;
end;
$$;

-- Borra una entrada propia, mientras se puede corregir.
create or replace function public.borrar_entrada_de_bitacora(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  delete from public.entradas_de_bitacora e
  where e.id = p_id and e.autor_id = auth.uid()
    and app.es_miembro(e.escuela_id) and app.es_maestro_de_grupo(e.grupo_id)
  returning e.id into v_id;
  if v_id is null then
    raise exception 'Solo quien escribio una entrada la borra' using errcode = '42501';
  end if;
end;
$$;

comment on function public.guardar_entrada_de_bitacora(uuid, date, text, boolean, jsonb, uuid) is
  'Anota una entrada en la bitacora de un grupo, o corrige una propia de menos de 7 dias. Solo su equipo vigente.';
comment on function public.borrar_entrada_de_bitacora(uuid) is
  'Borra una entrada propia de menos de 7 dias.';

revoke execute on function public.guardar_entrada_de_bitacora(uuid, date, text, boolean, jsonb, uuid),
                           public.borrar_entrada_de_bitacora(uuid)
  from public, anon;
grant  execute on function public.guardar_entrada_de_bitacora(uuid, date, text, boolean, jsonb, uuid),
                           public.borrar_entrada_de_bitacora(uuid)
  to authenticated;
