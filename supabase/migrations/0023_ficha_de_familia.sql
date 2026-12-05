-- =====================================================================
-- 0023 — Ficha de familia
-- Blueprint: .claude/PRPs/PRP-009-ficha-de-familia.md
--
-- Lo que la familia completa una vez para todos sus hijos:
--
--   familia_miembros.relacion  el parentesco de cada apoderado (ya existia)
--   familia_contactos          personas sin cuenta: quien puede retirar y a
--                              quien se llama en una emergencia
--   confirmaciones_de_ficha    "la ficha esta al dia": solo se agrega
--
-- Nada de salud aqui: alergias, tratamientos y anamnesis van en su propio
-- modulo, con su propio permiso (docs/PRIVACY.md).
-- =====================================================================


-- El parentesco es texto libre ("madre", "abuelo", "tutora"): se acota.
alter table public.familia_miembros
  add constraint familia_miembros_relacion_largo
  check (relacion is null or char_length(btrim(relacion)) between 2 and 60);


-- ---------------------------------------------------------------------
-- ¿Quien llama integra esta familia, vigente, con rol familia?
--
-- app.familias_del_usuario no mira si la familia sigue activa: sirve para
-- leer la historia. Para ESCRIBIR hace falta esto.
-- ---------------------------------------------------------------------
create or replace function app.integra_familia(p_familia uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.familia_miembros fm
    join public.familias f on f.id = fm.familia_id
    where fm.familia_id = p_familia
      and fm.perfil_id = auth.uid()
      and f.activa
      and app.tiene_rol(f.escuela_id, array['familia']::public.rol_escuela[])
  );
$$;

revoke execute on function app.integra_familia(uuid) from public, anon;
grant  execute on function app.integra_familia(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- familia_contactos — Clasificacion: personal.
-- Personas que no tienen cuenta. Los apoderados con cuenta retiran y son
-- contacto de emergencia por definicion: no se anotan aqui.
-- ---------------------------------------------------------------------

create table public.familia_contactos (
  id             uuid primary key default gen_random_uuid(),
  escuela_id     uuid not null references public.escuelas(id) on delete cascade,
  familia_id     uuid not null,
  nombre         text not null check (char_length(btrim(nombre)) between 2 and 120),
  -- Con los ninos, en palabras de la familia: "abuela", "vecina", "tio".
  relacion       text not null check (char_length(btrim(relacion)) between 2 and 60),
  telefono       text check (telefono is null or telefono ~ '^\+?[0-9][0-9 ]{5,19}$'),
  puede_retirar  boolean not null default false,
  es_emergencia  boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint familia_contactos_familia_fk foreign key (familia_id, escuela_id)
    references public.familias(id, escuela_id) on delete cascade,
  -- Un contacto esta para algo, y a uno de emergencia hay que poder llamarlo.
  constraint familia_contactos_para_algo check (puede_retirar or es_emergencia),
  constraint familia_contactos_emergencia_con_telefono
    check (not es_emergencia or telefono is not null)
);

comment on table public.familia_contactos is
  'Clasificacion: personal. Quien puede retirar a los ninos de una familia y a quien se llama en una emergencia.';

create index familia_contactos_familia_idx on public.familia_contactos (familia_id);
create index familia_contactos_escuela_idx on public.familia_contactos (escuela_id);

create trigger familia_contactos_updated_at before update on public.familia_contactos
  for each row execute function app.set_updated_at();

-- Un tope: una ficha no es una agenda.
create or replace function app.limitar_contactos_de_familia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.familia_contactos c where c.familia_id = new.familia_id) >= 12 then
    raise exception 'Una familia puede anotar hasta 12 personas' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function app.limitar_contactos_de_familia() from public, anon, authenticated;

create trigger familia_contactos_limite
  before insert on public.familia_contactos
  for each row execute function app.limitar_contactos_de_familia();

alter table public.familia_contactos enable row level security;
revoke all on public.familia_contactos from anon;

