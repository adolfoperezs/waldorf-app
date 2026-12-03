import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import {
  compartirInforme,
  eliminarBorrador,
  guardarInforme,
  nuevaVersionDeInforme,
} from '@/features/desarrollo/actions/informes'
import { EstadoInforme } from '@/features/desarrollo/components/estado-informe'
import { EditorDeInforme } from '@/features/desarrollo/components/formularios-informe'
import { leerInforme } from '@/features/desarrollo/queries/informes'
import { formatearDia } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Un informe de desarrollo. Es el enlace que guarda la linea de tiempo de la
 * familia, y la pagina donde la maestra lo escribe mientras es borrador.
 *
 * Que se puede leer lo decide leer_informe (0013), que ademas deja la lectura
 * en la auditoria. Si no devuelve nada, 404: no se distingue "no existe" de
 * "no es para ti".
 */
export default async function PaginaInforme({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { escuela } = await cargarEscuela(slug)
  if (!z.uuid().safeParse(id).success) notFound()

  const informe = await leerInforme(id)
  if (!informe || informe.escuela_id !== escuela.id) notFound()

  const ctx = { slug: escuela.slug }
  const fechaLarga = formatearDia(informe.fecha, escuela.idioma, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const volver = informe.puedo_gestionar ? `/${slug}/informes` : `/${slug}/desarrollo`
  const emitido = informe.estado === 'emitido' || informe.estado === 'compartido'

  return (
    <div className="space-y-6">
      <Link href={volver} className="text-sm text-acento underline">
        {informe.puedo_gestionar ? 'Volver a los informes' : 'Volver a la línea de tiempo'}
      </Link>

      {informe.reemplazado_por && (
        <p className="rounded-organico border border-ocre-300 bg-ocre-100 p-4 text-sm">
          Este informe fue corregido.{' '}
          <Link href={`/${slug}/informes/${informe.reemplazado_por}`} className="text-acento underline">
            Ver la versión vigente
          </Link>
          .
        </p>
      )}

      {informe.puedo_editar ? (
        <>
          <header className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-titulo text-3xl">{informe.nino}</h1>
              <EstadoInforme estado={informe.estado} />
            </div>
            <p className="text-texto-suave">
              {informe.grupo ?? 'Sin grupo'}
              {informe.version > 1 ? ` · versión ${informe.version}, corrige la anterior` : ''}
            </p>
          </header>

          <Tarjeta>
            <EditorDeInforme
              accion={guardarInforme.bind(null, ctx, informe.id)}
              titulo={informe.titulo}
              fecha={informe.fecha}
              contenido={informe.contenido}
            />
          </Tarjeta>

          <BotonAccion accion={eliminarBorrador.bind(null, ctx, informe.id)} variante="fantasma">
            Borrar este borrador
          </BotonAccion>
        </>
      ) : (
        <>
          <article className="overflow-hidden rounded-organico border border-borde bg-superficie shadow-elevado">
            <header className="space-y-2 border-b border-borde bg-crema-50 px-6 py-6 sm:px-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold tracking-wide text-texto-suave uppercase">
                  {escuela.nombre}
                </p>
                {informe.puedo_gestionar && (
                  <EstadoInforme estado={informe.estado} reemplazado={Boolean(informe.reemplazado_por)} />
                )}
              </div>
              <h1 className="font-titulo text-3xl">{informe.titulo}</h1>
              <p className="text-lg">{informe.nino}</p>
              <p className="text-sm text-texto-suave">
                {fechaLarga}
                {informe.grupo ? ` · ${informe.grupo}` : ''}
                {informe.autor ? ` · ${informe.autor}` : ''}
                {informe.version > 1 ? ` · versión ${informe.version}` : ''}
              </p>
            </header>

            <div className="px-6 py-8 font-titulo text-lg leading-relaxed whitespace-pre-line sm:px-10">
              {informe.contenido || (
                <span className="text-texto-suave">Este borrador todavía está en blanco.</span>
              )}
            </div>
          </article>

          {informe.reemplaza_a && informe.puedo_gestionar && (
            <p className="text-sm text-texto-suave">
              Corrige una{' '}
              <Link href={`/${slug}/informes/${informe.reemplaza_a}`} className="text-acento underline">
                versión anterior
              </Link>
              .
            </p>
          )}

          {informe.puedo_gestionar && emitido && !informe.reemplazado_por && (
            <Tarjeta className="space-y-3">
              {informe.estado === 'emitido' ? (
                <>
                  <p className="font-titulo text-lg text-primario-oscuro">
                    Emitido. La familia todavía no lo ve.
                  </p>
                  <p className="text-sm text-texto-suave">
                    Al compartirlo aparece en la línea de tiempo de {informe.nino}, para
                    quienes son parte de su familia.
                  </p>
                </>
              ) : (
                <p className="text-sm text-texto-suave">
                  La familia lo ve desde que se compartió. Si hay que corregir algo, se
                  hace una versión nueva: esta queda como historia.
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                {informe.estado === 'emitido' && (
                  <BotonAccion accion={compartirInforme.bind(null, ctx, informe.id)} variante="primario">
                    Compartir con la familia
                  </BotonAccion>
                )}
                <BotonAccion accion={nuevaVersionDeInforme.bind(null, ctx, informe.id)} variante="suave">
                  Corregir con una versión nueva
                </BotonAccion>
              </div>
            </Tarjeta>
          )}
        </>
      )}
    </div>
  )
}
