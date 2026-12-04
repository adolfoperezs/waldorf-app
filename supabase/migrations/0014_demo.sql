-- =====================================================================
-- 0014 — Entrada publica a la escuela de demostracion
--
-- La demo (supabase/seed/demo.sql) existe para mostrar el sistema a quien
-- todavia no tiene cuenta: una comision, una escuela interesada. Pedirles
-- usuario y contrasena es justo lo que impide que la miren.
--
-- La puerta se abre asi, y solo asi:
--
-- 1. La demo sigue siendo una escuela como cualquiera: mismas tablas, misma
--    RLS. Nada se relaja para `anon`. Quien entra lo hace con una SESION de
--    una cuenta sintetica, miembro unicamente de la escuela de demostracion.
-- 2. Que cuentas son de demostracion lo dice app.cuentas_demo, que solo se
--    escribe como postgres (el seed). No hay API para agregar una.
-- 3. entrar_a_demo() es la UNICA funcion del sistema que `anon` puede
--    llamar y que entrega una credencial. Solo toca cuentas de esa tabla:
--    le pone una clave nueva de un solo uso practico y la devuelve, para
--    que el servidor inicie la sesion. Cada entrada invalida la clave
--    anterior, asi que si un visitante cambia la clave de la cuenta, la
--    siguiente entrada lo arregla sola.
-- 4. Una cuenta de demostracion no puede pertenecer a otra escuela: un
--    trigger sobre membresias lo impide. Es una cuenta que cualquiera puede
--    usar; si aceptara la invitacion de una familia real, esa familia
--    quedaria a la vista de todo el mundo.
--
-- La entrada no se registra en la auditoria: no hay persona a quien
-- atribuirla y cualquiera podria llenar la bitacora desde fuera.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Las cuentas de demostracion (esquema app: sin API, sin privilegios)
-- ---------------------------------------------------------------------

create table app.cuentas_demo (
  perfil_id    uuid primary key references public.perfiles(id) on delete cascade,
  escuela_id   uuid not null references public.escuelas(id) on delete cascade,
  -- Identificador corto de la vista, para el formulario: 'familia', 'maestro'...
  papel        text not null
                 check (papel ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(papel) <= 40),
  -- Lo que lee quien visita. Es dato de la demo, no una constante del codigo.
  etiqueta     text not null check (char_length(btrim(etiqueta)) between 1 and 60),
  descripcion  text not null check (char_length(descripcion) <= 300),
  orden        int  not null default 0,
  created_at   timestamptz not null default now(),
  unique (escuela_id, papel)
);

comment on table app.cuentas_demo is
  'Cuentas sinteticas con las que cualquiera puede entrar a una escuela de demostracion. Solo las escribe el seed.';

-- RLS activado y SIN politicas: nadie la toca por SQL directo. Solo las
-- funciones definer de abajo.
alter table app.cuentas_demo enable row level security;
revoke all on app.cuentas_demo from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- Una cuenta de demostracion no sale de su escuela
-- ---------------------------------------------------------------------

create or replace function app.encerrar_cuenta_demo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from app.cuentas_demo c
    where c.perfil_id = new.perfil_id and c.escuela_id <> new.escuela_id
  ) then
    raise exception 'Una cuenta de demostracion no puede pertenecer a otra escuela'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function app.encerrar_cuenta_demo() from public, anon, authenticated;

-- Cubre aceptar una invitacion, crear una escuela y que alguien de
-- administracion o de plataforma le asigne un rol: todo pasa por aqui.
create trigger membresias_cuenta_demo
  before insert or update of perfil_id, escuela_id on public.membresias
  for each row execute function app.encerrar_cuenta_demo();

-- Y al reves: no se puede declarar de demostracion a quien ya pertenece a
-- otra escuela.
create or replace function app.validar_cuenta_demo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.membresias m
    where m.perfil_id = new.perfil_id and m.escuela_id <> new.escuela_id
  ) or exists (
    select 1 from app.administradores_plataforma a where a.perfil_id = new.perfil_id
  ) then
    raise exception 'Esa cuenta pertenece a otra escuela o administra la plataforma: no puede ser de demostracion'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function app.validar_cuenta_demo() from public, anon, authenticated;

