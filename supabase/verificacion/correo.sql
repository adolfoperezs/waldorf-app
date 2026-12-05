-- Verificacion de 0027_correo.sql.
--
-- Mismo formato que las demas: sin metacomandos de psql, cada prueba lanza
-- 'FALLO: ...', todo dentro de begin ... rollback.
--
-- Escuela A: 1 administracion · 2 secretaria · 6 gestion
--            3 mama1 y 5 papa1 de F1 (nunca confirmo su ficha)
--            4 mama2 de F2 (al dia) · 7 mama3 de F3 (pendiente)
-- Escuela B: 9 administracion.
--
-- La escuela A no pide consentimientos ni cuidado: "pendiente" es no haber
-- confirmado la ficha en la ronda.
--
-- Ojo: dentro de una transaccion now() no avanza. Todas las filas nacen con
-- la misma created_at, asi que las pruebas las distinguen por su estado.
-- tarea_correos_tomar() se lleva tambien lo que haya pendiente de escuelas
-- reales: aqui solo se mira la escuela de prueba, y el rollback lo devuelve.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        raw_user_meta_data, created_at, updated_at)
select ('27000000-0000-4000-8000-00000000000' || n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       quien || '-0027@ejemplo.cl', 'x',
       jsonb_build_object('nombre_completo', quien || ' 0027'), now(), now()
from (values ('1', 'admin'), ('2', 'secretaria'), ('3', 'mama1'), ('4', 'mama2'),
             ('5', 'papa1'), ('6', 'gestion'), ('7', 'mama3'), ('9', 'ajena')) as t(n, quien);

insert into public.escuelas (id, slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
values ('27000000-0000-4000-8000-0000000000a1', 'prueba-0027-a', 'Prueba 0027 A',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur'),
       ('27000000-0000-4000-8000-0000000000b1', 'prueba-0027-b', 'Prueba 0027 B',
        'CL', 'America/Santiago', 'es', 'CLP', 'sur');

insert into public.membresias (escuela_id, perfil_id, rol) values
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000001', 'administracion'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000002', 'secretaria'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000003', 'familia'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000004', 'familia'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000005', 'familia'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000006', 'gestion'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000007', 'familia'),
  ('27000000-0000-4000-8000-0000000000b1', '27000000-0000-4000-8000-000000000009', 'administracion');

insert into public.familias (id, escuela_id, nombre) values
  ('27000000-0000-4000-8000-0000000000f1', '27000000-0000-4000-8000-0000000000a1', 'Familia Uno 0027'),
  ('27000000-0000-4000-8000-0000000000f2', '27000000-0000-4000-8000-0000000000a1', 'Familia Dos 0027'),
  ('27000000-0000-4000-8000-0000000000f3', '27000000-0000-4000-8000-0000000000a1', 'Familia Tres 0027');

insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal, relacion) values
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-0000000000f1', '27000000-0000-4000-8000-000000000003', true, 'madre'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-0000000000f1', '27000000-0000-4000-8000-000000000005', false, 'padre'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-0000000000f2', '27000000-0000-4000-8000-000000000004', true, 'madre'),
  ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-0000000000f3', '27000000-0000-4000-8000-000000000007', true, 'madre');

-- Ronda abierta hace 10 dias, sin recordatorio automatico.
insert into public.rondas_de_fichas (id, escuela_id, nombre, desde, plazo) values
  ('27000000-0000-4000-8000-000000000101', '27000000-0000-4000-8000-0000000000a1',
   'Ronda 0027', current_date - 10, current_date + 20);

-- F2 confirmo su ficha dentro de la ronda.
insert into public.confirmaciones_de_ficha (escuela_id, familia_id, confirmada_por, confirmada_en)
values ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-0000000000f2',
        '27000000-0000-4000-8000-000000000004', now());


-- === La clave de la tarea =================================================

delete from app.claves_de_tarea where tarea = 'correos';

do $$
begin
  begin
    perform public.tarea_recordatorios('clave-de-prueba-0027-0123456789abcdef');
    raise exception 'FALLO: sin clave cargada, la tarea pasa';
  exception when insufficient_privilege then null;
  end;

  begin
    perform app.fijar_clave_de_tarea('correos', 'esto-no-es-una-huella');
    raise exception 'FALLO: se guardo una huella que no es sha-256';
  exception when check_violation then null;
  end;

  -- Una clave corta no sirve aunque su huella coincida.
  perform app.fijar_clave_de_tarea('correos', encode(sha256(convert_to('corta', 'UTF8')), 'hex'));
  if app.es_tarea('correos', 'corta') then
    raise exception 'FALLO: una clave de 5 letras abre la tarea';
  end if;

  perform app.fijar_clave_de_tarea(
    'correos', encode(sha256(convert_to('clave-de-prueba-0027-0123456789abcdef', 'UTF8')), 'hex'));
  if not app.es_tarea('correos', 'clave-de-prueba-0027-0123456789abcdef') then
    raise exception 'FALLO: la clave correcta no abre la tarea';
  end if;
  if app.es_tarea('otra_tarea', 'clave-de-prueba-0027-0123456789abcdef') then
    raise exception 'FALLO: la clave de una tarea abre otra';
  end if;

  begin
    update public.rondas_de_fichas set recordar_cada_dias = 1
    where id = '27000000-0000-4000-8000-000000000101';
    raise exception 'FALLO: se acepto recordar todos los dias';
  exception when check_violation then null;
  end;
end $$;

set local role anon;
do $$
begin
  begin
    perform public.tarea_recordatorios('clave-equivocada-0027-0123456789abcdef');
    raise exception 'FALLO: una clave equivocada abre la tarea';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.tarea_correos_tomar('clave-equivocada-0027-0123456789abcdef', 10);
    raise exception 'FALLO: una clave equivocada se lleva la cola';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.tarea_correos_marcar('clave-equivocada-0027-0123456789abcdef', gen_random_uuid(), true);
    raise exception 'FALLO: una clave equivocada marca envios';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.correos;
    raise exception 'FALLO: anon lee la cola';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: anon pide recordatorios';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;


-- === Recordar ahora: quien puede y a quien encola =========================

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: secretaria envia recordatorios';
  exception when insufficient_privilege then null;
  end;
  begin
    perform app.fijar_clave_de_tarea('correos', repeat('a', 64));
    raise exception 'FALLO: una cuenta cualquiera cambia la clave de la tarea';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: una apoderada envia recordatorios';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
    raise exception 'FALLO: la administracion de otra escuela envia recordatorios aqui';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
declare
  n integer;
begin
  n := public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
  if n <> 3 then
    raise exception 'FALLO: se esperaban 3 recordatorios (mama1, papa1, mama3) y salieron %', n;
  end if;
  if (select count(*) from public.correos
      where escuela_id = '27000000-0000-4000-8000-0000000000a1'
        and estado = 'pendiente' and motivo = 'recordatorio_de_fichas'
        and referencia = '27000000-0000-4000-8000-000000000101'
        and encolado_por = '27000000-0000-4000-8000-000000000006'
        and datos = '{"ficha": true, "consentimientos": false, "cuidado": false}'::jsonb) <> 3 then
    raise exception 'FALLO: los recordatorios no quedaron como se esperaba';
  end if;
  if exists (select 1 from public.correos
             where perfil_id = '27000000-0000-4000-8000-000000000004') then
    raise exception 'FALLO: se le recuerda a una familia que esta al dia';
  end if;

  -- El mismo dia, de nuevo: nadie recibe dos.
  n := public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
  if n <> 0 then
    raise exception 'FALLO: el segundo "recordar ahora" encolo % mas', n;
  end if;
end $$;


-- === Quien ve la cola, y que nadie la escribe por la API ==================

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.correos) <> 3 then
    raise exception 'FALLO: administracion no ve los 3 correos de su escuela';
  end if;
  begin
    insert into public.correos (escuela_id, perfil_id, motivo, vence_en)
    values ('27000000-0000-4000-8000-0000000000a1', '27000000-0000-4000-8000-000000000004',
            'recordatorio_de_fichas', now() + interval '1 day');
    raise exception 'FALLO: administracion encola un correo por la API';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.correos set estado = 'enviado';
    raise exception 'FALLO: administracion cambia el estado de un correo';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.correos;
    raise exception 'FALLO: administracion borra de la cola';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.correos) then
    raise exception 'FALLO: secretaria ve la cola';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.correos) then
    raise exception 'FALLO: una apoderada ve la cola';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.correos) then
    raise exception 'FALLO: otra escuela ve la cola de esta';
  end if;
