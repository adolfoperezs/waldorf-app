import Anthropic from '@anthropic-ai/sdk'
import { armarConsulta } from '@/features/asistente/lib/armar-consulta'
import { configuracionDelAsistente } from '@/features/asistente/lib/configuracion'
import { SEPARADOR } from '@/features/asistente/lib/protocolo'
import { documentosActivos } from '@/features/asistente/queries/asistente'
import { consultaSchema } from '@/features/asistente/schemas/consulta'
import { escuelaPorSlug, misRoles } from '@/features/tenencia/queries/escuela'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Una pregunta al asistente (0028, PRP-015).
 *
 * Corre con la sesion de quien pregunta, sin llave de servicio: la base
 * decide si puede (escuela encendida, rol, topes) y registra el uso. El
 * modelo recibe lo que arma `armarConsulta` y nada mas: ningun dato de la
 * escuela sale de la base por aqui.
 *
 * No se guarda ni se escribe en el log lo que se pregunta o se responde.
 */
export const maxDuration = 60

const SIN_CACHE = { 'Cache-Control': 'no-store' }

const rechazo = (motivo: string, status: number) =>
  Response.json({ motivo }, { status, headers: SIN_CACHE })

type Cierre = 'respondida' | 'fallida' | 'rechazada' | 'cortada'

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  // Cero filas si la escuela no existe o si la persona no pertenece: da lo mismo.
  const escuela = await escuelaPorSlug(slug)
  if (!escuela) return rechazo('no_encontrado', 404)

  const configuracion = configuracionDelAsistente()
  if (!configuracion) return rechazo('sin_configurar', 503)

  let cuerpo: unknown
  try {
    cuerpo = await request.json()
  } catch {
    return rechazo('pedido_invalido', 400)
  }
  const analisis = consultaSchema.safeParse(cuerpo)
  if (!analisis.success) return rechazo('pedido_invalido', 400)

  const supabase = await crearClienteServidor()
  const { data: apertura, error } = await supabase.rpc('asistente_abrir_consulta', {
    p_escuela: escuela.id,
    p_modelo: configuracion.modelo,
  })
  if (error) return rechazo('sin_permiso', 403)
  const consultaId = apertura?.[0]?.consulta
  if (!consultaId) {
    const motivo = apertura?.[0]?.motivo ?? 'sin_permiso'
    return rechazo(motivo, motivo.startsWith('tope_') ? 429 : 403)
  }

  const cerrar = async (estado: Cierre, uso?: Anthropic.Usage) => {
    try {
      await supabase.rpc('asistente_cerrar_consulta', {
        p_consulta: consultaId,
        p_estado: estado,
        p_entrada: uso?.input_tokens ?? 0,
        p_salida: uso?.output_tokens ?? 0,
        p_cache_lectura: uso?.cache_read_input_tokens ?? 0,
        p_cache_escritura: uso?.cache_creation_input_tokens ?? 0,
      })
    } catch {
      console.error('asistente: no se pudo cerrar la consulta')
    }
  }

  let pedido: ReturnType<typeof armarConsulta>
  try {
    const [roles, documentos] = await Promise.all([
      misRoles(escuela.id),
      documentosActivos(escuela.id),
    ])
    pedido = armarConsulta({ escuela, roles, documentos, consulta: analisis.data })
  } catch {
    await cerrar('fallida')
    return rechazo('proveedor', 500)
  }

  const cliente = new Anthropic({ apiKey: configuracion.llave, maxRetries: 1, timeout: 50_000 })
  const flujo = cliente.messages.stream({
    model: configuracion.modelo,
    max_tokens: 4000,
    // Es una conversacion, no un trabajo largo: poco esfuerzo alcanza y cuesta menos.
    output_config: { effort: 'low' },
    system: pedido.system,
    messages: pedido.messages,
  })
  // Si la persona cierra la pagina, no se sigue pagando por una respuesta que nadie lee.
  request.signal.addEventListener('abort', () => flujo.abort())

  const codificador = new TextEncoder()
  const respuesta = new ReadableStream<Uint8Array>({
    async start(controlador) {
      let estado: Cierre = 'fallida'
      let aviso: string | null = null
      let uso: Anthropic.Usage | undefined

      try {
        for await (const evento of flujo) {
          if (evento.type === 'content_block_delta' && evento.delta.type === 'text_delta') {
            controlador.enqueue(codificador.encode(evento.delta.text))
          }
        }
        const final = await flujo.finalMessage()
        uso = final.usage
        if (final.stop_reason === 'refusal') {
          estado = 'rechazada'
          aviso = 'rechazada'
        } else {
          estado = 'respondida'
          if (final.stop_reason === 'max_tokens') aviso = 'cortada_por_largo'
        }
      } catch (fallo) {
        if (fallo instanceof Anthropic.APIUserAbortError || request.signal.aborted) {
          estado = 'cortada'
        } else {
          aviso = fallo instanceof Anthropic.RateLimitError ? 'saturado' : 'proveedor'
          // El tipo del error y nada mas: el mensaje puede arrastrar parte del pedido.
          console.error(`asistente: fallo la consulta (${claseDeFallo(fallo)})`)
        }
      }

      await cerrar(estado, uso)

      try {
        if (aviso) controlador.enqueue(codificador.encode(`${SEPARADOR}${aviso}`))
        controlador.close()
      } catch {
        // La persona ya se fue: no hay a quien escribirle.
      }
    },
    cancel() {
      flujo.abort()
    },
  })

  return new Response(respuesta, {
    headers: {
      ...SIN_CACHE,
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Accel-Buffering': 'no',
    },
  })
}

function claseDeFallo(fallo: unknown): string {
  if (fallo instanceof Anthropic.AuthenticationError) return 'llave'
  if (fallo instanceof Anthropic.PermissionDeniedError) return 'permiso'
  if (fallo instanceof Anthropic.NotFoundError) return 'modelo'
  if (fallo instanceof Anthropic.BadRequestError) return 'pedido'
  if (fallo instanceof Anthropic.RateLimitError) return 'limite'
  if (fallo instanceof Anthropic.APIConnectionError) return 'conexion'
  if (fallo instanceof Anthropic.APIError) return `http_${fallo.status ?? 'desconocido'}`
  return 'desconocido'
}
