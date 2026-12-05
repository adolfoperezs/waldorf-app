import type { Json } from '@/shared/supabase/tipos'

/**
 * El modulo de cuidado (0024, PRP-010): alergias, tratamientos y otros
 * cuidados de un nino. Datos de salud de menores, aparte del registro
 * pedagogico (docs/PRIVACY.md).
 */

/** Coincide con la CHECK de antecedentes_de_cuidado.clase. */
export const CLASES_DE_CUIDADO = ['alergia', 'tratamiento', 'cuidado'] as const
export type ClaseDeCuidado = (typeof CLASES_DE_CUIDADO)[number]

export const NOMBRE_CLASE: Record<ClaseDeCuidado, string> = {
  alergia: 'Alergia',
  tratamiento: 'Tratamiento',
  cuidado: 'Otro cuidado',
}

export const EJEMPLO_CLASE: Record<ClaseDeCuidado, string> = {
  alergia: 'Picadura de abeja',
  tratamiento: 'Antibiótico después del almuerzo',
  cuidado: 'Usa lentes para leer',
}

export type Antecedente = {
  /** Solo viene para quien puede corregirlo: la familia y la administracion. */
  id?: string
  clase: ClaseDeCuidado
  descripcion: string
  que_hacer: string | null
  hasta: string | null
}

export type PersonaDeEmergencia = {
  nombre: string
  relacion: string | null
  telefono: string | null
  /** Los apoderados retiran y son contacto por definicion. */
  puede_retirar: boolean
  es_emergencia: boolean
}

const texto = (valor: unknown): string | null => (typeof valor === 'string' ? valor : null)

const objetos = (json: Json | null): Record<string, unknown>[] =>
  Array.isArray(json)
    ? json.filter((x): x is Record<string, Json> => typeof x === 'object' && x !== null && !Array.isArray(x))
    : []

/** Lo que devuelven las funciones de la base viene como JSON: se le da forma aqui. */
export function aAntecedentes(json: Json | null): Antecedente[] {
  return objetos(json).flatMap((o) => {
    const clase = texto(o.clase)
    const descripcion = texto(o.descripcion)
    if (!descripcion || !CLASES_DE_CUIDADO.includes(clase as ClaseDeCuidado)) return []
    return [
      {
        id: texto(o.id) ?? undefined,
        clase: clase as ClaseDeCuidado,
        descripcion,
        que_hacer: texto(o.que_hacer),
        hasta: texto(o.hasta),
      },
    ]
  })
}

export function aPersonas(json: Json | null, esApoderado: boolean): PersonaDeEmergencia[] {
  return objetos(json).flatMap((o) => {
    const nombre = texto(o.nombre)
    if (!nombre) return []
    return [
      {
        nombre,
        relacion: texto(o.relacion),
        telefono: texto(o.telefono),
        puede_retirar: esApoderado || o.puede_retirar === true,
        es_emergencia: esApoderado || o.es_emergencia === true,
      },
    ]
  })
}

/** Para el enlace `tel:`: solo el + y los digitos. */
export const paraLlamar = (telefono: string) => `tel:${telefono.replace(/[^+\d]/g, '')}`
