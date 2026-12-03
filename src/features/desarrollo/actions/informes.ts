'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { datosDeInformeSchema } from '../schemas/informe'

/**
 * Acciones sobre informes de desarrollo.
 *
 * Quien puede lo decide cada funcion de la base (0013): escribe un maestro
 * vigente del grupo del nino, edita y emite solo quien lo escribio, y un
 * informe emitido ya no cambia. Aqui se valida la forma y se traduce el
 * rechazo. Nunca se devuelve el error crudo de Postgres.
 */

type Ctx = { slug: string }

const uuid = z.uuid()

function traducir(codigo: string | undefined): string {
  if (codigo === '42501') return 'No puedes hacer este cambio en este informe.'
  if (codigo === '23514') return 'Escribe el informe antes de emitirlo.'
  if (codigo === '23505') return 'Ese informe ya tiene una versión más nueva.'
  return 'No pudimos guardar. Inténtalo de nuevo.'
}

/** Crea el borrador y lleva a la pagina donde se escribe. */
export async function crearInforme(
  ctx: Ctx,
  ninoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(ninoId).success) return { ...estadoInicial, error: 'Niño no válido.' }

  const analisis = datosDeInformeSchema.safeParse({
    titulo: formData.get('titulo'),
    fecha: formData.get('fecha'),
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()
  const { data: id, error } = await supabase.rpc('guardar_informe', {
    // Nulo = crear. El tipo generado no sabe que el parametro lo admite.
    p_informe: null as unknown as string,
    p_nino: ninoId,
    p_titulo: analisis.data.titulo,
    p_fecha: analisis.data.fecha,
    p_contenido: '',
  })
  if (error || !id) return { ...estadoInicial, error: traducir(error?.code) }

  revalidatePath(`/${ctx.slug}/informes`)
  redirect(`/${ctx.slug}/informes/${id}`)
}

export async function guardarInforme(
  ctx: Ctx,
  informeId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(informeId).success) return { ...estadoInicial, error: 'Informe no válido.' }

  const analisis = datosDeInformeSchema.safeParse({
    titulo: formData.get('titulo'),
    fecha: formData.get('fecha'),
    contenido: formData.get('contenido') ?? '',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('guardar_informe', {
    p_informe: informeId,
    // Al guardar uno existente el nino no cambia: la funcion lo ignora.
    p_nino: null as unknown as string,
    p_titulo: analisis.data.titulo,
    p_fecha: analisis.data.fecha,
    p_contenido: analisis.data.contenido ?? '',
  })
  if (error) return { ...estadoInicial, error: traducir(error.code) }

  // "Guardar y emitir" va en el mismo envio: emitir lo ultimo GUARDADO con el
  // texto nuevo todavia en pantalla dejaria inmutable una version vieja.
  if (formData.get('intencion') === 'emitir') {
    const { error: errorEmitir } = await supabase.rpc('emitir_informe', { p_informe: informeId })
    if (errorEmitir) return { ...estadoInicial, error: traducir(errorEmitir.code) }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

export async function compartirInforme(
  ctx: Ctx,
  informeId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(informeId).success) return { ...estadoInicial, error: 'Informe no válido.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('compartir_informe', { p_informe: informeId })
  if (error) return { ...estadoInicial, error: traducir(error.code) }
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/** Corregir un informe emitido: abre un borrador nuevo que lo reemplaza. */
export async function nuevaVersionDeInforme(
  ctx: Ctx,
  informeId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(informeId).success) return { ...estadoInicial, error: 'Informe no válido.' }
  const supabase = await crearClienteServidor()
  const { data: id, error } = await supabase.rpc('nueva_version_de_informe', {
    p_informe: informeId,
  })
  if (error || !id) return { ...estadoInicial, error: traducir(error?.code) }
  revalidatePath(`/${ctx.slug}/informes`, 'layout')
  redirect(`/${ctx.slug}/informes/${id}`)
}

export async function eliminarBorrador(
  ctx: Ctx,
  informeId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  if (!uuid.safeParse(informeId).success) return { ...estadoInicial, error: 'Informe no válido.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('eliminar_borrador_de_informe', { p_informe: informeId })
  if (error) return { ...estadoInicial, error: traducir(error.code) }
  revalidatePath(`/${ctx.slug}/informes`, 'layout')
  redirect(`/${ctx.slug}/informes`)
}
