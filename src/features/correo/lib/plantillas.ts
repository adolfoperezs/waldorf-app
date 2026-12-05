import { formatearDia } from '@/features/ritmo/lib/fechas'

/**
 * Los textos de los correos del sistema (0027, PRP-013).
 *
 * La cola guarda a quien y por que; el texto se arma aqui, al enviar. Un
 * correo viaja sin cifrar y queda en bandejas que la escuela no controla:
 * nunca lleva nombres de ninos ni nada de salud.
 */

/** Una fila de la cola, como la entrega tarea_correos_tomar(). */
export type CorreoPorEnviar = {
  id: string
  para: string
  nombre: string
  escuela: string
  slug: string
  idioma: string
  motivo: string
  datos: unknown
}

export type CorreoArmado = { asunto: string; texto: string; html: string }

const escapar = (texto: string) =>
  texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Los datos llegan como jsonb: se leen con cuidado, sin confiar en la forma. */
function leer(datos: unknown): Record<string, unknown> {
  return typeof datos === 'object' && datos !== null ? (datos as Record<string, unknown>) : {}
}

/** Parrafos y listas de texto plano, tambien como HTML sencillo. */
function componer(asunto: string, bloques: (string | string[])[]): CorreoArmado {
  const texto = bloques
    .map((b) => (Array.isArray(b) ? b.map((linea) => `- ${linea}`).join('\n') : b))
    .join('\n\n')
  const html = bloques
    .map((b) =>
      Array.isArray(b)
        ? `<ul>${b.map((linea) => `<li>${escapar(linea)}</li>`).join('')}</ul>`
        : `<p>${escapar(b).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</p>`,
    )
    .join('\n')
  return {
    asunto,
    texto,
    html: `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#3b2f2f;max-width:34em">${html}</div>`,
  }
}

function recordatorioDeFichas(correo: CorreoPorEnviar, sitio: string): CorreoArmado | null {
  const d = leer(correo.datos)
  const pasos: string[] = []
  if (d.ficha === true) {
    pasos.push(
      'Revisar y confirmar la ficha de la familia: quién retira a los niños y a quién llamar en una emergencia.',
    )
  }
  if (d.consentimientos === true) pasos.push('Responder los consentimientos.')
  if (d.cuidado === true) pasos.push('Confirmar los datos de salud y cuidado.')
  if (pasos.length === 0) return null

  const ronda = typeof d.ronda === 'string' && d.ronda ? d.ronda : null
  const plazo =
    typeof d.plazo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.plazo)
      ? formatearDia(d.plazo, correo.idioma)
      : null
  const primerNombre = correo.nombre.trim().split(/\s+/)[0]

  return componer(`${ronda ?? 'Fichas'}: falta completar la ficha de tu familia`, [
    primerNombre ? `Hola, ${primerNombre}:` : 'Hola:',
    `En ${correo.escuela} estamos revisando las fichas de las familias${ronda ? ` (${ronda})` : ''}. A tu familia todavía le falta:`,
    pasos,
    `Toma unos minutos, desde el teléfono: ${sitio}/${correo.slug}`,
    ...(plazo ? [`El plazo es el ${plazo}.`] : []),
    'Si ya lo hiciste, ¡gracias! No tienes que hacer nada.',
    `Este correo lo envía el sistema de gestión de ${correo.escuela}. No respondas a esta dirección: si tienes dudas, escribe a la escuela.`,
  ])
}

/** Arma un correo de la cola. Null si no hay plantilla para su motivo, o no queda nada que decir. */
export function armarCorreo(correo: CorreoPorEnviar, sitio: string): CorreoArmado | null {
  if (correo.motivo === 'recordatorio_de_fichas') return recordatorioDeFichas(correo, sitio)
  return null
}
