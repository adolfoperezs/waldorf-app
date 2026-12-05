import 'server-only'
import { createClient } from '@supabase/supabase-js'
import nodemailer from 'nodemailer'
import type { Database } from '@/shared/supabase/tipos'
import { configuracionDeCorreo } from './configuracion'
import { armarCorreo } from './plantillas'

/**
 * El despacho del correo del sistema (0027, PRP-013).
 *
 * No atiende a ningun usuario y aun asi no usa la llave de servicio: habla
 * con la base con la anon key y la clave de la tarea, que solo abre la cola
 * de correos. Que se envia y a quien lo decide la base; aqui solo se arma el
 * texto y se entrega al servidor de correo.
 *
 * Nada de lo que pasa aqui escribe direcciones ni nombres en los registros.
 */

export type ResultadoDeDespacho = {
  /** Recordatorios que las rondas pidieron encolar en esta pasada. */
  encolados: number
  enviados: number
  fallidos: number
}

/** Un codigo corto para la cola. Nunca el mensaje del servidor de correo. */
function codigoDeError(error: unknown): string {
  const codigo =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
  if (codigo === 'EAUTH') return 'smtp_autenticacion'
  if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'ECONNREFUSED', 'ECONNRESET'].includes(codigo)) {
    return 'smtp_conexion'
  }
  if (codigo === 'EENVELOPE') return 'smtp_destinatario'
  return 'smtp_rechazo'
}

/** Con el servidor caido o la clave mala, insistir con el resto no sirve. */
const esDelServidor = (codigo: string) =>
  codigo === 'smtp_autenticacion' || codigo === 'smtp_conexion'

/**
 * Envia lo que hay en la cola. Null si el correo no esta configurado.
 *
 * @param sitio          La direccion publica del sitio, para los enlaces.
 * @param encolarRondas  La tarea diaria: antes de enviar, encola lo que piden las rondas.
 * @param limiteMs       Cuanto puede durar. Lo que no alcance sale en la proxima pasada.
 */
export async function despacharCorreos({
  sitio,
  encolarRondas,
  limiteMs = 40_000,
}: {
  sitio: string
  encolarRondas: boolean
  limiteMs?: number
}): Promise<ResultadoDeDespacho | null> {
  const cfg = configuracionDeCorreo()
  if (!cfg) return null

  const inicio = Date.now()
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  )
  const resultado: ResultadoDeDespacho = { encolados: 0, enviados: 0, fallidos: 0 }

  if (encolarRondas) {
    const { data, error } = await supabase.rpc('tarea_recordatorios', {
      p_clave: cfg.claveDeTarea,
    })
    if (error) throw new Error('correo: la base rechazo la tarea')
    resultado.encolados = data ?? 0
  }

  const transporte = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.puerto,
    secure: cfg.puerto === 465,
    auth: { user: cfg.usuario, pass: cfg.clave },
    pool: true,
    maxConnections: 2,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  })

  try {
    let servidorCaido = false
    while (!servidorCaido && Date.now() - inicio < limiteMs) {
      const { data: tanda, error } = await supabase.rpc('tarea_correos_tomar', {
        p_clave: cfg.claveDeTarea,
        p_limite: 10,
      })
      if (error) throw new Error('correo: la base rechazo la tarea')
      if (!tanda?.length) break

      for (const correo of tanda) {
        let codigo: string | null = null
        if (servidorCaido) {
          codigo = 'smtp_conexion'
        } else {
          const armado = armarCorreo(correo, sitio)
          if (!armado) {
            codigo = 'sin_plantilla'
          } else {
            try {
              await transporte.sendMail({
                from: { name: correo.escuela, address: cfg.remitente },
                to: correo.para,
                subject: armado.asunto,
                text: armado.texto,
                html: armado.html,
              })
            } catch (e) {
              codigo = codigoDeError(e)
              servidorCaido = esDelServidor(codigo)
            }
          }
        }

        await supabase.rpc('tarea_correos_marcar', {
          p_clave: cfg.claveDeTarea,
          p_id: correo.id,
          p_enviado: codigo === null,
          ...(codigo ? { p_error: codigo } : {}),
        })
        if (codigo === null) resultado.enviados += 1
        else resultado.fallidos += 1
      }
    }
  } finally {
    transporte.close()
  }

  return resultado
}