end $$;

reset role;


-- === La tarea se lleva la cola y cuenta como le fue =======================

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare
  r record;
  n integer := 0;
begin
  for r in select * from public.tarea_correos_tomar('clave-de-prueba-0027-0123456789abcdef', 200) loop
    continue when r.slug <> 'prueba-0027-a';
    n := n + 1;
    if r.escuela <> 'Prueba 0027 A' or r.idioma <> 'es' or r.motivo <> 'recordatorio_de_fichas'
       or r.datos ->> 'ronda' <> 'Ronda 0027' or (r.datos ->> 'plazo') is null
       or not (r.datos ->> 'ficha')::boolean then
      raise exception 'FALLO: un correo no trae lo necesario para armarlo';
    end if;
    if r.para = 'mama1-0027@ejemplo.cl' then
      if r.nombre <> 'mama1 0027' then
        raise exception 'FALLO: el correo no trae el nombre de la persona';
      end if;
      perform public.tarea_correos_marcar('clave-de-prueba-0027-0123456789abcdef', r.id, true);
    elsif r.para = 'papa1-0027@ejemplo.cl' then
      perform public.tarea_correos_marcar(
        'clave-de-prueba-0027-0123456789abcdef', r.id, false, 'smtp_rechazo');
    elsif r.para <> 'mama3-0027@ejemplo.cl' then
      raise exception 'FALLO: la tarea se llevo un correo para quien no era';
    end if;
  end loop;
  if n <> 3 then
    raise exception 'FALLO: la tarea se llevo % correos de la escuela y eran 3', n;
  end if;