-- Leen: la propia familia y quien ya ve contactos (administracion, gestion,
-- secretaria). El equipo del grupo los vera en la vista de emergencia, que
-- registra cada consulta: no por esta tabla.
create policy familia_contactos_select on public.familia_contactos
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (
      app.es_miembro(escuela_id)
      and familia_id in (select app.familias_del_usuario(escuela_id))
    )
  );

-- Escriben: la familia, lo suyo, y la administracion (la ficha en papel).
create policy familia_contactos_write on public.familia_contactos
  for all to authenticated
  using (
    app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[])
    or app.integra_familia(familia_id)
  )
  with check (
    app.tiene_rol(escuela_id, array['administracion']::public.rol_escuela[])
    or app.integra_familia(familia_id)
  );

-- Completa: quien cambio "quien puede retirar a un nino" es justamente lo
-- que la escuela necesita poder reconstruir.
create trigger familia_contactos_auditoria
  after insert or update or delete on public.familia_contactos
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- confirmaciones_de_ficha — Clasificacion: personal.
-- "La ficha esta al dia". Solo se agrega: la ultima es el estado.
-- ---------------------------------------------------------------------

create table public.confirmaciones_de_ficha (
  id              uuid primary key default gen_random_uuid(),
  escuela_id      uuid not null references public.escuelas(id) on delete cascade,
  familia_id      uuid not null,
  -- en_linea: la confirmo un integrante de la familia.
  -- papel: la administracion cargo la ficha que la familia entrego firmada.
  medio           text not null default 'en_linea' check (medio in ('en_linea', 'papel')),
  confirmada_por  uuid references public.perfiles(id) on delete set null,
  confirmada_en   timestamptz not null default clock_timestamp(),
  constraint confirmaciones_de_ficha_familia_fk foreign key (familia_id, escuela_id)
    references public.familias(id, escuela_id) on delete cascade
);

comment on table public.confirmaciones_de_ficha is
  'Clasificacion: personal. Cada vez que una familia confirma que su ficha esta al dia. Solo se agrega.';

create index confirmaciones_de_ficha_ultima_idx
  on public.confirmaciones_de_ficha (familia_id, confirmada_en desc);
create index confirmaciones_de_ficha_escuela_idx on public.confirmaciones_de_ficha (escuela_id);

alter table public.confirmaciones_de_ficha enable row level security;
revoke all on public.confirmaciones_de_ficha from anon;
-- Por la API solo se lee. Se confirma con confirmar_ficha_de_familia.
revoke insert, update, delete, truncate on public.confirmaciones_de_ficha from authenticated;

create policy confirmaciones_de_ficha_select on public.confirmaciones_de_ficha
  for select to authenticated
  using (
    app.ve_familias(escuela_id)
    or (
      app.es_miembro(escuela_id)
      and familia_id in (select app.familias_del_usuario(escuela_id))
    )
  );

create trigger confirmaciones_de_ficha_auditoria
  after insert or update or delete on public.confirmaciones_de_ficha
  for each row execute function app.auditar('completo');


