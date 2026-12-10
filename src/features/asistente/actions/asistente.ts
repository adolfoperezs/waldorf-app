'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { documentoSchema } from '../schemas/consulta'

/**
 * La configuracion del asistente (0028, PRP-015). Encenderlo es de la
 * administracion; los documentos, de quien configura la escuela. Lo decide
 * la base, no el boton. Una cuenta de demostracion no cambia nada.
 */

type Contexto = { escuelaId: string; slug: string }

function hecho(ctx: Contexto): EstadoFormulario {
  // Encender o apagar cambia el menu de toda la escuela.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

const mensaje = (codigo?: string | null) =>
  codigo === '23514'
    ? 'Entre todos los documentos activos no pueden pasar de 200.000 caracteres ni de 40 documentos. Desactiva alguno o acorta este.'
    : mensajeDeError(codigo)

export async function encenderAsistente(
  ctx: Contexto,
  activo: boolean,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('encender_asistente', {
    p_escuela: ctx.escuelaId,
    p_activo: activo,
  })
  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }
  return hecho(ctx)
}

/** Carga un documento, o corrige uno que ya existe. */
export async function guardarDocumento(
  ctx: Contexto,
  documentoId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = documentoSchema.safeParse({
    titulo: formData.get('titulo'),
    contenido: formData.get('contenido'),
    activo: formData.get('activo') === 'on',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }

  const supabase = await crearClienteServidor()

  if (documentoId) {
    const { data, error } = await supabase
      .from('documentos_del_asistente')
      .update(analisis.data)
      .eq('id', documentoId)
      .eq('escuela_id', ctx.escuelaId)
      .select('id')
    if (error || !data?.length) {
      return { ...estadoInicial, error: mensaje(error?.code ?? '42501') }
    }
    return hecho(ctx)
  }

  const { error } = await supabase
    .from('documentos_del_asistente')
    .insert({ ...analisis.data, escuela_id: ctx.escuelaId })
  if (error) return { ...estadoInicial, error: mensaje(error.code) }
  return hecho(ctx)
}

export async function borrarDocumento(
  ctx: Contexto,
  documentoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('documentos_del_asistente')
    .delete()
    .eq('id', documentoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}
