'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { cambioDeContrasenaSchema, misDatosSchema } from '../schemas/auth'

const EN_LA_DEMO = 'En la demostración no se cambian los datos de la cuenta.'

/**
 * Corregir el nombre y el telefono propios.
 *
 * Lo guarda actualizar_mi_perfil (0018), que solo toca la fila de quien
 * llama. El nombre vive tambien en los metadatos de la cuenta, de donde lo
 * lee el marco: se actualizan los dos para que no digan cosas distintas.
 */
export async function guardarMisDatos(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = misDatosSchema.safeParse({
    nombreCompleto: formData.get('nombreCompleto'),
    telefono: formData.get('telefono') ?? '',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }
  const { nombreCompleto, telefono } = analisis.data

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }
  if (user.app_metadata?.demo === true) return { ...estadoInicial, error: EN_LA_DEMO }

  const { error } = await supabase.rpc('actualizar_mi_perfil', {
    p_nombre: nombreCompleto,
    p_telefono: telefono,
  })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '22023'
          ? 'Revisa el nombre y el teléfono.'
          : 'No pudimos guardar tus datos. Inténtalo de nuevo.',
    }
  }

  await supabase.auth.updateUser({ data: { nombre_completo: nombreCompleto } })

  revalidatePath('/', 'layout')
  return { ok: true }
}

/**
 * Cambiar la contrasena con la sesion iniciada.
 *
 * Se pide la actual: quien encuentra un telefono desbloqueado no deberia
 * poder dejar a su duena fuera de su cuenta.
 */
export async function cambiarMiContrasena(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = cambioDeContrasenaSchema.safeParse({
    actual: formData.get('actual'),
    password: formData.get('password'),
    confirmacion: formData.get('confirmacion'),
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }
  const { actual, password } = analisis.data

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }
  if (user.app_metadata?.demo === true) return { ...estadoInicial, error: EN_LA_DEMO }

  const { error: noEsLaActual } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: actual,
  })
  if (noEsLaActual) {
    return {
      ...estadoInicial,
      errores: { actual: ['No es tu contraseña actual.'] },
    }
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    if (error.code === 'same_password') {
      return {
        ...estadoInicial,
        errores: { password: ['Tiene que ser distinta de la que tenías.'] },
      }
    }
    if (error.code === 'weak_password') {
      return {
        ...estadoInicial,
        errores: { password: ['Es demasiado fácil de adivinar. Prueba con una frase.'] },
      }
    }
    return { ...estadoInicial, error: 'No pudimos cambiar la contraseña. Inténtalo de nuevo.' }
  }

  return { ok: true }
}
