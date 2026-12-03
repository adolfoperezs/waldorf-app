import 'server-only'
import type { Rol } from '@/features/tenencia/queries/escuela'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Consultas de la administracion de plataforma.
 *
 * Todas pasan por funciones plataforma_* (0012): comprueban el rol por
 * dentro y, a quien no lo tiene, le devuelven vacio. Ninguna usa la
 * service_role ni lee tablas de otras escuelas por la API.
 */

export type MembresiaDePersona = {
  id: string
  escuela_id: string
  escuela: string
  rol: Rol
  activa: boolean
}

export async function soyAdminPlataforma(): Promise<boolean> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('soy_admin_plataforma')
  return data === true
}

export async function escuelasDePlataforma() {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('plataforma_escuelas')
  return data ?? []
}

/** Lleva correos: cada llamada queda en la bitacora. Solo desde la pagina de Personas. */
export async function personasDePlataforma() {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('plataforma_personas')
  return (data ?? []).map((p) => ({
    ...p,
    membresias: (p.membresias ?? []) as unknown as MembresiaDePersona[],
  }))
}

export async function bitacoraDePlataforma(limite = 100) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('plataforma_bitacora', { p_limite: limite })
  return data ?? []
}
