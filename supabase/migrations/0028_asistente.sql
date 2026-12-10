-- =====================================================================
-- 0028 — Asistente Waldorf
-- Blueprint: .claude/PRPs/PRP-015-asistente-waldorf.md
--
--   asistente_de_escuela        encendido, roles que lo usan y topes
--   documentos_del_asistente    los textos de la escuela que consulta
--   consultas_al_asistente      el registro de uso: quien, cuando, cuanto
--   asistente_disponible()      ¿puede usarlo quien pregunta?
--   encender_asistente()        administracion lo enciende o lo apaga
--   asistente_abrir_consulta()  comprueba permiso y topes, y registra
--   asistente_cerrar_consulta() anota como termino y cuantos tokens
--   uso_del_asistente()         los totales del mes
--
-- El asistente no lee datos de la escuela: lo unico que esta migracion le
-- entrega son los documentos que la propia escuela cargo para el. Y la
-- base no guarda lo que se pregunta ni lo que se responde.
-- =====================================================================


-- ---------------------------------------------------------------------
-- ¿Es una cuenta de la demostracion publica? (0014)
-- Las cuentas demo usan el asistente pero no lo configuran: son anonimas.
-- ---------------------------------------------------------------------
create or replace function app.es_cuenta_de_demo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from app.cuentas_demo c where c.perfil_id = auth.uid());
$$;

revoke execute on function app.es_cuenta_de_demo() from public, anon;
grant  execute on function app.es_cuenta_de_demo() to authenticated;


-- ---------------------------------------------------------------------
-- asistente_de_escuela — Clasificacion: OPERACIONAL.
-- Una fila por escuela. Sin fila, el asistente esta apagado.
--
-- Los roles y los topes acotan el gasto: los fija la plataforma. La
-- escuela solo enciende y apaga, y por una funcion.
-- ---------------------------------------------------------------------

