import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { Database } from '@/shared/supabase/tipos'

/**
 * Consultas de comunidad: ciclos, grupos, maestros, familias y ninos.
 *
 * Como en el resto del sistema, los filtros por escuela_id son de
 * rendimiento: quien decide lo que vuelve es la RLS.
 *
 * Los ninos NUNCA se leen de la tabla directo: pasan por ninos_de_mi_familia
 * y ninos_de_escuela, que registran cada lectura en la auditoria (nivel
 * Menor, docs/PRIVACY.md; ver 0007_ciclos_ritmo_familias.sql).
 */

type Enums = Database['public']['Enums']

export type Modalidad = Enums['modalidad_ciclo']

export type Ciclo = {
  id: string
  nombre: string
  modalidad: Modalidad
  acento: string
  orden: number
}

export type GrupoConCiclo = {
  id: string
  nombre: string
  anio_cohorte: number
  /** Los niveles que reune, si es multigrado. Vacio si es de un solo nivel. */
  niveles: string[]
  ciclo_id: string | null
  ciclo: { nombre: string; modalidad: Modalidad; acento: string } | null
}

export type TipoMaestro = Enums['tipo_maestro']

/** Alguien del equipo de un grupo: la guia (principal) o cualquiera de los demas. */
export type IntegranteDeEquipo = {
  id: string
  grupoId: string
  perfilId: string
  nombre: string
  tipo: TipoMaestro
  materia: string | null
  desde: string
  hasta: string | null
}

const COLUMNAS_GRUPO =
  'id, nombre, anio_cohorte, niveles, ciclo_id, ciclo:ciclos!grupos_ciclo_fk(nombre, modalidad, acento)'

export async function ciclosDeEscuela(escuelaId: string): Promise<Ciclo[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('ciclos')
    .select('id, nombre, modalidad, acento, orden')
    .eq('escuela_id', escuelaId)
    .order('orden')
  return data ?? []
}

/** Los grupos activos, con su ciclo, ordenados por ciclo y de menor a mayor. */
export async function gruposConCiclo(escuelaId: string): Promise<GrupoConCiclo[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('grupos')
    .select(COLUMNAS_GRUPO)
    .eq('escuela_id', escuelaId)
    .eq('activo', true)
    .order('anio_cohorte', { ascending: false })
    .order('nombre')
  return (data as GrupoConCiclo[] | null) ?? []
}

export async function gruposPorIds(ids: string[]): Promise<GrupoConCiclo[]> {
  if (ids.length === 0) return []
  const supabase = await crearClienteServidor()
  const { data } = await supabase.from('grupos').select(COLUMNAS_GRUPO).in('id', ids)
  return (data as GrupoConCiclo[] | null) ?? []
}

/**
 * El equipo vigente de cada grupo: la guia (una por grupo, invariante 4), las
 * otras maestras del curso, los especialistas y los reemplazos.
 */
