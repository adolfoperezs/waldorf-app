import { Plus } from 'lucide-react'
import { formatearDia, formatearInstante } from '@/features/ritmo/lib/fechas'
import { cn } from '@/shared/lib/utils'
import { Bloque } from '@/shared/ui/bloque'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { confirmarCuidado, guardarAntecedente, quitarAntecedente } from '../actions/cuidado'
import { cuentaEnRonda, type RondaVigente } from '@/features/comunidad/lib/avance'
import { NOMBRE_CLASE, type ClaseDeCuidado } from '../lib/cuidado'
import type { CuidadoDeNino } from '../queries/cuidado'
import { FormularioAntecedente } from './formulario-antecedente'

export const CHIP_DE_CLASE: Record<ClaseDeCuidado, string> = {
  alergia: 'bg-ocre-100 text-ocre-700',
  tratamiento: 'bg-salvia-100 text-salvia-700',
  cuidado: 'bg-crema-200 text-primario-oscuro',
}

/**
 * El cuidado de cada nino de una familia (0024, PRP-010). La usan la propia
 * familia (/cuidado) y la administracion que carga el papel.
 *
 * `puedeAnotar` y `puedeQuitar` solo deciden que botones se muestran: quien
 * autoriza es la base, que ademas exige el consentimiento de la familia.
 */
export function CuidadoDeFamilia({
  ninos,
  ctx,
  puedeAnotar,
  puedeQuitar,
  esLaFamilia,
  hoy,
  zona,
  idioma,
  ronda,
}: {
  ninos: CuidadoDeNino[]
  ctx: { escuelaId: string; slug: string }
  /** Agregar, corregir y confirmar: exige el consentimiento vigente. */
  puedeAnotar: boolean
  /** Borrar lo propio se puede siempre, tambien sin consentimiento. */
  puedeQuitar: boolean
  esLaFamilia: boolean
  hoy: string
  zona: string
  idioma: string
  /** La ronda de fichas vigente: lo confirmado antes hay que revisarlo. */
  ronda: RondaVigente | null
}) {
  return (
    <div className="space-y-6">
      {ninos.map((nino) => (
        <Bloque
          key={nino.nino_id}
          titulo={nino.nombre}
          sinRelleno
          accion={
            puedeAnotar && (
              <PanelLateral
                titulo="Anotar un cuidado"
                descripcion={nino.nombre}
                variante="suave"
                disparador={
                  <>
                    <Plus aria-hidden className="size-4" />
                    Anotar
                  </>
                }
                etiquetaDisparador={`Anotar un cuidado de ${nino.nombre}`}
              >
                <FormularioAntecedente
                  accion={guardarAntecedente.bind(null, ctx, nino.nino_id, null)}
                  hoy={hoy}
                />
              </PanelLateral>
            )
          }
        >
          {nino.antecedentes.length === 0 ? (
            <p className="p-5 text-texto-suave">Nada anotado.</p>
          ) : (
            <ul className="divide-y divide-borde">
              {nino.antecedentes.map((antecedente) => {
                const vencido = Boolean(antecedente.hasta && antecedente.hasta < hoy)
                return (
                  <li
                    key={antecedente.id}
                    className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 py-4"
                  >
                    <div className={cn('space-y-1', vencido && 'opacity-70')}>
                      <p className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-xs font-medium',
                            CHIP_DE_CLASE[antecedente.clase],
                          )}
                        >
                          {NOMBRE_CLASE[antecedente.clase]}
                        </span>
                        <span className="font-medium">{antecedente.descripcion}</span>
                      </p>
                      {antecedente.que_hacer && (
                        <p className="text-sm whitespace-pre-line">
                          <span className="text-texto-suave">Qué hacer: </span>
                          {antecedente.que_hacer}
                        </p>
                      )}
                      {antecedente.hasta && (
                        <p className={cn('text-sm', vencido ? 'text-atencion' : 'text-texto-suave')}>
                          {vencido
                            ? `Terminó el ${formatearDia(antecedente.hasta, idioma)}: el equipo ya no lo ve. Puedes quitarlo.`
                            : `Hasta el ${formatearDia(antecedente.hasta, idioma)}`}
                        </p>
                      )}
                    </div>
                    {antecedente.id && (puedeAnotar || puedeQuitar) && (
                      <div className="flex items-center gap-1">
                        {puedeAnotar && (
                          <PanelLateral
                            titulo="Corregir"
                            descripcion={nino.nombre}
                            variante="fantasma"
                            disparador="Editar"
                            etiquetaDisparador={`Editar: ${antecedente.descripcion}`}
                          >
                            <FormularioAntecedente
                              accion={guardarAntecedente.bind(null, ctx, nino.nino_id, antecedente.id)}
                              antecedente={antecedente}
                              hoy={hoy}
                            />
                          </PanelLateral>
                        )}
                        {puedeQuitar && (
                          <PanelLateral
                            titulo="Quitar este cuidado"
                            descripcion={`${nino.nombre} · ${antecedente.descripcion}`}
                            variante="fantasma"
                            disparador="Quitar"
                            etiquetaDisparador={`Quitar: ${antecedente.descripcion}`}
                          >
                            <div className="space-y-4">
                              <p className="text-sm text-texto-suave">
                                Se borra: el equipo deja de verlo y no queda guardado. Si
                                vuelve a hacer falta, se anota de nuevo.
                              </p>
                              <BotonAccion
                                accion={quitarAntecedente.bind(null, ctx, antecedente.id)}
                                variante="primario"
                              >
                                Sí, quitar
                              </BotonAccion>
                            </div>
                          </PanelLateral>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde bg-crema-50 px-5 py-3.5">
            <p className="text-sm text-texto-suave">
              {nino.confirmada_en && !cuentaEnRonda(nino.confirmada_en, ronda) && ronda && (
                <span className="block text-texto">
                  {esLaFamilia
                    ? `La escuela pide revisarlo para ${ronda.nombre}: confírmalo de nuevo.`
                    : `Sin confirmar para ${ronda.nombre}.`}
                </span>
              )}
              {nino.confirmada_en
                ? `${nino.medio === 'papel' ? 'Registrado desde el papel' : 'Confirmado'}${
                    nino.confirmada_por ? ` por ${nino.confirmada_por}` : ''
                  }, el ${formatearInstante(nino.confirmada_en, zona, idioma, {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}.`
                : esLaFamilia
                  ? 'Cuando esté al día, confírmalo: también si no hay nada que anotar.'
                  : 'La familia todavía no confirma que esto está al día.'}
            </p>
            {puedeAnotar && (
              <BotonAccion
                accion={confirmarCuidado.bind(null, ctx, nino.nino_id)}
                variante={cuentaEnRonda(nino.confirmada_en, ronda) ? 'fantasma' : 'primario'}
              >
                {cuentaEnRonda(nino.confirmada_en, ronda)
                  ? 'Volver a confirmar'
                  : nino.antecedentes.length === 0
                    ? 'Confirmar: nada que anotar'
                    : 'Confirmar que está al día'}
              </BotonAccion>
            )}
          </div>
        </Bloque>
      ))}
    </div>
  )
}
