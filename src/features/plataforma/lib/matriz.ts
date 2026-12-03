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
  'administracion',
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

const fila = (
  que: string,
  [administracion, colegio_maestros, maestro_guia, maestro_especialidad, comision, familia]: Alcance[],
  nota?: string,
): Fila => ({
  que,
  nota,
  alcance: { administracion, colegio_maestros, maestro_guia, maestro_especialidad, comision, familia },
})

export const MATRIZ: { grupo: string; filas: Fila[] }[] = [
  {
    grupo: 'Año escolar',
    filas: [
      fila('Años, épocas, festividades y minuta', ['gestiona', 'gestiona', 've', 've', 've', 've']),
      fila('Encuentros públicos', ['gestiona', 'gestiona', 've', 've', 've', 've'], 'Cada persona gestiona su propia inscripción.'),
      fila('Encuentros internos del equipo', ['gestiona', 'gestiona', 'no', 'no', 'no', 'no']),
    ],
  },
  {
    grupo: 'Cursos',
    filas: [
      fila('Ciclos, grupos y maestra guía', ['gestiona', 'gestiona', 've', 've', 've', 've']),
      fila('Ritmo semanal', ['gestiona', 'gestiona', 'propio', 'propio', 've', 've'], 'Las maestras editan el de su grupo. El resto ve solo lo publicado.'),
      fila('Informes de desarrollo', ['no', 've', 'propio', 'propio', 'no', 'propio'], 'Los escriben las maestras del grupo. La familia ve solo los que se le comparten. La administración no los ve.'),
      fila('Lista del curso (nombres)', ['no', 'no', 'no', 'no', 'no', 'propio'], 'Solo las familias con un hijo en ese curso. La administración ve a todos en Familias.'),
    ],
  },
  {
    grupo: 'Personas',
    filas: [
      fila('Familias y niños', ['gestiona', 'no', 'propio', 'propio', 'no', 'propio'], 'La maestra ve los nombres de los niños de su grupo, nada más. La familia ve a sus hijos.'),
      fila('Miembros de la escuela', ['gestiona', 've', 'propio', 'propio', 'propio', 'propio']),
      fila('Correo y teléfono de otras personas', ['ve', 'no', 'no', 'no', 'no', 'no']),
      fila('Invitaciones', ['gestiona', 'no', 'no', 'no', 'no', 'no']),
      fila('Comisiones y sus integrantes', ['gestiona', 'gestiona', 've', 've', 've', 've']),
    ],
  },
  {
    grupo: 'Economía',
    filas: [
      fila('Tramos del aporte', ['gestiona', 've', 've', 've', 've', 've']),
      fila('Acuerdos y aportes', ['gestiona', 'no', 'no', 'no', 'no', 'propio'], 'La familia ve lo suyo y registra sus horas; la administración las confirma.'),
      fila('Panel económico (totales, sin familias)', ['ve', 'no', 'no', 'no', 'propio', 'no'], 'Lo ven los integrantes de la comisión marcada para ver la economía, sea cual sea su rol.'),
      fila('Campañas', ['gestiona', 'gestiona', 've', 've', 'propio', 've'], 'Quien integra una comisión gestiona las campañas de esa comisión.'),
    ],
  },
  {
    grupo: 'Escuela',
    filas: [
      fila('Respaldo de la escuela', ['gestiona', 'no', 'no', 'no', 'no', 'no']),
      fila('Auditoría de la escuela', ['ve', 'no', 'no', 'no', 'no', 'no']),
    ],
  },
]
