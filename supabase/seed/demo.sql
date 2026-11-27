-- =====================================================================
-- Escuela de demostracion
--
-- Crea (o vuelve a crear desde cero) una escuela aparte, con slug `demo`,
-- llena de datos SINTETICOS para mostrar el sistema funcionando: ciclos,
-- grupos, maestras, familias, ninos, el ritmo de la semana publicado,
-- encuentros, acuerdos, aportes de todo el anio, campanas y comisiones.
--
-- Por que una escuela aparte: los datos inventados no se mezclan con los de
-- una escuela real (docs/PRIVACY.md), y se borra entera con el bloque de
-- limpieza del principio.
--
-- Todo es relativo a HOY: el ritmo publicado es el de esta semana y los
-- aportes llegan hasta este mes. Volver a correrlo refresca la demo.
--
-- Las personas son filas de auth.users SIN contrasena y con correos
-- @ejemplo.cl: existen para que haya nombres, nadie puede entrar con ellas.
--
-- La duena de la demo queda como administracion y ademas como apoderada de
-- dos ninos, para mostrar todas las vistas con una sola cuenta. Es la
-- persona indicada en `demo.duenio` o, si no se indica, la administracion
-- mas antigua del sistema.
--
-- Corre como postgres (sin RLS). Uso:
--   psql ... -f supabase/seed/demo.sql
--   o por la API de administracion de Supabase (POST /database/query).
--
-- Para borrar la demo: correr solo el bloque "Limpieza".
-- =====================================================================

-- ---------------------------------------------------------------------
-- Limpieza
-- ---------------------------------------------------------------------
do $$
declare
  v_demo uuid := (select id from public.escuelas where slug = 'demo');
begin
  if v_demo is not null then
    -- ninos antes que familias: su FK es `on delete restrict`.
    delete from public.ninos where escuela_id = v_demo;
    delete from public.auditoria where escuela_id = v_demo;
    delete from public.escuelas where id = v_demo;
  end if;
  delete from auth.users where email like '%.demo@ejemplo.cl';
end $$;


-- ---------------------------------------------------------------------
-- Carga
-- ---------------------------------------------------------------------
do $$
declare
  v_duenio  uuid := nullif(current_setting('demo.duenio', true), '')::uuid;
  v_hoy     date := (now() at time zone 'America/Santiago')::date;
  v_anio_n  int  := extract(year from v_hoy)::int;
  v_mes     date := date_trunc('month', v_hoy)::date;
  v_lunes   date := date_trunc('week', v_hoy)::date;
  v_esc     uuid;
  v_anio    uuid;
  v_inicio  date;
  v_fin     date;

  -- Personas sinteticas: id fijo, nombre.
  v_personas text[][] := array[
    ['01', 'Paula Rojas'],      ['02', 'Andrés Molina'],   ['03', 'Carolina Díaz'],
    ['11', 'Camila Soto'],      ['12', 'Rodrigo Rojas'],   ['13', 'Daniela Fuentes'],
    ['14', 'Ignacio Muñoz'],    ['15', 'Paz Vera'],        ['16', 'Marcela Contreras'],
    ['17', 'Felipe Herrera'],   ['18', 'Josefa Pino'],     ['19', 'Valentina Castillo'],
    ['20', 'Tomás Reyes']
  ];
  v_p text[];

  v_ciclo_jardin uuid; v_ciclo_basica uuid; v_ciclo_media uuid;
  v_g_semilla uuid; v_g_primero uuid; v_g_tercero uuid; v_g_quinto uuid;
  v_c_economia uuid; v_c_huerto uuid; v_c_construccion uuid; v_c_festividades uuid;
  v_tramos uuid[];
  v_familias uuid[];
  v_camp_techo uuid; v_camp_minga uuid;
  v_ev_jornada uuid;
  v_epoca uuid; v_ritmo uuid;
  v_nombres_epoca text[] := array[
    'Números y ritmo', 'Lengua materna', 'Formas', 'Naturaleza', 'Historias y leyendas',
    'Medida y proporción', 'El oficio de escribir', 'Geometría a mano alzada',
    'Cuentos del mundo', 'Los ciclos de la tierra', 'Cierre del año'
  ];
  v_cereal text[] := array['Arroz', 'Cebada', 'Mijo', 'Centeno', 'Avena'];
  i int; f int; s int;
  v_d date; v_h date; v_periodo date;
  v_monto numeric; v_horas numeric;
  v_semana date;

  -- Familias: nombre, tramo (1-5), y quien registra sus horas.
  v_fam_nombre text[] := array[
    'Tu familia (demo)', 'Soto Rojas', 'Fuentes Araya', 'Muñoz Vera',
    'Contreras Lagos', 'Herrera Pino', 'Castillo Mora', 'Reyes Tapia'];
  v_fam_tramo int[] := array[3, 2, 1, 4, 2, 5, 1, 3];
  v_fam_persona uuid[];
  v_u text := 'de000000-0000-4000-8000-0000000000';
