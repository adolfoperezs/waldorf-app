import { z } from 'zod'
import { respuestaDeRespaldo } from '@/features/plataforma/lib/respaldo'

/** Descarga el respaldo de una escuela. El permiso lo decide exportar_escuela. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return new Response('No encontrado', { status: 404 })
  return respuestaDeRespaldo(id)
}
