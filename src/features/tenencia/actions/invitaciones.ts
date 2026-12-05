'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { FORMATO_CODIGO, generarCodigo } from '../lib/invitacion'
import { origen } from '../lib/origen'
import { NOMBRE_ROL, ROLES_ASIGNABLES } from '../lib/roles'
import { textoInvitacion } from '../lib/texto-invitacion'
import { invitacionSchema } from '../schemas/invitacion'

type ContextoAdmin = { escuelaId: string; slug: string; escuelaNombre: string }

export type EstadoInvitacion = EstadoFormulario & {
  /** El enlace se devuelve UNA vez: la base solo guarda su huella. */
  enlace?: string
  texto?: string
}

/**
 * Crea una invitacion por enlace.
 *
 * El codigo se genera aqui y a la base solo viaja su huella. La insercion pasa
 * por la RLS normal: invitaciones_admin, igual que membresias_admin, porque
 * invitar es conceder una membresia por adelantado. Desde 0016 al equipo lo
 * invita el administrador master; la administracion solo invita familias.
 */
export async function crearInvitacion(
  ctx: ContextoAdmin,
  _previo: EstadoInvitacion,
  formData: FormData,
): Promise<EstadoInvitacion> {
  const analisis = invitacionSchema.safeParse({
    rol: formData.get('rol'),
    correo: formData.get('correo') ?? '',
  })

  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const { rol, correo } = analisis.data
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }

  const { codigo, huella } = generarCodigo()

  // `.select()` para no confundir "la RLS filtro la fila" con exito.
  const { data, error } = await supabase
    .from('invitaciones')
    .insert({
      escuela_id: ctx.escuelaId,
      rol,
      email: correo || null,
      token_hash: huella,
      creada_por: user.id,
    })
    .select('id')

  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code) }
  }

  const enlace = `${await origen()}/invitacion/${codigo}`

  revalidatePath(`/${ctx.slug}/miembros`)
  return {
    ok: true,
    enlace,
    texto: textoInvitacion({
      escuela: ctx.escuelaNombre,
      rol: NOMBRE_ROL[rol],
      enlace,
      correo: correo || null,
    }),
  }
}

export async function revocarInvitacion(
  ctx: ContextoAdmin,
  invitacionId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('invitaciones')
    .update({ revocada_en: new Date().toISOString() })
    .eq('id', invitacionId)
    .is('aceptada_en', null)
    .is('revocada_en', null)
    .select('id')

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }
  if (!data?.length) {
    return { ...estadoInicial, error: 'Esa invitación ya se usó o ya estaba revocada.' }
  }

  // Layout y no solo /miembros: las invitaciones de familia viven en /familias.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/**
 * Quitar una membresia. Se desactiva, no se borra: la historia de quien estuvo
 * en la escuela se conserva, y la auditoria registra el cambio.
 *
 * Nadie puede quitarse a si mismo desde aqui. Y la base no deja que la escuela
 * se quede sin master, ni que baje de dos una vez que los tiene
 * (membresias_cuidar_masters, 0016).
 */
export async function quitarMiembro(
  ctx: ContextoAdmin,
  membresiaId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }

  const { data, error } = await supabase
    .from('membresias')
    .update({ activa: false })
    .eq('id', membresiaId)
    .neq('perfil_id', user.id)
    .select('id')

  if (error) {
    if (error.code === '23514') return { ...estadoInicial, error: FALTARIA_UN_MASTER }
    return { ...estadoInicial, error: mensajeDeError(error.code) }
  }
  if (!data?.length) {
    return { ...estadoInicial, error: 'No se puede quitar esa membresía.' }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

const FALTARIA_UN_MASTER =
  'La escuela necesita al menos dos administradores máster. Suma a otra persona antes de quitar a esta.'

/**
 * Sumarle un rol a alguien que ya es miembro. Los roles se suman, no se
 * reemplazan. Si la persona tuvo ese rol y se le quito, la misma fila vuelve
 * a estar activa: la historia no se duplica.
 *
 * Solo el administrador master: lo decide membresias_admin (0016).
 */
export async function darRol(
  ctx: ContextoAdmin,
  perfilId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = z
    .object({ perfilId: z.uuid(), rol: z.enum(ROLES_ASIGNABLES, { error: 'Elige un rol' }) })
    .safeParse({ perfilId, rol: formData.get('rol') })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('membresias')
    .upsert(
      {
        escuela_id: ctx.escuelaId,
        perfil_id: analisis.data.perfilId,
        rol: analisis.data.rol,
        activa: true,
      },
      { onConflict: 'escuela_id,perfil_id,rol' },
    )
    .select('id')

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }
  if (!data?.length) return { ...estadoInicial, error: mensajeDeError('42501') }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/**
 * Aceptar una invitacion. Va por la funcion aceptar_invitacion (security
 * definer): quien acepta todavia no es miembro y no podria crearse la
 * membresia por RLS. Ver 0006_invitaciones.sql.
 */
export async function aceptarInvitacion(
  codigo: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!FORMATO_CODIGO.test(codigo)) {
    return { ...estadoInicial, error: 'Este enlace no es válido.' }
  }

  const supabase = await crearClienteServidor()
  const { data: slug, error } = await supabase.rpc('aceptar_invitacion', {
    p_token: codigo,
  })

  if (error) {
    if (error.code === 'P0002') {
      return {
        ...estadoInicial,
        error: 'Esta invitación ya no sirve: se usó, caducó o la revocaron. Pide un enlace nuevo.',
      }
    }
    if (error.code === '42501') {
      return {
        ...estadoInicial,
        error: 'Esta invitación es para otra dirección de correo.',
      }
    }
    return { ...estadoInicial, error: mensajeDeError(error.code) }
  }

  revalidatePath('/', 'layout')
  redirect(`/${slug}`)
}
