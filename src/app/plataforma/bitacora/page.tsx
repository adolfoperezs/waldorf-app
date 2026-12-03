import { bitacoraDePlataforma } from '@/features/plataforma/queries/plataforma'
import { cn } from '@/shared/lib/utils'

/** Nombres legibles de lo que hace la administracion de plataforma. */
const ACCION: Record<string, string> = {
  CONSULTAR_PERSONAS: 'Consultó la lista de personas',
  SUSPENDER_CUENTA: 'Suspendió una cuenta',
  REACTIVAR_CUENTA: 'Reactivó una cuenta',
  DAR_DE_BAJA_ESCUELA: 'Dio de baja la escuela',
  REACTIVAR_ESCUELA: 'Reactivó la escuela',
  ASIGNAR_ROL: 'Asignó un rol',
  QUITAR_ROL: 'Quitó un rol',
  AGREGAR_ADMIN_PLATAFORMA: 'Sumó un administrador de plataforma',
  QUITAR_ADMIN_PLATAFORMA: 'Quitó un administrador de plataforma',
  EXPORTAR_ESCUELA: 'Descargó un respaldo',
  INSERT: 'Creó',
  UPDATE: 'Cambió',
  DELETE: 'Borró',
  SELECT: 'Consultó',
}

/**
 * La bitacora: quien hizo que y cuando, en toda la plataforma. Sin el
 * contenido de los registros: aqui se ve que algo paso, no los datos.
 */
export default async function PaginaBitacora() {
  const filas = await bitacoraDePlataforma(150)
  const formato = new Intl.DateTimeFormat('es', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Santiago',
  })

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Bitácora</h1>
        <p className="text-texto-suave">
          Los últimos {filas.length} movimientos de la plataforma. Muestra quién hizo qué y
          cuándo, nunca el contenido de lo que se tocó.
        </p>
      </header>

      <ol className="divide-y divide-borde rounded-organico border border-borde bg-superficie shadow-reposo">
        {filas.map((f, i) => {
          const dePlataforma = f.tabla === 'plataforma'
          return (
            <li
              key={`${f.ocurrido_en}-${i}`}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3"
            >
              <p className="text-sm">
                <span className="font-medium">{f.actor ?? 'El sistema'}</span>{' '}
                <span className={cn(dePlataforma && 'text-ocre-700')}>
                  {(ACCION[f.operacion] ?? f.operacion).toLowerCase()}
                </span>
                {!dePlataforma && (
                  <span className="text-texto-suave"> en {f.tabla.replace('public.', '')}</span>
                )}
                {f.escuela && <span className="text-texto-suave"> · {f.escuela}</span>}
              </p>
              <time className="text-xs text-texto-suave" dateTime={f.ocurrido_en}>
                {formato.format(new Date(f.ocurrido_en))}
              </time>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