end $$;
reset role;

do $$
declare
  c record;
  v_clave constant text := 'clave-de-prueba-0027-0123456789abcdef';
  v_a constant uuid := '27000000-0000-4000-8000-0000000000a1';
  v_mama1 constant uuid := '27000000-0000-4000-8000-000000000003';
  v_papa1 constant uuid := '27000000-0000-4000-8000-000000000005';
  v_mama3 constant uuid := '27000000-0000-4000-8000-000000000007';
begin
  select * into c from public.correos where perfil_id = v_mama1;
  if c.estado <> 'enviado' or c.enviado_en is null or c.intentos <> 1 or c.error is not null then
    raise exception 'FALLO: el correo enviado no quedo como enviado';
  end if;
  select * into c from public.correos where perfil_id = v_papa1;
  if c.estado <> 'pendiente' or c.error <> 'smtp_rechazo' or c.intentos <> 1 then
    raise exception 'FALLO: un envio que fallo una vez no volvio a la cola';
  end if;
  select * into c from public.correos where perfil_id = v_mama3;
  if c.estado <> 'enviando' or c.tomado_en is null then
    raise exception 'FALLO: un correo tomado y sin respuesta no quedo "enviando"';
  end if;

  -- Un correo que se quedo a medias vuelve a la cola a la media hora.
  update public.correos set tomado_en = now() - interval '31 minutes' where perfil_id = v_mama3;
  perform public.tarea_correos_tomar(v_clave, 200);
  if (select count(*) from public.correos
      where escuela_id = v_a and estado = 'enviando' and intentos = 2) <> 2 then
    raise exception 'FALLO: papa1 y mama3 no volvieron a salir en el segundo intento';
  end if;

  -- El mensaje del servidor de correo no se guarda: solo un codigo.
  perform public.tarea_correos_marcar(v_clave, x.id, false, 'Mailbox 550 de fulano@ejemplo.cl')
  from public.correos x where x.perfil_id = v_papa1;
  select * into c from public.correos where perfil_id = v_papa1;
  if c.estado <> 'pendiente' or c.error <> 'error' then
    raise exception 'FALLO: se guardo el mensaje del servidor de correo';
  end if;

  -- Al tercer intento fallido, se deja.
  perform public.tarea_correos_tomar(v_clave, 200);
  perform public.tarea_correos_marcar(v_clave, x.id, false, 'smtp_rechazo')
  from public.correos x where x.perfil_id = v_papa1;
  select * into c from public.correos where perfil_id = v_papa1;
  if c.estado <> 'fallido' or c.intentos <> 3 then
    raise exception 'FALLO: al tercer intento el correo no quedo fallido';
  end if;

  update public.correos set tomado_en = now() - interval '31 minutes' where perfil_id = v_mama3;
  perform public.tarea_correos_tomar(v_clave, 200);
  update public.correos set tomado_en = now() - interval '31 minutes' where perfil_id = v_mama3;
  perform public.tarea_correos_tomar(v_clave, 200);
  select * into c from public.correos where perfil_id = v_mama3;
  if c.estado <> 'fallido' or c.error <> 'sin_respuesta' then
    raise exception 'FALLO: un correo que nunca tuvo respuesta no quedo fallido';
  end if;

  -- Marcar dos veces no cambia nada: solo se marca lo que esta "enviando".
  perform public.tarea_correos_marcar(v_clave, x.id, true)
  from public.correos x where x.perfil_id = v_papa1;
  if (select estado from public.correos where perfil_id = v_papa1) <> 'fallido' then
    raise exception 'FALLO: se marco como enviado un correo que no estaba saliendo';
  end if;
