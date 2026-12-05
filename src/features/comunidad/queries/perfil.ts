import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import type { Enlace, PerfilDeNino } from '../lib/perfil'

/**
 * Lecturas del perfil de un nino (0026, PRP-012).
 */

/**
 * El perfil, o null si no existe, no es de esta escuela o quien mira no
 * puede abrirlo. Lectura auditada: pasa por perfil_de_nino.
 */
export async function perfilDeNino(
  escuelaId: string,
  ninoId: string,
): Promise<PerfilDeNino | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('perfil_de_nino', { p_nino: ninoId })
  const perfil = data?.[0]
  if (!perfil) return null

  // La funcion no dice de que escuela es el nino: se comprueba que sea la de
  // esta pagina, por su grupo o, si no tiene, por el nino mismo (que quien
  // llego hasta aqui sin grupo es su familia o quien ve familias).
  const { data: aqui } = perfil.grupo_id
    ? await supabase
        .from('grupos')
        .select('id')
        .eq('id', perfil.grupo_id)
        .eq('escuela_id', escuelaId)
        .maybeSingle()
    : await supabase
        .from('ninos')
        .select('id')
        .eq('id', ninoId)
        .eq('escuela_id', escuelaId)
        .maybeSingle()
  return aqui ? perfil : null
}

/** Los enlaces que quien mira puede ver: la RLS filtra por seccion. */
export async function enlacesDeNino(escuelaId: string, ninoId: string): Promise<Enlace[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('enlaces_de_nino')
    .select('id, seccion, titulo, url')
    .eq('escuela_id', escuelaId)
    .eq('nino_id', ninoId)
    .order('created_at')
  return data ?? []
}
