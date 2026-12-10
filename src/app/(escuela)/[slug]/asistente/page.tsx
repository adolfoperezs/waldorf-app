import { Settings } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Conversacion } from '@/features/asistente/components/conversacion'
import { asistenteConfigurado } from '@/features/asistente/lib/configuracion'
import { asistenteDisponible } from '@/features/asistente/queries/asistente'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { clasesBoton } from '@/shared/ui/boton'
import { Tarjeta } from '@/shared/ui/tarjeta'

// La respuesta llega en streaming desde ./respuesta, que tiene su propio tiempo.

/**
 * El asistente (0028, PRP-015): un chat sobre pedagogia Waldorf y sobre como
 * se usa la aplicacion. No lee datos de la escuela y no guarda la
 * conversacion.
 *
 * Lo usa quien la escuela habilito (parte con el equipo). Quien configura la
 * escuela llega aunque este apagado, para saber como encenderlo.
 */
export default async function PaginaAsistente({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { escuela, esGestor } = await cargarEscuela(slug)

  const disponible = await asistenteDisponible(escuela.id)
  // Esconder la pagina es cortesia: la ruta que responde vuelve a preguntarle a la base.
  if (!disponible && !esGestor) notFound()

  const configurado = asistenteConfigurado()
  const base = `/${escuela.slug}`

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Asistente</h1>
          <p className="text-texto-suave">
            Pregunta por pedagogía Waldorf o por cómo se usa la aplicación.
          </p>
        </div>
        {esGestor && (
          <Link href={`${base}/asistente/configuracion`} className={clasesBoton('suave')}>
            <Settings aria-hidden className="size-4" />
            Configurar
          </Link>
        )}
      </header>

      {!configurado ? (
        <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
          <p className="font-medium">El asistente todavía no está configurado.</p>
          <p className="text-sm text-texto-suave">
            Falta la cuenta con el proveedor del modelo. Cuando la escuela la tenga, se
            enciende sin cambiar nada más.
          </p>
        </Tarjeta>
      ) : !disponible ? (
        <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
          <p className="font-medium">El asistente está apagado en esta escuela.</p>
          <p className="text-sm text-texto-suave">
            La administración lo enciende desde Configurar. Mientras esté apagado, nadie lo
            ve en el menú.
          </p>
        </Tarjeta>
      ) : (
        <>
          <p className="rounded-suave bg-crema-100 px-4 py-3 text-sm text-texto-suave">
            No escribas nombres de niños ni datos de salud: lo que escribes sale de la
            escuela para ser respondido. El asistente no conoce los datos de la escuela y no
            reemplaza a la maestra: orienta. La conversación no se guarda; al cerrar la
            página se pierde.
          </p>
          <Conversacion
            ruta={`${base}/asistente/respuesta`}
            sugerencias={[
              '¿Qué puedo hacer en la aplicación con mi rol?',
              '¿Cómo publico el ritmo de la semana para las familias?',
              '¿Cómo le explico a una familia nueva el sentido del ritmo en la escuela?',
              '¿Qué dicen los documentos de la escuela sobre las festividades?',
            ]}
          />
        </>
      )}
    </div>
  )
}
