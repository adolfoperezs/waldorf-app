import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Salud del sitio: responde 200 si la aplicacion Y la base responden.
 *
 * La consulta un monitor externo y un latido diario (.github/workflows). Hace
 * una sola llamada a `latido()` (0020), que no lee ninguna tabla. Es publica y
 * no dice nada mas que si/no: ni version, ni nombres, ni el error de la base.
 */
export async function GET() {
  let viva = false
  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase.rpc('latido')
    viva = !error && data === true
  } catch {
    viva = false
  }

  return Response.json(
    { ok: viva },
    { status: viva ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  )
}
