import Link from 'next/link'
import { Plus } from 'lucide-react'
import { formatearInstante } from '@/features/ritmo/lib/fechas'
import { cn } from '@/shared/lib/utils'
import { Bloque } from '@/shared/ui/bloque'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'
import {
  anotarParentesco,
  confirmarFicha,
  guardarContacto,
  quitarContacto,
} from '../actions/ficha'
import type { Ficha } from '../queries/ficha'
import { FormularioContacto, FormularioParentesco } from './formularios-de-ficha'

const CHIP = 'rounded-full px-2.5 py-0.5 text-xs font-medium'

/**
 * La ficha de una familia (0023, PRP-009): sus apoderados, quien mas puede
 * retirar a los ninos y a quien se llama en una emergencia.
 *
 * La usan la propia familia (/ficha) y quien ve familias (/familias/[id]).
 * `puedeEditar` solo decide que botones se muestran: quien autoriza es la
 * base, con la RLS de familia_contactos y sus dos funciones.
 */
export function FichaDeFamilia({
  ficha,
  ctx,
  puedeEditar,
  esLaFamilia,
  zona,
  idioma,
}: {
  ficha: Ficha
  ctx: { escuelaId: string; slug: string }
  puedeEditar: boolean
  /** Quien mira integra la familia: cambia el tono, no los permisos. */
  esLaFamilia: boolean
  zona: string
  idioma: string
}) {
  const { familia, apoderados, contactos, confirmacion } = ficha
  const faltaParentesco = apoderados.some((a) => !a.relacion)
  const hayTelefono =
    apoderados.some((a) => a.tiene_telefono) || contactos.some((c) => c.es_emergencia)

  return (
    <div className="space-y-8">
      <Tarjeta
        className={cn(
          'space-y-1 border-l-4',
          confirmacion ? 'border-l-salvia-500' : 'border-l-ocre-500',
        )}
      >
        {confirmacion ? (
          <>
            <p className="font-medium">Ficha confirmada</p>
            <p className="text-sm text-texto-suave">
              {confirmacion.medio === 'papel' ? 'Recibida en papel y registrada' : 'Confirmada'}
              {confirmacion.quien ? ` por ${confirmacion.quien}` : ''}, el{' '}
              {formatearInstante(confirmacion.confirmada_en, zona, idioma, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              .
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Ficha por confirmar</p>
            <p className="text-sm text-texto-suave">
              {esLaFamilia
                ? 'Puedes completarla de a poco: cada cosa se guarda sola. Cuando esté al día, confírmala abajo.'
                : 'La familia todavía no confirma que su ficha está al día.'}
            </p>
          </>
        )}
      </Tarjeta>

      <Bloque titulo="Apoderados" sinRelleno>
        <p className="border-b border-borde px-5 py-3 text-sm text-texto-suave">
          Retiran a los niños y son a quienes la escuela llama primero.
        </p>
        <ul className="divide-y divide-borde">
          {apoderados.map((apoderado) => (
            <li
              key={apoderado.miembro_id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4"
            >
              <div className="space-y-0.5">
                <p className="font-medium">
                  {apoderado.nombre_completo}
                  {apoderado.soy_yo && (
                    <span className={cn(CHIP, 'ml-2 bg-salvia-100 text-salvia-700')}>Tú</span>
                  )}
                </p>
                <p className={cn('text-sm', apoderado.relacion ? 'text-texto-suave' : 'text-atencion')}>
                  {apoderado.relacion ?? 'Falta anotar quién es para los niños'}
                </p>
                <p className="text-sm text-texto-suave">
                  {apoderado.telefono ? (
                    apoderado.telefono
                  ) : apoderado.soy_yo ? (
                    <Link href={`/${ctx.slug}/mi-cuenta`} className="text-acento underline">
                      Deja tu teléfono en Mi cuenta
                    </Link>
                  ) : apoderado.tiene_telefono ? (
                    'Dejó su teléfono'
                  ) : (
                    'Todavía no deja su teléfono'
                  )}
                </p>
              </div>
              {puedeEditar && (
                <PanelLateral
                  titulo="Parentesco"
                  descripcion={apoderado.nombre_completo}
                  variante={apoderado.relacion ? 'fantasma' : 'suave'}
                  disparador={apoderado.relacion ? 'Cambiar' : 'Anotar'}
                  etiquetaDisparador={`Anotar el parentesco de ${apoderado.nombre_completo}`}
                >
                  <FormularioParentesco
                    accion={anotarParentesco.bind(null, ctx, apoderado.miembro_id)}
                    nombre={apoderado.nombre_completo}
                    relacion={apoderado.relacion}
                  />
                </PanelLateral>
              )}
            </li>
          ))}
        </ul>
      </Bloque>

      <Bloque
        titulo="Quién más retira y a quién llamar"
        sinRelleno
        accion={
          puedeEditar && (
            <PanelLateral
              titulo="Agregar a una persona"
              descripcion="Alguien que puede retirar a los niños, o a quien llamar si no ubicamos a los apoderados."
              variante="suave"
              disparador={
                <>
                  <Plus aria-hidden className="size-4" />
                  Agregar
                </>
              }
            >
              <FormularioContacto accion={guardarContacto.bind(null, ctx, familia.id, null)} />
            </PanelLateral>
          )
        }
      >
        {contactos.length === 0 ? (
          <p className="p-5 text-texto-suave">
            Nadie más por ahora. Si otra persona retira a los niños (una abuela, un vecino)
            o hay alguien más a quien llamar en una emergencia, va aquí.
          </p>
        ) : (
          <ul className="divide-y divide-borde">
            {contactos.map((contacto) => (
              <li
                key={contacto.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4"
              >
                <div className="space-y-1">
                  <p className="font-medium">
                    {contacto.nombre}
                    <span className="font-normal text-texto-suave"> · {contacto.relacion}</span>
                  </p>
                  <p className="flex flex-wrap items-center gap-2 text-sm text-texto-suave">
                    {contacto.puede_retirar && (
                      <span className={cn(CHIP, 'bg-salvia-100 text-salvia-700')}>Puede retirar</span>
                    )}
                    {contacto.es_emergencia && (
                      <span className={cn(CHIP, 'bg-ocre-100 text-ocre-700')}>Emergencia</span>
                    )}
                    {contacto.telefono}
                  </p>
                </div>
                {puedeEditar && (
                  <div className="flex items-center gap-1">
                    <PanelLateral
                      titulo="Corregir"
                      descripcion={contacto.nombre}
                      variante="fantasma"
                      disparador="Editar"
                      etiquetaDisparador={`Editar a ${contacto.nombre}`}
                    >
                      <FormularioContacto
                        accion={guardarContacto.bind(null, ctx, familia.id, contacto.id)}
                        contacto={contacto}
                      />
                    </PanelLateral>
                    <PanelLateral
                      titulo={`Quitar a ${contacto.nombre}`}
                      descripcion="Deja de figurar en la ficha: ya no podrá retirar a los niños ni se la llamará."
                      variante="fantasma"
                      disparador="Quitar"
                      etiquetaDisparador={`Quitar a ${contacto.nombre}`}
                    >
                      <BotonAccion accion={quitarContacto.bind(null, ctx, contacto.id)} variante="primario">
                        Sí, quitar
                      </BotonAccion>
                    </PanelLateral>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Bloque>

      {puedeEditar && (
        <Tarjeta className="space-y-3">
          <div className="space-y-1">
            <p className="font-medium">
              {esLaFamilia
                ? confirmacion
                  ? '¿Cambió algo? Corrígelo arriba y vuelve a confirmar.'
                  : '¿Está todo al día?'
                : 'La familia entregó su ficha en papel'}
            </p>
            <p className="text-sm text-texto-suave">
              {esLaFamilia
                ? 'Al confirmar le dices a la escuela que puede confiar en estos datos. Queda registrado quién confirmó y cuándo.'
                : 'Carga arriba lo que dice el papel y regístrala. Queda anotado que fue en papel y quién la registró.'}
            </p>
            {(faltaParentesco || !hayTelefono) && (
              <ul className="list-disc pl-5 text-sm text-atencion">
                {faltaParentesco && <li>Falta anotar quién es cada apoderado para los niños.</li>}
                {!hayTelefono && (
                  <li>
                    Falta un teléfono a quien llamar: el de un apoderado (en Mi cuenta) o un
                    contacto de emergencia.
                  </li>
                )}
              </ul>
            )}
          </div>
          <BotonAccion
            accion={confirmarFicha.bind(null, ctx, familia.id)}
            variante={confirmacion ? 'suave' : 'primario'}
          >
            {esLaFamilia
              ? confirmacion
                ? 'Volver a confirmar'
                : 'Confirmar que la ficha está al día'
              : 'Registrar la ficha recibida en papel'}
          </BotonAccion>
        </Tarjeta>
      )}

      <p className="text-sm text-texto-suave">
        Aquí no van datos de salud. Alergias, tratamientos y lo que la maestra necesite
        saber para cuidar a cada niño van aparte, con su propio resguardo
        {esLaFamilia && (
          <>
            {': '}
            <Link href={`/${ctx.slug}/cuidado`} className="text-acento underline">
              Salud y cuidado
            </Link>
          </>
        )}
        .
      </p>
    </div>
  )
}
