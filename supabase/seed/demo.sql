-- =====================================================================
-- Escuela de demostracion
--
-- Crea (o vuelve a crear desde cero) una escuela aparte, con slug `demo`,
-- llena de datos SINTETICOS para mostrar el sistema funcionando: ciclos,
-- grupos, maestras, familias, ninos, el ritmo de la semana publicado,
-- encuentros, acuerdos, aportes de todo el anio, campanas, comisiones e
-- informes de desarrollo de varios anios.
--
-- Por que una escuela aparte: los datos inventados no se mezclan con los de
-- una escuela real (docs/PRIVACY.md), y se borra entera con el bloque de
-- limpieza del principio.
--
-- Todo es relativo a HOY: el ritmo publicado es el de esta semana y los
-- aportes llegan hasta este mes. Volver a correrlo refresca la demo.
--
-- Las personas son filas de auth.users SIN contrasena y con correos
-- @ejemplo.cl: existen para que haya nombres. NINGUNA cuenta real pertenece
-- a la demo: quien la administra ve los correos de sus miembros, y la demo
-- es publica.
--
-- Seis de esas personas quedan anotadas en app.cuentas_demo (0014): son
-- las vistas con las que cualquiera entra desde /demostracion, sin usuario
-- ni contrasena. Volver a correr este archivo deshace lo que los visitantes
-- hayan cambiado.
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
    delete from public.auditoria where escuela_id = v_demo;
    delete from public.escuelas where id = v_demo;
  end if;
  -- Por id y no solo por correo: un visitante pudo cambiar el correo.
  delete from auth.users
  where email like '%.demo@ejemplo.cl'
     or id::text like 'de000000-0000-4000-8000-0000000000__';
end $$;


-- ---------------------------------------------------------------------
-- Carga
-- ---------------------------------------------------------------------
do $$
declare
  v_admin   uuid;
  v_hoy     date := (now() at time zone 'America/Santiago')::date;
  v_anio_n  int  := extract(year from v_hoy)::int;
  v_mes     date := date_trunc('month', v_hoy)::date;
  v_lunes   date := date_trunc('week', v_hoy)::date;
  v_esc     uuid;
  v_tipo    uuid;
  v_texto   uuid;
  v_anio    uuid;
  v_inicio  date;
  v_fin     date;

  -- Personas sinteticas: id fijo, nombre.
  v_personas text[][] := array[
    ['00', 'Elena Sanhueza'],
    ['01', 'Paula Rojas'],      ['02', 'Andrés Molina'],   ['03', 'Carolina Díaz'],
    ['04', 'Javiera Campos'],   ['05', 'Verónica Alarcón'], ['06', 'Tomás Riquelme'],
    ['07', 'Rosa Espinoza'],    ['08', 'Isabel Navarro'],  ['09', 'Matías Leiva'],
    ['10', 'Francisca Vidal'],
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
    'Vidal Ortiz', 'Soto Rojas', 'Fuentes Araya', 'Muñoz Vera',
    'Contreras Lagos', 'Herrera Pino', 'Castillo Mora', 'Reyes Tapia'];
  v_fam_tramo int[] := array[3, 2, 1, 4, 2, 5, 1, 3];
  v_fam_persona uuid[];
  v_mateo uuid; v_isidora uuid; v_vicente uuid; v_antonia uuid; v_inf uuid;
  v_u text := 'de000000-0000-4000-8000-0000000000';
