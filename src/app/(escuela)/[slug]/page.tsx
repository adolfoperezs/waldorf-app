import Link from 'next/link'
import { miAvance, rondaVigente } from '@/features/comunidad/queries/avance'
import { gruposPorIds, ninosDeMiFamilia } from '@/features/comunidad/queries/comunidad'
import { PanelNino } from '@/features/ritmo/components/panel-nino'
import { SelectorDeHijos } from '@/features/ritmo/components/selector-de-hijos'
import { VistaCalendario } from '@/features/ritmo/components/vista-calendario'
import {
  formatearDia,
  formatearInstante,
  formatearSemana,
  hoyEnEscuela,
  lunesDe,
  semanaVisible,
} from '@/features/ritmo/lib/fechas'
import { eventosProximos } from '@/features/ritmo/queries/ritmo'
import {
  contextoDeSemana,
  diasDeLaSemana,
  epocaDelDia,
  eventosDeGrupos,
  ritmosDeSemana,
} from '@/features/ritmo/queries/ritmo-semanal'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { Bloque } from '@/shared/ui/bloque'

/**
 * La portada. Para una familia, el ritmo de cada hijo segun su ciclo, con el
 * selector de hijos arriba (lineamiento, 3.1). Para el equipo, sin hijos en
 * la escuela, el calendario.
 *
 * Es la pantalla mas usada del sistema y su lector tipico es un apoderado en
 * un telefono de gama media con mala senal: todo en una pasada al servidor.
 */