create trigger cuentas_demo_validar
  before insert or update on app.cuentas_demo
  for each row execute function app.validar_cuenta_demo();


-- ---------------------------------------------------------------------
-- Que vistas hay para mirar
-- ---------------------------------------------------------------------

create or replace function public.vistas_de_demo()
returns table (
  escuela_slug    text,
  escuela_nombre  text,
  papel           text,
  etiqueta        text,
  descripcion     text
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.slug, e.nombre, c.papel, c.etiqueta, c.descripcion
  from app.cuentas_demo c
  join public.escuelas e on e.id = c.escuela_id
  where e.activa
    and not exists (select 1 from app.cuentas_suspendidas s where s.perfil_id = c.perfil_id)
  order by e.nombre, c.orden, c.etiqueta;
$$;


-- ---------------------------------------------------------------------
-- Entrar
-- ---------------------------------------------------------------------

-- Devuelve el correo y una clave recien puesta de la cuenta de esa vista, o
-- nada si la vista no existe. El servidor de la aplicacion inicia la sesion
-- con ellas y nunca las manda al navegador.
--
-- Que `anon` pueda obtenerlas es deliberado: la demostracion es publica, y
-- una clave en una variable de entorno no protegeria mas que este boton. Lo
-- que protege es lo que la cuenta puede hacer: nada fuera de su escuela.
create or replace function public.entrar_a_demo(p_slug text, p_papel text)
returns table (email text, clave text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_cuenta uuid;
  v_clave  text;
begin
  select c.perfil_id into v_cuenta
  from app.cuentas_demo c
  join public.escuelas e on e.id = c.escuela_id
  where e.slug = p_slug
    and c.papel = p_papel
    and e.activa
    and not exists (select 1 from app.cuentas_suspendidas s where s.perfil_id = c.perfil_id)
    -- Cinturon y tirantes con los triggers de arriba.
    and not exists (
      select 1 from public.membresias m
      where m.perfil_id = c.perfil_id and m.escuela_id <> c.escuela_id
    )
    and not exists (
      select 1 from app.administradores_plataforma a where a.perfil_id = c.perfil_id
    );

  if v_cuenta is null then
    return;
  end if;

  v_clave := encode(extensions.gen_random_bytes(24), 'hex');

  -- Deja la cuenta en condiciones de entrar pase lo que pase con ella: clave
  -- nueva, correo confirmado y los campos que el servidor de Auth no acepta
  -- en NULL. La marca `demo` viaja en el token y la usa la interfaz para
  -- avisar que los datos son inventados; `raw_app_meta_data` no lo puede
  -- escribir el propio usuario.
  update auth.users u
     set encrypted_password     = extensions.crypt(v_clave, extensions.gen_salt('bf', 10)),
         email_confirmed_at     = coalesce(u.email_confirmed_at, now()),
         confirmation_token     = coalesce(u.confirmation_token, ''),
         recovery_token         = coalesce(u.recovery_token, ''),
         email_change           = coalesce(u.email_change, ''),
         email_change_token_new = coalesce(u.email_change_token_new, ''),
         raw_app_meta_data      = coalesce(u.raw_app_meta_data, '{}'::jsonb)
                                  || '{"provider":"email","providers":["email"],"demo":true}'::jsonb,
         updated_at             = now()
   where u.id = v_cuenta
  returning u.email::text into email;

  clave := v_clave;
  return next;
end;
$$;


-- ---------------------------------------------------------------------
-- Privilegios. La excepcion a "nada para anon", y por que, esta arriba.
-- ---------------------------------------------------------------------

revoke execute on function public.vistas_de_demo()          from public;
revoke execute on function public.entrar_a_demo(text, text) from public;
grant  execute on function public.vistas_de_demo()          to anon, authenticated;
grant  execute on function public.entrar_a_demo(text, text) to anon, authenticated;
