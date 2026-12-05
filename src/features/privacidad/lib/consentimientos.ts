/**
 * El estado de una familia frente a un consentimiento.
 *
 * Las respuestas solo se agregan (0021): el estado es la ULTIMA. Aqui se
 * calcula para mostrarlo; quien decide de verdad (por ejemplo, quien aparece
 * en la lista del curso) es la base, con `app.consiente`.
 */

export type TipoConTexto = {
  id: string
  nombre: string
  descripcion: string | null
  es_compromiso: boolean
  efecto: string | null
  activo: boolean
  orden: number
  /** La version vigente: la de numero mas alto. Null si aun no tiene texto. */
  texto: { id: string; version: number; texto: string } | null
}

export type Respuesta = {
  id: string
  familia_id: string
  tipo_id: string
  texto_id: string
  otorgado: boolean
  medio: string
  respondido_en: string
  fecha_del_papel: string | null
  /** En linea, quien respondio. En papel, quien lo registro. */
  quien: string | null
}

export type EstadoDeConsentimiento = 'pendiente' | 'acepta' | 'no_acepta' | 'por_renovar'

export const NOMBRE_ESTADO: Record<EstadoDeConsentimiento, string> = {
  pendiente: 'Pendiente',
  acepta: 'Acepta',
  no_acepta: 'No acepta',
  por_renovar: 'Por renovar',
}

/** La ultima respuesta de cada familia a cada tipo. Clave: `familia:tipo`. */
export function ultimasRespuestas(respuestas: Respuesta[]): Map<string, Respuesta> {
  const ultimas = new Map<string, Respuesta>()
  for (const respuesta of respuestas) {
    const clave = `${respuesta.familia_id}:${respuesta.tipo_id}`
    const actual = ultimas.get(clave)
    if (!actual || respuesta.respondido_en > actual.respondido_en) ultimas.set(clave, respuesta)
  }
  return ultimas
}

/**
 * Una version nueva del texto no anula lo aceptado: queda "por renovar", y la
 * respuesta anterior sigue valiendo hasta que la familia conteste de nuevo.
 */
export function estadoDe(tipo: TipoConTexto, ultima: Respuesta | undefined): EstadoDeConsentimiento {
  if (!ultima) return 'pendiente'
  if (!ultima.otorgado) return 'no_acepta'
  return ultima.texto_id === tipo.texto?.id ? 'acepta' : 'por_renovar'
}

/** Cuantos le falta responder a una familia: pendientes y por renovar. */
export function porResponder(
  tipos: TipoConTexto[],
  ultimas: Map<string, Respuesta>,
  familiaId: string,
): number {
  return tipos.filter((tipo) => {
    if (!tipo.activo || !tipo.texto) return false
    const estado = estadoDe(tipo, ultimas.get(`${familiaId}:${tipo.id}`))
    return estado === 'pendiente' || estado === 'por_renovar'
  }).length
}

/** El efecto que apaga o enciende la lista del curso (0021). */
export const EFECTO_LISTA_DEL_CURSO = 'lista_del_curso'
