import Link from 'next/link'
import { miFamilia } from '@/features/economia/queries/economia'
import { FichaDeFamilia } from '@/features/comunidad/components/ficha-de-familia'
import { rondaVigente } from '@/features/comunidad/queries/avance'
import { gruposPorIds, ninosDeMiFamilia } from '@/features/comunidad/queries/comunidad'
import { fichaDeFamilia } from '@/features/comunidad/queries/ficha'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Bloque } from '@/shared/ui/bloque'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * La ficha de mi familia (0023, PRP-009): se llena una vez para todos los
 * hijos, desde el telefono, de a poco.
 */
export default async function PaginaFicha({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles, veFamilias } = await cargarEscuela(slug)

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const mia = user ? await miFamilia(escuela.id, user.id) : null
  const ficha = mia ? await fichaDeFamilia(escuela.id, mia.id) : null

  if (!ficha) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-3xl">Ficha de la familia</h1>
        <Tarjeta className="space-y-3">
          <p className="text-texto-suave">
            Aquí cada familia anota quiénes son sus apoderados, quién más puede retirar
            a los niños y a quién llamar en una emergencia. Tu cuenta no integra
            ninguna familia.
          </p>
          {veFamilias && (
            <Link href={`/${slug}/familias`} className="text-acento underline">
              Ver las familias de la escuela
            </Link>
          )}
        </Tarjeta>
      </div>
    )
  }

  // Lectura auditada: pasa por ninos_de_mi_familia (docs/PRIVACY.md, nivel Menor).
  const [hijos, ronda] = await Promise.all([
    ninosDeMiFamilia(escuela.id),
    rondaVigente(escuela.id),
  ])
  const grupos = await gruposPorIds([
    ...new Set(hijos.map((h) => h.grupo_id).filter((id): id is string => Boolean(id))),
  ])
  const grupoPorId = new Map(grupos.map((g) => [g.id, g.nombre]))

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Ficha de la familia {ficha.familia.nombre}</h1>
        <p className="text-texto-suave">
          Una sola ficha para todos tus hijos. La completa cualquiera de los apoderados.
        </p>
      </header>

      <Bloque titulo={hijos.length === 1 ? 'Tu hijo o hija' : 'Tus hijos'} sinRelleno>
        {hijos.length === 0 ? (
          <p className="p-5 text-texto-suave">
            La escuela todavía no registra niños en esta familia.
          </p>
        ) : (
          <ul className="divide-y divide-borde">
            {hijos.map((hijo) => (
              <li key={hijo.id} className="flex flex-wrap justify-between gap-x-6 px-5 py-3.5">
                <Link
                  href={`/${slug}/ninos/${hijo.id}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {hijo.nombre}
                </Link>
                <span className="text-sm text-texto-suave">
                  {hijo.grupo_id ? (grupoPorId.get(hijo.grupo_id) ?? '') : 'Sin grupo todavía'}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-borde px-5 py-3 text-sm text-texto-suave">
          Si falta alguien o hay un nombre mal escrito, avísale a la escuela: los niños
          los registra la administración.
        </p>
      </Bloque>

      <FichaDeFamilia
        ficha={ficha}
        ctx={{ escuelaId: escuela.id, slug: escuela.slug }}
        puedeEditar={roles.includes('familia') && ficha.familia.activa}
        esLaFamilia
        zona={escuela.zona_horaria}
        idioma={escuela.idioma}
        ronda={ronda}
      />
    </div>
  )
}
