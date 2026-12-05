'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { instanteEnZona } from '../lib/fechas'
import { eventoSchema } from '../schemas/ritmo'
import type { ContextoEscuela } from './contexto'

/** Los campos del formulario de un encuentro, ya validados y en forma de fila. */
function leerEvento(ctx: ContextoEscuela, formData: FormData) {
  const analisis = eventoSchema.safeParse({
    tipo: formData.get('tipo'),
    titulo: formData.get('titulo'),
    descripcion: formData.get('descripcion') ?? '',
    lugar: formData.get('lugar') ?? '',
    fecha: formData.get('fecha'),
    hora: formData.get('hora') ?? '',
    requiereInscripcion: formData.get('requiereInscripcion') === 'on',
    cupo: formData.get('cupo') ?? '',
    publico: formData.get('publico') === 'on',
  })

  if (!analisis.success) {
    return { errores: z.flattenError(analisis.error).fieldErrors }
  }

  const d = analisis.data
  return {
    fila: {
      tipo: d.tipo,
      titulo: d.titulo,
      descripcion: d.descripcion || null,
      lugar: d.lugar || null,
      // La hora que escribe la administracion es la de la escuela, no la del
      // navegador. Ver instanteEnZona.
      inicio: instanteEnZona(d.fecha, d.hora || '09:00', ctx.zonaHoraria),
      requiere_inscripcion: d.requiereInscripcion,
      cupo: typeof d.cupo === 'number' ? d.cupo : null,
      publico: d.publico,
    },
  }
}

export async function crearEvento(
  ctx: ContextoEscuela,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const leido = leerEvento(ctx, formData)
  if (!leido.fila) return { ...estadoInicial, errores: leido.errores }

  const supabase = await crearClienteServidor()
  const { error } = await supabase
    .from('eventos')
    .insert({ escuela_id: ctx.escuelaId, ...leido.fila })

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/** Corregir un encuentro: lo escriben los gestores (eventos_write). */
export async function actualizarEvento(
  ctx: ContextoEscuela,
  eventoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const leido = leerEvento(ctx, formData)
  if (!leido.fila) return { ...estadoInicial, errores: leido.errores }

  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('eventos')
    .update(leido.fila)
    .eq('id', eventoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  // Sin filas y sin error: la RLS filtro el cambio.
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/**
 * Borrar un encuentro. Se lleva sus inscripciones (on delete cascade): un
 * encuentro que no fue no deja asistencia que conservar. Queda en la auditoria.
 */
export async function borrarEvento(
  ctx: ContextoEscuela,
  eventoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('eventos')
    .delete()
    .eq('id', eventoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }

  revalidatePath(`/${ctx.slug}`, 'layout')
  redirect(`/${ctx.slug}/eventos`)
}

/**
 * Inscribirse o darse de baja.
 *
 * La politica evento_inscripciones_propia deja que cada persona gestione su
 * propia inscripcion y solo la suya: `perfil_id = auth.uid()`.
 */
export async function alternarInscripcion(
  ctx: ContextoEscuela,
  eventoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }

  const { data: existente } = await supabase
    .from('evento_inscripciones')
    .select('id')
    .eq('evento_id', eventoId)
    .eq('perfil_id', user.id)
    .maybeSingle()

  const { error } = existente
    ? await supabase.from('evento_inscripciones').delete().eq('id', existente.id)
    : await supabase.from('evento_inscripciones').insert({
        escuela_id: ctx.escuelaId,
        evento_id: eventoId,
        perfil_id: user.id,
      })

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  revalidatePath(`/${ctx.slug}/eventos/${eventoId}`)
  return { ok: true }
}

/** Asistencia: la registra quien organiza, no quien asiste. */
export async function marcarAsistencia(
  ctx: ContextoEscuela,
  inscripcionId: string,
  eventoId: string,
  asistio: boolean,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase
    .from('evento_inscripciones')
    .update({ asistio })
    .eq('id', inscripcionId)

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  revalidatePath(`/${ctx.slug}/eventos/${eventoId}`)
  return { ok: true }
}
