import { z } from 'zod'
import { EFECTOS } from '../lib/consentimientos'

/**
 * Validacion en el borde de las server actions de consentimientos. Replica
 * las CHECK de 0021; la base es la que manda.
 */

const nombre = z.string().trim().min(2, 'Ponle un nombre').max(120, 'Demasiado largo')
const descripcion = z.string().trim().max(500, 'Demasiado largo').optional()
const texto = z
  .string()
  .trim()
  .min(20, 'Escribe el texto que la familia va a leer')
  .max(20000, 'El texto es demasiado largo')

export const CLASES = ['consentimiento', 'compromiso'] as const

export const NOMBRE_CLASE: Record<(typeof CLASES)[number], string> = {
  consentimiento: 'Consentimiento',
  compromiso: 'Compromiso',
}

export const DESCRIPCION_CLASE: Record<(typeof CLASES)[number], string> = {
  consentimiento:
    'La familia acepta o no acepta, y puede cambiar su respuesta cuando quiera. Por ejemplo, el uso de imagen.',
  compromiso:
    'La familia lo lee y lo acepta: es un acuse. Para retirarlo, habla con la escuela. Por ejemplo, el reglamento.',
}

export const tipoNuevoSchema = z.object({
  nombre,
  descripcion,
  clase: z.enum(CLASES, { error: 'Elige si es consentimiento o compromiso' }),
  efecto: z.enum(['', ...EFECTOS], { error: 'Elige una opción' }),
  texto,
})

export const tipoSchema = z.object({ nombre, descripcion })

export const textoSchema = z.object({ texto })

export const papelSchema = z.object({
  respuesta: z.enum(['si', 'no'], { error: 'Elige qué respondió la familia' }),
  fecha: z.iso.date('Revisa la fecha'),
})
