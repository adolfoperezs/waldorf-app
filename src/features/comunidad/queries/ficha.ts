import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Lecturas de la ficha de familia (0023, PRP-009). La RLS decide: la propia
 * familia, y quien ve familias (administracion, gestion, secretaria).
 */

export type Apoderado = {
  miembro_id: string
  perfil_id: string
  nombre_completo: string
  relacion: string | null
  principal: boolean
  /** Solo para quien ve contactos, y para su titular. */
  telefono: string | null
  tiene_telefono: boolean
  soy_yo: boolean
}

export type Contacto = {
  id: string
  nombre: string
  relacion: string
  telefono: string | null
  puede_retirar: boolean
  es_emergencia: boolean
}

export type Confirmacion = {
  familia_id: string
  medio: string
  confirmada_en: string
  quien: string | null
}

export type Ficha = {
  familia: { id: string; nombre: string; activa: boolean }
  apoderados: Apoderado[]
  contactos: Contacto[]
  /** La ultima vez que alguien confirmo que la ficha esta al dia. */
  confirmacion: Confirmacion | null
}

const COLUMNAS_CONFIRMACION = 'familia_id, medio, confirmada_en, perfiles(nombre_completo)'

type FilaConfirmacion = Omit<Confirmacion, 'quien'> & {
  perfiles: { nombre_completo: string } | null
}

const aConfirmacion = ({ perfiles, ...fila }: FilaConfirmacion): Confirmacion => ({
  ...fila,
  quien: perfiles?.nombre_completo ?? null,
})

/** La ficha completa de una familia. Null si no existe o no se puede ver. */
export async function fichaDeFamilia(escuelaId: string, familiaId: string): Promise<Ficha | null> {
  const supabase = await crearClienteServidor()
  const { data: familia } = await supabase
    .from('familias')
    .select('id, nombre, activa')
    .eq('id', familiaId)
    .eq('escuela_id', escuelaId)
    .maybeSingle()
  if (!familia) return null

  const [apoderados, contactos, confirmacion] = await Promise.all([
    supabase.rpc('apoderados_de_familia', { p_familia: familiaId }),
    supabase
      .from('familia_contactos')
      .select('id, nombre, relacion, telefono, puede_retirar, es_emergencia')
      .eq('familia_id', familiaId)
      .eq('escuela_id', escuelaId)
      .order('es_emergencia', { ascending: false })
      .order('nombre'),
    supabase
      .from('confirmaciones_de_ficha')
      .select(COLUMNAS_CONFIRMACION)
      .eq('familia_id', familiaId)
      .eq('escuela_id', escuelaId)
      .order('confirmada_en', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  return {
    familia,
    apoderados: apoderados.data ?? [],
    contactos: contactos.data ?? [],
    confirmacion: confirmacion.data ? aConfirmacion(confirmacion.data) : null,
  }
}