export default async function PaginaInicio({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles, esGestor } = await cargarEscuela(slug)
  const accesoMiCurso =
    esGestor || roles.some((rol) => rol === 'maestro_guia' || rol === 'maestro_especialidad')

  // Lectura auditada: pasa por ninos_de_mi_familia (docs/PRIVACY.md, nivel Menor).
  const hijos = await ninosDeMiFamilia(escuela.id)

  if (hijos.length === 0) {
    return (
      <VistaCalendario escuela={escuela} esGestor={esGestor} accesoMiCurso={accesoMiCurso} />
    )
  }

  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const semana = semanaVisible(hoy)
  const esProximaSemana = semana > lunesDe(hoy)
  // Para la epoca vigente: hoy, o el lunes si ya se muestra la semana que viene.
  const diaDeReferencia = esProximaSemana ? semana : hoy

  const grupoIds = [
    ...new Set(hijos.map((h) => h.grupo_id).filter((id): id is string => Boolean(id))),
  ]

  const [mio, ronda, grupos, ritmos, contexto, eventos, proximos] = await Promise.all([
    miAvance(escuela.id),
    rondaVigente(escuela.id),
    gruposPorIds(grupoIds),
    ritmosDeSemana(grupoIds, semana, { soloPublicado: true }),
    contextoDeSemana(escuela.id, grupoIds, semana),
    eventosDeGrupos(escuela.id, grupoIds),
    eventosProximos(escuela.id, 3),
  ])

  const grupoPorId = new Map(grupos.map((g) => [g.id, g]))
  const rangoSemana = formatearSemana(semana, escuela.idioma)

  const enSelector = hijos.map((hijo) => {
    const grupo = hijo.grupo_id ? (grupoPorId.get(hijo.grupo_id) ?? null) : null
    return {
      id: hijo.id,
      nombre: hijo.nombre,
      grupo: grupo?.nombre ?? null,
      modalidad: grupo?.ciclo?.modalidad ?? null,
      acento: grupo?.ciclo?.acento ?? null,
      panel: (
        <PanelNino
          nombre={hijo.nombre}
          grupo={grupo}
          ritmo={grupo ? ritmos.get(grupo.id) : undefined}
          dias={grupo ? diasDeLaSemana(grupo.id, semana, ritmos.get(grupo.id), contexto) : []}
          epoca={grupo ? epocaDelDia(contexto.epocas, grupo.id, diaDeReferencia) : null}
          eventos={eventos.filter((e) => e.grupo_id === grupo?.id)}
          hoy={hoy}
          esProximaSemana={esProximaSemana}
          rangoSemana={rangoSemana}
          escuela={escuela}
        />
      ),
    }
  })

  // Lo que la escuela espera de esta familia (0025): un solo bloque, para no
  // empujar el ritmo fuera de la pantalla.
  const pendientes = [
    ...(mio && !mio.fichaAlDia
      ? [
          {
            href: `/${slug}/ficha`,
            titulo: mio.fichaConfirmadaAntes
              ? 'Revisa y confirma la ficha de tu familia'
              : 'Completa la ficha de tu familia',
            detalle: mio.fichaConfirmadaAntes
              ? 'Mira que todo siga igual y confírmala de nuevo.'
              : 'Quién retira a los niños y a quién llamar en una emergencia. Se guarda de a poco y sirve para todos tus hijos.',
          },
        ]
      : []),
    ...(mio && mio.porResponder > 0
      ? [
          {
            href: `/${slug}/consentimientos`,
            titulo:
              mio.porResponder === 1
                ? 'La escuela te pide una respuesta'
                : `La escuela te pide ${mio.porResponder} respuestas`,
            detalle: 'Consentimientos y compromisos de tu familia. Toma un par de minutos.',
          },
        ]
      : []),
    ...(mio && mio.cuidadoPendiente > 0
      ? [
          {
            href: `/${slug}/cuidado`,
            titulo:
              hijos.length === 1
                ? `Confirma el cuidado de ${hijos[0].nombre}`
                : 'Confirma el cuidado de tus hijos',
            detalle:
              'Alergias, tratamientos y lo que la maestra necesita saber. Confírmalo también si no hay nada que anotar.',
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-10">
      <h1 className="font-titulo text-3xl">
        {hijos.length === 1 ? `El ritmo de ${hijos[0].nombre}` : 'El ritmo de tus hijos'}
      </h1>

      {pendientes.length > 0 && (
        <section
          aria-label="Lo que la escuela espera de tu familia"
          className="overflow-hidden rounded-organico border border-ocre-300 bg-ocre-100/60"
        >
          {ronda && (
            <p className="px-5 pt-4 text-sm text-texto-suave">
              {ronda.nombre}
              {ronda.plazo ? ` · hasta el ${formatearDia(ronda.plazo, escuela.idioma)}` : ''}
            </p>
          )}
          <ul className="divide-y divide-ocre-300/60">
            {pendientes.map((pendiente) => (
              <li key={pendiente.href}>
                <Link
                  href={pendiente.href}
                  className="block px-5 py-3.5 transition-colors hover:bg-ocre-100"
                >
                  <span className="block font-medium">{pendiente.titulo}</span>
                  {/* Con varios pendientes, solo los titulos: el ritmo no se va de la pantalla. */}
                  {pendientes.length === 1 && (
                    <span className="block text-sm text-texto-suave">{pendiente.detalle}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <SelectorDeHijos hijos={enSelector} clave={escuela.id} />

      <Bloque
        titulo="En la escuela"
        sinRelleno
        accion={
          <Link href={`/${slug}/calendario`} className="text-sm text-acento underline">
            Ver el calendario
          </Link>
        }
      >
        {proximos.length === 0 ? (
          <p className="p-5 text-texto-suave">No hay encuentros agendados.</p>
        ) : (
          <ul className="divide-y divide-borde">
            {proximos.map((evento) => (
              <li key={evento.id}>
                <Link
                  href={`/${slug}/eventos/${evento.id}`}
                  className="block px-5 py-3.5 transition-colors hover:bg-crema-50"
                >
                  <p className="font-medium">{evento.titulo}</p>
                  <p className="text-sm text-texto-suave">
                    {formatearInstante(evento.inicio, escuela.zona_horaria, escuela.idioma)}
                    {evento.lugar ? ` · ${evento.lugar}` : ''}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Bloque>
    </div>
  )
}
