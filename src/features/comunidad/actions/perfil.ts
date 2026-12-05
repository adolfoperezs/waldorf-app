'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { SeccionDeEnlace } from '../lib/perfil'
import { enlaceSchema } from '../schemas/perfil'

/**
 * Los enlaces a las carpetas de un nino (0026, PRP-012). Quien escribe en
 * cada seccion lo decide la RLS: la administracion en la administrativa,
 * quien ensena en su grupo en la pedagogica.
 */

type Contexto = { escuelaId: string; slug: string; ninoId: string }

function hecho(ctx: Contexto): EstadoFormulario {
  revalidatePath(`/${ctx.slug}/ninos/${ctx.ninoId}`)
  return { ok: true }
}

/** Agrega un enlace, o corrige uno que ya estaba. */
export async function guardarEnlace(
  ctx: Contexto,
  seccion: SeccionDeEnlace,
  enlaceId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = enlaceSchema.safeParse({
    titulo: formData.get('titulo'),
    url: formData.get('url'),
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()

  if (enlaceId) {
    const { data, error } = await supabase
      .from('enlaces_de_nino')
      .update(analisis.data)
      .eq('id', enlaceId)
      .eq('nino_id', ctx.ninoId)
      .eq('escuela_id', ctx.escuelaId)
      .select('id')
    if (error || !data?.length) {
      return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
    }
    return hecho(ctx)
  }

  const { error } = await supabase.from('enlaces_de_nino').insert({
    ...analisis.data,
    seccion,
    escuela_id: ctx.escuelaId,
    nino_id: ctx.ninoId,
  })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '23514'
          ? 'Un niño puede tener hasta 10 enlaces. Quita uno antes de agregar otro.'
          : mensajeDeError(error.code),
    }
  }
  return hecho(ctx)
}

export async function quitarEnlace(
  ctx: Contexto,
  enlaceId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('enlaces_de_nino')
    .delete()
    .eq('id', enlaceId)
    .eq('nino_id', ctx.ninoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}