-- ---------------------------------------------------------------------
-- Los apoderados de una familia, con su parentesco
--
-- El telefono de un perfil no se lee por la tabla (0008). Aqui lo ve quien
-- ya ve contactos, y cada persona el suyo. Entre integrantes de la misma
-- familia solo se dice si lo dejo o no: dos apoderados pueden no querer
-- compartir su numero, y no le toca al sistema hacerlo por ellos.
-- ---------------------------------------------------------------------
create or replace function public.apoderados_de_familia(p_familia uuid)
returns table (
  miembro_id      uuid,
  perfil_id       uuid,
  nombre_completo text,
  relacion        text,
  principal       boolean,
  telefono        text,
  tiene_telefono  boolean,
  soy_yo          boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_escuela  uuid;
  v_contactos boolean;
begin
  select f.escuela_id into v_escuela from public.familias f where f.id = p_familia;
  v_contactos := v_escuela is not null and app.ve_familias(v_escuela);

  if v_escuela is null
     or app.esta_suspendida()
     or not (
       v_contactos
       or (app.es_miembro(v_escuela)
           and p_familia in (select app.familias_del_usuario(v_escuela)))
     ) then
    raise exception 'No puedes ver esta familia' using errcode = '42501';
  end if;

  return query
  select fm.id, p.id, p.nombre_completo, fm.relacion, fm.principal,
         case when v_contactos or p.id = auth.uid() then p.telefono end,
         p.telefono is not null,
         p.id = auth.uid()
  from public.familia_miembros fm
  join public.perfiles p on p.id = fm.perfil_id
  where fm.familia_id = p_familia
  order by fm.principal desc, p.nombre_completo;
end;
$$;

comment on function public.apoderados_de_familia(uuid) is
  'Los apoderados con cuenta de una familia. El telefono, solo para quien ve contactos y para su titular.';


-- ---------------------------------------------------------------------
-- Anotar el parentesco de un apoderado
-- familia_miembros solo la escribe la administracion; el parentesco lo
-- puede anotar tambien la propia familia.
-- ---------------------------------------------------------------------
create or replace function public.anotar_parentesco(p_miembro uuid, p_relacion text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela  uuid;
  v_familia  uuid;
  v_relacion text := nullif(btrim(coalesce(p_relacion, '')), '');
begin
  select fm.escuela_id, fm.familia_id into v_escuela, v_familia
  from public.familia_miembros fm where fm.id = p_miembro;

  if v_escuela is null
     or app.esta_suspendida()
     or not (
       app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[])
       or app.integra_familia(v_familia)
     ) then
    raise exception 'No puedes cambiar esta ficha' using errcode = '42501';
  end if;

  if v_relacion is null or char_length(v_relacion) not between 2 and 60 then
    raise exception 'Revisa el parentesco' using errcode = '22023';
  end if;

  update public.familia_miembros set relacion = v_relacion where id = p_miembro;
end;
$$;


-- ---------------------------------------------------------------------
-- Confirmar que la ficha esta al dia
--
-- Devuelve que falta en vez de fallar: la pantalla se lo dice a la familia.
--   'ok'                se registro la confirmacion
--   'falta_parentesco'  algun apoderado no tiene parentesco
--   'falta_telefono'    no hay ningun telefono a quien llamar
-- ---------------------------------------------------------------------
create or replace function public.confirmar_ficha_de_familia(p_familia uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escuela uuid;
  v_activa  boolean;
  v_admin   boolean;
begin
  select f.escuela_id, f.activa into v_escuela, v_activa
  from public.familias f where f.id = p_familia;
  v_admin := v_escuela is not null
    and app.tiene_rol(v_escuela, array['administracion']::public.rol_escuela[]);

  if v_escuela is null
     or app.esta_suspendida()
     or not (v_admin or app.integra_familia(p_familia)) then
    raise exception 'No puedes confirmar esta ficha' using errcode = '42501';
  end if;

  if not v_activa then
    raise exception 'La familia esta dada de baja' using errcode = '22023';
  end if;

  if exists (select 1 from public.familia_miembros fm
             where fm.familia_id = p_familia and fm.relacion is null) then
    return 'falta_parentesco';
  end if;

  if not exists (
       select 1 from public.familia_miembros fm
       join public.perfiles p on p.id = fm.perfil_id
       where fm.familia_id = p_familia and p.telefono is not null
     )
     and not exists (
       select 1 from public.familia_contactos c
       where c.familia_id = p_familia and c.es_emergencia
     ) then
    return 'falta_telefono';
  end if;

  insert into public.confirmaciones_de_ficha (escuela_id, familia_id, medio, confirmada_por)
  values (
    v_escuela, p_familia,
    -- Quien integra la familia confirma lo suyo; la administracion, el papel.
    case when app.integra_familia(p_familia) then 'en_linea' else 'papel' end,
    auth.uid()
  );
  return 'ok';
end;
$$;

revoke execute on function
  public.apoderados_de_familia(uuid),
  public.anotar_parentesco(uuid, text),
  public.confirmar_ficha_de_familia(uuid)
  from public, anon;
grant execute on function
  public.apoderados_de_familia(uuid),
  public.anotar_parentesco(uuid, text),
  public.confirmar_ficha_de_familia(uuid)
  to authenticated;
