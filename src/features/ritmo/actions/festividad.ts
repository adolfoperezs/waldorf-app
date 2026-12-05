'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { festividadSchema } from '../schemas/ritmo'
import type { ContextoEscuela } from './contexto'

/**
 * Las festividades de un anio escolar. Nacen de la plantilla
 * (materializar_plantilla, 0004) y desde aqui se ajustan: cada escuela celebra
 * las suyas y en sus fechas (CLAUDE.md, regla 6). Las escriben los gestores
 * (festividades_write).
 */

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>

function leer(formData: FormData) {
  return festividadSchema.safeParse({
    nombre: formData.get('nombre'),
    descripcion: formData.get('descripcion') ?? '',
    fecha: formData.get('fecha'),
  })
}

/**
 * La fecha tiene que caer dentro del anio, y la festividad cuelga de la epoca
 * de escuela en la que cae, si cae en alguna: igual que al cargar la plantilla.
 */
async function ubicar(supabase: Cliente, anioId: string, fecha: string) {
  const [{ data: anio }, { data: epoca }] = await Promise.all([
    supabase.from('anios_escolares').select('inicio, fin').eq('id', anioId).maybeSingle(),
    supabase
      .from('epocas')
      .select('id')
      .eq('anio_id', anioId)
      .is('grupo_id', null)
      .lte('inicio', fecha)
      .gte('fin', fecha)
      .limit(1)
      .maybeSingle(),
  ])
  if (!anio) return { error: mensajeDeError('P0002') }
  if (fecha < anio.inicio || fecha > anio.fin) {
    return { fueraDelAnio: true as const }
  }
  return { epocaId: epoca?.id ?? null }
}

const FUERA_DEL_ANIO = { fecha: ['La fecha tiene que caer dentro del año escolar'] }

export async function crearFestividad(
  ctx: ContextoEscuela,
  anioId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = leer(formData)
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }
  const d = analisis.data

  const supabase = await crearClienteServidor()
  const lugar = await ubicar(supabase, anioId, d.fecha)
  if (lugar.error) return { ...estadoInicial, error: lugar.error }
  if (lugar.fueraDelAnio) return { ...estadoInicial, errores: FUERA_DEL_ANIO }

  const { error } = await supabase.from('festividades').insert({
    escuela_id: ctx.escuelaId,
    anio_id: anioId,
    epoca_id: lugar.epocaId,
    nombre: d.nombre,
    descripcion: d.descripcion || null,
    fecha: d.fecha,
  })
  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

export async function actualizarFestividad(
  ctx: ContextoEscuela,
  festividadId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = leer(formData)
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }
  const d = analisis.data

  const supabase = await crearClienteServidor()
  const { data: actual } = await supabase
    .from('festividades')
    .select('anio_id')
    .eq('id', festividadId)
    .eq('escuela_id', ctx.escuelaId)
    .maybeSingle()
  if (!actual) return { ...estadoInicial, error: mensajeDeError('P0002') }

  const lugar = await ubicar(supabase, actual.anio_id, d.fecha)
  if (lugar.error) return { ...estadoInicial, error: lugar.error }
  if (lugar.fueraDelAnio) return { ...estadoInicial, errores: FUERA_DEL_ANIO }

  const { data, error } = await supabase
    .from('festividades')
    .update({
      nombre: d.nombre,
      descripcion: d.descripcion || null,
      fecha: d.fecha,
      epoca_id: lugar.epocaId,
    })
    .eq('id', festividadId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  // Sin filas y sin error: la RLS filtro el cambio.
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

export async function borrarFestividad(
  ctx: ContextoEscuela,
  festividadId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('festividades')
    .delete()
    .eq('id', festividadId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}
