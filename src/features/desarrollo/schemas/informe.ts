import { z } from 'zod'

/** Replica las CHECK de 0013_informes.sql para dar un mensaje humano antes. */
export const datosDeInformeSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(2, 'Ponle un título, como "Informe de fin de año"')
    .max(160, 'El título es demasiado largo'),
  fecha: z.iso.date('Revisa la fecha'),
  contenido: z.string().max(30000, 'El informe es demasiado largo').optional(),
})
