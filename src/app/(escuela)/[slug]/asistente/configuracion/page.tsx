import { ArrowLeft, Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  borrarDocumento,
  encenderAsistente,
  guardarDocumento,
} from '@/features/asistente/actions/asistente'
import { FormularioDocumento } from '@/features/asistente/components/formulario-documento'
import { asistenteConfigurado } from '@/features/asistente/lib/configuracion'
import {
  asistenteDeEscuela,
  documentosDeEscuela,
  usoDelAsistente,
} from '@/features/asistente/queries/asistente'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { Bloque } from '@/shared/ui/bloque'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

/** El mismo tope que pone la base entre todos los documentos activos (0028). */
const TOPE_DE_CARACTERES = 200000

/**
 * La configuracion del asistente (0028, PRP-015): encendido, uso del mes y
 * los documentos que consulta. La ve quien configura la escuela; encender y
 * apagar es de la administracion. Los topes los fija la plataforma.
 */
export default async function PaginaConfiguracionDelAsistente({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, esGestor, esAdministracion } = await cargarEscuela(slug)

  // Esconder la pagina es cortesia, no seguridad: lo decide la base.
  if (!esGestor) notFound()

  const ctx = { escuelaId: escuela.id, slug: escuela.slug }
  const [configuracion, documentos, uso] = await Promise.all([
    asistenteDeEscuela(escuela.id),
    documentosDeEscuela(escuela.id),
    usoDelAsistente(escuela.id),
  ])

  const configurado = asistenteConfigurado()
  const encendido = configuracion?.activo ?? false
  const numero = (n: number) => n.toLocaleString(escuela.idioma)
  const caracteres = documentos
    .filter((d) => d.activo)
    .reduce((total, d) => total + d.contenido.length, 0)

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <Link
          href={`/${escuela.slug}/asistente`}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-acento"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Asistente
        </Link>
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Configuración del asistente</h1>
          <p className="text-texto-suave">
            Quién lo usa, cuánto se ha usado y qué documentos de la escuela consulta.
          </p>
        </div>
      </header>

      <Tarjeta
        className={`space-y-3 border-l-4 ${encendido && configurado ? 'border-l-salvia-500' : 'border-l-ocre-500'}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-titulo text-xl">
              {encendido ? 'Encendido en esta escuela' : 'Apagado en esta escuela'}
            </p>
            <p className="text-sm text-texto-suave">
              Lo usa el equipo: maestras, colegio de maestros, administración, gestión y
              secretaría. Las familias no lo ven.
            </p>
          </div>
          {esAdministracion && (
            <BotonAccion
              accion={encenderAsistente.bind(null, ctx, !encendido)}
              variante={encendido ? 'suave' : 'primario'}
            >
              {encendido ? 'Apagar' : 'Encender'}
            </BotonAccion>
          )}
        </div>
        {!configurado && (
          <p className="text-sm text-ocre-700">
            Todavía no está configurado en la plataforma: falta la cuenta con el proveedor
            del modelo. Se puede dejar encendido y cargar los documentos; empezará a
            responder cuando la cuenta exista.
          </p>
        )}
        {!esAdministracion && (
          <p className="text-sm text-texto-suave">Lo enciende y lo apaga la administración.</p>
        )}
      </Tarjeta>

      <Bloque titulo="Uso de este mes">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Cifra
            etiqueta="Preguntas"
            valor={`${numero(uso?.consultas ?? 0)} de ${numero(configuracion?.tope_mensual ?? 1500)}`}
          />
          <Cifra etiqueta="Personas que preguntaron" valor={numero(uso?.personas ?? 0)} />
          <Cifra
            etiqueta="Máximo por persona al día"
            valor={numero(configuracion?.tope_diario_por_persona ?? 30)}
          />
        </dl>
        <p className="mt-4 text-sm text-texto-suave">
          Se registra quién preguntó y cuándo, nunca la pregunta ni la respuesta. Los máximos
          los fija la plataforma, porque son los que acotan el gasto.
        </p>
      </Bloque>

      <Bloque
        titulo="Documentos de la escuela"
        accion={
          <PanelLateral
            titulo="Cargar un documento"
            descripcion="Un texto de la escuela que el asistente pueda consultar y citar."
            variante="suave"
            disparador={
              <>
                <Plus aria-hidden className="size-4" />
                Cargar un documento
              </>
            }
          >
            <FormularioDocumento accion={guardarDocumento.bind(null, ctx, null)} />
          </PanelLateral>
        }
        sinRelleno
      >
        {documentos.length === 0 ? (
          <div className="space-y-1 px-5 py-4">
            <p>Todavía no hay documentos.</p>
            <p className="text-sm text-texto-suave">
              Sin documentos, el asistente responde desde la pedagogía Waldorf en general. Con
              el proyecto educativo, el reglamento o las guías de la escuela, responde además
              con lo propio y lo cita.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-borde">
            {documentos.map((documento) => (
              <li
                key={documento.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3.5"
              >
                <div className="space-y-0.5">
                  <p className="font-medium">{documento.titulo}</p>
                  <p className="text-sm text-texto-suave">
                    {numero(documento.contenido.length)} caracteres
                    {!documento.activo && ' · guardado, el asistente no lo consulta'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <PanelLateral
                    key={`editar-${documento.id}`}
                    titulo="Corregir el documento"
                    descripcion={documento.titulo}
                    variante="suave"
                    disparador="Editar"
                    etiquetaDisparador={`Editar ${documento.titulo}`}
                  >
                    <FormularioDocumento
                      accion={guardarDocumento.bind(null, ctx, documento.id)}
                      documento={documento}
                    />
                  </PanelLateral>
                  <PanelLateral
                    key={`borrar-${documento.id}`}
                    titulo="Borrar el documento"
                    descripcion={documento.titulo}
                    variante="fantasma"
                    disparador="Borrar"
                    etiquetaDisparador={`Borrar ${documento.titulo}`}
                  >
                    <div className="space-y-4">
                      <p>
                        El asistente deja de consultarlo. Si solo quieres que no lo use por un
                        tiempo, edítalo y desmarca “El asistente lo consulta”.
                      </p>
                      <BotonAccion
                        accion={borrarDocumento.bind(null, ctx, documento.id)}
                        variante="primario"
                      >
                        Borrar el documento
                      </BotonAccion>
                    </div>
                  </PanelLateral>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-borde px-5 py-3 text-sm text-texto-suave">
          En uso: {numero(caracteres)} de {numero(TOPE_DE_CARACTERES)} caracteres entre los
          documentos que el asistente consulta. Cada pregunta le envía estos textos al
          proveedor del modelo: no cargues nada con nombres de niños o familias.
        </p>
      </Bloque>
    </div>
  )
}

function Cifra({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-suave border border-borde bg-crema-50 px-4 py-3">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="font-titulo text-2xl">{valor}</dd>
    </div>
  )
}
