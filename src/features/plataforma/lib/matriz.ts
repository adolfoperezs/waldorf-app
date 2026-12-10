import type { Rol } from '@/features/tenencia/queries/escuela'

/**
 * Lo que cada rol puede hacer, para MOSTRARLO.
 *
 * Esto no concede nada: los permisos reales son las politicas de Postgres
 * (supabase/migrations) y sus pruebas (supabase/verificacion). Esta tabla las
 * describe en palabras. Si una politica cambia, se actualiza aqui y en
 * docs/MAPA.md, seccion 3.
 */
export type Alcance = 'gestiona' | 've' | 'propio' | 'no'

export const ORDEN_DE_ROLES: Rol[] = [
  'admin_master',
  'administracion',
  'gestion',
  'secretaria',
  'colegio_maestros',
  'maestro_guia',
  'maestro_especialidad',
  'comision',
  'familia',
]

export const NOMBRE_ALCANCE: Record<Alcance, string> = {
  gestiona: 'Gestiona',
  ve: 'Ve',
  propio: 'Lo suyo',
  no: 'No',
}

type Fila = { que: string; nota?: string; alcance: Record<Rol, Alcance> }

/** Una letra por rol, en el orden de ORDEN_DE_ROLES: G gestiona, V ve, P lo suyo, - no. */
const LETRA: Record<string, Alcance> = { G: 'gestiona', V: 've', P: 'propio', '-': 'no' }

function fila(que: string, letras: string, nota?: string): Fila {
  const partes = letras.split(' ')
  if (partes.length !== ORDEN_DE_ROLES.length || partes.some((l) => !(l in LETRA))) {
    throw new Error(`Fila mal escrita en la matriz de permisos: ${que}`)
  }
  const alcance = Object.fromEntries(
    ORDEN_DE_ROLES.map((rol, i) => [rol, LETRA[partes[i]]]),
  ) as Record<Rol, Alcance>
  return { que, nota, alcance }
}

