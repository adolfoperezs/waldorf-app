'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { ROLES_INVITABLES } from '@/features/tenencia/lib/roles'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Acciones de la administracion de plataforma.
 *
 * Quien puede lo decide cada funcion plataforma_* en la base (0012), que
 * ademas deja la accion en la auditoria. Aqui solo se valida la forma de lo
 * que llega y se traduce el rechazo.
 */

const uuid = z.uuid()
const ROLES = ROLES_INVITABLES

function traducir(codigo: string | undefined, aSiMismo: string): string {
  if (codigo === '42501') return 'Solo la administración de la plataforma puede hacer esto.'
  if (codigo === '22023') return aSiMismo
  if (codigo === 'P0002') return 'Ese registro ya no existe.'
  // cuidar_masters (0016)
  if (codigo === '23514') return 'La escuela necesita al menos dos administradores máster.'
  return 'No pudimos hacer el cambio. Inténtalo de nuevo.'
}

function listo(): EstadoFormulario {
  revalidatePath('/plataforma', 'layout')
  return { ok: true }
}

export async function suspenderCuenta(
  perfilId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(perfilId).success) return { ...estadoInicial, error: 'Persona no válida.' }
  const motivo = z.string().trim().max(300).safeParse(formData.get('motivo') ?? '')
  if (!motivo.success) {
    return { ...estadoInicial, errores: { motivo: ['El motivo es demasiado largo'] } }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_suspender', {
    p_perfil: perfilId,
    p_motivo: motivo.data,
  })
  if (error) {
    return { ...estadoInicial, error: traducir(error.code, 'No puedes suspender tu propia cuenta.') }
  }
  return listo()
}

export async function reactivarCuenta(
  perfilId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(perfilId).success) return { ...estadoInicial, error: 'Persona no válida.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_reactivar', { p_perfil: perfilId })
  if (error) return { ...estadoInicial, error: traducir(error.code, '') }
  return listo()
}

export async function cambiarEstadoDeEscuela(
  escuelaId: string,
  activa: boolean,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(escuelaId).success) return { ...estadoInicial, error: 'Escuela no válida.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_estado_escuela', {
    p_escuela: escuelaId,
    p_activa: activa,
  })
  if (error) return { ...estadoInicial, error: traducir(error.code, '') }
  // La baja cambia lo que ven sus miembros en todo el sitio.
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function asignarRol(
  perfilId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = z
    .object({
      perfilId: uuid,
      escuelaId: z.uuid('Elige una escuela'),
      rol: z.enum(ROLES, { error: 'Elige un rol' }),
    })
    .safeParse({ perfilId, escuelaId: formData.get('escuelaId'), rol: formData.get('rol') })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_asignar_rol', {
    p_perfil: analisis.data.perfilId,
    p_escuela: analisis.data.escuelaId,
    p_rol: analisis.data.rol,
  })
  if (error) return { ...estadoInicial, error: traducir(error.code, '') }
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function quitarRol(
  membresiaId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(membresiaId).success) return { ...estadoInicial, error: 'Rol no válido.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_quitar_rol', { p_membresia: membresiaId })
  if (error) return { ...estadoInicial, error: traducir(error.code, '') }
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function agregarAdminDePlataforma(
  perfilId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(perfilId).success) return { ...estadoInicial, error: 'Persona no válida.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_admin_agregar', { p_perfil: perfilId })
  if (error) return { ...estadoInicial, error: traducir(error.code, '') }
  return listo()
}

export async function quitarAdminDePlataforma(
  perfilId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(perfilId).success) return { ...estadoInicial, error: 'Persona no válida.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('plataforma_admin_quitar', { p_perfil: perfilId })
  if (error) {
    return {
      ...estadoInicial,
      error: traducir(error.code, 'No puedes quitarte a ti: así siempre queda alguien a cargo.'),
    }
  }
  return listo()
}
