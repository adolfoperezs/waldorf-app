import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import {
  aAntecedentes,
  aPersonas,
  type Antecedente,
  type PersonaDeEmergencia,
} from '../lib/cuidado'

/**
 * Lecturas del modulo de cuidado. Las dos pasan por funciones de la base que
 * comprueban quien llama y dejan la consulta en la auditoria: los
 * antecedentes no se leen por la tabla (0024).
 */

export type CuidadoDeNino = {
  nino_id: string
  nombre: string
  antecedentes: Antecedente[]
  confirmada_en: string | null
  confirmada_por: string | null
  medio: string | null
}

export type CuidadoDeFamilia = {
  /** La escuela lo pide y la ultima respuesta de la familia es un si. */
  consiente: boolean
  ninos: CuidadoDeNino[]
}

/** Null si quien llama no puede verlo (o la familia no existe). */
export async function cuidadoDeFamilia(familiaId: string): Promise<CuidadoDeFamilia | null> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc('cuidado_de_familia', { p_familia: familiaId })
  if (error || !data) return null
  return {
    consiente: data.some((fila) => fila.consiente),
    ninos: data.map((fila) => ({
      nino_id: fila.nino_id,
      nombre: fila.nombre,
      antecedentes: aAntecedentes(fila.antecedentes),
      confirmada_en: fila.confirmada_en,
      confirmada_por: fila.confirmada_por,
      medio: fila.medio,
    })),
  }
}

export type NinoEnEmergencia = {
  nino_id: string
  nombre: string
  apellidos: string
  /** Null: la familia no autorizo registrar datos de cuidado. */
  cuidado: Antecedente[] | null
  confirmada_en: string | null
  apoderados: PersonaDeEmergencia[]
  contactos: PersonaDeEmergencia[]
}

/** La vista de emergencia de un curso. Vacia si quien llama no es de su equipo. */
export async function emergenciaDeGrupo(grupoId: string): Promise<NinoEnEmergencia[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('emergencia_de_grupo', { p_grupo: grupoId })
  return (data ?? []).map((fila) => ({
    nino_id: fila.nino_id,
    nombre: fila.nombre,
    apellidos: fila.apellidos,
    cuidado: fila.cuidado === null ? null : aAntecedentes(fila.cuidado),
    confirmada_en: fila.confirmada_en,
    apoderados: aPersonas(fila.apoderados, true),
    contactos: aPersonas(fila.contactos, false),
  }))
}
