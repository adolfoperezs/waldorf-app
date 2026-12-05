import { Plus } from 'lucide-react'
import Link from 'next/link'
import type { ContextoEscuela } from '@/features/ritmo/actions/contexto'
import {
  actualizarFestividad,
  borrarFestividad,
  crearFestividad,
} from '@/features/ritmo/actions/festividad'
import { FormularioFestividad } from '@/features/ritmo/components/formulario-festividad'
import { cruzaAnioCivil, formatearDia, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { anioActivo, festividadesDeAnio } from '@/features/ritmo/queries/ritmo'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { clasesBoton } from '@/shared/ui/boton'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Las festividades del anio escolar, completas. Las ve toda la comunidad; las
 * ajustan los gestores (festividades_write). El calendario muestra solo las
 * proximas y enlaza aqui.
 */
export default async function PaginaFestividades({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, esGestor } = await cargarEscuela(slug)

  const ctx: ContextoEscuela = {
    escuelaId: escuela.id,
    slug: escuela.slug,
    zonaHoraria: escuela.zona_horaria,
  }

  const anio = await anioActivo(escuela.id)

  if (!anio) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-3xl">Festividades</h1>
        <Tarjeta className="space-y-4">
          <p className="text-texto-suave">
            Todavía no hay un año escolar activo. Las festividades cuelgan de él.
          </p>
          {esGestor && (
            <Link href={`/${slug}/anios`} className={clasesBoton('primario')}>
              Crear el año escolar
            </Link>
          )}
        </Tarjeta>
      </div>
    )
  }

  const festividades = await festividadesDeAnio(anio.id)
  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const conAnio = cruzaAnioCivil(anio.inicio, anio.fin)

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Festividades</h1>
          <p className="text-texto-suave">Lo que la escuela celebra en el año {anio.nombre}.</p>
        </div>
        {esGestor && (
          <PanelLateral
            titulo="Nueva festividad"
            descripcion={`Año ${anio.nombre}`}
            disparador={
              <>
                <Plus aria-hidden className="size-4" />
                Nueva festividad
              </>
            }
          >
            <FormularioFestividad accion={crearFestividad.bind(null, ctx, anio.id)} anio={anio} />
          </PanelLateral>
        )}
      </header>

      {festividades.length === 0 ? (
        <Tarjeta className="space-y-2">
          <p>Todavía no hay festividades este año.</p>
          {esGestor && (
            <p className="text-sm text-texto-suave">
              Súmalas una a una, o carga la plantilla desde Años escolares.
            </p>
          )}
        </Tarjeta>
      ) : (
        <Tarjeta>
          <ul className="divide-y divide-borde">
            {festividades.map((festividad) => (
              <li
                key={festividad.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0"
              >
                <div className={cn('space-y-0.5', festividad.fecha < hoy && 'text-texto-suave')}>
                  <p className="font-medium">{festividad.nombre}</p>
                  <p className="text-sm text-texto-suave">
                    {formatearDia(
                      festividad.fecha,
                      escuela.idioma,
                      { weekday: 'long', day: 'numeric', month: 'long' },
                      conAnio,
                    )}
                    {festividad.descripcion ? ` · ${festividad.descripcion}` : ''}
                  </p>
                </div>
                {esGestor && (
                  <div className="flex items-center gap-1">
                    <PanelLateral
                      titulo="Editar la festividad"
                      variante="fantasma"
                      disparador="Editar"
                      etiquetaDisparador={`Editar ${festividad.nombre}`}
                    >
                      <FormularioFestividad
                        accion={actualizarFestividad.bind(null, ctx, festividad.id)}
                        anio={anio}
                        festividad={festividad}
                      />
                    </PanelLateral>
                    <PanelLateral
                      titulo="Borrar la festividad"
                      descripcion={festividad.nombre}
                      variante="fantasma"
                      disparador="Borrar"
                      etiquetaDisparador={`Borrar ${festividad.nombre}`}
                    >
                      <div className="space-y-4">
                        <p className="text-sm text-texto-suave">
                          Desaparece del calendario de todos. No se puede deshacer. Si
                          solo cambió de fecha, mejor edítala.
                        </p>
                        <BotonAccion
                          accion={borrarFestividad.bind(null, ctx, festividad.id)}
                          variante="primario"
                        >
                          Borrar la festividad
                        </BotonAccion>
                      </div>
                    </PanelLateral>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  )
}