//                                      máster · administración · gestión · secretaría ·
//                                      colegio · guía · especialidad · comisión · familia
export const MATRIZ: { grupo: string; filas: Fila[] }[] = [
  {
    grupo: 'Año escolar',
    filas: [
      fila('Años, épocas, festividades y minuta', 'G G G V G V V V V'),
      fila('Encuentros públicos', 'G G G V G V V V V', 'Cada persona gestiona su propia inscripción.'),
      fila('Encuentros internos del equipo', 'G G G - G - - - -'),
    ],
  },
  {
    grupo: 'Cursos',
    filas: [
      fila('Ciclos, grupos y equipo de cada grupo', 'G G G V G V V V V', 'Un grupo tiene una maestra principal y puede sumar otras maestras, especialistas y reemplazos.'),
      fila('Ritmo semanal', 'G G G V G P P V V', 'Las maestras editan el de su grupo. El resto ve solo lo publicado.'),
      fila('Informes de desarrollo', '- - - - V P P - P', 'Los escriben la maestra principal, las otras maestras del curso y los especialistas; un reemplazo no. La familia ve solo los que se le comparten. Ni el administrador máster ni la administración los ven.'),
      fila('Lista del curso (nombres)', '- - - - - - - - P', 'Solo las familias con un hijo en ese curso, y solo de quienes aceptaron aparecer. Quien gestiona ve a todos en Familias.'),
    ],
  },
  {
    grupo: 'Personas',
    filas: [
      fila('Familias y niños', 'G G V V - P P - P', 'La maestra ve los nombres de los niños de su grupo, nada más. La familia ve a sus hijos.'),
      fila('Ficha de familia: quién retira y contactos de emergencia', 'G G V V - - - - P', 'La familia completa y confirma la suya. La administración carga la que llega en papel. El equipo del grupo la verá en la vista de emergencia del curso.'),
      fila('Salud y cuidado: alergias y tratamientos', 'G G - - - V V - P', 'Solo de las familias que lo autorizaron. La familia anota lo de sus hijos; la administración carga el papel. El equipo vigente del grupo —también un reemplazo— lo ve en la vista de emergencia de su curso. Cada consulta queda registrada.'),
      fila('Vista de emergencia del curso (con teléfonos)', 'V V - - - P P - -', 'El equipo de cada grupo, el suyo. Es el único lugar donde una maestra ve teléfonos.'),
      fila('Perfil del niño: nombre y grupo', 'V V V V V P P - P', 'La página que reúne lo de un niño. Cada sección sigue su propia regla: los datos y la familia, como Familias y la ficha; el desarrollo, como los informes; la salud no se copia en el perfil.'),
      fila('Perfil del niño: carpetas administrativas enlazadas', 'G G V V - - - - -', 'Enlaces a Drive u otra carpeta. La familia no los ve.'),
      fila('Perfil del niño: carpetas pedagógicas enlazadas', '- - - - V G G - -', 'Las enlaza quien enseña en el grupo del niño; un reemplazo no las ve.'),
      fila('Recordatorio de fichas por correo', 'G G G - - - - - P', 'Administración y gestión lo activan en la ronda o lo piden al momento, y ven cuántos salieron. Le llega a cada persona con cuenta de una familia con pendientes: qué pasos faltan, sin nombres de niños ni nada de salud.'),
      fila('Avance de fichas y rondas de revisión', 'G G G V - - - - P', 'Qué le falta a cada familia, curso por curso, sin nada de salud. Administración y gestión abren la ronda; la familia ve su plazo y lo que le falta.'),
      fila('Miembros de la escuela', 'G V V V V P P P P', 'Solo el administrador máster da y quita roles del equipo.'),
      fila('Correo y teléfono de otras personas', 'V V V V - - - - -'),
      fila('Invitaciones', 'G P - - - - - - -', 'La administración invita solo a familias. Al equipo lo invita el administrador máster.'),
      fila('Comisiones y sus integrantes', 'G G G V G V V V V'),
      fila('Consentimientos: qué se pide y con qué texto', 'G G V V V V V V V', 'Un texto que ya tiene respuestas no se edita: se publica una versión nueva.'),
      fila('Consentimientos: las respuestas', 'G G V V - - - - P', 'La familia responde lo suyo. La administración registra las que llegan en papel. Ninguna respuesta se edita ni se borra.'),
    ],
  },
  {
    grupo: 'Economía',
    filas: [
      fila('Tramos del aporte', 'G G V V V V V V V'),
      fila('Acuerdos y aportes', 'G G - - - - - - P', 'La familia ve lo suyo y registra sus horas; la administración las confirma.'),
      fila('Panel económico (totales, sin familias)', 'V V - - - - - P -', 'Lo ven los integrantes de la comisión marcada para ver la economía, sea cual sea su rol.'),
      fila('Campañas', 'G G G V G V V P V', 'Quien integra una comisión gestiona las campañas de esa comisión.'),
    ],
  },
  {
    grupo: 'Asistente',
    filas: [
      fila('Preguntarle al asistente', 'P P P P P P P - -', 'Cuando la escuela lo tiene encendido. Qué roles lo usan es un dato de la escuela que fija la plataforma: parte con el equipo. No lee datos de la escuela y la conversación no se guarda.'),
      fila('Encender y apagar el asistente', 'G G V - V - - - -', 'Los máximos de preguntas los fija la plataforma.'),
      fila('Documentos que consulta el asistente', 'G G G V G V V - -', 'Textos de la escuela, sin datos de personas. Quien usa el asistente los puede leer.'),
      fila('Uso del asistente en el mes', 'V V V - V - - - -', 'Cuántas preguntas y de cuántas personas. Nunca qué se preguntó.'),
    ],
  },
  {
    grupo: 'Escuela',
    filas: [
      fila('Respaldo de la escuela', 'G - - - - - - - -'),
      fila('Auditoría de la escuela', 'V - - - - - - - -'),
      fila('Al menos dos administradores máster', 'G - - - - - - - -', 'Una escuela nunca queda sin máster, y una vez que tiene dos no puede bajar de dos.'),
    ],
  },
]
