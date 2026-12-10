/**
 * Como se hablan la pagina y la ruta del asistente (PRP-015).
 *
 * La respuesta llega como texto en streaming. Si la ruta no puede empezar,
 * responde un JSON `{ motivo }` con un codigo de error HTTP. Si algo pasa
 * cuando el texto ya empezo a salir, lo dice al final, despues de un
 * separador que nunca aparece en un texto normal.
 */

/** Separador de registros (U+001E): lo que viene despues es un codigo, no texto. */
export const SEPARADOR = '\u001e'

const MENSAJES: Record<string, string> = {
  sin_configurar: 'El asistente todavía no está configurado en la plataforma.',
  apagado: 'La escuela tiene el asistente apagado.',
  sin_permiso: 'Tu rol en la escuela no usa el asistente.',
  tope_diario: 'Llegaste al máximo de preguntas de hoy. Mañana puedes seguir.',
  tope_mensual: 'La escuela llegó a su máximo de preguntas de este mes.',
  pedido_invalido: 'La pregunta es demasiado larga, o la conversación ya creció mucho. Empieza una conversación nueva.',
  rechazada: 'El asistente no puede responder a eso.',
  cortada_por_largo: 'La respuesta quedó cortada por su largo. Pídele que siga.',
  saturado: 'El asistente está muy ocupado en este momento. Inténtalo en un minuto.',
  proveedor: 'El asistente no pudo responder. Inténtalo de nuevo.',
}

/** Un codigo de la ruta, dicho para una persona. Nunca el error del proveedor. */
export function mensajeDelAsistente(codigo: string | null | undefined): string {
  return (codigo && MENSAJES[codigo]) || MENSAJES.proveedor
}
