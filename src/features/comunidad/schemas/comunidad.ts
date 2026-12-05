import { z } from 'zod'
import { ACENTOS } from '@/shared/design/acentos'

/**
 * Validacion en el borde de las server actions de comunidad.
 *
 * Replica las CHECK de 0003 y 0007. La base es la que manda; esto existe para
 * dar un mensaje humano antes de llegar a Postgres.
 */

const idOVacio = z.union([z.uuid(), z.literal('')])

export const MODALIDADES = ['jardin', 'escolar'] as const

export const NOMBRE_MODALIDAD: Record<(typeof MODALIDADES)[number], string> = {
  jardin: 'Jardín (primer septenio)',
  escolar: 'Escolar (clase principal por épocas)',
}

export const DESCRIPCION_MODALIDAD: Record<(typeof MODALIDADES)[number], string> = {
  jardin:
    'Imitación, juego libre, cuento y ronda. Las familias ven el cuento de la semana, la actividad y el cereal del día, sin asignaturas.',
  escolar:
    'Clase principal por épocas y materias especiales. Las familias ven la época activa, el tema de la semana y las materias del día.',
}

export const cicloSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Ponle un nombre, como "Grupo Semilla"')
    .max(60, 'El nombre es demasiado largo'),
  modalidad: z.enum(MODALIDADES, { error: 'Elige cómo se vive el ritmo en este ciclo' }),
  acento: z.enum(ACENTOS, { error: 'Elige un color' }),
})

export const grupoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Ponle un nombre al grupo')
    .max(80, 'El nombre es demasiado largo'),
  cicloId: idOVacio,
  anioCohorte: z.coerce
    .number({ error: 'Escribe un año' })
    .int('Escribe un año')
    .min(1990, 'Revisa el año')
    .max(2100, 'Revisa el año'),
  /**
   * Los niveles que reune un grupo multigrado, separados por coma. Texto de
   * la escuela: no hay una lista de niveles en el codigo (CLAUDE.md, regla 6).
   */
  niveles: z
    .string()
    .transform((texto) => [
      ...new Set(
        texto
          .split(',')
          .map((nivel) => nivel.trim())
          .filter(Boolean),
      ),
    ])
    .refine((niveles) => niveles.length <= 12, 'Son demasiados niveles')
    .refine((niveles) => niveles.every((n) => n.length <= 30), 'Un nivel es demasiado largo'),
})

export const guiaSchema = z.object({
  perfilId: z.uuid('Elige a la maestra o maestro guía'),
})

/**
 * El equipo de un grupo (0016). La guia es la maestra principal y es una sola
 * (invariante 4): se asigna aparte. Estos son los demas.
 */
export const TIPOS_DE_EQUIPO = ['curso', 'especialidad', 'reemplazo'] as const

export const NOMBRE_TIPO_MAESTRO: Record<(typeof TIPOS_DE_EQUIPO)[number] | 'guia', string> = {
  guia: 'Maestra o maestro guía',
  curso: 'Otra maestra o maestro del curso',
  especialidad: 'Especialidad',
  reemplazo: 'Reemplazo',
}

export const DESCRIPCION_TIPO_MAESTRO: Record<(typeof TIPOS_DE_EQUIPO)[number], string> = {
  curso:
    'Acompaña al grupo junto a la guía. Ve a los niños, edita el ritmo y escribe informes, igual que ella.',
  especialidad:
    'Enseña una materia en este grupo. Ve a los niños, el ritmo y escribe informes de su materia.',
  reemplazo:
    'Cubre al grupo por un tiempo. Ve a los niños y el ritmo; no lee ni escribe informes de desarrollo.',
}

export const equipoSchema = z
  .object({
    perfilId: z.uuid('Elige a una persona'),
    tipo: z.enum(TIPOS_DE_EQUIPO, { error: 'Elige cómo acompaña al grupo' }),
    materia: z.string().trim().max(60, 'El nombre de la materia es demasiado largo'),
    hasta: z.union([z.iso.date('Revisa la fecha'), z.literal('')]),
  })
  .refine((d) => d.tipo !== 'especialidad' || d.materia.length > 0, {
    path: ['materia'],
    error: 'Escribe la materia',
  })
  .refine((d) => d.tipo !== 'reemplazo' || d.hasta !== '', {
    path: ['hasta'],
    error: 'Un reemplazo necesita fecha de término',
  })

const correoOpcional = z
  .string()
  .trim()
  .toLowerCase()
  .refine((c) => c === '' || z.email().safeParse(c).success, 'Revisa el correo')

export const ninoSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre').max(80, 'Demasiado largo'),
  apellidos: z.string().trim().min(1, 'Escribe los apellidos').max(120, 'Demasiado largo'),
  fechaNacimiento: z.iso
    .date('Revisa la fecha')
    .refine((f) => f < new Date().toISOString().slice(0, 10), 'Revisa la fecha'),
  grupoId: idOVacio,
})

export const sumarFamiliaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Escribe cómo conoce la escuela a esta familia')
    .max(120, 'El nombre es demasiado largo'),
  correo: correoOpcional,
  ninos: z.array(ninoSchema).min(1, 'Suma al menos un niño o niña').max(8),
})

export const invitarIntegranteSchema = z.object({
  correo: correoOpcional,
})

/** Corregir a un nino que ya esta en la escuela (0019). */
export const ninoEditadoSchema = ninoSchema.extend({
  nombrePreferido: z.string().trim().max(80, 'Demasiado largo'),
})

export const egresoSchema = z.object({
  fecha: z.iso.date('Revisa la fecha'),
})

export const nombreDeFamiliaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Escribe cómo conoce la escuela a esta familia')
    .max(120, 'El nombre es demasiado largo'),
})

export type Nino = z.infer<typeof ninoSchema>
