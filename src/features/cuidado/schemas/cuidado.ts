import { z } from 'zod'
import { CLASES_DE_CUIDADO } from '../lib/cuidado'

/**
 * Validacion en el borde del modulo de cuidado. Replica las CHECK de 0024 y
 * app.validar_cuidado; la base es la que manda.
 */
export const antecedenteSchema = z.object({
  clase: z.enum(CLASES_DE_CUIDADO, { error: 'Elige qué es' }),
  descripcion: z
    .string()
    .trim()
    .min(2, 'Escribe de qué se trata')
    .max(300, 'Demasiado largo: solo lo que el equipo necesita saber'),
  queHacer: z.string().trim().max(500, 'Demasiado largo').optional(),
  hasta: z
    .string()
    .trim()
    .refine((f) => f === '' || /^\d{4}-\d{2}-\d{2}$/.test(f), 'Revisa la fecha')
    .optional(),
})
