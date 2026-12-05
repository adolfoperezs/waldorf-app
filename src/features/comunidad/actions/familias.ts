'use server'

import { revalidatePath } from 'next/cache'
import { generarCodigo } from '@/features/tenencia/lib/invitacion'
import { origen } from '@/features/tenencia/lib/origen'
import { textoInvitacionFamilia } from '@/features/tenencia/lib/texto-invitacion'
import { mensajeDeError } from '@/shared/lib/errores-postgres'
import { erroresPorRuta, estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import {
  egresoSchema,
  invitarIntegranteSchema,
  ninoEditadoSchema,
  ninoSchema,
  nombreDeFamiliaSchema,
  sumarFamiliaSchema,
} from '../schemas/comunidad'

type ContextoAdmin = { escuelaId: string; slug: string; escuelaNombre: string }

export type EstadoFamilia = EstadoFormulario & {
  /** El enlace se devuelve UNA vez: la base solo guarda su huella. */
  texto?: string
}

/** Los campos `ninos.0.nombre`, `ninos.1.nombre`... del formulario, en orden. */
function ninosDelFormulario(formData: FormData) {
  const porIndice = new Map<number, Record<string, string>>()
  for (const [clave, valor] of formData.entries()) {
    const partes = /^ninos\.(\d+)\.(\w+)$/.exec(clave)
    if (!partes || typeof valor !== 'string') continue
    const indice = Number(partes[1])
    const nino = porIndice.get(indice) ?? {}
    nino[partes[2]] = valor
    porIndice.set(indice, nino)
  }
  return [...porIndice.entries()].sort(([a], [b]) => a - b).map(([, nino]) => nino)
}

/**
 * "+ Sumar familia" (lineamiento, 3.3): la familia, sus ninos y un enlace de
 * invitacion en un solo paso.
 *
 * Va por la funcion sumar_familia, que es SECURITY INVOKER: no se salta nada,
 * cada insercion pasa por la RLS de administracion. Existe para que las tres
 * escrituras sean una transaccion. El codigo se genera aqui y a la base solo
 * viaja su huella.
 */
export async function sumarFamilia(
  ctx: ContextoAdmin,
  _previo: EstadoFamilia,
  formData: FormData,
): Promise<EstadoFamilia> {
  const analisis = sumarFamiliaSchema.safeParse({
    nombre: formData.get('nombre'),
    correo: formData.get('correo') ?? '',
    ninos: ninosDelFormulario(formData),
  })

  if (!analisis.success) {
    return {
      ...estadoInicial,
      errores: erroresPorRuta(analisis.error),
      error: 'Revisa los campos marcados.',
    }
  }

  const { nombre, correo, ninos } = analisis.data
  const { codigo, huella } = generarCodigo()
  const supabase = await crearClienteServidor()

  const { error } = await supabase.rpc('sumar_familia', {
    p_escuela: ctx.escuelaId,
    p_nombre: nombre,
    p_ninos: ninos.map((nino) => ({
      nombre: nino.nombre,
      apellidos: nino.apellidos,
      fecha_nacimiento: nino.fechaNacimiento,
      grupo_id: nino.grupoId || null,
    })),
    p_token_hash: huella,
    p_email: correo || undefined,
  })

  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  const enlace = `${await origen()}/invitacion/${codigo}`

  revalidatePath(`/${ctx.slug}`, 'layout')
  return {
    ok: true,
    texto: textoInvitacionFamilia({
      escuela: ctx.escuelaNombre,
      ninos: ninos.map((nino) => nino.nombre),
      enlace,
      correo: correo || null,
    }),
  }
}

/**
 * Otro enlace para la misma familia: el segundo apoderado, o uno nuevo si el
 * primero se perdio. Pasa por invitaciones_admin, como toda invitacion.
 */
export async function invitarIntegrante(
  ctx: ContextoAdmin,
  familiaId: string,
  nombresNinos: string[],
  _previo: EstadoFamilia,
  formData: FormData,
): Promise<EstadoFamilia> {
  const analisis = invitarIntegranteSchema.safeParse({ correo: formData.get('correo') ?? '' })
  if (!analisis.success) {
    return { ...estadoInicial, errores: erroresPorRuta(analisis.error) }
  }

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ...estadoInicial, error: 'Necesitas iniciar sesión.' }

  const { codigo, huella } = generarCodigo()
  const correo = analisis.data.correo

  const { data, error } = await supabase
    .from('invitaciones')
    .insert({
      escuela_id: ctx.escuelaId,
      rol: 'familia',
      familia_id: familiaId,
      email: correo || null,
      token_hash: huella,
      creada_por: user.id,
    })
    .select('id')

  if (error || !data?.length) return { ...estadoInicial, error: mensajeDeError(error?.code) }

  const enlace = `${await origen()}/invitacion/${codigo}`

  revalidatePath(`/${ctx.slug}/familias`)
  return {
    ok: true,
    texto: textoInvitacionFamilia({
      escuela: ctx.escuelaNombre,
      ninos: nombresNinos,
      enlace,
      correo: correo || null,
    }),
  }
}

// ---------------------------------------------------------------------
// Corregir lo que ya existe (0019)
//
// Los ninos van por funciones de la base y no por la tabla: sus columnas no
// se leen por la API (0008), y cada funcion comprueba que quien llama es
// administracion de la escuela del registro. Aqui solo se valida la forma.
// ---------------------------------------------------------------------

