import { respuestaDeRespaldo } from '@/features/plataforma/lib/respaldo'
import { escuelaPorSlug } from '@/features/tenencia/queries/escuela'

/**
 * El respaldo de la escuela, para su administrador master: una escuela puede
 * llevarse todos sus datos cuando quiera (docs/PRIVACY.md, Portabilidad).
 * exportar_escuela rechaza a quien no es master (0016).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const escuela = await escuelaPorSlug(slug)
  if (!escuela) return new Response('No encontrado', { status: 404 })
  return respuestaDeRespaldo(escuela.id)
}
