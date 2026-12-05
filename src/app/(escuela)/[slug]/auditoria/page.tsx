import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  FILTROS_DE_AUDITORIA,
  fraseDeMovimiento,
  NOMBRE_FILTRO,
  tipoDeMovimiento,
  type FiltroDeAuditoria,
} from '@/features/tenencia/lib/auditoria'
import { auditoriaDeEscuela } from '@/features/tenencia/queries/auditoria'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { formatearInstante } from '@/features/ritmo/lib/fechas'
import { cn } from '@/shared/lib/utils'
import { clasesBoton } from '@/shared/ui/boton'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * La auditoria de la escuela (RF-A04): quien hizo que y cuando.
 *
 * Solo el administrador master, y lo decide la base (auditoria_select, 0016).
 * Muestra el movimiento, nunca el contenido de lo que se toco.
 */
export default async function PaginaAuditoria({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ ver?: string; antes?: string }>
}) {
  const { slug } = await params
  const busqueda = await searchParams
  const { escuela, esMaster } = await cargarEscuela(slug)
  if (!esMaster) notFound()

  const filtro: FiltroDeAuditoria =
    FILTROS_DE_AUDITORIA.find((f) => f === busqueda.ver) ?? 'todo'
  const antes = Number(busqueda.antes)
  const antesDe = Number.isSafeInteger(antes) && antes > 0 ? antes : null

  const { movimientos, hayMas } = await auditoriaDeEscuela(escuela.id, { filtro, antesDe })
  const base = `/${escuela.slug}/auditoria`
  const ultimo = movimientos.at(-1)

  // Abrir la lista de familias deja un renglon por nino: los seguidos que
  // dicen lo mismo, de la misma persona y en el mismo minuto, van en uno.
  const grupos: { movimiento: (typeof movimientos)[number]; veces: number }[] = []
  for (const m of movimientos) {
    const previo = grupos.at(-1)
    if (
      previo &&
      previo.movimiento.actor === m.actor &&
      previo.movimiento.tabla === m.tabla &&
      previo.movimiento.operacion === m.operacion &&
      previo.movimiento.ocurrido_en.slice(0, 16) === m.ocurrido_en.slice(0, 16)
    ) {
      previo.veces += 1
    } else {
      grupos.push({ movimiento: m, veces: 1 })
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Auditoría</h1>
        <p className="text-texto-suave">
          Quién hizo qué y cuándo en {escuela.nombre}. Muestra el movimiento, nunca el
          contenido de lo que se tocó. Nadie puede cambiar ni borrar este registro.
        </p>
      </header>

      <nav aria-label="Qué ver" className="flex flex-wrap gap-2">
        {FILTROS_DE_AUDITORIA.map((f) => (
          <Link
            key={f}
            href={f === 'todo' ? base : `${base}?ver=${f}`}
            aria-current={f === filtro ? 'page' : undefined}
            className={clasesBoton(f === filtro ? 'primario' : 'suave')}
          >
            {NOMBRE_FILTRO[f]}
          </Link>
        ))}
      </nav>

      {movimientos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">
            {antesDe ? 'No hay movimientos anteriores.' : 'Todavía no hay movimientos de este tipo.'}
          </p>
        </Tarjeta>
      ) : (
        <ol className="divide-y divide-borde rounded-organico border border-borde bg-superficie shadow-reposo">
          {grupos.map(({ movimiento: m, veces }) => {
            const tipo = tipoDeMovimiento(m.tabla, m.operacion)
            const quien =
              m.nombreActor ??
              (m.tabla === 'plataforma'
                ? 'La administración de la plataforma'
                : m.actor
                  ? 'Alguien que ya no está en la escuela'
                  : 'El sistema')
            return (
              <li
                key={m.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3"
              >
                <p className="text-sm">
                  <span className="font-medium">{quien}</span>{' '}
                  <span
                    className={cn(
                      tipo === 'acceso' && 'text-ocre-700',
                      tipo === 'consulta' && 'text-texto-suave',
                    )}
                  >
                    {fraseDeMovimiento(m.tabla, m.operacion)}
                  </span>
                  {veces > 1 && <span className="text-texto-suave"> · {veces} veces</span>}
                </p>
                <time className="text-xs text-texto-suave" dateTime={m.ocurrido_en}>
                  {formatearInstante(m.ocurrido_en, escuela.zona_horaria, escuela.idioma, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
              </li>
            )
          })}
        </ol>
      )}

      <div className="flex flex-wrap gap-3">
        {antesDe && (
          <Link
            href={filtro === 'todo' ? base : `${base}?ver=${filtro}`}
            className={clasesBoton('fantasma')}
          >
            Volver a lo más reciente
          </Link>
        )}
        {hayMas && ultimo && (
          <Link
            href={`${base}?${filtro === 'todo' ? '' : `ver=${filtro}&`}antes=${ultimo.id}`}
            className={clasesBoton('suave')}
          >
            Ver anteriores
          </Link>
        )}
      </div>
    </div>
  )
}
