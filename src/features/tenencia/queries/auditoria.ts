import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { FiltroDeAuditoria } from '../lib/auditoria'

export type Movimiento = {
  id: number
  tabla: string
  operacion: string
  actor: string | null
  /** Null si fue el sistema o si la persona ya no es visible desde la escuela. */
  nombreActor: string | null
  ocurrido_en: string
}

const POR_PAGINA = 100

/**
 * La auditoria de una escuela, de lo mas reciente a lo mas antiguo.
 *
 * Solo responde al administrador master (auditoria_select, 0016). Se piden
 * las columnas que dicen QUE paso; nunca `datos_antes` ni `datos_despues`:
 * el visor no muestra contenido (PRP-007).
 *
 * `antesDe` es el id del ultimo renglon ya visto: se pagina por id, que es
 * creciente, y no por numero de pagina, para que un movimiento nuevo no
 * corra los renglones mientras alguien lee.
 */
export async function auditoriaDeEscuela(
  escuelaId: string,
  { filtro, antesDe }: { filtro: FiltroDeAuditoria; antesDe: number | null },
): Promise<{ movimientos: Movimiento[]; hayMas: boolean }> {
  const supabase = await crearClienteServidor()

  let consulta = supabase
    .from('auditoria')
    .select('id, tabla, operacion, actor, ocurrido_en')
    .eq('escuela_id', escuelaId)
    .order('id', { ascending: false })
    .limit(POR_PAGINA + 1)

  if (antesDe) consulta = consulta.lt('id', antesDe)
  if (filtro === 'consultas') consulta = consulta.eq('operacion', 'SELECT')
  if (filtro === 'cambios') {
    consulta = consulta
      .in('operacion', ['INSERT', 'UPDATE', 'DELETE'])
      .not('tabla', 'in', '(public.membresias,public.invitaciones)')
  }
  if (filtro === 'accesos') {
    consulta = consulta.or(
      'tabla.in.(public.membresias,public.invitaciones),operacion.in.(EXPORTAR_ESCUELA,ASIGNAR_ROL,QUITAR_ROL,DAR_DE_BAJA_ESCUELA,REACTIVAR_ESCUELA)',
    )
  }

  const { data } = await consulta
  const filas = data ?? []
  const pagina = filas.slice(0, POR_PAGINA)

  // Los nombres, aparte: `actor` no es una clave foranea (la auditoria
  // sobrevive a la persona). Vuelven los que la escuela puede ver.
  const ids = [...new Set(pagina.map((f) => f.actor).filter((id): id is string => !!id))]
  const { data: perfiles } = ids.length
    ? await supabase.from('perfiles').select('id, nombre_completo').in('id', ids)
    : { data: [] }
  const nombre = new Map((perfiles ?? []).map((p) => [p.id, p.nombre_completo]))

  return {
    movimientos: pagina.map((f) => ({ ...f, nombreActor: f.actor ? (nombre.get(f.actor) ?? null) : null })),
    hayMas: filas.length > POR_PAGINA,
  }
}