end $$;


-- === Volver a recordar: a quien ya le llego hoy, no ======================

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"27000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
do $$
declare
  n integer;
begin
  n := public.recordar_fichas('27000000-0000-4000-8000-0000000000a1');
  if n <> 2 then
    raise exception 'FALLO: se esperaba reintentar con papa1 y mama3 (2) y salieron %', n;
  end if;
  if exists (select 1 from public.correos
             where perfil_id = '27000000-0000-4000-8000-000000000003' and estado = 'pendiente') then
    raise exception 'FALLO: mama1 recibe dos recordatorios el mismo dia';
  end if;
end $$;
reset role;

do $$
declare
  c record;
  n integer;
  v_clave constant text := 'clave-de-prueba-0027-0123456789abcdef';
  v_a constant uuid := '27000000-0000-4000-8000-0000000000a1';
  v_r1 constant uuid := '27000000-0000-4000-8000-000000000101';
  v_r2 constant uuid := '27000000-0000-4000-8000-000000000102';
  v_mama1 constant uuid := '27000000-0000-4000-8000-000000000003';
  v_papa1 constant uuid := '27000000-0000-4000-8000-000000000005';
  v_mama3 constant uuid := '27000000-0000-4000-8000-000000000007';
  v_gestion constant uuid := '27000000-0000-4000-8000-000000000006';
  v_hoy date := (now() at time zone 'America/Santiago')::date;
