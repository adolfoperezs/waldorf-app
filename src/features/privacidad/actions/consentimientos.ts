'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { EFECTO_LISTA_DEL_CURSO } from '../lib/consentimientos'
import {
  papelSchema,
  textoSchema,
  tipoNuevoSchema,
  tipoSchema,
} from '../schemas/consentimientos'

/**
 * Consentimientos y compromisos (0021, PRP-008).
 *
 * Tipos y textos los escribe administracion por la RLS. Las respuestas no se
 * escriben por la tabla: entran por dos funciones de la base que comprueban
 * quien responde y dejan el registro inmutable.
 */

type Contexto = { escuelaId: string; slug: string }

const errores = (error: z.ZodError) => z.flattenError(error).fieldErrors

function hecho(ctx: Contexto): EstadoFormulario {
  // Cambian la portada de la familia (aviso de pendientes) y la lista del curso.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

const UN_SOLO_EFECTO =
  'Ya hay otro consentimiento activo que decide la lista del curso. Desactívalo primero.'

/** Un consentimiento nuevo nace con su primer texto: sin texto no se puede responder. */
export async function crearTipo(
  ctx: Contexto,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = tipoNuevoSchema.safeParse({
    nombre: formData.get('nombre'),
    descripcion: formData.get('descripcion') ?? '',
    clase: formData.get('clase'),
    listaDelCurso: formData.get('listaDelCurso') === 'on',
    texto: formData.get('texto'),
  })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }
  const d = analisis.data

  const supabase = await crearClienteServidor()
  const { count } = await supabase
    .from('tipos_consentimiento')
    .select('id', { count: 'exact', head: true })
    .eq('escuela_id', ctx.escuelaId)

  const { data: tipo, error } = await supabase
    .from('tipos_consentimiento')
    .insert({
      escuela_id: ctx.escuelaId,
      nombre: d.nombre,
      descripcion: d.descripcion || null,
      es_compromiso: d.clase === 'compromiso',
      efecto: d.listaDelCurso ? EFECTO_LISTA_DEL_CURSO : null,
      orden: (count ?? 0) + 1,
    })
    .select('id')
    .maybeSingle()

  if (error?.code === '23505') {
    return d.listaDelCurso
      ? { ...estadoInicial, error: `Ya existe uno con ese nombre, o: ${UN_SOLO_EFECTO}` }
      : { ...estadoInicial, errores: { nombre: ['Ya hay uno con ese nombre'] } }
  }
  if (error || !tipo) return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }

  const { error: errorTexto } = await supabase
    .from('textos_consentimiento')
    // La version la pone la base (trigger de 0021); este 1 no decide nada.
    .insert({ escuela_id: ctx.escuelaId, tipo_id: tipo.id, version: 1, texto: d.texto })
  if (errorTexto) {
    revalidatePath(`/${ctx.slug}`, 'layout')
    return {
      ...estadoInicial,
      error: 'Se creó, pero no pudimos guardar su texto. Agrégalo desde “Texto”.',
    }
  }

  return hecho(ctx)
}

export async function actualizarTipo(
  ctx: Contexto,
  tipoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = tipoSchema.safeParse({
    nombre: formData.get('nombre'),
    descripcion: formData.get('descripcion') ?? '',
  })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }

  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('tipos_consentimiento')
    .update({ nombre: analisis.data.nombre, descripcion: analisis.data.descripcion || null })
    .eq('id', tipoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  if (error?.code === '23505') {
    return { ...estadoInicial, errores: { nombre: ['Ya hay uno con ese nombre'] } }
  }
  // Sin filas y sin error: la RLS filtro el cambio.
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}

/** Dejar de pedirlo, o volver a pedirlo. Las respuestas dadas se conservan. */
export async function activarTipo(
  ctx: Contexto,
  tipoId: string,
  activo: boolean,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('tipos_consentimiento')
    .update({ activo })
    .eq('id', tipoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  if (error?.code === '23505') return { ...estadoInicial, error: UN_SOLO_EFECTO }
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}

/** Solo se borra lo que nadie respondio: lo respondido se desactiva. */
export async function borrarTipo(
  ctx: Contexto,
  tipoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('tipos_consentimiento')
    .delete()
    .eq('id', tipoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')

  if (error?.code === '23503' || error?.code === '23514') {
    return {
      ...estadoInicial,
      error: 'Ya tiene respuestas de familias: no se borra. Puedes desactivarlo.',
    }
  }
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}

/**
 * Guardar el texto de un tipo. Con `textoId`, corrige esa version (solo si
 * nadie la respondio: lo hace cumplir un trigger). Sin el, publica una nueva.
 */
export async function guardarTexto(
  ctx: Contexto,
  tipoId: string,
  textoId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = textoSchema.safeParse({ texto: formData.get('texto') })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }

  const supabase = await crearClienteServidor()

  if (textoId) {
    const { data, error } = await supabase
      .from('textos_consentimiento')
      .update({ texto: analisis.data.texto })
      .eq('id', textoId)
      .eq('tipo_id', tipoId)
      .eq('escuela_id', ctx.escuelaId)
      .select('id')
    if (error?.code === '23514') {
      return {
        ...estadoInicial,
        error: 'Mientras lo corregías, una familia lo respondió. Vuelve a abrirlo para publicar una versión nueva.',
      }
    }
    if (error || !data?.length) {
      return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
    }
    return hecho(ctx)
  }

  const { error } = await supabase
    .from('textos_consentimiento')
    .insert({ escuela_id: ctx.escuelaId, tipo_id: tipoId, version: 1, texto: analisis.data.texto })
  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }
  return hecho(ctx)
}

/** La familia responde. Quien, cuando y que version los anota la base. */
export async function responderConsentimiento(
  ctx: Contexto,
  familiaId: string,
  tipoId: string,
  otorgado: boolean,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('responder_consentimiento', {
    p_familia: familiaId,
    p_tipo: tipoId,
    p_otorgado: otorgado,
  })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '22023'
          ? 'Esa respuesta ya estaba registrada, o este consentimiento ya no está disponible.'
          : mensajeDeError(error.code),
    }
  }
  return hecho(ctx)
}

/** Administracion registra lo que la familia firmo en papel. */
export async function registrarEnPapel(
  ctx: Contexto,
  familiaId: string,
  tipoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = papelSchema.safeParse({
    respuesta: formData.get('respuesta'),
    fecha: formData.get('fecha'),
  })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('registrar_consentimiento_en_papel', {
    p_familia: familiaId,
    p_tipo: tipoId,
    p_otorgado: analisis.data.respuesta === 'si',
    p_fecha: analisis.data.fecha,
  })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '22023'
          ? 'Revisa la fecha del documento. Si la respuesta es la misma que ya estaba, no hace falta registrarla.'
          : mensajeDeError(error.code),
    }
  }
  return hecho(ctx)
}
