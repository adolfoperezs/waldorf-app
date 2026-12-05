import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FichaDeFamilia } from '@/features/comunidad/components/ficha-de-familia'
import { rondaVigente } from '@/features/comunidad/queries/avance'
import { fichaDeFamilia } from '@/features/comunidad/queries/ficha'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'

/**
 * La ficha de una familia, vista por la escuela (0023, PRP-009).
 *
 * La leen administracion, gestion y secretaria, con los telefonos. La
 * administracion ademas la carga cuando la familia la entrego en papel.
 * Un 404 para todos los demas: no se distingue "no existe" de "no puedes".
 */
export default async function PaginaFichaDeFamilia({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { escuela, esAdministracion, veFamilias } = await cargarEscuela(slug)
  if (!veFamilias) notFound()

  const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const [ficha, ronda] = await Promise.all([
    esUuid ? fichaDeFamilia(escuela.id, id) : null,
    rondaVigente(escuela.id),
  ])
  if (!ficha) notFound()

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="flex flex-wrap gap-x-4 text-sm">
          <Link href={`/${slug}/familias`} className="text-acento underline">
            ← Familias
          </Link>
          <Link href={`/${slug}/fichas`} className="text-acento underline">
            Avance de fichas
          </Link>
        </p>
        <h1 className="font-titulo text-3xl">Ficha de la familia {ficha.familia.nombre}</h1>
        <p className="text-texto-suave">
          {ficha.familia.activa
            ? 'Apoderados, quién más retira a los niños y a quién llamar en una emergencia.'
            : 'Esta familia está dada de baja: la ficha se conserva y no se puede cambiar.'}
        </p>
      </header>

      {esAdministracion && (
        <p>
          <Link href={`/${slug}/familias/${ficha.familia.id}/cuidado`} className="text-acento underline">
            Salud y cuidado de sus hijos
          </Link>
          <span className="text-sm text-texto-suave"> · para cargar lo que llegó en papel</span>
        </p>
      )}

      <FichaDeFamilia
        ficha={ficha}
        ctx={{ escuelaId: escuela.id, slug: escuela.slug }}
        puedeEditar={esAdministracion && ficha.familia.activa}
        esLaFamilia={false}
        zona={escuela.zona_horaria}
        idioma={escuela.idioma}
        ronda={ronda}
      />
    </div>
  )
}