begin
  v_admin := (v_u || '00')::uuid;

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
    -- Dos administradoras master, como pide la regla de la escuela (0016).
    (v_esc, v_admin, 'admin_master'),
    (v_esc, (v_u || '05')::uuid, 'admin_master'),
    (v_esc, (v_u || '06')::uuid, 'gestion'),
    (v_esc, (v_u || '07')::uuid, 'secretaria'),
    (v_esc, (v_u || '08')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '09')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '04')::uuid, 'maestro_especialidad'),
    (v_esc, (v_u || '01')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '02')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '03')::uuid, 'maestro_guia'),
    (v_esc, (v_u || '03')::uuid, 'colegio_maestros');
  insert into public.membresias (escuela_id, perfil_id, rol)
  select v_esc, (v_u || n)::uuid, 'familia'
  from unnest(array['10','11','12','13','14','15','16','17','18','19','20']) n;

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
  -- Un grupo multigrado: reune dos niveles con una sola maestra principal.
  insert into public.grupos (escuela_id, nombre, anio_cohorte, ciclo_id, niveles)
  values (v_esc, '5° y 6° básico', v_anio_n - 4, v_ciclo_basica, array['5°', '6°'])
  returning id into v_g_quinto;

  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, desde) values
    (v_esc, v_g_semilla, (v_u || '01')::uuid, 'guia', v_inicio),
    (v_esc, v_g_tercero, (v_u || '02')::uuid, 'guia', v_inicio),
    (v_esc, v_g_quinto,  (v_u || '03')::uuid, 'guia', v_inicio);
  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, materia, desde)
  values (v_esc, v_g_tercero, (v_u || '04')::uuid, 'especialidad', 'Música', v_inicio);
  -- El equipo del grupo (0016): otra maestra del curso y un reemplazo con termino.
  insert into public.grupo_maestros (escuela_id, grupo_id, perfil_id, tipo, desde, hasta) values
    (v_esc, v_g_tercero, (v_u || '08')::uuid, 'curso', v_inicio, null),
    (v_esc, v_g_semilla, (v_u || '09')::uuid, 'reemplazo', v_hoy - 3, v_hoy + 18);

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
    (v_esc, v_familias[1], (v_u || '10')::uuid, true),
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
    (v_u || '10')::uuid, (v_u || '11')::uuid, (v_u || '13')::uuid, (v_u || '14')::uuid,
    (v_u || '16')::uuid, (v_u || '17')::uuid, (v_u || '19')::uuid, (v_u || '20')::uuid];

  insert into public.ninos (escuela_id, familia_id, grupo_id, nombre, apellidos,
                            fecha_nacimiento, ingreso) values
    (v_esc, v_familias[1], v_g_semilla, 'Isidora', 'Vidal Ortiz',     make_date(v_anio_n - 5, 5, 14), v_inicio),
    (v_esc, v_familias[1], v_g_tercero, 'Mateo',   'Vidal Ortiz',     make_date(v_anio_n - 9, 8, 2),  v_inicio),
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
          v_admin, v_familias[8]);

  -- --- Consentimientos y compromisos (0021) ---
  -- Textos inventados para la demostracion: los de una escuela real los
  -- escribe la escuela y los revisa un abogado.

  -- La lista del curso existe porque la escuela la pide. Aceptaron todas
  -- menos una (Castillo Mora); Reyes Tapia todavia no responde.
  insert into public.tipos_consentimiento (escuela_id, nombre, descripcion, efecto, orden)
  values (v_esc, 'Lista del curso',
          'Que las familias del mismo curso vean el nombre de tu hijo y el tuyo.',
          'lista_del_curso', 1)
  returning id into v_tipo;
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (v_esc, v_tipo,
          'Texto de ejemplo de la demostración. Autorizo a que el nombre de mis hijos y el de sus apoderados aparezcan en la lista del curso, visible solo para las familias del mismo grupo. No se comparten teléfonos ni correos. Puedo cambiar esta respuesta cuando quiera.')
  returning id into v_texto;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por, respondido_en)
  select v_esc, v_familias[g], v_tipo, v_texto, g <> 7, v_fam_persona[g],
         now() - make_interval(days => 40 - g)
  from generate_series(1, 7) as g;

  -- Uso de imagen: respuestas repartidas, una en papel.
  insert into public.tipos_consentimiento (escuela_id, nombre, descripcion, orden)
  values (v_esc, 'Uso de imagen',
          'Fotos de actividades de la escuela en su sitio y sus redes.', 2)
  returning id into v_tipo;
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (v_esc, v_tipo,
          'Texto de ejemplo de la demostración. Autorizo a la escuela a publicar en su sitio y en sus redes fotografías de actividades en las que aparezcan mis hijos, sin su nombre. Puedo retirar esta autorización cuando quiera; lo ya publicado se retira a pedido.')
  returning id into v_texto;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por, respondido_en)
  select v_esc, v_familias[g], v_tipo, v_texto, g not in (2, 5), v_fam_persona[g],
         now() - make_interval(days => 38 - g)
  from generate_series(1, 5) as g;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, medio,
                                      respondido_por, respondido_en, fecha_del_papel)
  values (v_esc, v_familias[6], v_tipo, v_texto, true, 'papel', v_admin, now() - interval '20 days', v_hoy - 24);

  -- Salidas pedagogicas: la familia de la vista "Familia" la tiene pendiente.
  insert into public.tipos_consentimiento (escuela_id, nombre, descripcion, orden)
  values (v_esc, 'Salidas pedagógicas',
          'Caminatas y visitas dentro de la comuna, en horario de clases.', 3)
  returning id into v_tipo;
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (v_esc, v_tipo,
          'Texto de ejemplo de la demostración. Autorizo a que mis hijos participen en las salidas pedagógicas del año dentro de la comuna, acompañados por su maestra. La escuela avisa cada salida con anticipación.')
  returning id into v_texto;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por, respondido_en)
  select v_esc, v_familias[g], v_tipo, v_texto, true, v_fam_persona[g],
         now() - make_interval(days => 30 - g)
  from generate_series(2, 6) as g;

  -- Un compromiso: solo se acepta.
  insert into public.tipos_consentimiento (escuela_id, nombre, descripcion, es_compromiso, orden)
  values (v_esc, 'Compromisos de la familia',
          'Lo que la familia y la escuela se comprometen a cuidar durante el año.', true, 4)
  returning id into v_tipo;
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (v_esc, v_tipo,
          'Texto de ejemplo de la demostración. Leímos los acuerdos de convivencia de la escuela y nos comprometemos a participar en las reuniones de curso, a cumplir el acuerdo de aporte de nuestra familia y a cuidar el ritmo de sueño y de pantallas de nuestros hijos.')
  returning id into v_texto;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por, respondido_en)
  select v_esc, v_familias[g], v_tipo, v_texto, true, v_fam_persona[g],
         now() - make_interval(days => 35 - g)
  from generate_series(1, 5) as g;

  -- --- Fichas de familia (0023) ---
  -- Las familias 2 a 6 la completaron; la 1 (la de la vista "Familia") la
  -- tiene a medias, para que quien recorre la demo la termine; 7 y 8, nada.
  -- Los telefonos son inventados, como todo lo demas.
  update public.familia_miembros fm
  set relacion = x.relacion
  from (values ('11', 'madre'), ('12', 'padre'), ('13', 'madre'), ('14', 'padre'),
               ('15', 'madre'), ('16', 'madre'), ('17', 'padre'), ('18', 'madre')) as x(n, relacion)
  where fm.escuela_id = v_esc and fm.perfil_id = (v_u || x.n)::uuid;

  update public.perfiles pf
  set telefono = '+56 9 5550 01' || x.n
  from unnest(array['11', '12', '13', '14', '16', '17', '18']) as x(n)
  where pf.id = (v_u || x.n)::uuid;

  insert into public.familia_contactos
    (escuela_id, familia_id, nombre, relacion, telefono, puede_retirar, es_emergencia)
  values
    (v_esc, v_familias[1], 'Rosa Ortiz',      'abuela',  '+56 9 5550 0201', true,  true),
    (v_esc, v_familias[2], 'Elena Soto',      'abuela',  '+56 9 5550 0202', true,  true),
    (v_esc, v_familias[2], 'Matías Rojas',    'tío',     null,              true,  false),
    (v_esc, v_familias[3], 'Carmen Araya',    'abuela',  '+56 9 5550 0203', true,  true),
    (v_esc, v_familias[4], 'Andrea Vera',     'tía',     '+56 9 5550 0204', false, true),
    (v_esc, v_familias[5], 'Hugo Lagos',      'abuelo',  '+56 9 5550 0205', true,  true),
    (v_esc, v_familias[5], 'Verónica Pérez',  'vecina',  null,              true,  false),
    (v_esc, v_familias[6], 'Sofía Pino',      'tía',     '+56 9 5550 0206', true,  true);

  insert into public.confirmaciones_de_ficha (escuela_id, familia_id, medio, confirmada_por, confirmada_en)
  select v_esc, v_familias[g], 'en_linea', v_fam_persona[g], now() - make_interval(days => 30 - g)
  from generate_series(2, 5) as g;
  insert into public.confirmaciones_de_ficha (escuela_id, familia_id, medio, confirmada_por, confirmada_en)
  values (v_esc, v_familias[6], 'papel', v_admin, now() - interval '18 days');

  -- --- Salud y cuidado (0024) ---
  -- El consentimiento que enciende el modulo. Lo aceptan las familias 1 a 6,
  -- menos la 5: asi la vista de emergencia muestra tambien el caso "no autorizo".
  insert into public.tipos_consentimiento (escuela_id, nombre, descripcion, efecto, orden)
  values (v_esc, 'Datos de salud y cuidado',
          'Alergias y tratamientos, para que el equipo del curso sepa cómo cuidar a tu hijo.',
          'cuidado', 5)
  returning id into v_tipo;
  insert into public.textos_consentimiento (escuela_id, tipo_id, texto)
  values (v_esc, v_tipo,
          'Texto de ejemplo de la demostración. Autorizo a la escuela a registrar las alergias, los tratamientos y los cuidados que yo anote sobre mis hijos, para que el equipo de su curso y la administración sepan cómo cuidarlos. No se usan para nada más. Puedo corregirlos, borrarlos o retirar esta autorización cuando quiera.')
  returning id into v_texto;
  insert into public.consentimientos (escuela_id, familia_id, tipo_id, texto_id, otorgado, respondido_por, respondido_en)
  select v_esc, v_familias[g], v_tipo, v_texto, true, v_fam_persona[g],
         now() - make_interval(days => 28 - g)
  from generate_series(1, 6) as g
  where g <> 5;

  insert into public.antecedentes_de_cuidado
    (escuela_id, nino_id, clase, descripcion, que_hacer, hasta, registrado_por)
  select v_esc, n.id, x.clase, x.descripcion, x.que_hacer, x.hasta, v_fam_persona[x.fam]
  from (values
    ('Mateo',   1, 'alergia',     'Picadura de abeja',
     'Lleva un autoinyector en el bolsillo delantero de su mochila. Aplicarlo en el muslo y llamar a su mamá.', null::date),
    ('Vicente', 2, 'cuidado',     'Usa inhalador antes de correr',
     'Está en su mochila. Dos inhalaciones antes de educación física o de juegos intensos.', null),
    ('León',    3, 'alergia',     'Maní y frutos secos',
     'No comparte colaciones. Si come por error: antihistamínico de su mochila y llamar de inmediato.', null),
    ('Simón',   6, 'cuidado',     'Usa lentes',
     'Se los saca para jugar: van en su estuche, no en el bolsillo.', null),
    ('Simón',   6, 'tratamiento', 'Antibiótico después del almuerzo',
     'Una cucharada medida. El frasco queda en la cocina, con su nombre.', v_hoy + 4)
  ) as x(nombre, fam, clase, descripcion, que_hacer, hasta)
  join public.ninos n on n.escuela_id = v_esc and n.nombre = x.nombre;

  -- Confirmaron: todos los ninos de las familias 2, 3, 4 y 6, y Mateo. A
  -- Isidora le falta, para que quien recorre la demo confirme "nada que anotar".
  insert into public.confirmaciones_de_cuidado (escuela_id, nino_id, medio, confirmada_por, confirmada_en)
  select v_esc, n.id, 'en_linea', v_fam_persona[g], now() - make_interval(days => 26 - g)
  from generate_series(1, 6) as g
  join public.ninos n on n.escuela_id = v_esc and n.familia_id = v_familias[g]
  where g in (2, 3, 4, 6) or n.nombre = 'Mateo';

  -- --- Avance de fichas (0025) ---
  -- Una ronda abierta hace 27 dias: la familia 2 habia confirmado su ficha
  -- el dia anterior y le toca revisarla; las demas confirmaron dentro.
  insert into public.rondas_de_fichas (escuela_id, nombre, desde, plazo)
  values (v_esc, 'Fichas ' || (extract(year from current_date)::int + 1),
          current_date - 27, current_date + 30);

  -- --- Perfil del nino: carpetas enlazadas (0026) ---
  -- Direcciones de ejemplo: no llevan a ninguna carpeta real.
  insert into public.enlaces_de_nino (escuela_id, nino_id, seccion, titulo, url)
  select v_esc, n.id, e.seccion, e.titulo, 'https://example.org/carpetas/' || e.ruta
  from public.ninos n
  join (values
    ('Mateo', 'administrativa', 'Carpeta de matrícula',         'matricula-mateo'),
    ('Mateo', 'pedagogica',     'Cuadernos de época',           'cuadernos-mateo'),
    ('Simón', 'administrativa', 'Carpeta de matrícula',         'matricula-simon'),
    ('Simón', 'pedagogica',     'Informes de años anteriores',  'informes-simon')
  ) as e(nombre, seccion, titulo, ruta) on e.nombre = n.nombre
  where n.escuela_id = v_esc;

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
                least(v_periodo + 4, v_hoy), v_periodo, 'Transferencia', 'confirmado', v_admin);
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
                'confirmado', v_admin);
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
    (v_esc, v_familias[3], v_anio, 'horas', 4,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_admin),
    (v_esc, v_familias[6], v_anio, 'horas', 6,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_admin),
    (v_esc, v_familias[7], v_anio, 'horas', 4,   least(v_mes + 9, v_hoy),  v_mes, v_c_construccion, null, 'Pintura de la sala', 'confirmado', v_admin),
    (v_esc, v_familias[8], v_anio, 'horas', 5,   least(v_mes + 8, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Minga de primavera', 'confirmado', v_admin),
    (v_esc, v_familias[5], v_anio, 'horas', 8,   least(v_mes + 3, v_hoy),  v_mes, v_c_huerto, v_camp_minga, 'Compost y almácigos', 'confirmado', v_admin);

  -- Donaciones a la campana del techo: no completan el acuerdo (0010).
  insert into public.aportes (escuela_id, familia_id, anio_id, moneda, monto, fecha, periodo,
                              campana_id, descripcion, estado, registrado_por) values
    (v_esc, v_familias[6], v_anio, 'dinero', 250000, v_hoy - 30, date_trunc('month', v_hoy - 30)::date, v_camp_techo, 'Donación', 'confirmado', v_admin),
    (v_esc, v_familias[4], v_anio, 'dinero', 180000, v_hoy - 21, date_trunc('month', v_hoy - 21)::date, v_camp_techo, 'Donación', 'confirmado', v_admin),
    (v_esc, v_familias[2], v_anio, 'dinero', 120000, v_hoy - 12, date_trunc('month', v_hoy - 12)::date, v_camp_techo, 'Rifa del curso', 'confirmado', v_admin),
    (v_esc, v_familias[1], v_anio, 'dinero', 90000,  v_hoy - 5,  date_trunc('month', v_hoy - 5)::date,  v_camp_techo, 'Donación', 'confirmado', v_admin);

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
    (v_esc, v_ev_jornada, (v_u || '10')::uuid),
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

  -- --- Informes de desarrollo: la historia de varios anios ---
  select n.id into v_mateo   from public.ninos n where n.escuela_id = v_esc and n.nombre = 'Mateo';
  select n.id into v_isidora from public.ninos n where n.escuela_id = v_esc and n.nombre = 'Isidora';
  select n.id into v_vicente from public.ninos n where n.escuela_id = v_esc and n.nombre = 'Vicente';
  select n.id into v_antonia from public.ninos n where n.escuela_id = v_esc and n.nombre = 'Antonia';

  -- Mateo: de 1° a 3° basico. Los anios anteriores no tienen anio escolar
  -- cargado en la demo, pero el informe guarda el curso en que estaba.
  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido, estado, emitido_en, compartido_en) values
    (v_esc, v_mateo, v_g_tercero, '1° básico', null, (v_u || '02')::uuid,
     'Informe de fin de año', make_date(v_anio_n - 2, 12, 10),
     E'Mateo llegó a primero con una curiosidad tranquila. Los primeros meses observaba mucho antes de sumarse; hacia el invierno ya era de los primeros en ofrecerse para repartir los cuadernos.\n\nEn la época de las letras encontró su ritmo dibujando: la M de la montaña fue suya durante semanas. Cuenta con soltura hasta cien y disfruta los juegos de palmas con números.\n\nEn el patio busca a uno o dos compañeros y construye. Le cuesta todavía pedir ayuda cuando algo no resulta. Es un buen punto para acompañar en segundo.',
     'compartido', make_date(v_anio_n - 2, 12, 10), make_date(v_anio_n - 2, 12, 12)),
    (v_esc, v_mateo, v_g_tercero, '2° básico', null, (v_u || '02')::uuid,
     'Informe de mitad de año', make_date(v_anio_n - 1, 7, 5),
     E'Este semestre Mateo ha ganado en palabra. Levanta la mano, cuenta lo que vio el fin de semana y escucha a los demás con atención.\n\nLas fábulas le han gustado especialmente: recuerda los relatos con detalle y los vuelve a contar con sus propias palabras. En las tablas de multiplicar avanza seguro con la del dos y la del cinco.\n\nSeguimos trabajando la paciencia con su propio trabajo: quiere que el dibujo quede perfecto a la primera.',
     'compartido', make_date(v_anio_n - 1, 7, 5), make_date(v_anio_n - 1, 7, 8)),
    (v_esc, v_mateo, v_g_tercero, '2° básico', null, (v_u || '02')::uuid,
     'Informe de fin de año', make_date(v_anio_n - 1, 12, 12),
     E'Mateo cierra segundo con mucha más soltura que como lo empezó. Pide ayuda cuando la necesita, y también la ofrece.\n\nLee en voz alta frases completas y escribe con letra clara. En euritmia encontró un gusto nuevo por el movimiento en grupo.\n\nPara tercero, la época de oficios y construcción le va a venir muy bien: le gusta hacer con las manos y ver el resultado.',
     'compartido', make_date(v_anio_n - 1, 12, 12), make_date(v_anio_n - 1, 12, 15));

  -- Este anio: un informe corregido (dos versiones), para mostrar el reemplazo.
  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido, estado, emitido_en, compartido_en)
  values (v_esc, v_mateo, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Informe de mitad de año', make_date(v_anio_n, 7, 3),
     E'Tercero ha sido un año de manos a la obra, y Mateo lo ha tomado con entusiasmo.\n\nEn la época de medidas descubrió que su propio cuerpo sirve para medir: pasó días midiendo la sala en pies y en codos.',
     'compartido', make_date(v_anio_n, 7, 3), make_date(v_anio_n, 7, 4))
  returning id into v_inf;

  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido, estado, version, reemplaza_a, emitido_en, compartido_en)
  values (v_esc, v_mateo, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Informe de mitad de año', make_date(v_anio_n, 7, 3),
     E'Tercero ha sido un año de manos a la obra, y Mateo lo ha tomado con entusiasmo.\n\nEn la época de medidas descubrió que su propio cuerpo sirve para medir: pasó días midiendo la sala en pies y en codos. En el huerto se ha hecho cargo del compost con una constancia que sorprende.\n\nEn lo social ha dado un paso grande: este semestre medió en un par de discusiones del patio sin que nadie se lo pidiera.',
     'compartido', 2, v_inf, make_date(v_anio_n, 7, 10), make_date(v_anio_n, 7, 10));

  -- Emitido y sin compartir: para mostrar el paso de compartir con la familia.
  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido, estado, emitido_en)
  values
    (v_esc, v_mateo, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Época de construcción y oficios', v_hoy - 3,
     E'Durante la época de oficios Mateo ha estado en su elemento. Levantó junto a dos compañeros una pared de adobe en miniatura y fue quien propuso mojar la paja antes de mezclarla.\n\nEn la visita al aserradero hizo las preguntas más precisas del grupo. Su cuaderno de época está completo y cuidado.',
     'emitido', now() - interval '3 days'),
    (v_esc, v_antonia, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Época de construcción y oficios', v_hoy - 3,
     E'Antonia ha vivido esta época con mucha delicadeza en los detalles. Su maqueta de la casa tiene hasta las cortinas.\n\nLe ha costado el trabajo en grupo cuando las ideas de los demás no calzan con la suya; lo hemos conversado y va encontrando la forma.',
     'emitido', now() - interval '3 days');

  -- Un borrador del maestro guia, para mostrar como se escribe y se emite.
  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido)
  values (v_esc, v_vicente, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Informe de fin de año', v_hoy,
     E'Vicente cierra tercero como lo empezó: con las manos en la obra. ');

  -- Isidora, en el jardin.
  insert into public.informes_desarrollo (escuela_id, nino_id, grupo_id, grupo_nombre, anio_id,
      autor_id, titulo, fecha, contenido, estado, emitido_en, compartido_en) values
    (v_esc, v_isidora, v_g_semilla, 'Grupo Semilla', null, (v_u || '01')::uuid,
     'Informe de fin de año', make_date(v_anio_n - 1, 12, 11),
     E'Isidora llegó al jardín de la mano y se fue despidiendo sola desde la puerta. Ese es el camino de su primer año.\n\nEn el juego libre prefiere la casita y la cocina de barro. Canta las rondas completas y le gusta ser quien reparte el pan los martes.',
     'compartido', make_date(v_anio_n - 1, 12, 11), make_date(v_anio_n - 1, 12, 14)),
    (v_esc, v_isidora, v_g_semilla, 'Grupo Semilla', v_anio, (v_u || '01')::uuid,
     'Informe de mitad de año', make_date(v_anio_n, 7, 2),
     E'Este año Isidora juega más con otros que al lado de otros. Ha armado con Amanda y León una pandilla que construye refugios en el bosque.\n\nEscucha el cuento sin moverse y después lo juega durante días. En la pintura con acuarela se queda mirando cómo se encuentran los colores.',
     'compartido', make_date(v_anio_n, 7, 2), make_date(v_anio_n, 7, 4)),
    (v_esc, v_vicente, v_g_tercero, '3° básico', v_anio, (v_u || '02')::uuid,
     'Informe de mitad de año', make_date(v_anio_n, 7, 3),
     E'Vicente es el motor del grupo en el trabajo físico. En el huerto y en la construcción lidera con el ejemplo.\n\nEn la escritura necesita todavía más calma: las ideas le llegan más rápido que la mano.',
     'compartido', make_date(v_anio_n, 7, 3), make_date(v_anio_n, 7, 4));

  -- --- Asistente (0028) ---
  -- Encendido con un tope bajo: la demo es publica y no puede ser un chat
  -- gratis. Los documentos son inventados, como todo en esta escuela.
  insert into public.asistente_de_escuela (escuela_id, activo, tope_mensual)
  values (v_esc, true, 150);

  insert into public.documentos_del_asistente (escuela_id, titulo, contenido) values
    (v_esc, 'Acuerdos de convivencia (ejemplo)',
     E'Documento de ejemplo de la escuela de demostración. No es de ninguna escuela real.\n\nLlegada y salida. La puerta abre a las 8:00 y la ronda de la mañana empieza a las 8:30. A los niños los retira solo quien figura en la ficha de la familia; si un día viene otra persona, la familia avisa antes a la maestra del grupo.\n\nPantallas. La escuela pide a las familias que los niños del jardín y de los primeros años no usen pantallas en los días de clase. En la escuela no hay teléfonos a la vista de los niños: quien necesita atender una llamada sale al estacionamiento.\n\nColación. Cada grupo comparte una colación que preparan las familias por turno, según la minuta de la semana. No se traen golosinas ni envasados.\n\nRopa. Ropa cómoda, que se pueda ensuciar, y sin personajes ni marcas grandes. En invierno, botas de agua y una muda en el casillero.\n\nCumpleaños. Se celebran en la sala, con el relato del cumpleaños que prepara la maestra. La familia trae un queque sencillo; no se reparten sorpresas.\n\nConflictos. Lo que pasa entre niños se conversa primero con la maestra del grupo. Si hace falta, ella lo lleva al colegio de maestros. No se resuelve en el grupo de WhatsApp del curso.'),
    (v_esc, 'Cómo celebramos las festividades (ejemplo)',
     E'Documento de ejemplo de la escuela de demostración. No es de ninguna escuela real.\n\nSan Juan (junio). Es la fiesta del invierno en el sur. Se celebra al atardecer con una fogata en el patio, que encienden los maestros. Cada grupo trae un canto. Las familias traen sopa para compartir y su propio tazón. No se usan vasos desechables.\n\nFiesta de los faroles (julio). Cada niño hace su farol en la sala durante las dos semanas previas. La caminata sale a las 18:00 desde el portón, en silencio y cantando, y termina en el huerto. Se pide no usar linternas ni sacar fotos durante la caminata.\n\nMicael (septiembre). La fiesta del coraje. Los grupos de básica preparan pruebas de valentía en el bosque; el jardín hornea el pan del dragón. La comisión de festividades arma el recorrido el sábado anterior y necesita ocho familias.\n\nAdviento (diciembre). El primer lunes de diciembre se camina la espiral de Adviento, grupo por grupo, en la sala grande a oscuras. Las familias del jardín acompañan; las de básica no entran.\n\nQuién organiza. Cada festividad tiene un maestro a cargo, que nombra el colegio de maestros en marzo, y cuenta con la comisión de festividades para el montaje. Las horas de trabajo en una festividad cuentan como horas de aporte de la familia.');

  -- --- Las vistas publicas de la demostracion (0014) ---
  -- Lo que lee quien llega a /demostracion. Cada una es una cuenta sintetica
  -- que solo pertenece a esta escuela.
  insert into app.cuentas_demo (perfil_id, escuela_id, papel, etiqueta, descripcion, orden) values
    (v_admin, v_esc, 'administracion', 'Administrador máster',
     'Todo lo de gestión: familias, cursos y su equipo, acuerdos y aportes, miembros y roles, respaldo. No ve los informes de desarrollo.', 1),
    ((v_u || '06')::uuid, v_esc, 'gestion', 'Gestión',
     'Configura el año, los grupos, las comisiones y las campañas, y consulta familias y contactos. No ve la economía.', 2),
    ((v_u || '07')::uuid, v_esc, 'secretaria', 'Secretaría',
     'Consulta familias, niños, contactos y miembros. No modifica nada ni ve la economía.', 3),
    ((v_u || '02')::uuid, v_esc, 'maestro', 'Maestro de 3° básico',
     'Publica el ritmo de la semana de su curso y escribe, emite y comparte los informes de sus niños.', 4),
    ((v_u || '10')::uuid, v_esc, 'familia', 'Familia',
     'La semana de sus dos hijos, la lista del curso, los informes que les compartieron y su aporte.', 5),
    ((v_u || '11')::uuid, v_esc, 'comision-economia', 'Comisión de Economía',
     'Una apoderada que integra la comisión: además de lo de su familia, ve el panel económico, sin nombres de familias.', 6);

  raise notice 'Demo creada: escuela %', v_esc;
end $$;

select e.slug, e.nombre,
       (select count(*) from public.familias f where f.escuela_id = e.id) as familias,
       (select count(*) from public.ninos n where n.escuela_id = e.id) as ninos,
       (select count(*) from public.aportes a where a.escuela_id = e.id) as aportes,
       (select count(*) from public.ritmos_semanales r where r.escuela_id = e.id) as ritmos,
       (select count(*) from public.eventos v where v.escuela_id = e.id) as encuentros,
       (select count(*) from public.informes_desarrollo i where i.escuela_id = e.id) as informes
from public.escuelas e where e.slug = 'demo';
