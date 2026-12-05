/**
 * El perfil de un nino (0026, PRP-012).
 *
 * Quien ve que seccion lo decide la base: perfil_de_nino dice quien es quien
 * mira frente a ese nino, y cada seccion se pide por su propia consulta.
 */

export type PerfilDeNino = {
  nino_id: string
  nombre: string
  apellidos: string
  grupo_id: string | null
  grupo_nombre: string | null
  /** Null para quien no ve la seccion de datos (el equipo, el colegio). */
  fecha_nacimiento: string | null
  ingreso: string | null
  egreso: string | null
  familia_id: string | null
  familia_nombre: string | null
  es_mi_familia: boolean
  ve_familias: boolean
  administra: boolean
  /** Equipo vigente de su grupo, tambien un reemplazo. */
  es_equipo: boolean
  /** Ensena de forma estable en su grupo: no un reemplazo. */
  le_ensena: boolean
  es_colegio: boolean
}

/** Coincide con la CHECK de enlaces_de_nino.seccion (0026). */
export const SECCIONES_DE_ENLACE = ['administrativa', 'pedagogica'] as const
export type SeccionDeEnlace = (typeof SECCIONES_DE_ENLACE)[number]

export type Enlace = {
  id: string
  seccion: string
  titulo: string
  url: string
}

/** Los anios cumplidos a una fecha. Las dos son fechas solas (AAAA-MM-DD). */
export function edadEn(nacimiento: string, hoy: string): number {
  const anios = Number(hoy.slice(0, 4)) - Number(nacimiento.slice(0, 4))
  return hoy.slice(5) < nacimiento.slice(5) ? anios - 1 : anios
}
