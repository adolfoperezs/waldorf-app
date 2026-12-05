import { z } from 'zod'

/**
 * Validacion en el borde de las rondas de fichas. Replica las CHECK de 0025 y 0027;
 * la base es la que manda.
 */

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')

export const rondaSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Ponle un nombre').max(80, 'Demasiado largo'),
    desde: fecha,
    plazo: z.union([z.literal(''), fecha]),
    recordar_cada_dias: z.union([
      z.literal(''),
      z.coerce
        .number('Escribe un número de días')
        .int('Escribe un número de días, sin decimales')
        .min(2, 'Como mínimo, cada 2 días')
        .max(30, 'Como máximo, cada 30 días'),
    ]),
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
