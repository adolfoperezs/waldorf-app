import { timingSafeEqual } from 'node:crypto'
import { despacharCorreos } from '@/features/correo/lib/despacho'
import { origen } from '@/features/tenencia/lib/origen'

/**
 * La tarea diaria del correo (0027, PRP-013): encola los recordatorios que
 * piden las rondas y envia lo que hay en la cola.
 *
 * La llama Vercel una vez al dia (vercel.json), con `Authorization: Bearer
 * $CRON_SECRET`. Sin esa clave no hace nada; y la base la vuelve a exigir en
 * cada llamada, porque guarda su huella. Responde solo cuentas: ni
 * direcciones, ni nombres, ni el error del servidor de correo.
 */
export const maxDuration = 60

const SIN_CACHE = { 'Cache-Control': 'no-store' }

function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export async function GET(request: Request) {
  const clave = process.env.CRON_SECRET
  const recibida = request.headers.get('authorization') ?? ''
  if (!clave || clave.length < 32 || !iguales(recibida, `Bearer ${clave}`)) {
    return Response.json({ ok: false }, { status: 401, headers: SIN_CACHE })
  }

  try {
    const resultado = await despacharCorreos({ sitio: await origen(), encolarRondas: true })
    return Response.json(
      resultado ? { ok: true, configurado: true, ...resultado } : { ok: true, configurado: false },
      { headers: SIN_CACHE },
    )
  } catch {
    console.error('correo: fallo la tarea diaria')
    return Response.json({ ok: false }, { status: 500, headers: SIN_CACHE })
  }
}
