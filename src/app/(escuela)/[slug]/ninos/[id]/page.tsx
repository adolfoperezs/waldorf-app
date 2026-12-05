import { ExternalLink, Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { guardarEnlace, quitarEnlace } from '@/features/comunidad/actions/perfil'
import { FormularioEnlace } from '@/features/comunidad/components/formulario-enlace'
import { edadEn, type Enlace, type SeccionDeEnlace } from '@/features/comunidad/lib/perfil'
import { avanceDeFichas, rondaVigente } from '@/features/comunidad/queries/avance'
import { fichaDeFamilia } from '@/features/comunidad/queries/ficha'
import { enlacesDeNino, perfilDeNino } from '@/features/comunidad/queries/perfil'
import { EstadoInforme } from '@/features/desarrollo/components/estado-informe'
import { informesDeGrupo, informesDeMisHijos } from '@/features/desarrollo/queries/informes'
import {
  estadoDe,
  NOMBRE_ESTADO,
  ultimasRespuestas,
  type EstadoDeConsentimiento,
} from '@/features/privacidad/lib/consentimientos'
import {
  respuestasDeFamilias,
  tiposDeConsentimiento,
} from '@/features/privacidad/queries/consentimientos'
import { formatearDia, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { Bloque } from '@/shared/ui/bloque'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'

const CHIP_DE_ESTADO: Record<EstadoDeConsentimiento, string> = {
  pendiente: 'bg-ocre-100 text-ocre-700',
  por_renovar: 'bg-ocre-100 text-ocre-700',
  no_acepta: 'bg-crema-200 text-primario-oscuro',
  acepta: 'bg-salvia-100 text-salvia-700',
}

/**
 * El perfil de un nino (0026, PRP-012): una pagina que reune lo que el
 * sistema ya sabe de el, mostrando a cada quien solo sus secciones.
 *
 * perfil_de_nino dice quien es quien mira frente a este nino. Cada seccion
 * se pide despues por su consulta de siempre, que comprueba de nuevo: esta
 * pagina no decide permisos, solo evita pedir lo que volveria vacio.
 *
 * No copia datos de salud: lleva a donde ya se leen, con su auditoria.
 */
export default async function PaginaPerfilDeNino({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { escuela } = await cargarEscuela(slug)

  const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const perfil = esUuid ? await perfilDeNino(escuela.id, id) : null
  // No se distingue "no existe" de "no puedes verlo".
  if (!perfil) notFound()

  const veDatos = perfil.es_mi_familia || perfil.ve_familias
  const veDesarrollo = perfil.le_ensena || perfil.es_colegio || perfil.es_mi_familia
  const veEnlaces = perfil.ve_familias || perfil.le_ensena || perfil.es_colegio
  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const dia = (fecha: string) => formatearDia(fecha, escuela.idioma, undefined, true)
  const ctx = { escuelaId: escuela.id, slug: escuela.slug, ninoId: perfil.nino_id }

  const [ficha, tipos, respuestas, avance, ronda, delGrupo, compartidos, enlaces] =
    await Promise.all([
      veDatos && perfil.familia_id ? fichaDeFamilia(escuela.id, perfil.familia_id) : null,
      veDatos ? tiposDeConsentimiento(escuela.id, { soloActivos: true }) : [],
      veDatos && perfil.familia_id ? respuestasDeFamilias(escuela.id, [perfil.familia_id]) : [],
      veDatos ? avanceDeFichas(escuela.id) : [],
      veDatos ? rondaVigente(escuela.id) : null,
      // Quien le ensena y el colegio leen los informes de su grupo; su familia,
      // los compartidos. Si es las dos cosas, manda la mirada del equipo.
      (perfil.le_ensena || perfil.es_colegio) && perfil.grupo_id
        ? informesDeGrupo(perfil.grupo_id)
        : null,
      perfil.es_mi_familia && !(perfil.le_ensena || perfil.es_colegio)
        ? informesDeMisHijos(escuela.id)
        : null,
      veEnlaces ? enlacesDeNino(escuela.id, perfil.nino_id) : [],
    ])

  const ultimas = ultimasRespuestas(respuestas)
  const pedidos = tipos.filter((tipo) => tipo.texto)
  const suAvance = avance.find((a) => a.familia_id === perfil.familia_id)
  const suCuidado = suAvance?.ninos.find((n) => n.nino_id === perfil.nino_id)

  const informes = delGrupo
    ? delGrupo
        .filter((i) => i.nino_id === perfil.nino_id)
        .map((i) => ({ ...i, compartido: false as const }))
    : (compartidos ?? [])
        .filter((i) => i.nino_id === perfil.nino_id)
        .map((i) => ({ ...i, compartido: true as const }))

  const hrefFicha = perfil.es_mi_familia
    ? `/${slug}/ficha`
    : perfil.familia_id
      ? `/${slug}/familias/${perfil.familia_id}`
      : null

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-titulo text-3xl">
          {perfil.nombre} {perfil.apellidos}
        </h1>
        <p className="text-texto-suave">
          {perfil.grupo_nombre ?? 'Sin grupo todavía'}
          {perfil.familia_nombre ? ` · Familia ${perfil.familia_nombre}` : ''}
          {perfil.egreso ? ` · egresó el ${dia(perfil.egreso)}` : ''}
        </p>
      </header>

      {veDatos && (
        <Bloque titulo="Datos">
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {perfil.fecha_nacimiento && (
              <Dato etiqueta="Nacimiento">
                {dia(perfil.fecha_nacimiento)} · {edadEn(perfil.fecha_nacimiento, hoy)} años
              </Dato>
            )}
            <Dato etiqueta="Grupo">{perfil.grupo_nombre ?? 'Sin grupo todavía'}</Dato>
            {perfil.ingreso && <Dato etiqueta="En la escuela desde">{dia(perfil.ingreso)}</Dato>}
            {perfil.egreso && <Dato etiqueta="Egreso">{dia(perfil.egreso)}</Dato>}
          </dl>
          <p className="mt-4 text-sm text-texto-suave">
            {perfil.es_mi_familia
              ? 'Si hay un dato mal escrito, avísale a la escuela: los corrige la administración.'
              : 'Los corrige la administración, desde Familias.'}
          </p>
        </Bloque>
      )}

      {ficha && (
        <Bloque
          titulo="Familia y quién retira"
          accion={
            hrefFicha && (
              <Link href={hrefFicha} className="text-sm text-acento underline">
                Ver la ficha completa
              </Link>
            )
          }
          sinRelleno
        >
          <ul className="divide-y divide-borde">
            {ficha.apoderados.map((a) => (
              <Persona
                key={a.miembro_id}
                nombre={a.nombre_completo}
                relacion={a.relacion}
                telefono={a.telefono}
                notas={['Apoderado']}
              />
            ))}
            {ficha.contactos.map((c) => (
              <Persona
                key={c.id}
                nombre={c.nombre}
                relacion={c.relacion}
                telefono={c.telefono}
                notas={[
                  ...(c.puede_retirar ? ['Puede retirar'] : []),
                  ...(c.es_emergencia ? ['Emergencia'] : []),
                ]}
              />
            ))}
          </ul>
          {suAvance && !suAvance.ficha_al_dia && (
            <p className="border-t border-borde px-5 py-3 text-sm text-atencion">
              {suAvance.ficha_confirmada_en
                ? `La familia no ha confirmado su ficha${ronda ? ` para ${ronda.nombre}` : ''}.`
                : 'La familia todavía no confirma su ficha.'}
            </p>
          )}
        </Bloque>
      )}

      {veDatos && pedidos.length > 0 && perfil.familia_id && (
        <Bloque
          titulo="Permisos"
          accion={
            <Link
              href={
                perfil.es_mi_familia
                  ? `/${slug}/consentimientos`
                  : `/${slug}/consentimientos/escuela`
              }
              className="text-sm text-acento underline"
            >
              {perfil.es_mi_familia ? 'Responder o cambiar' : 'Ver todos'}
            </Link>
          }
          sinRelleno
        >
          <ul className="divide-y divide-borde">
            {pedidos.map((tipo) => {
              const estado = estadoDe(tipo, ultimas.get(`${perfil.familia_id}:${tipo.id}`))
              return (
                <li
                  key={tipo.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                >
                  <span>{tipo.nombre}</span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-medium',
                      CHIP_DE_ESTADO[estado],
                    )}
                  >
                    {NOMBRE_ESTADO[estado]}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="border-t border-borde px-5 py-3 text-sm text-texto-suave">
            Los responde la familia, una vez para todos sus hijos.
          </p>
        </Bloque>
      )}

      {(perfil.es_mi_familia || perfil.administra || perfil.es_equipo) && !perfil.egreso && (
        <Bloque titulo="Salud y cuidado">
          <div className="space-y-2">
            {suAvance?.cuidado_aplica && suCuidado && (
              <p className={suCuidado.cuidado_al_dia ? 'text-salvia-700' : 'text-atencion'}>
                {suCuidado.cuidado_al_dia
                  ? 'Su familia confirmó que está al día.'
                  : `Su familia todavía no lo confirma${ronda ? ` para ${ronda.nombre}` : ''}.`}
              </p>
            )}
            <p className="text-sm text-texto-suave">
              Alergias, tratamientos y otros cuidados no se copian aquí: se leen en su
              propia página, que registra cada consulta.
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {perfil.es_mi_familia && (
                <li>
                  <Link href={`/${slug}/cuidado`} className="text-acento underline">
                    Ver y anotar su cuidado
                  </Link>
                </li>
              )}
              {perfil.administra && !perfil.es_mi_familia && perfil.familia_id && (
                <li>
                  <Link
                    href={`/${slug}/familias/${perfil.familia_id}/cuidado`}
                    className="text-acento underline"
                  >
                    Cuidado de los niños de su familia
                  </Link>
                </li>
              )}
              {(perfil.es_equipo || perfil.administra) && perfil.grupo_id && (
                <li>
                  <Link
                    href={`/${slug}/emergencia?grupo=${perfil.grupo_id}`}
                    className="text-acento underline"
                  >
                    Vista de emergencia de {perfil.grupo_nombre}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </Bloque>
      )}

      {veDesarrollo && (
        <Bloque
          titulo="Desarrollo"
          accion={
            perfil.le_ensena && perfil.grupo_id ? (
              <Link
                href={`/${slug}/informes?grupo=${perfil.grupo_id}`}
                className="text-sm text-acento underline"
              >
                Escribir un informe
              </Link>
            ) : undefined
          }
          sinRelleno
        >
          {informes.length === 0 ? (
            <p className="p-5 text-texto-suave">
              {perfil.es_mi_familia && !perfil.le_ensena
                ? 'Todavía no hay informes compartidos. Cuando su maestra comparta uno, va a aparecer aquí.'
                : 'Todavía sin informes.'}
            </p>
          ) : (
            <ul className="divide-y divide-borde">
              {informes.map((informe) => (
                <li key={informe.id}>
                  <Link
                    href={`/${slug}/informes/${informe.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-crema-50"
                  >
                    <span>
                      <span className="font-medium">{informe.titulo}</span>
                      {informe.version > 1 && (
                        <span className="text-texto-suave"> · versión {informe.version}</span>
                      )}
                      <span className="block text-sm text-texto-suave">
                        {dia(informe.fecha)}
                        {informe.autor ? ` · ${informe.autor}` : ''}
                      </span>
                    </span>
                    {!informe.compartido && (
                      <EstadoInforme estado={informe.estado} reemplazado={informe.reemplazado} />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Bloque>
      )}

      {perfil.ve_familias && (
        <Enlaces
          titulo="Carpetas administrativas"
          vacio="Sin carpetas enlazadas. Aquí va, por ejemplo, la carpeta con sus documentos de matrícula."
          seccion="administrativa"
          enlaces={enlaces}
          puedeEscribir={perfil.administra}
          ctx={ctx}
        />
      )}

      {(perfil.le_ensena || perfil.es_colegio) && (
        <Enlaces
          titulo="Carpetas pedagógicas"
          vacio="Sin carpetas enlazadas. Aquí va, por ejemplo, la carpeta con sus trabajos o los informes de años anteriores."
          seccion="pedagogica"
          enlaces={enlaces}
          puedeEscribir={perfil.le_ensena}
          ctx={ctx}
        />
      )}
    </div>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Persona({
  nombre,
  relacion,
  telefono,
  notas,
}: {
  nombre: string
  relacion: string | null
  telefono: string | null
  notas: string[]
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
      <span>
        <span className="font-medium">{nombre}</span>
        {relacion && <span className="text-texto-suave"> · {relacion}</span>}
        <span className="block text-sm text-texto-suave">{notas.join(' · ')}</span>
      </span>
      {telefono && (
        <a href={`tel:${telefono.replace(/\s/g, '')}`} className="text-acento underline">
          {telefono}
        </a>
      )}
    </li>
  )
}

/** Las carpetas de una seccion. Cada enlace hereda el permiso de su seccion. */
function Enlaces({
  titulo,
  vacio,
  seccion,
  enlaces,
  puedeEscribir,
  ctx,
}: {
  titulo: string
  vacio: string
  seccion: SeccionDeEnlace
  enlaces: Enlace[]
  puedeEscribir: boolean
  ctx: { escuelaId: string; slug: string; ninoId: string }
}) {
  const suyos = enlaces.filter((enlace) => enlace.seccion === seccion)

  return (
    <Bloque
      titulo={titulo}
      accion={
        puedeEscribir && (
          <PanelLateral
            titulo="Enlazar una carpeta"
            descripcion={titulo}
            variante="suave"
            disparador={
              <>
                <Plus aria-hidden className="size-4" />
                Enlazar
              </>
            }
            etiquetaDisparador={`Enlazar una carpeta en ${titulo}`}
          >
            <FormularioEnlace accion={guardarEnlace.bind(null, ctx, seccion, null)} />
          </PanelLateral>
        )
      }
      sinRelleno
    >
      {suyos.length === 0 ? (
        <p className="p-5 text-sm text-texto-suave">{vacio}</p>
      ) : (
        <ul className="divide-y divide-borde">
          {suyos.map((enlace) => (
            <li
              key={enlace.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            >
              <a
                href={enlace.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-acento underline"
              >
                {enlace.titulo}
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">(se abre en otra pestaña)</span>
              </a>
              {puedeEscribir && (
                <span className="flex items-center gap-1">
                  <PanelLateral
                    titulo="Corregir el enlace"
                    variante="fantasma"
                    disparador="Editar"
                    etiquetaDisparador={`Editar ${enlace.titulo}`}
                  >
                    <FormularioEnlace
                      accion={guardarEnlace.bind(null, ctx, seccion, enlace.id)}
                      enlace={enlace}
                    />
                  </PanelLateral>
                  <BotonAccion accion={quitarEnlace.bind(null, ctx, enlace.id)} variante="fantasma">
                    Quitar
                  </BotonAccion>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Bloque>
  )
}