/**
 * Las funciones de 0019 usan 22023 para "esto no se puede en el estado en
 * que esta el registro". El mensaje general de ese codigo habla de otra cosa.
 */
function errorDe(codigo: string | undefined, si22023: string): EstadoFormulario {
  return { ...estadoInicial, error: codigo === '22023' ? si22023 : mensajeDeError(codigo) }
}

function hecho(ctx: ContextoAdmin): EstadoFormulario {
  // Un nino cambia tambien "Mi curso", la lista del curso y el inicio.
  revalidatePath(`/${ctx.slug}`, 'layout')
  return { ok: true }
}

/** Un hermano que entra despues, o un nino que falto al sumar la familia. */
export async function sumarNino(
  ctx: ContextoAdmin,
  familiaId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = ninoSchema.safeParse({
    nombre: formData.get('nombre'),
    apellidos: formData.get('apellidos'),
    fechaNacimiento: formData.get('fechaNacimiento'),
    grupoId: formData.get('grupoId') ?? '',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: erroresPorRuta(analisis.error) }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('sumar_nino', {
    p_familia: familiaId,
    p_nombre: analisis.data.nombre,
    p_apellidos: analisis.data.apellidos,
    p_fecha_nacimiento: analisis.data.fechaNacimiento,
    p_grupo: analisis.data.grupoId || undefined,
  })
  if (error) return errorDe(error.code, 'Revisa el nombre, los apellidos y la fecha de nacimiento.')

  return hecho(ctx)
}

/** Corregir los datos de un nino o cambiarlo de grupo. */
export async function actualizarNino(
  ctx: ContextoAdmin,
  ninoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = ninoEditadoSchema.safeParse({
    nombre: formData.get('nombre'),
    apellidos: formData.get('apellidos'),
    nombrePreferido: formData.get('nombrePreferido') ?? '',
    fechaNacimiento: formData.get('fechaNacimiento'),
    grupoId: formData.get('grupoId') ?? '',
  })
  if (!analisis.success) {
    return { ...estadoInicial, errores: erroresPorRuta(analisis.error) }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('actualizar_nino', {
    p_nino: ninoId,
    p_nombre: analisis.data.nombre,
    p_apellidos: analisis.data.apellidos,
    p_nombre_preferido: analisis.data.nombrePreferido,
    p_fecha_nacimiento: analisis.data.fechaNacimiento,
    // La funcion acepta null ("sin grupo"); los tipos generados no lo dicen.
    p_grupo: (analisis.data.grupoId || null) as string,
  })
  if (error) return errorDe(error.code, 'Revisa el nombre, los apellidos y la fecha de nacimiento.')

  return hecho(ctx)
}

/** El nino deja la escuela. No se borra: queda con su fecha de egreso. */
export async function egresarNino(
  ctx: ContextoAdmin,
  ninoId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = egresoSchema.safeParse({ fecha: formData.get('fecha') })
  if (!analisis.success) {
    return { ...estadoInicial, errores: erroresPorRuta(analisis.error) }
  }

  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('egresar_nino', {
    p_nino: ninoId,
    p_fecha: analisis.data.fecha,
  })
  if (error) {
    return errorDe(error.code, 'La fecha no puede ser futura ni anterior a su ingreso.')
  }

  return hecho(ctx)
}

export async function reincorporarNino(
  ctx: ContextoAdmin,
  ninoId: string,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('reincorporar_nino', { p_nino: ninoId })
  if (error) return errorDe(error.code, 'Su familia está dada de baja: reactívala primero.')

  return hecho(ctx)
}

/** Renombrar una familia. La tabla la escribe administracion (familias_write). */
export async function renombrarFamilia(
  ctx: ContextoAdmin,
  familiaId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const analisis = nombreDeFamiliaSchema.safeParse({ nombre: formData.get('nombre') })
  if (!analisis.success) {
    return { ...estadoInicial, errores: erroresPorRuta(analisis.error) }
  }

  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('familias')
    .update({ nombre: analisis.data.nombre })
    .eq('id', familiaId)
    .eq('escuela_id', ctx.escuelaId)
    .select('id')
  // Sin filas y sin error: la RLS filtro el cambio.
  if (error || !data?.length) return { ...estadoInicial, error: mensajeDeError(error?.code ?? '42501') }

  return hecho(ctx)
}

/** Sacar a una persona de una familia: deja de ver a esos ninos. */
export async function quitarDeFamilia(
  ctx: ContextoAdmin,
  miembroId: string,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('quitar_de_familia', { p_miembro: miembroId })
  if (error) return { ...estadoInicial, error: mensajeDeError(error.code) }

  return hecho(ctx)
}

/** La familia deja la escuela: sus ninos egresan hoy y sus integrantes dejan de entrar. */
export async function darDeBajaFamilia(
  ctx: ContextoAdmin,
  familiaId: string,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('dar_de_baja_familia', { p_familia: familiaId })
  if (error) return errorDe(error.code, 'La familia ya está dada de baja.')

  return hecho(ctx)
}

export async function reactivarFamilia(
  ctx: ContextoAdmin,
  familiaId: string,
): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc('reactivar_familia', { p_familia: familiaId })
  if (error) return errorDe(error.code, 'La familia no está dada de baja.')

  return hecho(ctx)
}