export async function equiposVigentes(
  escuelaId: string,
  hoy: string,
): Promise<IntegranteDeEquipo[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('grupo_maestros')
    .select('id, grupo_id, perfil_id, tipo, materia, desde, hasta, perfiles(nombre_completo)')
    .eq('escuela_id', escuelaId)
    .lte('desde', hoy)
    .or(`hasta.is.null,hasta.gte.${hoy}`)
  return (data ?? [])
    .map((fila) => ({
      id: fila.id,
      grupoId: fila.grupo_id,
      perfilId: fila.perfil_id,
      nombre: fila.perfiles?.nombre_completo ?? 'Sin nombre',
      tipo: fila.tipo,
      materia: fila.materia,
      desde: fila.desde,
      hasta: fila.hasta,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/**
 * Los grupos donde esta persona esta en el equipo hoy.
 *
 * `sinReemplazos` deja solo aquellos donde ensena de forma estable: un
 * reemplazo ve al curso y su ritmo, pero no los informes de desarrollo
 * (app.ensena_en_grupo, 0016).
 */
export async function idsDeMisGrupos(
  escuelaId: string,
  perfilId: string,
  hoy: string,
  { sinReemplazos = false }: { sinReemplazos?: boolean } = {},
): Promise<string[]> {
  const supabase = await crearClienteServidor()
  let consulta = supabase
    .from('grupo_maestros')
    .select('grupo_id')
    .eq('escuela_id', escuelaId)
    .eq('perfil_id', perfilId)
    .lte('desde', hoy)
    .or(`hasta.is.null,hasta.gte.${hoy}`)
  if (sinReemplazos) consulta = consulta.neq('tipo', 'reemplazo')
  const { data } = await consulta
  return [...new Set((data ?? []).map((fila) => fila.grupo_id))]
}

/** Quienes pueden estar en el equipo de un grupo: miembros con un rol del equipo pedagogico. */
export async function maestrosDisponibles(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('membresias')
    .select('perfil_id, perfiles(nombre_completo)')
    .eq('escuela_id', escuelaId)
    .eq('activa', true)
    .in('rol', ['maestro_guia', 'maestro_especialidad', 'colegio_maestros'])

  const porPersona = new Map<string, string>()
  for (const fila of data ?? []) {
    porPersona.set(fila.perfil_id, fila.perfiles?.nombre_completo ?? 'Sin nombre')
  }
  return [...porPersona.entries()]
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// ---------------------------------------------------------------------
// Familias y ninos
// ---------------------------------------------------------------------

export async function familiasDeEscuela(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('familias')
    .select(
      'id, nombre, ingreso, familia_miembros(id, perfil_id, principal, perfiles(nombre_completo))',
    )
    .eq('escuela_id', escuelaId)
    .eq('activa', true)
    .order('nombre')
  return data ?? []
}

/** Invitaciones de familia sin aceptar ni revocar. Solo las ve administracion. */
export async function invitacionesDeFamilias(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('invitaciones')
    .select('id, familia_id, email, expira_en')
    .eq('escuela_id', escuelaId)
    .not('familia_id', 'is', null)
    .is('aceptada_en', null)
    .is('revocada_en', null)
    .order('created_at', { ascending: false })
  const ahora = Date.now()
  return (data ?? []).map((inv) => ({
    ...inv,
    caducada: new Date(inv.expira_en).getTime() <= ahora,
  }))
}

/** Las familias dadas de baja, para poder reactivarlas. */
export async function familiasDeBaja(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('familias')
    .select('id, nombre')
    .eq('escuela_id', escuelaId)
    .eq('activa', false)
    .order('nombre')
  return data ?? []
}

/** Los ninos que ya no estan. Solo devuelve filas a administracion. Auditada. */
export async function ninosEgresados(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ninos_egresados', { p_escuela: escuelaId })
  return data ?? []
}

/** Todos los ninos de la escuela. Solo devuelve filas a administracion. Auditada. */
export async function ninosDeEscuela(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ninos_de_escuela', { p_escuela: escuelaId })
  return data ?? []
}

/** Los hijos de quien consulta en esta escuela. Auditada. */
export async function ninosDeMiFamilia(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ninos_de_mi_familia', { p_escuela: escuelaId })
  return data ?? []
}

// ---------------------------------------------------------------------
// Comisiones
// ---------------------------------------------------------------------

export async function comisionesConIntegrantes(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('comisiones')
    .select(
      'id, nombre, descripcion, ve_economia, comision_miembros(id, perfil_id, coordina, perfiles(nombre_completo))',
    )
    .eq('escuela_id', escuelaId)
    .eq('activa', true)
    .order('nombre')
  return data ?? []
}

/** Las personas con membresia vigente, una vez cada una, por nombre. */
export async function personasDeEscuela(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('membresias')
    .select('perfil_id, perfiles(nombre_completo)')
    .eq('escuela_id', escuelaId)
    .eq('activa', true)

  const porPersona = new Map<string, string>()
  for (const fila of data ?? []) {
    porPersona.set(fila.perfil_id, fila.perfiles?.nombre_completo ?? 'Sin nombre')
  }
  return [...porPersona.entries()]
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/**
 * La lista del curso: los companeros de los hijos de quien consulta y los
 * nombres de sus apoderados (0011). Solo nombres, solo de los grupos donde
 * tiene un hijo, y cada consulta queda en la auditoria. Por eso se llama
 * unicamente desde la pagina que la muestra, nunca desde el marco.
 */
export async function companerosDeCurso(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('companeros_de_curso', { p_escuela: escuelaId })
  return data ?? []
}
