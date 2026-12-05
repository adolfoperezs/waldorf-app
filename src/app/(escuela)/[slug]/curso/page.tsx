import Link from 'next/link'
import { ChipCiclo } from '@/features/comunidad/components/chip-ciclo'
import { companerosDeCurso, gruposPorIds } from '@/features/comunidad/queries/comunidad'
import { misConsentimientos } from '@/features/privacidad/queries/consentimientos'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * La lista del curso, para las familias: quienes son los companeros de su
 * hijo y quienes son sus apoderados.
 *
 * Solo nombres, y solo de los grupos donde quien mira tiene un hijo. Lo
 * decide companeros_de_curso (0011), no esta pagina: las tablas de ninos y
 * perfiles siguen cerradas. Cada visita queda en la auditoria, asi que la
 * consulta vive aqui y no en la portada.
 *
 * Desde 0021 aparece solo quien lo acepto: sin un consentimiento marcado
 * como "lista del curso" la lista esta apagada, y cada familia sale si su
 * ultima respuesta es un si. Aqui solo se explica; lo decide la funcion.
 */
export default async function PaginaCurso({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela } = await cargarEscuela(slug)

  const [filas, mios] = await Promise.all([
    companerosDeCurso(escuela.id),
    misConsentimientos(escuela.id),
  ])
  const apagada = mios !== null && !mios.hayLista
  const grupos = await gruposPorIds([...new Set(filas.map((f) => f.grupo_id))])
  // En el orden en que la escuela ordena sus grupos: del mas chico al mas grande.
  grupos.sort((a, b) => b.anio_cohorte - a.anio_cohorte)

  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">El curso</h1>
        <p className="text-texto-suave">
          Los compañeros de curso y sus familias.
        </p>
      </header>

      {mios?.hayLista && !mios.aparezcoEnLista && (
        <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
          <p className="font-medium">Tu familia no aparece en esta lista.</p>
          <p className="text-sm text-texto-suave">
            Las demás familias del curso no ven el nombre de tu hijo ni el tuyo. Aparece
            solo quien lo aceptó, y puedes cambiarlo cuando quieras.
          </p>
          <Link href={`/${slug}/consentimientos`} className="text-sm text-acento underline">
            Ir a Consentimientos
          </Link>
        </Tarjeta>
      )}

      {apagada ? (
        <Tarjeta>
          <p className="text-texto-suave">
            La escuela todavía no ha habilitado la lista del curso. Cuando lo haga, cada
            familia decide si quiere aparecer en ella.
          </p>
        </Tarjeta>
      ) : grupos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">
            Cuando la escuela asigne a tu hijo a un grupo, aquí vas a ver quiénes
            son sus compañeros y sus apoderados.
          </p>
        </Tarjeta>
      ) : (
        grupos.map((grupo) => {
          const ninos = filas.filter((f) => f.grupo_id === grupo.id)
          return (
            <section key={grupo.id} className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-titulo text-xl">{grupo.nombre}</h2>
                <ChipCiclo ciclo={grupo.ciclo} />
                <span className="text-sm text-texto-suave">
                  {ninos.length} {ninos.length === 1 ? 'niño' : 'niños y niñas'}
                </span>
              </div>

              <ul className="divide-y divide-borde rounded-organico border border-borde bg-superficie shadow-reposo">
                {ninos.map((nino) => (
                  <li
                    key={nino.nino_id}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-4"
                  >
                    <p className="font-medium">
                      {nino.nombre} {nino.apellidos}
                      {nino.es_mio && (
                        <span className="ml-2 rounded-full bg-salvia-100 px-2 py-0.5 text-xs font-medium text-salvia-700">
                          Tu familia
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-texto-suave">
                      {nino.apoderados.length > 0
                        ? nino.apoderados.join(' · ')
                        : 'Su familia todavía no entra al sistema'}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}

      <p className="text-sm text-texto-suave">
        Se muestran solo los nombres, solo a las familias del mismo curso y solo de
        quienes aceptaron aparecer. Los teléfonos y correos no se comparten aquí.
      </p>
    </div>
  )
}
