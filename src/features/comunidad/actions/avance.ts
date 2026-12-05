'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { correoConfigurado } from '@/features/correo/lib/configuracion'
import { despacharCorreos } from '@/features/correo/lib/despacho'
import { origen } from '@/features/tenencia/lib/origen'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { EstadoRecordatorio } from '../lib/avance'
import { rondaSchema } from '../schemas/avance'

/**
 * Las rondas de fichas (0025, PRP-011). Las abren y corrigen administracion
 * y gestion: lo decide la RLS, no el boton.
 */

type Contexto = { escuelaId: string; slug: string }

function hecho(ctx: Contexto): EstadoFormulario {
  // Una ronda cambia el panel, las fichas y los avisos de todas las portadas.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

const mensaje = (codigo?: string | null) =>
  codigo === '23505' ? 'Ya hay una ronda que empieza ese día.' : mensajeDeError(codigo)

/** Abre una ronda, o corrige una que ya existe. */
export async function guardarRonda(
  ctx: Contexto,
  rondaId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = rondaSchema.safeParse({
    nombre: formData.get('nombre'),
    desde: formData.get('desde'),
    plazo: formData.get('plazo') ?? '',
    recordar_cada_dias: formData.get('recordar_cada_dias') ?? '',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: z.flattenError(analisis.error).fieldErrors }
  }
  const d = analisis.data
  const fila = {
    nombre: d.nombre,
    desde: d.desde,
    plazo: d.plazo || null,
    recordar_cada_dias: d.recordar_cada_dias === '' ? null : d.recordar_cada_dias,
  }

  const supabase = await crearClienteServidor()

  if (rondaId) {
    const { data, error } = await supabase
      .from('rondas_de_fichas')
      .update(fila)
      .eq('id', rondaId)
      .eq('escuela_id', ctx.escuelaId)
      .select('id')
    if (error || !data?.length) {
      return { ...estadoInicial, error: mensaje(error?.code ?? '42501') }
    }
    return hecho(ctx)
  }

  const { error } = await supabase
    .from('rondas_de_fichas')
    .insert({ ...fila, escuela_id: ctx.escuelaId })
  if (error) return { ...estadoInicial, error: mensaje(error.code) }
  return hecho(ctx)
}

/**
 * Borra una ronda. No borra ninguna confirmacion: solo vuelve a contar las
 * de antes.
 */
export async function borrarRonda(
  ctx: Contexto,
  rondaId: string,
  _previo: EstadoFormulario,
  _formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('rondas_de_fichas')
    .delete()
    .eq('id', rondaId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')
  if (error || !data?.length) {
    return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }
  }
  return hecho(ctx)
}

/**
 * "Recordar ahora" (0027, PRP-013): un correo a cada persona con cuenta de
 * las familias con pendientes. A quien, lo decide la base; aqui solo se pide
 * y, ya respondida la pagina, se despacha la cola.
 */
export async function recordarFichas(
  ctx: Contexto,
  _previo: EstadoRecordatorio,
  _formData: FormData,
): Promise<EstadoRecordatorio> {
  // Sin servidor de correo, encolar solo dejaria correos que vencen sin salir.
  if (!correoConfigurado()) {
    return { ok: false, error: 'El correo del sistema todavía no está configurado.' }
  }

  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc('recordar_fichas', { p_escuela: ctx.escuelaId })
  if (error) return { ok: false, error: mensajeDeError(error.code) }

  const encolados = data ?? 0
  if (encolados > 0) {
    const sitio = await origen()
    after(async () => {
      try {
        await despacharCorreos({ sitio, encolarRondas: false })
      } catch {
        // Lo que no salio ahora sale con la tarea diaria.
        console.error('correo: fallo el despacho tras "recordar ahora"')
      }
    })
  }

  revalidatePath(`/${ctx.slug}/fichas`)
  return { ok: true, encolados }
}
