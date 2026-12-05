'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { contactoSchema, parentescoSchema } from '../schemas/ficha'

/**
 * La ficha de familia (0023, PRP-009).
 *
 * Los contactos los escribe la familia (lo suyo) y la administracion, por la
 * RLS. El parentesco y la confirmacion pasan por funciones de la base, que
 * comprueban quien llama: esconder un boton no protege nada.
 */

type Contexto = { escuelaId: string; slug: string }

const errores = (error: z.ZodError) => z.flattenError(error).fieldErrors

function hecho(ctx: Contexto): EstadoFormulario {
  // Cambian la ficha, la lista de Familias y el aviso de la portada.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/** Agrega una persona a la ficha, o corrige una que ya estaba. */
export async function guardarContacto(
  ctx: Contexto,
  familiaId: string,
  contactoId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = contactoSchema.safeParse({
    nombre: formData.get('nombre'),
    relacion: formData.get('relacion'),
    telefono: formData.get('telefono') ?? '',
    puedeRetirar: formData.get('puedeRetirar') === 'on',
    esEmergencia: formData.get('esEmergencia') === 'on',
  })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }
  const d = analisis.data

  const fila = {
    nombre: d.nombre,
    relacion: d.relacion,
    telefono: d.telefono || null,
    puede_retirar: d.puedeRetirar,
    es_emergencia: d.esEmergencia,
  }

  const supabase = await crearClienteServidor()

  if (contactoId) {
    const { data, error } = await supabase
      .from('familia_contactos')
      .update(fila)
      .eq('id', contactoId)
      .eq('familia_id', familiaId)
      .eq('escuela_id', ctx.escuelaId)
      .select('id')
    if (error || !data?.length) {
      return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
    }
    return hecho(ctx)
  }

  const { error } = await supabase
    .from('familia_contactos')
    .insert({ ...fila, escuela_id: ctx.escuelaId, familia_id: familiaId })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '23514'
          ? 'Una familia puede anotar hasta 12 personas. Quita una antes de agregar otra.'
          : mensajeDeError(error.code),
    }
  }
  return hecho(ctx)
}

export async function quitarContacto(
  ctx: Contexto,
  contactoId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('familia_contactos')
    .delete()
    .eq('id', contactoId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}

/** Quien es cada apoderado para los ninos: "madre", "abuelo", "tutora". */
export async function anotarParentesco(
  ctx: Contexto,
  miembroId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = parentescoSchema.safeParse({ relacion: formData.get('relacion') })
  if (!analisis.success) return { ...estadoInicial, errores: errores(analisis.error) }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('anotar_parentesco', {
    p_miembro: miembroId,
    p_relacion: analisis.data.relacion,
  })
  if (error) {
    return {
      ...estadoInicial,
      error: error.code === '22023' ? 'Revisa el parentesco.' : mensajeDeError(error.code),
    }
  }
  return hecho(ctx)
}

const FALTA: Record<string, string> = {
  falta_parentesco: 'Falta anotar quién es cada apoderado para los niños (madre, padre, tutora…).',
  falta_telefono:
    'Falta un teléfono a quien llamar: deja el tuyo en Mi cuenta, o agrega un contacto de emergencia.',
}

/** "La ficha esta al dia". La base dice que falta, si falta algo. */
export async function confirmarFicha(
  ctx: Contexto,
  familiaId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc('confirmar_ficha_de_familia', {
    p_familia: familiaId,
  })
  if (error) {
    return {
      ...estadoInicial,
      error:
        error.code === '22023'
          ? 'Esta familia está dada de baja.'
          : mensajeDeError(error.code),
    }
  }
  if (data !== 'ok') {
    return { ...estadoInicial, error: FALTA[data ?? ''] ?? 'La ficha todavía no está completa.' }
  }
  return hecho(ctx)
}
