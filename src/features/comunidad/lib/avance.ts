/**
 * El avance de fichas (0025, PRP-011).
 *
 * Que cuenta como "al dia" lo decide la base, en avance_de_fichas. Aqui solo
 * se ordena para mostrarlo.
 */

/** Una vuelta de revision de fichas, como la guarda la escuela. */
export type Ronda = {
  id: string
  nombre: string
  desde: string
  plazo: string | null
}

/** Una ronda con lo que solo ve quien la administra. */
export type RondaConRecordatorio = Ronda & {
  /** Cada cuantos dias recuerda por correo a quien le falta algo. Null: no recuerda sola. */
  recordar_cada_dias: number | null
}

/** Lo que devuelve "recordar ahora". */
export type EstadoRecordatorio = {
  ok: boolean
  error?: string
  /** A cuantas personas se les esta escribiendo. */
  encolados?: number
}

/** Los recordatorios por correo de una ronda (0027). */
export type RecordatoriosDeRonda = {
  enviados: number
  /** Personas distintas a las que les llego al menos uno. */
  personas: number
  /** Cuando salio el ultimo. */
  ultimo: string | null
  enCola: number
  fallidos: number
}

/** La ronda que rige hoy, con el instante desde el que cuentan las confirmaciones. */
export type RondaVigente = Ronda & { cuenta_desde: string }

export type NinoEnAvance = {
  nino_id: string
  grupo_id: string | null
  cuidado_al_dia: boolean
}

export type AvanceDeFamilia = {
  familia_id: string
  /** La ultima confirmacion de la ficha, cuente o no en la ronda. */
  ficha_confirmada_en: string | null
  ficha_al_dia: boolean
  /** Pendientes y por renovar. */
  consentimientos_por_responder: number
  /** La escuela pide datos de cuidado y la familia los autorizo. */
  cuidado_aplica: boolean
  ninos: NinoEnAvance[]
}

/** Las filas llegan como jsonb: se leen con cuidado, sin confiar en la forma. */
export function aNinosEnAvance(json: unknown): NinoEnAvance[] {
  if (!Array.isArray(json)) return []
  return json.flatMap((fila) => {
    if (typeof fila !== 'object' || fila === null) return []
    const { nino_id, grupo_id, cuidado_al_dia } = fila as Record<string, unknown>
    if (typeof nino_id !== 'string') return []
    return [
      {
        nino_id,
        grupo_id: typeof grupo_id === 'string' ? grupo_id : null,
        cuidado_al_dia: cuidado_al_dia === true,
      },
    ]
  })
}

/**
 * ¿Una confirmacion cuenta en la ronda vigente? Sin ronda, cuenta cualquiera.
 * Para las pantallas que ya tienen la fecha de la confirmacion en la mano.
 */
export function cuentaEnRonda(
  instante: string | null | undefined,
  ronda: Pick<RondaVigente, 'cuenta_desde'> | null,
): boolean {
  if (!instante) return false
  if (!ronda) return true
  return Date.parse(instante) >= Date.parse(ronda.cuenta_desde)
}

/** A cuantos hijos les falta confirmar el cuidado. Con `grupoId`, solo los de ese curso. */
export function cuidadoPendiente(avance: AvanceDeFamilia, grupoId?: string): number {
  if (!avance.cuidado_aplica) return 0
  return avance.ninos.filter(
    (nino) => !nino.cuidado_al_dia && (grupoId === undefined || nino.grupo_id === grupoId),
  ).length
}

/** Nada pendiente. Con `grupoId`, mirando solo a los hijos de ese curso. */
export function estaAlDia(avance: AvanceDeFamilia, grupoId?: string): boolean {
  return (
    avance.ficha_al_dia &&
    avance.consentimientos_por_responder === 0 &&
    cuidadoPendiente(avance, grupoId) === 0
  )
}

/** Lo que le falta a una familia, en palabras cortas para una etiqueta. */
export function faltantes(avance: AvanceDeFamilia, grupoId?: string): string[] {
  const lista: string[] = []
  if (!avance.ficha_al_dia) {
    lista.push(avance.ficha_confirmada_en ? 'Ficha por revisar' : 'Ficha')
  }
  if (avance.consentimientos_por_responder === 1) lista.push('1 consentimiento')
  if (avance.consentimientos_por_responder > 1) {
    lista.push(`${avance.consentimientos_por_responder} consentimientos`)
  }
  const cuidado = cuidadoPendiente(avance, grupoId)
  if (cuidado === 1) lista.push('Cuidado')
  if (cuidado > 1) lista.push(`Cuidado de ${cuidado} hijos`)
  return lista
}

/**
 * El recordatorio para el grupo de WhatsApp de un curso. Sin nombres: nadie
 * queda senalado delante de las demas familias.
 */
export function textoDeRecordatorio({
  grupo,
  faltan,
  ronda,
  plazo,
  enlace,
}: {
  grupo: string
  faltan: number
  ronda: string | null
  /** El plazo ya escrito ("26 de febrero"), si la ronda tiene uno. */
  plazo: string | null
  enlace: string
}): string {
  const cuantas = faltan === 1 ? 'Falta 1 familia' : `Faltan ${faltan} familias`
  return [
    `*${ronda ?? 'Fichas'} · ${grupo}*`,
    '',
    `${cuantas} por completar su ficha: quién retira a los niños, a quién llamar en una emergencia, y los consentimientos.`,
    '',
    `Toma unos minutos, desde el teléfono: ${enlace}`,
    ...(plazo ? ['', `Plazo: ${plazo}.`] : []),
    '',
    'Si ya la completaste, ¡gracias! No tienes que hacer nada.',
  ].join('\n')
}
