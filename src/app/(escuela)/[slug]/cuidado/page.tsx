import Link from 'next/link'
import { rondaVigente } from '@/features/comunidad/queries/avance'
import { CuidadoDeFamilia } from '@/features/cuidado/components/cuidado-de-familia'
import { cuidadoDeFamilia } from '@/features/cuidado/queries/cuidado'
import { miFamilia } from '@/features/economia/queries/economia'
import { EFECTO_CUIDADO } from '@/features/privacidad/lib/consentimientos'
import { tiposDeConsentimiento } from '@/features/privacidad/queries/consentimientos'
import { hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * El cuidado de mis hijos (0024, PRP-010): alergias, tratamientos y lo que
 * la maestra necesita saber. Lo anota la familia; el equipo del curso lo ve
 * en la vista de emergencia, y solo si la familia lo autorizo.
 */
export default async function PaginaCuidado({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles } = await cargarEscuela(slug)

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const mia = user ? await miFamilia(escuela.id, user.id) : null

  if (!mia) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-3xl">Salud y cuidado</h1>
        <Tarjeta>
          <p className="text-texto-suave">
            Aquí cada familia anota las alergias y los tratamientos de sus hijos. Tu
            cuenta no integra ninguna familia.
          </p>
        </Tarjeta>
      </div>
    )
  }

  // Lectura auditada: pasa por cuidado_de_familia (nivel Sensible).
  const [cuidado, tipos, ronda] = await Promise.all([
    cuidadoDeFamilia(mia.id),
    tiposDeConsentimiento(escuela.id, { soloActivos: true }),
    rondaVigente(escuela.id),
  ])
  const pedido = tipos.find((tipo) => tipo.efecto === EFECTO_CUIDADO && tipo.texto)
  const ninos = cuidado?.ninos ?? []
  const consiente = Boolean(pedido) && (cuidado?.consiente ?? false)
  const esFamilia = roles.includes('familia')

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Salud y cuidado</h1>
        <p className="text-texto-suave">
          Alergias, tratamientos y lo que la maestra necesita saber para cuidar a tus
          hijos. Lo ve solo el equipo de su curso y la administración.
        </p>
      </header>

      {!pedido ? (
        <Tarjeta className="border-l-4 border-l-ocre-500">
          <p className="font-medium">La escuela todavía no pide estos datos por aquí.</p>
          <p className="text-sm text-texto-suave">
            Cuando lo haga, vas a poder anotarlos desde esta página. Mientras tanto,
            avísale a la maestra directamente.
          </p>
        </Tarjeta>
      ) : (
        !consiente && (
          <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
            <p className="font-medium">Primero, tu autorización.</p>
            <p className="text-sm text-texto-suave">
              Son datos de salud: la escuela los registra solo si tu familia acepta
              «{pedido.nombre}». Sin eso, el equipo no ve nada de lo que anotes aquí.
            </p>
            <Link href={`/${slug}/consentimientos`} className="text-sm text-acento underline">
              Ir a Consentimientos
            </Link>
          </Tarjeta>
        )
      )}

      {ninos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">La escuela todavía no registra niños en tu familia.</p>
        </Tarjeta>
      ) : (
        <CuidadoDeFamilia
          ninos={ninos}
          ctx={{ escuelaId: escuela.id, slug: escuela.slug }}
          puedeAnotar={esFamilia && consiente}
          puedeQuitar={esFamilia}
          esLaFamilia
          hoy={hoyEnEscuela(escuela.zona_horaria)}
          zona={escuela.zona_horaria}
          idioma={escuela.idioma}
          ronda={ronda}
        />
      )}

      <p className="text-sm text-texto-suave">
        Lo que quitas se borra. Si retiras tu autorización en Consentimientos, el equipo
        deja de ver estos datos de inmediato; tú los sigues viendo y puedes borrarlos.
      </p>
    </div>
  )
}