begin
  if v_duenio is null then
    select m.perfil_id into v_duenio
    from public.membresias m
    where m.rol = 'administracion' and m.activa
    order by m.created_at limit 1;
  end if;
  if v_duenio is null then
    raise exception 'No hay una persona a quien dejar como duena de la demo';
  end if;

  -- La semana que ve una familia: desde el sabado, la siguiente.
  if extract(isodow from v_hoy) >= 6 then v_lunes := v_lunes + 7; end if;

  -- --- Personas ---
  foreach v_p slice 1 in array v_personas loop
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data,
                            created_at, updated_at)
    values ((v_u || v_p[1])::uuid, '00000000-0000-0000-0000-000000000000',
            'authenticated', 'authenticated',
            'persona' || v_p[1] || '.demo@ejemplo.cl',
            jsonb_build_object('nombre_completo', v_p[2]), now(), now());
  end loop;

  -- --- Escuela y membresias ---
  insert into public.escuelas (slug, nombre, pais, zona_horaria, idioma, moneda, hemisferio)
  values ('demo', 'Waldorf Kimün (demo)', 'CL', 'America/Santiago', 'es', 'CLP', 'sur')
  returning id into v_esc;

  insert into public.membresias (escuela_id, perfil_id, rol) values
    (v_esc, v_duenio, 'administracion'),
    (v_esc, v_duenio, 'familia'),
    (v_esc, (v_u || '01')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '02')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '03')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '03')::uuid, 'colegio_maestros');
  insert into public.membresias (escuela_id, perfil_id, rol)
  select v_esc, (v_u || n)::uuid, 'familia'
  from unnest(array['11','12','13','14','15','16','17','18','19','20']) n;

  -- --- Anio, epocas, minuta, festividades ---
  v_inicio := make_date(v_anio_n, 3, 2);
  v_fin    := make_date(v_anio_n, 12, 18);
  insert into public.anios_escolares (escuela_id, nombre, inicio, fin, activo)
  values (v_esc, v_anio_n::text, v_inicio, v_fin, true)
  returning id into v_anio;

  -- Bloques seguidos de cuatro semanas: siempre hay una epoca en curso.
  for i in 1 .. array_length(v_nombres_epoca, 1) loop
    v_d := v_inicio + (i - 1) * 28;
    exit when v_d > v_fin;
    insert into public.epocas (escuela_id, anio_id, nombre, orden, inicio, fin)
    values (v_esc, v_anio, v_nombres_epoca[i], i, v_d, least(v_d + 27, v_fin))
    returning id into v_epoca;

    insert into public.minutas (escuela_id, epoca_id, dia_semana, plato, notas)
    select v_esc, v_epoca, d, v_cereal[d], null from generate_series(1, 5) d;
  end loop;

  insert into public.festividades (escuela_id, anio_id, nombre, descripcion, fecha) values
    (v_esc, v_anio, 'Pascua de Resurrección', 'Fecha móvil.', make_date(v_anio_n, 4, 5)),
    (v_esc, v_anio, 'San Juan', 'Fuego de invierno.', make_date(v_anio_n, 6, 24)),
    (v_esc, v_anio, 'Fiesta de la primavera', 'Equinoccio de primavera.', make_date(v_anio_n, 9, 21)),
    (v_esc, v_anio, 'San Miguel', 'El valor y la fuerza interior.', make_date(v_anio_n, 9, 29)),
    (v_esc, v_anio, 'Martinmas', 'Fiesta de los faroles.', make_date(v_anio_n, 11, 11)),
    (v_esc, v_anio, 'Adviento', 'Espiral de adviento.', make_date(v_anio_n, 12, 1));

  -- --- Ciclos, grupos y maestras guia ---
  insert into public.ciclos (escuela_id, nombre, modalidad, acento, orden)
  values (v_esc, 'Grupo Semilla', 'jardin', 'salvia', 1) returning id into v_ciclo_jardin;
  insert into public.ciclos (escuela_id, nombre, modalidad, acento, orden)
  values (v_esc, 'Básica', 'escolar', 'ocre', 2) returning id into v_ciclo_basica;
  insert into public.ciclos (escuela_id, nombre, modalidad, acento, orden)
  values (v_esc, 'Media', 'escolar', 'arcilla', 3) returning id into v_ciclo_media;

  insert into public.grupos (escuela_id, nombre, anio_cohorte, ciclo_id)
  values (v_esc, 'Grupo Semilla', v_anio_n, v_ciclo_jardin) returning id into v_g_semilla;
  insert into public.grupos (escuela_id, nombre, anio_cohorte, ciclo_id)
  values (v_esc, '1° básico', v_anio_n, v_ciclo_basica) returning id into v_g_primero;
  insert into public.grupos (escuela_id, nombre, anio_cohorte, ciclo_id)
  values (v_esc, '3° básico', v_anio_n - 2, v_ciclo_basica) returning id into v_g_tercero;
  insert into public.grupos (escuela_id, nombre, anio_cohorte, ciclo_id)
  values (v_esc, '5° básico', v_anio_n - 4, v_ciclo_basica) returning id into v_g_quinto;

  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, desde) values
    (v_esc, v_g_semilla, (v_u || '01')::uuid, 'guia', v_inicio),
    (v_esc, v_g_tercero, (v_u || '02')::uuid, 'guia', v_inicio),
    (v_esc, v_g_quinto,  (v_u || '03')::uuid, 'guia', v_inicio);

  -- Una epoca propia de 3° basico, la que esta en curso.
  insert into public.epocas (escuela_id, anio_id, grupo_id, nombre, tema, orden, inicio, fin)
  values (v_esc, v_anio, v_g_tercero, 'Construcción y oficios',
          'De los cimientos al techo: cómo se hace una casa.', 1,
          greatest(v_inicio, v_lunes - 14), least(v_fin, v_lunes + 13));

  -- --- Familias y ninos ---
  v_familias := array[]::uuid[];
  for f in 1 .. 8 loop
    insert into public.familias (escuela_id, nombre, ingreso)
    values (v_esc, v_fam_nombre[f], v_inicio) returning id into v_epoca;
    v_familias := v_familias || v_epoca;
  end loop;

  insert into public.familia_miembros (escuela_id, familia_id, perfil_id, principal) values
    (v_esc, v_familias[1], v_duenio, true),
    (v_esc, v_familias[2], (v_u || '11')::uuid, true),
    (v_esc, v_familias[2], (v_u || '12')::uuid, false),
    (v_esc, v_familias[3], (v_u || '13')::uuid, true),
    (v_esc, v_familias[4], (v_u || '14')::uuid, true),
    (v_esc, v_familias[4], (v_u || '15')::uuid, false),
    (v_esc, v_familias[5], (v_u || '16')::uuid, true),
    (v_esc, v_familias[6], (v_u || '17')::uuid, true),
    (v_esc, v_familias[6], (v_u || '18')::uuid, false),
    (v_esc, v_familias[7], (v_u || '19')::uuid, true),
    (v_esc, v_familias[8], (v_u || '20')::uuid, true);

  v_fam_persona := array[
    v_duenio, (v_u || '11')::uuid, (v_u || '13')::uuid, (v_u || '14')::uuid,
    (v_u || '16')::uuid, (v_u || '17')::uuid, (v_u || '19')::uuid, (v_u || '20')::uuid];

  insert into public.ninos (escuela_id, familia_id, grupo_id, nombre, apellidos,
                            fecha_nacimiento, ingreso) values
    (v_esc, v_familias[1], v_g_semilla, 'Isidora', 'Demo',            make_date(v_anio_n - 5, 5, 14), v_inicio),
    (v_esc, v_familias[1], v_g_tercero, 'Mateo',   'Demo',            make_date(v_anio_n - 9, 8, 2),  v_inicio),
    (v_esc, v_familias[2], v_g_semilla, 'Amanda',  'Rojas Soto',      make_date(v_anio_n - 4, 2, 20), v_inicio),
    (v_esc, v_familias[2], v_g_tercero, 'Vicente', 'Rojas Soto',      make_date(v_anio_n - 9, 11, 3), v_inicio),
    (v_esc, v_familias[3], v_g_semilla, 'León',    'Fuentes Araya',   make_date(v_anio_n - 5, 9, 9),  v_inicio),
    (v_esc, v_familias[4], v_g_semilla, 'Emilia',  'Muñoz Vera',      make_date(v_anio_n - 4, 6, 27), v_inicio),
    (v_esc, v_familias[4], v_g_quinto,  'Gaspar',  'Muñoz Vera',      make_date(v_anio_n - 11, 1, 15), v_inicio),
    (v_esc, v_familias[5], v_g_tercero, 'Antonia', 'Contreras Lagos', make_date(v_anio_n - 9, 4, 8),  v_inicio),
    (v_esc, v_familias[6], v_g_tercero, 'Simón',   'Herrera Pino',    make_date(v_anio_n - 9, 7, 19), v_inicio),
    (v_esc, v_familias[6], v_g_quinto,  'Elisa',   'Herrera Pino',    make_date(v_anio_n - 11, 3, 30), v_inicio),
    (v_esc, v_familias[7], v_g_tercero, 'Maite',   'Castillo Mora',   make_date(v_anio_n - 8, 1, 11), v_inicio),
    (v_esc, v_familias[8], v_g_quinto,  'Lucas',   'Reyes Tapia',     make_date(v_anio_n - 11, 10, 5), v_inicio);

  -- Una invitacion sin aceptar, para que se vea en Familias.
  insert into public.invitaciones (escuela_id, rol, token_hash, creada_por, familia_id)
  values (v_esc, 'familia',
          encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'),
          v_duenio, v_familias[8]);

  -- --- Comisiones ---
  insert into public.comisiones (escuela_id, nombre, descripcion, ve_economia)
  values (v_esc, 'Economía', 'Aportes, presupuesto y proyección.', true)
  returning id into v_c_economia;
  insert into public.comisiones (escuela_id, nombre, descripcion)
  values (v_esc, 'Huerto', 'Huerta, compost y ciclo de la tierra.') returning id into v_c_huerto;
  insert into public.comisiones (escuela_id, nombre, descripcion)
  values (v_esc, 'Construcción', 'Mantención y obras de la escuela.') returning id into v_c_construccion;
  insert into public.comisiones (escuela_id, nombre, descripcion)
  values (v_esc, 'Festividades', 'Preparación de las fiestas del año.') returning id into v_c_festividades;

  insert into public.comision_miembros (escuela_id, comision_id, perfil_id, coordina) values
    (v_esc, v_c_economia,     (v_u || '11')::uuid, true),
    (v_esc, v_c_economia,     (v_u || '17')::uuid, false),
    (v_esc, v_c_huerto,       (v_u || '14')::uuid, true),
    (v_esc, v_c_huerto,       (v_u || '13')::uuid, false),
    (v_esc, v_c_huerto,       (v_u || '01')::uuid, false),
    (v_esc, v_c_construccion, (v_u || '12')::uuid, true),
    (v_esc, v_c_construccion, (v_u || '20')::uuid, false),
    (v_esc, v_c_festividades, (v_u || '19')::uuid, true),
    (v_esc, v_c_festividades, (v_u || '16')::uuid, false),
    (v_esc, v_c_festividades, (v_u || '03')::uuid, false);

  -- --- Tramos y acuerdos ---
  v_tramos := array[]::uuid[];
  for i in 1 .. 5 loop
    insert into public.tramos_aporte (escuela_id, anio_id, nombre, monto_sugerido,
                                      horas_sugeridas, orden)
    values (v_esc, v_anio,
            (array['Tramo A', 'Tramo B', 'Tramo C', 'Tramo D', 'Aporte solidario'])[i],
            (array[60000, 95000, 130000, 175000, 220000])[i], 4, i)
    returning id into v_epoca;
    v_tramos := v_tramos || v_epoca;
  end loop;

  for f in 1 .. 8 loop
    insert into public.acuerdos_aporte (escuela_id, familia_id, anio_id, tramo_id,
                                        monto_mensual, horas_mensuales, acordado_en)
    values (v_esc, v_familias[f], v_anio, v_tramos[v_fam_tramo[f]],
            (array[60000, 95000, 130000, 175000, 220000])[v_fam_tramo[f]], 4,
            -- La familia 8 llego a mitad de anio.
            case when f = 8 then make_date(v_anio_n, 7, 1) else v_inicio end);
  end loop;

  -- --- Campanas ---
  insert into public.campanas (escuela_id, anio_id, comision_id, nombre, descripcion,
                               meta_monto, inicio, fin)
  values (v_esc, v_anio, v_c_construccion, 'Techo del galpón',
          'Cambiar el techo antes de las lluvias del próximo invierno.',
          1500000, v_hoy - 45, v_hoy + 30)
  returning id into v_camp_techo;
  insert into public.campanas (escuela_id, anio_id, comision_id, nombre, descripcion,
                               meta_horas, inicio, fin)
  values (v_esc, v_anio, v_c_huerto, 'Minga de primavera',
          'Preparar los bancales y el invernadero.', 60, v_hoy - 30, v_hoy + 20)
  returning id into v_camp_minga;

  -- --- Aportes: de marzo (o el mes de llegada) al mes actual ---
  for f in 1 .. 8 loop
    v_monto := (array[60000, 95000, 130000, 175000, 220000])[v_fam_tramo[f]];
    v_periodo := case when f = 8 then make_date(v_anio_n, 7, 1) else date_trunc('month', v_inicio)::date end;

    while v_periodo <= least(v_mes, date_trunc('month', v_fin)::date) loop
      -- Dinero. Algunas familias con meses por completar, para que el panel
      -- muestre algo mas interesante que un cien por ciento.
      if not (f = 5 and v_periodo >= v_mes - interval '1 month')
         and not (f = 3 and extract(month from v_periodo) = 6)
         and not (f in (6, 8) and v_periodo = v_mes) then
        insert into public.aportes (escuela_id, familia_id, anio_id, moneda, monto, fecha,
                                    periodo, descripcion, estado, registrado_por)
        values (v_esc, v_familias[f], v_anio, 'dinero',
                case when f = 7 and v_periodo = v_mes then round(v_monto * 0.5) else v_monto end,
                least(v_periodo + 4, v_hoy), v_periodo, 'Transferencia', 'confirmado', v_duenio);
      end if;

      -- Horas: confirmadas en los meses pasados, casi siempre.
      if v_periodo < v_mes and (f + extract(month from v_periodo)::int) % 4 <> 0 then
        insert into public.aportes (escuela_id, familia_id, anio_id, moneda, horas, fecha,
                                    periodo, comision_id, descripcion, estado, registrado_por)
        values (v_esc, v_familias[f], v_anio, 'horas',
                4,
                v_periodo + 12, v_periodo,
                (array[v_c_huerto, v_c_construccion, v_c_festividades])[1 + (f % 3)],
                (array['Jornada de huerto', 'Arreglo de la cerca', 'Cocina de la fiesta'])[1 + (f % 3)],
                'confirmado', v_duenio);
      end if;

      v_periodo := (v_periodo + interval '1 month')::date;
    end loop;
  end loop;

  -- Horas de este mes: unas confirmadas, otras esperando a la administracion.
  insert into public.aportes (escuela_id, familia_id, anio_id, moneda, horas, fecha, periodo,
                              comision_id, campana_id, descripcion, estado, registrado_por) values
    (v_esc, v_familias[1], v_anio, 'horas', 3,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Bancales del invernadero', 'registrado', v_fam_persona[1]),
    (v_esc, v_familias[2], v_anio, 'horas', 4,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'registrado', v_fam_persona[2]),
    (v_esc, v_familias[4], v_anio, 'horas', 2.5, least(v_mes + 15, v_hoy), v_mes, v_c_festividades, null, 'Faroles para Martinmas', 'registrado', v_fam_persona[4]),
    (v_esc, v_familias[3], v_anio, 'horas', 4,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_duenio),
    (v_esc, v_familias[6], v_anio, 'horas', 6,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_duenio),
    (v_esc, v_familias[7], v_anio, 'horas', 4,   least(v_mes + 9, v_hoy),  v_mes, v_c_construccion, null, 'Pintura de la sala', 'confirmado', v_duenio),
    (v_esc, v_familias[8], v_anio, 'horas', 5,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_duenio),
    (v_esc, v_familias[5], v_anio, 'horas', 8,   least(v_mes + 3, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Compost y almácigos', 'confirmado', v_duenio);

  -- Donaciones a la campana del techo: no completan el acuerdo (0010).
  insert into public.aportes (escuela_id, familia_id, anio_id, moneda, monto, fecha, periodo,
                              campana_id, descripcion, estado, registrado_por) values
    (v_esc, v_familias[6], v_anio, 'dinero', 250000, v_hoy - 30, date_trunc('month', v_hoy - 30)::date, v_camp_techo, 'Donación', 'confirmado', v_duenio),
    (v_esc, v_familias[4], v_anio, 'dinero', 180000, v_hoy - 21, date_trunc('month', v_hoy - 21)::date, v_camp_techo, 'Donación', 'confirmado', v_duenio),
    (v_esc, v_familias[2], v_anio, 'dinero', 120000, v_hoy - 12, date_trunc('month', v_hoy - 12)::date, v_camp_techo, 'Rifa del curso', 'confirmado', v_duenio),
    (v_esc, v_familias[1], v_anio, 'dinero', 90000,  v_hoy - 5,  date_trunc('month', v_hoy - 5)::date,  v_camp_techo, 'Donación', 'confirmado', v_duenio);

  -- --- Encuentros ---
  insert into public.eventos (escuela_id, anio_id, tipo, titulo, descripcion, lugar, inicio,
                              requiere_inscripcion, cupo, publico)
  values (v_esc, v_anio, 'jornada', 'Jornada de huerto',
          'Traer guantes, sombrero y algo para compartir.', 'La huerta',
          ((v_lunes + 5) + time '10:00') at time zone 'America/Santiago', true, 30, true)
  returning id into v_ev_jornada;

  insert into public.eventos (escuela_id, anio_id, grupo_id, tipo, titulo, descripcion, lugar,
                              inicio, requiere_inscripcion, publico) values
    (v_esc, v_anio, null, 'asamblea', 'Asamblea de familias',
     'Cierre del año y calendario del próximo.', 'Sala grande',
     ((v_hoy + 9) + time '19:00') at time zone 'America/Santiago', false, true),
    (v_esc, v_anio, v_g_tercero, 'otro', 'Salida al aserradero',
     'Salida pedagógica de la época de oficios. Zapato cerrado y colación.', 'Aserradero El Totoral',
     ((v_hoy + 5) + time '09:00') at time zone 'America/Santiago', false, true),
    (v_esc, v_anio, null, 'festividad', 'Espiral de Adviento',
     'Al atardecer, en silencio. Cada niño enciende su vela.', 'Patio de los aromos',
     ((v_hoy + 12) + time '18:30') at time zone 'America/Santiago', false, true),
    (v_esc, v_anio, null, 'reunion_comision', 'Reunión de la comisión de economía',
     'Revisión del año y propuesta de tramos.', 'Oficina',
     ((v_hoy + 3) + time '18:30') at time zone 'America/Santiago', false, false);

  insert into public.evento_inscripciones (escuela_id, evento_id, perfil_id) values
    (v_esc, v_ev_jornada, v_duenio),
    (v_esc, v_ev_jornada, (v_u || '11')::uuid),
    (v_esc, v_ev_jornada, (v_u || '13')::uuid),
    (v_esc, v_ev_jornada, (v_u || '14')::uuid),
    (v_esc, v_ev_jornada, (v_u || '17')::uuid);

  -- --- Ritmo semanal: la semana pasada y esta publicadas, la proxima en borrador ---
  for s in -1 .. 1 loop
    v_semana := v_lunes + s * 7;

    -- Grupo Semilla (jardin)
    insert into public.ritmos_semanales (escuela_id, grupo_id, semana, tema, recordatorio,
                                         publicado_en, publicado_por)
    values (v_esc, v_g_semilla, v_semana,
            (array['La niña de los faroles', 'El enano de la raíz', 'La estrella que bajó al huerto'])[s + 2],
            'Botas de agua y una muda de ropa: el jueves vamos al bosque.',
            case when s <= 0 then now() - interval '2 days' end,
            case when s <= 0 then (v_u || '01')::uuid end)
    returning id into v_ritmo;

    insert into public.ritmo_dias (escuela_id, ritmo_id, dia_semana, actividad, alimento, nota) values
      (v_esc, v_ritmo, 1, 'Pintura con acuarela', null, null),
      (v_esc, v_ritmo, 2, 'Panificación', 'Pan amasado y cebada', 'Traer delantal.'),
      (v_esc, v_ritmo, 3, 'Huerto y compost', null, null),
      (v_esc, v_ritmo, 4, 'Paseo al bosque', null, 'Botas de agua y abrigo.'),
      (v_esc, v_ritmo, 5, 'Modelado con cera de abeja', 'Avena con manzana', null);

    -- 3° basico (escolar)
    insert into public.ritmos_semanales (escuela_id, grupo_id, semana, tema, recordatorio,
                                         publicado_en, publicado_por)
    values (v_esc, v_g_tercero, v_semana,
            (array['Los cimientos y los muros', 'El techo y los oficios de la madera', 'Nuestra casa en miniatura'])[s + 2],
            'El viernes se entrega el cuaderno de época.',
            case when s <= 0 then now() - interval '2 days' end,
            case when s <= 0 then (v_u || '02')::uuid end)
    returning id into v_ritmo;

    insert into public.ritmo_dias (escuela_id, ritmo_id, dia_semana, actividad, materias, nota) values
      (v_esc, v_ritmo, 1, 'Construcción y oficios: el carpintero', array['Euritmia', 'Inglés'], 'Cuaderno de época y lápices de cera.'),
      (v_esc, v_ritmo, 2, 'Construcción y oficios: medir con el cuerpo', array['Música', 'Tejido'], 'Flauta.'),
      (v_esc, v_ritmo, 3, 'Construcción y oficios: la techumbre', array['Huerto', 'Alemán'], 'Ropa para ensuciar.'),
      (v_esc, v_ritmo, 4, 'Construcción y oficios: visita del maestro techador', array['Euritmia', 'Pintura'], null),
      (v_esc, v_ritmo, 5, 'Construcción y oficios: dibujo de la casa', array['Música', 'Juegos'], 'Entrega del cuaderno de época.');
  end loop;

  raise notice 'Demo creada: escuela %, duena %', v_esc, v_duenio;
end $$;

select e.slug, e.nombre,
       (select count(*) from public.familias f where f.escuela_id = e.id) as familias,
       (select count(*) from public.ninos n where n.escuela_id = e.id) as ninos,
       (select count(*) from public.aportes a where a.escuela_id = e.id) as aportes,
       (select count(*) from public.ritmos_semanales r where r.escuela_id = e.id) as ritmos,
       (select count(*) from public.eventos v where v.escuela_id = e.id) as encuentros
from public.escuelas e where e.slug = 'demo';
