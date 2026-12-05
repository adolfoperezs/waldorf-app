import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import {
  EFECTO_LISTA_DEL_CURSO,
  porResponder,
  ultimasRespuestas,
  type Respuesta,
  type TipoConTexto,
} from '../lib/consentimientos'

/**
 * Lecturas de consentimientos. Todas pasan por la RLS de 0021: los tipos y
 * sus textos los ve cualquier miembro; las respuestas, la propia familia y
 * quien ve familias (administracion, gestion, secretaria).
 */

export async function tiposDeConsentimiento(
  escuelaId: string,
  { soloActivos = false }: { soloActivos?: boolean } = {},
): Promise<TipoConTexto[]> {
  const supabase = await crearClienteServidor()
  let consulta = supabase
    .from('tipos_consentimiento')
    .select(
      'id, nombre, descripcion, es_compromiso, efecto, activo, orden, textos_consentimiento(id, version, texto)',
    )
    .eq('escuela_id', escuelaId)
    .order('orden')
    .order('nombre')
  if (soloActivos) consulta = consulta.eq('activo', true)

  const { data } = await consulta
  return (data ?? []).map(({ textos_consentimiento: textos, ...tipo }) => ({
    ...tipo,
    texto: [...(textos ?? [])].sort((a, b) => b.version - a.version)[0] ?? null,
  }))
}

const COLUMNAS =
  'id, familia_id, tipo_id, texto_id, otorgado, medio, respondido_en, fecha_del_papel, perfiles(nombre_completo)'

type Fila = Omit<Respuesta, 'quien'> & { perfiles: { nombre_completo: string } | null }

const aRespuesta = ({ perfiles, ...fila }: Fila): Respuesta => ({
  ...fila,
  quien: perfiles?.nombre_completo ?? null,
})

/** Toda la historia de respuestas de unas familias, la mas reciente primero. */
export async function respuestasDeFamilias(
  escuelaId: string,
  familiaIds: string[],
): Promise<Respuesta[]> {
  if (familiaIds.length === 0) return []
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('consentimientos')
    .select(COLUMNAS)
    .eq('escuela_id', escuelaId)
    .in('familia_id', familiaIds)
    .order('respondido_en', { ascending: false })
  return (data ?? []).map(aRespuesta)
}

/** Las respuestas de toda la escuela. Solo devuelve filas a quien ve familias. */
export async function respuestasDeEscuela(escuelaId: string): Promise<Respuesta[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('consentimientos')
    .select(COLUMNAS)
    .eq('escuela_id', escuelaId)
    .order('respondido_en', { ascending: false })
  return (data ?? []).map(aRespuesta)
}

/**
 * Lo que mi familia tiene por responder y si aparece en la lista del curso.
 * Para los avisos de la portada y de "El curso": null si quien mira no
 * integra ninguna familia.
 */
export async function misConsentimientos(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: miembro } = await supabase
    .from('familia_miembros')
    .select('familia_id')
    .eq('escuela_id', escuelaId)
    .eq('perfil_id', user.id)
    .limit(1)
    .maybeSingle()
  if (!miembro) return null

  const [todos, respuestas] = await Promise.all([
    tiposDeConsentimiento(escuelaId, { soloActivos: true }),
    respuestasDeFamilias(escuelaId, [miembro.familia_id]),
  ])
  const tipos = todos.filter((tipo) => tipo.texto)
  const ultimas = ultimasRespuestas(respuestas)
  const deLaLista = tipos.find((tipo) => tipo.efecto === EFECTO_LISTA_DEL_CURSO)

  return {
    familiaId: miembro.familia_id,
    porResponder: porResponder(tipos, ultimas, miembro.familia_id),
    /** La escuela pide el consentimiento del que depende la lista del curso. */
    hayLista: Boolean(deLaLista),
    /** La ultima respuesta de mi familia a ese consentimiento es un si. */
    aparezcoEnLista: deLaLista
      ? (ultimas.get(`${miembro.familia_id}:${deLaLista.id}`)?.otorgado ?? false)
      : false,
  }
}
