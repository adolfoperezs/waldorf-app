import 'server-only'

/**
 * La configuracion del correo del sistema (0027, PRP-013). Vive en el entorno
 * del servidor, nunca en el repositorio ni en el navegador.
 *
 * Mientras falte una sola pieza, el correo esta apagado: no se encola nada a
 * pedido ni se envia nada. Se enciende cuando la escuela entrega la cuenta
 * remitente (docs/SETUP.md).
 */
export type ConfiguracionDeCorreo = {
  host: string
  puerto: number
  usuario: string
  clave: string
  /** La direccion desde la que sale todo. El nombre que se muestra es el de cada escuela. */
  remitente: string
  /**
   * La clave de la tarea: la que Vercel manda al llamar la ruta programada y
   * la que la base exige (guarda solo su huella). No es la llave de servicio:
   * solo abre la cola de correos.
   */
  claveDeTarea: string
}

export function configuracionDeCorreo(): ConfiguracionDeCorreo | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CORREO_REMITENTE, CRON_SECRET } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !CORREO_REMITENTE || !CRON_SECRET) return null
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(CORREO_REMITENTE)) return null

  const puerto = Number(SMTP_PORT || 465)
  if (!Number.isInteger(puerto) || puerto <= 0) return null

  return {
    host: SMTP_HOST,
    puerto,
    usuario: SMTP_USER,
    clave: SMTP_PASS,
    remitente: CORREO_REMITENTE,
    claveDeTarea: CRON_SECRET,
  }
}

export function correoConfigurado(): boolean {
  return configuracionDeCorreo() !== null
}