begin
  -- F3 se pone al dia antes de que salga su correo: se cancela.
  insert into public.confirmaciones_de_ficha (escuela_id, familia_id, confirmada_por, confirmada_en)
  values (v_a, '27000000-0000-4000-8000-0000000000f3', v_mama3, now());
  perform public.tarea_correos_tomar(v_clave, 200);
  if not exists (select 1 from public.correos where perfil_id = v_mama3 and estado = 'cancelado') then
    raise exception 'FALLO: se le iba a escribir a una familia que ya se puso al dia';
  end if;
  perform public.tarea_correos_marcar(v_clave, x.id, true)
  from public.correos x where x.perfil_id = v_papa1 and x.estado = 'enviando';
  if not exists (select 1 from public.correos where perfil_id = v_papa1 and estado = 'enviado') then
    raise exception 'FALLO: el reintento de papa1 no salio';
  end if;

  -- Un recordatorio que no pudo salir en su plazo vence.
  update public.correos set enviado_en = now() - interval '2 days'
  where perfil_id = v_mama1 and estado = 'enviado';
  perform set_config('request.jwt.claims',
    '{"sub":"27000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
  n := public.recordar_fichas(v_a);
  if n <> 1 then
    raise exception 'FALLO: dos dias despues, a mama1 se le puede volver a recordar (1) y salieron %', n;
  end if;
  update public.correos set vence_en = now() - interval '1 minute'
  where perfil_id = v_mama1 and estado = 'pendiente';
  perform public.tarea_correos_tomar(v_clave, 200);
  if not exists (select 1 from public.correos where perfil_id = v_mama1 and estado = 'vencido') then
    raise exception 'FALLO: un correo vencido salio igual';
  end if;

  -- Cambia la ronda antes de que salga: se cancela.
  n := public.recordar_fichas(v_a);
  if n <> 1 then
    raise exception 'FALLO: tras un correo vencido se esperaba 1 nuevo y salieron %', n;
  end if;
  insert into public.rondas_de_fichas (id, escuela_id, nombre, desde, recordar_cada_dias)
  values (v_r2, v_a, 'Ronda 0027 bis', v_hoy, 3);
  perform public.tarea_correos_tomar(v_clave, 200);
  if exists (select 1 from public.correos
             where escuela_id = v_a and estado in ('pendiente', 'enviando')) then
    raise exception 'FALLO: salio un recordatorio de una ronda que ya no rige';
  end if;

  -- === El recordatorio automatico =======================================

  -- La tarea no tiene sesion: lo que encola no es de nadie.
  perform set_config('request.jwt.claims', '', true);

  -- La ronda empezo hoy y recuerda cada 3 dias: todavia no.
  perform public.tarea_recordatorios(v_clave);
  if exists (select 1 from public.correos where escuela_id = v_a and referencia = v_r2) then
    raise exception 'FALLO: la tarea recordo el mismo dia en que empezo la ronda';
  end if;

  -- Tres dias despues: a quienes les falta (F1: mama1 y papa1).
  update public.rondas_de_fichas set desde = v_hoy - 3 where id = v_r2;
  perform public.tarea_recordatorios(v_clave);
  if (select count(*) from public.correos
      where escuela_id = v_a and referencia = v_r2 and estado = 'pendiente'
        and encolado_por is null and perfil_id in (v_mama1, v_papa1)) <> 2
     or (select count(*) from public.correos where escuela_id = v_a and referencia = v_r2) <> 2 then
    raise exception 'FALLO: la tarea no encolo los 2 recordatorios de la ronda';
  end if;

  -- La tarea corre dos veces: no duplica.
  perform public.tarea_recordatorios(v_clave);
  if (select count(*) from public.correos where escuela_id = v_a and referencia = v_r2) <> 2 then
    raise exception 'FALLO: la tarea duplico recordatorios';
  end if;

  -- Salieron ayer: hoy no. Salieron hace 4 dias: hoy si.
  update public.correos set estado = 'enviado', enviado_en = now() - interval '1 day'
  where escuela_id = v_a and referencia = v_r2;
  perform public.tarea_recordatorios(v_clave);
  if (select count(*) from public.correos where escuela_id = v_a and referencia = v_r2) <> 2 then
    raise exception 'FALLO: la tarea recordo de nuevo al dia siguiente, y la ronda dice cada 3';
  end if;
  update public.correos set enviado_en = now() - interval '4 days'
  where escuela_id = v_a and referencia = v_r2;
  perform public.tarea_recordatorios(v_clave);
  if (select count(*) from public.correos
      where escuela_id = v_a and referencia = v_r2 and estado = 'pendiente') <> 2 then
    raise exception 'FALLO: pasados los dias, la tarea no volvio a recordar';
  end if;

  -- El tope: a papa1 ya le llegaron 6 automaticos.
  update public.correos set estado = 'enviado', enviado_en = now() - interval '4 days'
  where escuela_id = v_a and referencia = v_r2 and estado = 'pendiente';
  insert into public.correos (escuela_id, perfil_id, motivo, referencia, estado, enviado_en, vence_en)
  select v_a, v_papa1, 'recordatorio_de_fichas', v_r2, 'enviado', now() - interval '5 days', now()
  from generate_series(1, 4);
  perform public.tarea_recordatorios(v_clave);
  if exists (select 1 from public.correos
             where perfil_id = v_papa1 and referencia = v_r2 and estado = 'pendiente') then
    raise exception 'FALLO: la tarea paso el tope de 6 recordatorios';
  end if;
  if not exists (select 1 from public.correos
                 where perfil_id = v_mama1 and referencia = v_r2 and estado = 'pendiente') then
    raise exception 'FALLO: el tope de una persona freno el recordatorio de otra';
  end if;

  -- === A quien no se le escribe =========================================

  -- Una cuenta suspendida: su correo pendiente se cancela.
  insert into app.cuentas_suspendidas (perfil_id, motivo) values (v_mama1, 'prueba 0027');
  perform public.tarea_correos_tomar(v_clave, 200);
  if not exists (select 1 from public.correos
                 where perfil_id = v_mama1 and referencia = v_r2 and estado = 'cancelado') then
    raise exception 'FALLO: se le iba a escribir a una cuenta suspendida';
  end if;

  -- Una cuenta de demostracion: nunca.
  insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion)
  values (v_papa1, v_a, 'prueba-0027', 'Prueba 0027', 'Cuenta de prueba');
  perform set_config('request.jwt.claims',
    '{"sub":"27000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
  n := public.recordar_fichas(v_a);
  if n <> 0 then
    raise exception 'FALLO: se encolaron % correos para cuentas suspendidas o de demostracion', n;
  end if;

  -- === Auditoria: el alta, sin contenido ================================

  if (select count(*) from public.auditoria
      where escuela_id = v_a and tabla = 'public.correos')
     <> (select count(*) from public.correos where escuela_id = v_a) then
    raise exception 'FALLO: no hay una fila de auditoria por cada correo encolado';
  end if;
  if exists (select 1 from public.auditoria
             where escuela_id = v_a and tabla = 'public.correos'
               and (operacion <> 'INSERT' or datos_despues is not null or datos_antes is not null)) then
    raise exception 'FALLO: la auditoria de correos guarda mas que el alta';
  end if;
  if not exists (select 1 from public.auditoria
                 where escuela_id = v_a and tabla = 'public.correos' and actor = v_gestion)
     or not exists (select 1 from public.auditoria
                    where escuela_id = v_a and tabla = 'public.correos' and actor is null) then
    raise exception 'FALLO: la auditoria no distingue lo que pidio una persona de lo que hizo la tarea';
  end if;

  -- === Lo viejo se borra =================================================

  n := (select count(*) from public.correos where escuela_id = v_a);
  update public.correos set created_at = now() - interval '181 days'
  where escuela_id = v_a and referencia = v_r1;
  perform public.tarea_correos_tomar(v_clave, 200);
  if exists (select 1 from public.correos where escuela_id = v_a and referencia = v_r1)
     or (select count(*) from public.correos where escuela_id = v_a) >= n then
    raise exception 'FALLO: los correos de mas de 180 dias siguen en la cola';
  end if;

  -- === Otra escuela, y borrar la escuela ================================

  if exists (select 1 from public.correos
             where escuela_id = '27000000-0000-4000-8000-0000000000b1') then
    raise exception 'FALLO: hay correos en una escuela que no pidio ninguno';
  end if;

  delete from public.escuelas where id = v_a;
  if exists (select 1 from public.correos where escuela_id = v_a) then
    raise exception 'FALLO: quedaron correos de una escuela borrada';
  end if;
end $$;

select 'OK: todas las pruebas de 0027 pasaron' as resultado;

rollback;
