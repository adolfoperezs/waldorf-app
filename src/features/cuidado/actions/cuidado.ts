'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { antecedenteSchema } from '../schemas/cuidado'

/**
 * Escrituras del modulo de cuidado (0024, PRP-010).
 *
 * Todo pasa por funciones de la base: comprueban que quien llama es de la
 * familia o de la administracion, y que la familia acepto el consentimiento
 * de cuidado. La tabla no se escribe por la API.
 */

type Contexto = { escuelaId: string; slug: string }

const errores = (error: z.ZodError) => z.flattenError(error).fieldErrors

function hecho(ctx: Contexto): EstadoFormulario {
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

const SIN_CONSENTIMIENTO =
  'No se pudo guardar. Revisa la fecha de término, y que la familia tenga aceptado el consentimiento de datos de cuidado.'

function error(codigo: string | undefined): EstadoFormulario {
  if (codigo === '22023') return { ...estadoInicial, error: SIN_CONSENTIMIENTO }
  if (codigo === '23514') {
    return {
      ...estadoInicial,
      error: 'Hay demasiados antecedentes anotados. Quita los que ya no apliquen.',
    }
  }
  return { ...estadoInicial, error: mensajeDeError(codigo ?? '42501') }
}

/** Anota un antecedente nuevo, o corrige uno que ya estaba. */
export async function guardarAntecedente(
  ctx: Contexto,
  ninoId: string,
  antecedenteId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = antecedenteSchema.safeParse({
    clase: formData.get('clase'),
    descripcion: formData.get('descripcion'),
    queHacer: formData.get('queHacer') ?? '',
    hasta: formData.get('hasta') ?? '',
  })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }
  const d = analisis.data

  const datos = {
    p_clase: d.clase,
    p_descripcion: d.descripcion,
    p_que_hacer: d.queHacer || undefined,
    p_hasta: d.hasta || undefined,
  }

  const supabase = await crearClienteServidor()
  const { error: fallo } = antecedenteId
    ? await supabase.rpc('corregir_cuidado', { p_id: antecedenteId, ...datos })
    : await supabase.rpc('anotar_cuidado', { p_nino: ninoId, ...datos })
  if (fallo) return error(fallo.code)
  return hecho(ctx)
}

/** Quitar es borrar: lo que ya no aplica no se conserva. */
export async function quitarAntecedente(
  ctx: Contexto,
  antecedenteId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error: fallo } = await supabase.rpc('quitar_cuidado', { p_id: antecedenteId })
  if (fallo) return error(fallo.code)
  return hecho(ctx)
}

/** "Lo de este nino esta al dia", tambien cuando no hay nada que anotar. */
export async function confirmarCuidado(
  ctx: Contexto,
  ninoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error: fallo } = await supabase.rpc('confirmar_cuidado', { p_nino: ninoId })
  if (fallo) return error(fallo.code)
  return hecho(ctx)
}