create table public.asistente_de_escuela (
  id                       uuid primary key default gen_random_uuid(),
  escuela_id               uuid not null unique references public.escuelas(id) on delete cascade,
  activo                   boolean not null default false,
  -- Quien lo usa. Parte con el equipo: sumar 'familia' es decision de la
  -- escuela y un cambio de este dato, no de codigo.
  roles                    public.rol_escuela[] not null
                           default array['admin_master', 'administracion', 'gestion', 'secretaria',
                                         'colegio_maestros', 'maestro_guia',
                                         'maestro_especialidad']::public.rol_escuela[]
                           check (cardinality(roles) between 1 and 9),
  tope_mensual             integer not null default 1500 check (tope_mensual between 0 and 20000),
  tope_diario_por_persona  smallint not null default 30
                           check (tope_diario_por_persona between 1 and 200),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

comment on table public.asistente_de_escuela is
  'Clasificacion: OPERACIONAL. Encendido, roles y topes del asistente de cada escuela. Solo la escriben las funciones.';

create trigger asistente_de_escuela_updated_at before update on public.asistente_de_escuela
  for each row execute function app.set_updated_at();

alter table public.asistente_de_escuela enable row level security;
revoke all on public.asistente_de_escuela from anon, authenticated;
grant select on public.asistente_de_escuela to authenticated;

create policy asistente_de_escuela_select on public.asistente_de_escuela
  for select to authenticated
  using (app.es_gestor(escuela_id));

create trigger asistente_de_escuela_auditoria
  after insert or update or delete on public.asistente_de_escuela
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- ¿Puede usar el asistente quien pregunta? Encendido en la escuela y con
-- alguno de los roles que la escuela habilito.
-- ---------------------------------------------------------------------
create or replace function app.puede_usar_asistente(p_escuela uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.asistente_de_escuela a
    join public.escuelas e on e.id = a.escuela_id and e.activa
    join public.membresias m on m.escuela_id = a.escuela_id
    where a.escuela_id = p_escuela
      and a.activo
      and m.perfil_id = auth.uid()
      and m.rol = any(a.roles)
      and m.activa
      and m.desde <= current_date
      and (m.hasta is null or m.hasta >= current_date)
  )
  and not app.esta_suspendida();
$$;

revoke execute on function app.puede_usar_asistente(uuid) from public, anon;
grant  execute on function app.puede_usar_asistente(uuid) to authenticated;

create or replace function public.asistente_disponible(p_escuela uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.puede_usar_asistente(p_escuela);
$$;


-- ---------------------------------------------------------------------
-- Encender o apagar. Administracion (y master), nunca una cuenta demo.
-- ---------------------------------------------------------------------
create or replace function public.encender_asistente(p_escuela uuid, p_activo boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_activo is null
     or app.es_cuenta_de_demo()
     or not app.tiene_rol(p_escuela, array['administracion']::public.rol_escuela[]) then
    raise exception 'no_autorizado' using errcode = 'insufficient_privilege';
  end if;

  insert into public.asistente_de_escuela (escuela_id, activo)
  values (p_escuela, p_activo)
  on conflict (escuela_id) do update set activo = excluded.activo;
end;
$$;


-- ---------------------------------------------------------------------
-- documentos_del_asistente — Clasificacion: OPERACIONAL.
-- Textos institucionales (proyecto educativo, reglamento, guias) que el
-- asistente consulta. No llevan datos de personas.
--
-- Entre todos los activos no pasan de 200.000 caracteres: mas alla, cada
-- pregunta entra al tramo caro del modelo.
-- ---------------------------------------------------------------------

create table public.documentos_del_asistente (
  id          uuid primary key default gen_random_uuid(),
  escuela_id  uuid not null references public.escuelas(id) on delete cascade,
  titulo      text not null check (char_length(btrim(titulo)) between 3 and 120),
  contenido   text not null check (char_length(btrim(contenido)) between 1 and 60000),
  activo      boolean not null default true,
  creado_por  uuid references public.perfiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.documentos_del_asistente is
  'Clasificacion: OPERACIONAL. Textos de la escuela que el asistente consulta. Sin datos de personas.';

create index documentos_del_asistente_escuela_idx
  on public.documentos_del_asistente (escuela_id) where activo;

create trigger documentos_del_asistente_updated_at before update on public.documentos_del_asistente
  for each row execute function app.set_updated_at();

create or replace function app.limitar_documentos_del_asistente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cuantos integer;
  v_largo   bigint;
begin
  if tg_op = 'INSERT' then
    new.creado_por := auth.uid();
  elsif new.escuela_id <> old.escuela_id then
    raise exception 'un_documento_no_cambia_de_escuela' using errcode = 'check_violation';
  else
    new.creado_por := old.creado_por;
  end if;

  if not new.activo then
    return new;
  end if;

  select count(*), coalesce(sum(char_length(d.contenido)), 0)
  into v_cuantos, v_largo
  from public.documentos_del_asistente d
  where d.escuela_id = new.escuela_id and d.activo and d.id <> new.id;

  if v_cuantos >= 40 then
    raise exception 'demasiados_documentos' using errcode = 'check_violation';
  end if;
  if v_largo + char_length(new.contenido) > 200000 then
    raise exception 'documentos_muy_largos' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke execute on function app.limitar_documentos_del_asistente() from public, anon, authenticated;

create trigger documentos_del_asistente_limite
  before insert or update on public.documentos_del_asistente
  for each row execute function app.limitar_documentos_del_asistente();

alter table public.documentos_del_asistente enable row level security;
revoke all on public.documentos_del_asistente from anon;

-- Los lee quien configura la escuela y quien puede usar el asistente.
create policy documentos_del_asistente_select on public.documentos_del_asistente
  for select to authenticated
  using (app.es_gestor(escuela_id) or app.puede_usar_asistente(escuela_id));

create policy documentos_del_asistente_write on public.documentos_del_asistente
  for all to authenticated
  using (app.es_gestor(escuela_id) and not app.es_cuenta_de_demo())
  with check (app.es_gestor(escuela_id) and not app.es_cuenta_de_demo());

-- Metadatos: quien cambio que documento. El texto ya vive en la tabla;
-- copiarlo entero a la bitacora en cada edicion no agrega nada.
create trigger documentos_del_asistente_auditoria
  after insert or update or delete on public.documentos_del_asistente
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- consultas_al_asistente — Clasificacion: PERSONAL.
-- Una fila por pregunta. Quien, cuando, como termino y cuantos tokens.
-- Nunca la pregunta ni la respuesta. Se borra a los 180 dias.
-- ---------------------------------------------------------------------

create table public.consultas_al_asistente (
  id                      uuid primary key default gen_random_uuid(),
  escuela_id              uuid not null references public.escuelas(id) on delete cascade,
  perfil_id               uuid not null references public.perfiles(id) on delete cascade,
  estado                  text not null default 'abierta'
                          check (estado in ('abierta', 'respondida', 'fallida', 'rechazada', 'cortada')),
  -- El modelo que respondio. Es configuracion tecnica, no de la escuela.
  modelo                  text check (modelo is null or modelo ~ '^[a-z0-9.-]{3,60}$'),
  tokens_entrada          integer not null default 0 check (tokens_entrada >= 0),
  tokens_salida           integer not null default 0 check (tokens_salida >= 0),
  tokens_cache_lectura    integer not null default 0 check (tokens_cache_lectura >= 0),
  tokens_cache_escritura  integer not null default 0 check (tokens_cache_escritura >= 0),
  created_at              timestamptz not null default now(),
  cerrada_en              timestamptz
);

comment on table public.consultas_al_asistente is
  'Clasificacion: PERSONAL. Registro de uso del asistente. Sin pregunta ni respuesta. Sin API: solo la escriben las funciones.';

create index consultas_al_asistente_escuela_idx
  on public.consultas_al_asistente (escuela_id, created_at);
create index consultas_al_asistente_perfil_idx
  on public.consultas_al_asistente (perfil_id, escuela_id, created_at);

alter table public.consultas_al_asistente enable row level security;
revoke all on public.consultas_al_asistente from anon, authenticated;

-- Segundo cerrojo: aunque un dia se concediera la lectura, seria de administracion.
create policy consultas_al_asistente_select on public.consultas_al_asistente
  for select to authenticated
  using (app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[]));

-- Todo uso queda en la auditoria (docs/DOMAIN.md, seccion 5): solo el alta.
create trigger consultas_al_asistente_auditoria
  after insert on public.consultas_al_asistente
  for each row execute function app.auditar('metadatos');


-- ---------------------------------------------------------------------
-- Abrir una consulta: lo que la ruta llama ANTES de hablar con el modelo.
--
-- Devuelve el id de la consulta, o el motivo por el que no se abre:
--   apagado · sin_permiso · tope_diario · tope_mensual
-- Cuenta toda consulta abierta, haya terminado bien o no: una que falla
-- tambien gasto.
-- ---------------------------------------------------------------------
create or replace function public.asistente_abrir_consulta(
  p_escuela uuid, p_modelo text default null
)
returns table (consulta uuid, motivo text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo    uuid := auth.uid();
  v_conf  public.asistente_de_escuela%rowtype;
  v_zona  text;
  v_hoy   date;
  v_n     integer;
  v_id    uuid;
begin
  if v_yo is null or not app.es_miembro(p_escuela) then
    raise exception 'no_autorizado' using errcode = 'insufficient_privilege';
  end if;

  select a.* into v_conf
  from public.asistente_de_escuela a
  where a.escuela_id = p_escuela;

  if v_conf.id is null or not v_conf.activo then
    return query select null::uuid, 'apagado'::text;
    return;
  end if;
  if not app.puede_usar_asistente(p_escuela) then
    return query select null::uuid, 'sin_permiso'::text;
    return;
  end if;

  -- Una a la vez por escuela: sin esto, dos preguntas simultaneas pasan
  -- juntas por debajo del tope.
  perform pg_advisory_xact_lock(hashtextextended('asistente:' || p_escuela::text, 0));

  delete from public.consultas_al_asistente c
  where c.escuela_id = p_escuela and c.created_at < now() - interval '180 days';

  select e.zona_horaria into v_zona from public.escuelas e where e.id = p_escuela;
  v_hoy := app.hoy_en_escuela(p_escuela);

  select count(*) into v_n
  from public.consultas_al_asistente c
  where c.escuela_id = p_escuela and c.perfil_id = v_yo
    and c.created_at >= (v_hoy::timestamp at time zone v_zona);
  if v_n >= v_conf.tope_diario_por_persona then
    return query select null::uuid, 'tope_diario'::text;
    return;
  end if;

  select count(*) into v_n
  from public.consultas_al_asistente c
  where c.escuela_id = p_escuela
    and c.created_at >= (date_trunc('month', v_hoy::timestamp) at time zone v_zona);
  if v_n >= v_conf.tope_mensual then
    return query select null::uuid, 'tope_mensual'::text;
    return;
  end if;

  insert into public.consultas_al_asistente as c (escuela_id, perfil_id, modelo)
  values (p_escuela, v_yo, p_modelo)
  returning c.id into v_id;

  return query select v_id, null::text;
end;
$$;


-- ---------------------------------------------------------------------
-- Cerrar la consulta: como termino y cuanto uso. Solo la propia, una vez.
-- ---------------------------------------------------------------------
create or replace function public.asistente_cerrar_consulta(
  p_consulta        uuid,
  p_estado          text,
  p_entrada         integer default 0,
  p_salida          integer default 0,
  p_cache_lectura   integer default 0,
  p_cache_escritura integer default 0
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_estado is null or p_estado not in ('respondida', 'fallida', 'rechazada', 'cortada') then
    raise exception 'estado_invalido' using errcode = 'check_violation';
  end if;

  update public.consultas_al_asistente c
  set estado                 = p_estado,
      tokens_entrada         = least(greatest(coalesce(p_entrada, 0), 0), 5000000),
      tokens_salida          = least(greatest(coalesce(p_salida, 0), 0), 5000000),
      tokens_cache_lectura   = least(greatest(coalesce(p_cache_lectura, 0), 0), 5000000),
      tokens_cache_escritura = least(greatest(coalesce(p_cache_escritura, 0), 0), 5000000),
      cerrada_en             = now()
  where c.id = p_consulta
    and c.perfil_id = auth.uid()
    and c.estado = 'abierta';

  return found;
end;
$$;


-- ---------------------------------------------------------------------
-- El uso del mes en curso, para quien configura la escuela. Totales:
-- no dice quien pregunto cuanto.
-- ---------------------------------------------------------------------
create or replace function public.uso_del_asistente(p_escuela uuid)
returns table (
  consultas               integer,
  personas                integer,
  tokens_entrada          bigint,
  tokens_salida           bigint,
  tokens_cache_lectura    bigint,
  tokens_cache_escritura  bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_desde timestamptz;
begin
  if not app.es_gestor(p_escuela) then
    raise exception 'no_autorizado' using errcode = 'insufficient_privilege';
  end if;

  select date_trunc('month', app.hoy_en_escuela(p_escuela)::timestamp) at time zone e.zona_horaria
  into v_desde
  from public.escuelas e where e.id = p_escuela;

  return query
  select count(*)::integer,
         count(distinct c.perfil_id)::integer,
         coalesce(sum(c.tokens_entrada), 0)::bigint,
         coalesce(sum(c.tokens_salida), 0)::bigint,
         coalesce(sum(c.tokens_cache_lectura), 0)::bigint,
         coalesce(sum(c.tokens_cache_escritura), 0)::bigint
  from public.consultas_al_asistente c
  where c.escuela_id = p_escuela and c.created_at >= v_desde;
end;
$$;


-- ---------------------------------------------------------------------
-- Privilegios: nada para anon; cada funcion comprueba el rol por dentro.
-- ---------------------------------------------------------------------
revoke execute on function public.asistente_disponible(uuid),
                           public.encender_asistente(uuid, boolean),
                           public.asistente_abrir_consulta(uuid, text),
                           public.asistente_cerrar_consulta(uuid, text, integer, integer, integer, integer),
                           public.uso_del_asistente(uuid)
  from public, anon;

grant execute on function public.asistente_disponible(uuid),
                          public.encender_asistente(uuid, boolean),
                          public.asistente_abrir_consulta(uuid, text),
                          public.asistente_cerrar_consulta(uuid, text, integer, integer, integer, integer),
                          public.uso_del_asistente(uuid)
  to authenticated;
