'use client'

import { ArrowUp, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { Boton } from '@/shared/ui/boton'
import { SEPARADOR, mensajeDelAsistente } from '../lib/protocolo'
import {
  LARGO_DE_PREGUNTA,
  MAXIMO_DE_MENSAJES,
  type MensajeDeConsulta,
} from '../schemas/consulta'

/**
 * La conversacion con el asistente (PRP-015).
 *
 * Vive aqui, en la memoria de la pagina: no se guarda en la base ni en el
 * navegador. Cerrar o recargar la pagina es empezar de nuevo, a proposito.
 * En cada pregunta viaja la conversacion que se ve, y la respuesta llega
 * escrita de a poco.
 */
export function Conversacion({
  ruta,
  sugerencias,
}: {
  /** Donde se pregunta: la ruta de la escuela. */
  ruta: string
  sugerencias: string[]
}) {
  const [mensajes, setMensajes] = useState<MensajeDeConsulta[]>([])
  const [escribiendo, setEscribiendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const corte = useRef<AbortController | null>(null)
  const final = useRef<HTMLDivElement>(null)
  const ocupado = escribiendo !== null

  useEffect(() => {
    final.current?.scrollIntoView({ block: 'end' })
  }, [mensajes, escribiendo, aviso])

  // Al salir de la pagina se corta la respuesta en curso.
  useEffect(() => () => corte.current?.abort(), [])

  async function preguntar(pregunta: string) {
    const limpia = pregunta.trim()
    if (!limpia || ocupado) return

    // Solo intercambios completos, y los mas recientes: lo que la ruta acepta.
    const previos = mensajes.slice(-(MAXIMO_DE_MENSAJES - 2))
    const conversacion: MensajeDeConsulta[] = [...previos, { rol: 'persona', texto: limpia }]

    setMensajes((m) => [...m, { rol: 'persona', texto: limpia }])
    setTexto('')
    setAviso(null)
    setEscribiendo('')

    const control = new AbortController()
    corte.current = control
    let respuesta = ''
    let codigo: string | null = null

    try {
      const res = await fetch(ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: conversacion }),
        signal: control.signal,
      })

      if (!res.ok || !res.body) {
        const cuerpo: unknown = await res.json().catch(() => null)
        codigo =
          cuerpo && typeof cuerpo === 'object' && 'motivo' in cuerpo && typeof cuerpo.motivo === 'string'
            ? cuerpo.motivo
            : 'proveedor'
      } else {
        const lector = res.body.getReader()
        const decodificador = new TextDecoder()
        let todo = ''
        for (;;) {
          const { done, value } = await lector.read()
          if (done) break
          todo += decodificador.decode(value, { stream: true })
          const corteEn = todo.indexOf(SEPARADOR)
          respuesta = corteEn === -1 ? todo : todo.slice(0, corteEn)
          setEscribiendo(respuesta)
        }
        todo += decodificador.decode()
        const corteEn = todo.indexOf(SEPARADOR)
        if (corteEn !== -1) {
          respuesta = todo.slice(0, corteEn)
          codigo = todo.slice(corteEn + SEPARADOR.length)
        }
      }
    } catch {
      // Un corte pedido por la persona no es un error: queda lo que alcanzo a llegar.
      if (!control.signal.aborted) codigo = 'proveedor'
    }

    corte.current = null
    const escrita = respuesta.trim()
    setMensajes((m) =>
      escrita
        ? [...m, { rol: 'asistente', texto: escrita }]
        : // Sin respuesta, la pregunta vuelve a la caja: la conversacion queda en pares.
          m.slice(0, -1),
    )
    if (!escrita) setTexto(limpia)
    setEscribiendo(null)
    setAviso(codigo ? mensajeDelAsistente(codigo) : null)
  }

  function nueva() {
    corte.current?.abort()
    setMensajes([])
    setEscribiendo(null)
    setAviso(null)
    setTexto('')
  }

  const vacia = mensajes.length === 0 && !ocupado

  return (
    <div className="space-y-4">
      <div
        className="space-y-4"
        role="log"
        aria-live="polite"
        aria-label="Conversación con el asistente"
      >
        {vacia && (
          <div className="space-y-3 rounded-organico border border-borde bg-superficie p-5">
            <p className="text-texto-suave">Puedes empezar por algo así:</p>
            <ul className="flex flex-wrap gap-2">
              {sugerencias.map((sugerencia) => (
                <li key={sugerencia}>
                  <button
                    type="button"
                    onClick={() => preguntar(sugerencia)}
                    className="min-h-11 rounded-full border border-borde bg-crema-50 px-4 py-2 text-left text-sm transition hover:border-tierra-300 hover:bg-crema-100"
                  >
                    {sugerencia}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {mensajes.map((mensaje, i) => (
          <Burbuja key={i} rol={mensaje.rol}>
            {mensaje.texto}
          </Burbuja>
        ))}

        {ocupado && (
          <Burbuja rol="asistente">
            {escribiendo || <span className="text-texto-suave">Pensando…</span>}
          </Burbuja>
        )}

        {aviso && (
          <p role="alert" className="text-sm text-ocre-700">
            {aviso}
          </p>
        )}
        <div ref={final} />
      </div>

      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          preguntar(texto)
        }}
        className="sticky bottom-4 space-y-2 rounded-organico border border-borde bg-superficie p-3 shadow-reposo"
      >
        <label htmlFor="pregunta" className="sr-only">
          Tu pregunta
        </label>
        <textarea
          id="pregunta"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter' && !evento.shiftKey && !evento.nativeEvent.isComposing) {
              evento.preventDefault()
              preguntar(texto)
            }
          }}
          rows={2}
          maxLength={LARGO_DE_PREGUNTA}
          placeholder="Escribe tu pregunta…"
          className="w-full resize-none rounded-suave border border-borde bg-superficie px-3 py-2.5 text-base placeholder:text-tierra-300"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Boton
            type="button"
            variante="fantasma"
            onClick={nueva}
            disabled={vacia}
            className="px-3 text-sm"
          >
            Conversación nueva
          </Boton>
          {ocupado ? (
            <Boton type="button" variante="suave" onClick={() => corte.current?.abort()}>
              <Square aria-hidden className="size-4" />
              Detener
            </Boton>
          ) : (
            <Boton type="submit" disabled={!texto.trim()}>
              <ArrowUp aria-hidden className="size-4" />
              Preguntar
            </Boton>
          )}
        </div>
      </form>
    </div>
  )
}

function Burbuja({ rol, children }: { rol: MensajeDeConsulta['rol']; children: React.ReactNode }) {
  return (
    <div className={cn('flex', rol === 'persona' ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[92%] whitespace-pre-wrap break-words rounded-organico px-4 py-3 sm:max-w-[80%]',
          rol === 'persona'
            ? 'bg-salvia-100 text-texto'
            : 'border border-borde bg-superficie shadow-reposo',
        )}
      >
        <span className="sr-only">{rol === 'persona' ? 'Tú: ' : 'Asistente: '}</span>
        {children}
      </div>
    </div>
  )
}
