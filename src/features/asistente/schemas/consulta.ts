import { z } from 'zod'

/**
 * Validacion en el borde de lo que el navegador le manda al asistente
 * (PRP-015). La conversacion vive en el navegador y viaja entera en cada
 * pregunta: aqui se acota cuanto puede pesar.
 */

export const MAXIMO_DE_MENSAJES = 20
export const LARGO_DE_PREGUNTA = 4000
const LARGO_DE_RESPUESTA = 20000
const LARGO_TOTAL = 60000

const mensaje = z.object({
  rol: z.enum(['persona', 'asistente']),
  texto: z.string().trim().min(1).max(LARGO_DE_RESPUESTA),
})

export const consultaSchema = z
  .object({ mensajes: z.array(mensaje).min(1).max(MAXIMO_DE_MENSAJES) })
  .superRefine(({ mensajes }, ctx) => {
    const problema = (message: string) => ctx.addIssue({ code: 'custom', path: ['mensajes'], message })

    // Empieza y termina la persona, y se alternan.
    if (mensajes.some((m, i) => m.rol !== (i % 2 === 0 ? 'persona' : 'asistente'))) {
      problema('La conversación no está bien formada')
    }
    if (mensajes[mensajes.length - 1]?.rol !== 'persona') {
      problema('Falta la pregunta')
    }
    if (mensajes.some((m) => m.rol === 'persona' && m.texto.length > LARGO_DE_PREGUNTA)) {
      problema('La pregunta es demasiado larga')
    }
    if (mensajes.reduce((total, m) => total + m.texto.length, 0) > LARGO_TOTAL) {
      problema('La conversación es demasiado larga')
    }
  })

export type Consulta = z.infer<typeof consultaSchema>
export type MensajeDeConsulta = Consulta['mensajes'][number]

/**
 * Un documento de la escuela para el asistente. Replica las CHECK de 0028;
 * el tope entre todos los documentos lo pone la base.
 */
export const documentoSchema = z.object({
  titulo: z.string().trim().min(3, 'Ponle un título').max(120, 'Demasiado largo'),
  contenido: z
    .string()
    .trim()
    .min(1, 'Pega el texto del documento')
    .max(60000, 'Un documento no puede pasar de 60.000 caracteres. Divídelo en dos.'),
  activo: z.boolean(),
})
