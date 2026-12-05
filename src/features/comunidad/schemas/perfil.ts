import { z } from 'zod'

/**
 * Validacion en el borde de los enlaces de un nino. Replica las CHECK de
 * 0026; la base es la que manda.
 */
export const enlaceSchema = z.object({
  titulo: z.string().trim().min(2, 'Ponle un nombre').max(80, 'Demasiado largo'),
  url: z
    .string()
    .trim()
    .max(500, 'La dirección es demasiado larga')
    .regex(/^https:\/\/\S+$/, 'Pega la dirección completa, que empiece con https://')
    .min(12, 'Pega la dirección completa'),
})
