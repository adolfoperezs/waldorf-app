import Link from 'next/link'
import { notFound } from 'next/navigation'
import { rondaVigente } from '@/features/comunidad/queries/avance'
import { CuidadoDeFamilia } from '@/features/cuidado/components/cuidado-de-familia'
import { cuidadoDeFamilia } from '@/features/cuidado/queries/cuidado'
import { EFECTO_CUIDADO } from '@/features/privacidad/lib/consentimientos'
import { tiposDeConsentimiento } from '@/features/privacidad/queries/consentimientos'
import { hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * El cuidado de los ninos de una familia, para la administracion que carga
 * lo que llego en papel (0024, PRP-010).
 *
 * Solo administracion: gestion y secretaria ven la ficha, no la salud. Cada
 * visita queda en la auditoria. Un 404 para todos los demas.
 */
export default async function PaginaCuidadoDeFamilia({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { escuela, esAdministracion } = await cargarEscuela(slug)
  if (!esAdministracion) notFound()

  const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  if (!esUuid) notFound()

  const supabase = await crearClienteServidor()
  const { data: familia } = await supabase
    .from('familias')
    .select('id, nombre, activa')
    .eq('id', id)
    .eq('escuela_id', escuela.id)
    .maybeSingle()
  if (!familia) notFound()

  // Lectura auditada: pasa por cuidado_de_familia (nivel Sensible).
  const [cuidado, tipos, ronda] = await Promise.all([
    cuidadoDeFamilia(familia.id),
    tiposDeConsentimiento(escuela.id, { soloActivos: true }),
    rondaVigente(escuela.id),
  ])
  if (!cuidado) notFound()
  const pedido = tipos.find((tipo) => tipo.efecto === EFECTO_CUIDADO && tipo.texto)
  const consiente = Boolean(pedido) && cuidado.consiente

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link href={`/${slug}/familias/${familia.id}`} className="text-sm text-acento underline">
          ← Ficha de la familia {familia.nombre}
        </Link>
        <h1 className="font-titulo text-3xl">Salud y cuidado</h1>
        <p className="text-texto-suave">
          Para cargar lo que la familia {familia.nombre} entregó en papel. Cada vez que
          abres esta página queda registrado.
        </p>
      </header>

      {!consiente && (
        <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
          <p className="font-medium">
            {pedido
              ? 'Esta familia no ha autorizado registrar datos de cuidado.'
              : 'La escuela todavía no habilita los datos de cuidado.'}
          </p>
          <p className="text-sm text-texto-suave">
            {pedido
              ? `Si firmó «${pedido.nombre}» en papel, regístralo primero en Consentimientos. Sin eso no se anota ni se muestra nada.`
              : 'Se habilitan creando un consentimiento que “habilita los datos de cuidado”.'}
          </p>
          <Link
            href={`/${slug}/consentimientos/escuela`}
            className="text-sm text-acento underline"
          >
            Ir a Consentimientos
          </Link>
        </Tarjeta>
      )}

      {cuidado.ninos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">Esta familia no tiene niños vigentes en la escuela.</p>
        </Tarjeta>
      ) : (
        <CuidadoDeFamilia
          ninos={cuidado.ninos}
          ctx={{ escuelaId: escuela.id, slug: escuela.slug }}
          puedeAnotar={consiente && familia.activa}
          puedeQuitar={consiente}
          esLaFamilia={false}
          hoy={hoyEnEscuela(escuela.zona_horaria)}
          zona={escuela.zona_horaria}
          idioma={escuela.idioma}
          ronda={ronda}
        />
      )}
    </div>
  )
}
