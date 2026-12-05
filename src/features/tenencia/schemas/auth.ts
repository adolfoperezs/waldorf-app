import { z } from 'zod'

/**
 * Fase 0 del roadmap: email y contrasena. Nada de OAuth todavia.
 */

/**
 * Supabase exige 6 por defecto. Pedimos 10 sin reglas de composicion:
 * la longitud protege mas que obligar a un simbolo, y las reglas
 * arbitrarias empujan a la gente a reutilizar contrasenas.
 */
const contrasenaNueva = z
  .string()
  .min(10, 'Usa al menos 10 caracteres')
  .max(72, 'Máximo 72 caracteres')

export const credencialesSchema = z.object({
  email: z.email('Revisa el correo'),
  password: z.string().min(1, 'Escribe tu contraseña'),
})

export const registroSchema = z.object({
  nombreCompleto: z
    .string()
    .trim()
    .min(2, 'Escribe tu nombre')
    .max(120, 'El nombre es demasiado largo'),
  email: z.email('Revisa el correo'),
  password: contrasenaNueva,
})

export const recuperarSchema = z.object({
  email: z.email('Revisa el correo'),
})

export const nuevaContrasenaSchema = z
  .object({
    password: contrasenaNueva,
    confirmacion: z.string(),
  })
  .refine((d) => d.password === d.confirmacion, {
    error: 'Las dos contraseñas no coinciden',
    path: ['confirmacion'],
  })

export type Credenciales = z.infer<typeof credencialesSchema>
export type Registro = z.infer<typeof registroSchema>

/** Mi cuenta: las mismas reglas que actualizar_mi_perfil (0018). */
export const misDatosSchema = z.object({
  nombreCompleto: z
    .string()
    .trim()
    .min(2, 'Escribe tu nombre')
    .max(120, 'El nombre es demasiado largo'),
  telefono: z
    .string()
    .trim()
    .refine(
      (t) => t === '' || /^\+?[0-9][0-9 ]{5,19}$/.test(t),
      'Solo números y espacios, con + si lleva código de país',
    ),
})

/** Cambiar la contrasena con la sesion iniciada: se pide la actual. */
export const cambioDeContrasenaSchema = z
  .object({
    actual: z.string().min(1, 'Escribe tu contraseña actual'),
    password: contrasenaNueva,
    confirmacion: z.string(),
  })
  .refine((d) => d.password === d.confirmacion, {
    error: 'Las dos contraseñas no coinciden',
    path: ['confirmacion'],
  })
