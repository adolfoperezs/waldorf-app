import type Anthropic from '@anthropic-ai/sdk'
import { NOMBRE_ROL } from '@/features/tenencia/lib/roles'
import type { Rol } from '@/features/tenencia/queries/escuela'
import type { Consulta } from '../schemas/consulta'
import { GUIA_DE_LA_APP } from './guia-de-la-app'
import { INSTRUCCIONES } from './instrucciones'

export type DocumentoParaConsulta = { titulo: string; contenido: string }

/**
 * Arma lo que se le envia al modelo (PRP-015). Esto, y nada mas, es lo que
 * sale de la escuela:
 *
 *   1. Las instrucciones y la guia de la aplicacion. Igual para todas las
 *      escuelas: se guarda en cache.
 *   2. El nombre y el idioma de la escuela, y sus documentos. Igual para
 *      toda la escuela: se guarda en cache cuando hay documentos.
 *   3. Los roles de quien pregunta, sin su nombre. Cambia de persona en
 *      persona, por eso va al final y sin cache.
 *
 * El orden importa: el cache es por prefijo, y un byte distinto arriba
 * invalida todo lo que sigue. Por eso aqui no entra ni la fecha ni nada que
 * cambie entre dos pedidos iguales, y los documentos llegan ordenados.
 */
export function armarConsulta({
  escuela,
  roles,
  documentos,
  consulta,
}: {
  escuela: { nombre: string; idioma: string }
  roles: Rol[]
  documentos: DocumentoParaConsulta[]
  consulta: Consulta
}): { system: Anthropic.TextBlockParam[]; messages: Anthropic.MessageParam[] } {
  const deLaEscuela = [
    `Escuela: ${limpiar(escuela.nombre)}. Idioma de la escuela: ${limpiar(escuela.idioma)}.`,
    documentos.length
      ? [
          'Documentos que la escuela cargó para ti:',
          '<documentos_de_la_escuela>',
          ...documentos.map(
            (d) =>
              `<documento titulo="${limpiar(d.titulo)}">\n${sinEtiquetas(d.contenido)}\n</documento>`,
          ),
          '</documentos_de_la_escuela>',
        ].join('\n')
      : 'La escuela todavía no cargó documentos: responde desde la pedagogía Waldorf en general y dilo cuando la pregunta sea sobre algo propio de la escuela.',
  ].join('\n\n')

  const nombres = roles.map((rol) => NOMBRE_ROL[rol])
  const deQuienPregunta = nombres.length
    ? `Quien pregunta tiene en la escuela ${nombres.length === 1 ? 'este rol' : 'estos roles'}: ${nombres.join(', ')}.`
    : 'No se sabe qué rol tiene quien pregunta: no supongas ninguno.'

  return {
    system: [
      {
        type: 'text',
        text: `${INSTRUCCIONES}\n\n${GUIA_DE_LA_APP}`,
        cache_control: { type: 'ephemeral' },
      },
      {
        type: 'text',
        text: deLaEscuela,
        // Sin documentos el bloque es de una linea: no llega al minimo que se puede guardar.
        ...(documentos.length ? { cache_control: { type: 'ephemeral' as const } } : {}),
      },
      { type: 'text', text: deQuienPregunta },
    ],
    messages: consulta.mensajes.map((m) => ({
      role: m.rol === 'persona' ? ('user' as const) : ('assistant' as const),
      content: m.texto,
    })),
  }
}

/** Una linea, sin lo que podria cerrar un atributo o una etiqueta. */
function limpiar(texto: string): string {
  return texto.replace(/[<>"\r\n]+/g, ' ').trim()
}

/** Un documento no puede cerrar su propia etiqueta y hacerse pasar por instrucciones. */
function sinEtiquetas(texto: string): string {
  return texto.replace(/<\/?\s*documento[^>]*>/gi, '').replace(/<\/?\s*documentos_de_la_escuela[^>]*>/gi, '')
}
