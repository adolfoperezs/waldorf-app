import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * El respaldo de una escuela como archivo descargable.
 *
 * Lo arma exportar_escuela (0012): responde a la administracion de plataforma
 * y a la administracion de la propia escuela, y deja la exportacion en la
 * auditoria de la escuela. Aqui solo se le pone nombre al archivo.
 *
 * `no-store`: lleva datos de ninos, no debe quedar en ningun cache.
 */
export async function respuestaDeRespaldo(escuelaId: string): Promise<Response> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc('exportar_escuela', { p_escuela: escuelaId })

  if (error || !data) {
    // Sin permiso o sin escuela: desde fuera, indistinguibles.
    return new Response('No encontrado', { status: 404 })
  }

  const respaldo = data as { escuela?: { slug?: string } }
  const slug = (respaldo.escuela?.slug ?? 'escuela').replace(/[^a-z0-9-]/g, '')
  const fecha = new Date().toISOString().slice(0, 10)

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="respaldo-${slug}-${fecha}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
