import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import {
  aNinosEnAvance,
  cuidadoPendiente,
  type AvanceDeFamilia,
  type RecordatoriosDeRonda,
  type RondaConRecordatorio,
  type RondaVigente,
} from '../lib/avance'

/**
 * Lecturas del avance de fichas (0025, PRP-011). Quien ve que lo decide la
 * base: las rondas las lee cualquier miembro; el avance, quien ve familias
 * (todas) y cada apoderado (la suya).
 */

/** La ronda que rige hoy. Null si la escuela no abrio ninguna, o aun no empieza. */
export async function rondaVigente(escuelaId: string): Promise<RondaVigente | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ronda_de_fichas_vigente', { p_escuela: escuelaId })
  return data?.[0] ?? null
}

/** Todas las rondas de la escuela, la mas reciente primero. */
export async function rondasDeEscuela(escuelaId: string): Promise<RondaConRecordatorio[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('rondas_de_fichas')
    .select('id, nombre, desde, plazo, recordar_cada_dias')
    .eq('escuela_id', escuelaId)
    .order('desde', { ascending: false })
  return data ?? []
}

/**
 * Lo que el correo hizo en una ronda (0027, PRP-013). La cola la leen
 * administracion y gestion: para cualquier otro, vuelve en cero.
 */
export async function recordatoriosDeRonda(
  escuelaId: string,
  rondaId: string,
): Promise<RecordatoriosDeRonda> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('correos')
    .select('perfil_id, estado, enviado_en')
    .eq('escuela_id', escuelaId)
    .eq('motivo', 'recordatorio_de_fichas')
    .eq('referencia', rondaId)
  const filas = data ?? []
  const enviados = filas.filter((f) => f.estado === 'enviado')
  return {
    enviados: enviados.length,
    personas: new Set(enviados.map((f) => f.perfil_id)).size,
    ultimo: enviados.reduce<string | null>(
      (ultimo, f) => (f.enviado_en && (!ultimo || f.enviado_en > ultimo) ? f.enviado_en : ultimo),
      null,
    ),
    enCola: filas.filter((f) => f.estado === 'pendiente' || f.estado === 'enviando').length,
    fallidos: filas.filter((f) => f.estado === 'fallido').length,
  }
}

/** Que le falta a cada familia que quien mira puede ver. */
export async function avanceDeFichas(escuelaId: string): Promise<AvanceDeFamilia[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('avance_de_fichas', { p_escuela: escuelaId })
  return (data ?? []).map((fila) => ({ ...fila, ninos: aNinosEnAvance(fila.ninos) }))
}

export type MiAvance = {
  fichaAlDia: boolean
  /** Ya la habia confirmado, pero antes de la ronda vigente. */
  fichaConfirmadaAntes: boolean
  porResponder: number
  /** A cuantos de mis hijos les falta confirmar el cuidado. */
  cuidadoPendiente: number
}

/**
 * Lo que le falta a mi familia, para los avisos de la portada. Null si quien
 * mira no integra ninguna.
 *
 * Se cruza con mis familias porque quien ve familias (una administradora que
 * ademas es apoderada) recibe el avance de toda la escuela.
 */
export async function miAvance(escuelaId: string): Promise<MiAvance | null> {
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [{ data: mias }, todas] = await Promise.all([
    supabase
      .from('familia_miembros')
      .select('familia_id')
      .eq('escuela_id', escuelaId)
      .eq('perfil_id', user.id),
    avanceDeFichas(escuelaId),
  ])
  const ids = new Set((mias ?? []).map((m) => m.familia_id))
  const filas = todas.filter((f) => ids.has(f.familia_id))
  if (filas.length === 0) return null

  return {
    fichaAlDia: filas.every((f) => f.ficha_al_dia),
    fichaConfirmadaAntes: filas.some((f) => !f.ficha_al_dia && f.ficha_confirmada_en !== null),
    porResponder: filas.reduce((suma, f) => suma + f.consentimientos_por_responder, 0),
    cuidadoPendiente: filas.reduce((suma, f) => suma + cuidadoPendiente(f), 0),
  }
}
