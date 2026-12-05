import Link from 'next/link'
import { miFamilia } from '@/features/economia/queries/economia'
import { responderConsentimiento } from '@/features/privacidad/actions/consentimientos'
import {
  estadoDe,
  ultimasRespuestas,
  type EstadoDeConsentimiento,
  type Respuesta,
} from '@/features/privacidad/lib/consentimientos'
import {
  respuestasDeFamilias,
  tiposDeConsentimiento,
} from '@/features/privacidad/queries/consentimientos'
import { formatearDia, formatearInstante } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { Tarjeta } from '@/shared/ui/tarjeta'

const CHIP: Record<EstadoDeConsentimiento, string> = {
  pendiente: 'bg-ocre-100 text-ocre-700',
  por_renovar: 'bg-ocre-100 text-ocre-700',
  acepta: 'bg-salvia-100 text-salvia-700',
  no_acepta: 'bg-crema-200 text-primario-oscuro',
}

const ETIQUETA: Record<EstadoDeConsentimiento, string> = {
  pendiente: 'Por responder',
  por_renovar: 'El texto cambió',
  acepta: 'Aceptado',
  no_acepta: 'No aceptado',
}

/**
 * Los consentimientos y compromisos de mi familia (0021, PRP-008).
 *
 * La familia lee el texto vigente y responde. Lo que se guarda (quien, cuando
 * y que version) lo anota la base: responder_consentimiento comprueba que
 * quien responde integra la familia.
 */
export default async function PaginaConsentimientos({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, veFamilias } = await cargarEscuela(slug)

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const familia = user ? await miFamilia(escuela.id, user.id) : null

  if (!familia) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-3xl">Consentimientos</h1>
        <Tarjeta className="space-y-3">
          <p className="text-texto-suave">
            Aquí responde cada familia los consentimientos y compromisos que pide la
            escuela. Tu cuenta no integra ninguna familia.
          </p>
          {veFamilias && (
            <Link href={`/${slug}/consentimientos/escuela`} className="text-acento underline">
              Ver el avance de la escuela
            </Link>
          )}
        </Tarjeta>
      </div>
    )
  }

  const ctx = { escuelaId: escuela.id, slug: escuela.slug }
  const [todos, respuestas] = await Promise.all([
    tiposDeConsentimiento(escuela.id, { soloActivos: true }),
    respuestasDeFamilias(escuela.id, [familia.id]),
  ])
  const tipos = todos.filter((tipo) => tipo.texto)
  const ultimas = ultimasRespuestas(respuestas)

  const cuando = (respuesta: Respuesta) =>
    respuesta.medio === 'papel' && respuesta.fecha_del_papel
      ? `en papel, con fecha ${formatearDia(respuesta.fecha_del_papel, escuela.idioma, undefined, true)}`
      : `${respuesta.quien ? `por ${respuesta.quien}, ` : ''}el ${formatearInstante(
          respuesta.respondido_en,
          escuela.zona_horaria,
          escuela.idioma,
          { day: 'numeric', month: 'long', year: 'numeric' },
        )}`

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Consentimientos</h1>
        <p className="text-texto-suave">
          Lo que la escuela le pide a {familia.nombre}. Responde cualquiera de sus
          integrantes, y queda registrado quién y cuándo.
        </p>
      </header>

      {tipos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">
            La escuela todavía no ha publicado consentimientos para responder.
          </p>
        </Tarjeta>
      ) : (
        <ul className="space-y-4">
          {tipos.map((tipo) => {
            const ultima = ultimas.get(`${familia.id}:${tipo.id}`)
            const estado = estadoDe(tipo, ultima)
            const responder = (otorgado: boolean) =>
              responderConsentimiento.bind(null, ctx, familia.id, tipo.id, otorgado)

            return (
              <li key={tipo.id}>
                <Tarjeta className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-titulo text-xl">{tipo.nombre}</h2>
                      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', CHIP[estado])}>
                        {ETIQUETA[estado]}
                      </span>
                      {tipo.es_compromiso && (
                        <span className="text-xs text-texto-suave">Compromiso</span>
                      )}
                    </div>
                    {tipo.descripcion && (
                      <p className="text-sm text-texto-suave">{tipo.descripcion}</p>
                    )}
                  </div>

                  <details
                    className="rounded-suave border border-borde bg-lienzo"
                    open={estado === 'pendiente' || estado === 'por_renovar'}
                  >
                    <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm text-acento">
                      Leer el texto (versión {tipo.texto?.version})
                    </summary>
                    <p className="border-t border-borde px-4 py-3 whitespace-pre-line">
                      {tipo.texto?.texto}
                    </p>
                  </details>

                  {ultima && (
                    <p className="text-sm text-texto-suave">
                      {ultima.otorgado ? 'Aceptado' : 'No aceptado'} {cuando(ultima)}.
                      {estado === 'por_renovar' &&
                        ' La escuela publicó una versión nueva del texto: revísala y responde de nuevo. Mientras tanto, tu aceptación anterior sigue valiendo.'}
                    </p>
                  )}

                  <div className="flex flex-wrap items-start gap-2">
                    {(estado === 'pendiente' || estado === 'por_renovar') && (
                      <>
                        <BotonAccion accion={responder(true)} variante="primario">
                          {estado === 'por_renovar' ? 'Acepto la versión nueva' : 'Acepto'}
                        </BotonAccion>
                        {!tipo.es_compromiso && (
                          <BotonAccion accion={responder(false)} variante="suave">
                            No acepto
                          </BotonAccion>
                        )}
                      </>
                    )}
                    {estado === 'acepta' && !tipo.es_compromiso && (
                      <BotonAccion accion={responder(false)} variante="fantasma">
                        Retirar mi aceptación
                      </BotonAccion>
                    )}
                    {estado === 'no_acepta' && (
                      <BotonAccion accion={responder(true)} variante="suave">
                        Ahora sí acepto
                      </BotonAccion>
                    )}
                  </div>

                  {estado === 'acepta' && tipo.es_compromiso && (
                    <p className="text-sm text-texto-suave">
                      Un compromiso no se retira desde aquí: conversa con la escuela.
                    </p>
                  )}
                </Tarjeta>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-sm text-texto-suave">
        Puedes cambiar una respuesta cuando quieras. El cambio vale hacia adelante: no
        borra el registro de lo que respondiste antes, que la escuela debe conservar.
      </p>
    </div>
  )
}
