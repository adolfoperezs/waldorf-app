import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { Database } from '@/shared/supabase/tipos'

/**
 * Lecturas del asistente (0028, PRP-015). Quien ve que lo decide la base:
 * la configuracion, quien configura la escuela; los documentos, ademas,
 * quien puede usar el asistente.
 */

type FilaDocumento = Database['public']['Tables']['documentos_del_asistente']['Row']
type FilaConfiguracion = Database['public']['Tables']['asistente_de_escuela']['Row']

export type DocumentoDelAsistente = Pick<
  FilaDocumento,
  'id' | 'titulo' | 'contenido' | 'activo' | 'updated_at'
>
export type AsistenteDeEscuela = Pick<
  FilaConfiguracion,
  'activo' | 'tope_mensual' | 'tope_diario_por_persona'
>
export type UsoDelAsistente =
  Database['public']['Functions']['uso_del_asistente']['Returns'][number]

/** ¿Lo tiene encendido la escuela y lo usa alguno de los roles de quien mira? */
export async function asistenteDisponible(escuelaId: string): Promise<boolean> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('asistente_disponible', { p_escuela: escuelaId })
  return data === true
}

/** Null si la escuela nunca lo encendio (o si quien mira no configura la escuela). */
export async function asistenteDeEscuela(escuelaId: string): Promise<AsistenteDeEscuela | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('asistente_de_escuela')
    .select('activo, tope_mensual, tope_diario_por_persona')
    .eq('escuela_id', escuelaId)
    .maybeSingle()
  return data ?? null
}

/** Todos los documentos, activos o no, para configurarlos. */
export async function documentosDeEscuela(escuelaId: string): Promise<DocumentoDelAsistente[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('documentos_del_asistente')
    .select('id, titulo, contenido, activo, updated_at')
    .eq('escuela_id', escuelaId)
    .order('titulo')
  return data ?? []
}

/**
 * Lo que el asistente consulta. El orden es fijo (por alta): el proveedor
 * guarda el pedido en cache por prefijo, y un orden que cambia lo invalida.
 */
export async function documentosActivos(
  escuelaId: string,
): Promise<Pick<FilaDocumento, 'titulo' | 'contenido'>[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('documentos_del_asistente')
    .select('titulo, contenido')
    .eq('escuela_id', escuelaId)
    .eq('activo', true)
    .order('created_at')
    .order('id')
  return data ?? []
}

/** Los totales del mes. Null para quien no configura la escuela. */
export async function usoDelAsistente(escuelaId: string): Promise<UsoDelAsistente | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('uso_del_asistente', { p_escuela: escuelaId })
  return data?.[0] ?? null
}
