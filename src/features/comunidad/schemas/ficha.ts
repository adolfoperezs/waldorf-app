import { z } from 'zod'

/**
 * Validacion en el borde de la ficha de familia. Replica las CHECK de 0023;
 * la base es la que manda.
 */

const relacion = z
  .string()
  .trim()
  .min(2, 'Escribe quién es para los niños')
  .max(60, 'Demasiado largo')

export const parentescoSchema = z.object({ relacion })

export const contactoSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Escribe su nombre').max(120, 'Demasiado largo'),
    relacion,
    telefono: z
      .string()
      .trim()
      .refine(
        (t) => t === '' || /^\+?[0-9][0-9 ]{5,19}$/.test(t),
        'Solo números y espacios, con + si lleva código de país',
      ),
    puedeRetirar: z.boolean(),
    esEmergencia: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (!d.puedeRetirar && !d.esEmergencia) {
      ctx.addIssue({
        code: 'custom',
        path: ['puedeRetirar'],
        message: 'Marca al menos una: puede retirar, o es contacto de emergencia',
      })
    }
    if (d.esEmergencia && d.telefono === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['telefono'],
        message: 'A un contacto de emergencia hay que poder llamarlo',
      })
    }
  })
