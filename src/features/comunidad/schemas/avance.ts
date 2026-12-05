import { z } from 'zod'

/**
 * Validacion en el borde de las rondas de fichas. Replica las CHECK de 0025;
 * la base es la que manda.
 */

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')

export const rondaSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Ponle un nombre').max(80, 'Demasiado largo'),
    desde: fecha,
    plazo: z.union([z.literal(''), fecha]),
  })
  .superRefine((d, ctx) => {
    if (d.plazo !== '' && d.plazo < d.desde) {
      ctx.addIssue({
        code: 'custom',
        path: ['plazo'],
        message: 'El plazo no puede ser anterior al inicio',
      })
    }
  })
