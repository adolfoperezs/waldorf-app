'use client'

import { useActionState, useState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { AreaTexto } from '@/shared/ui/area-texto'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'
import {
  DESCRIPCION_EFECTO,
  EFECTOS,
  NOMBRE_EFECTO,
  type Efecto,
} from '../lib/consentimientos'
import { CLASES, DESCRIPCION_CLASE, NOMBRE_CLASE } from '../schemas/consentimientos'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

function ErrorGeneral({ estado }: { estado: EstadoFormulario }) {
  if (!estado.error) return null
  return (
    <p role="alert" className="text-sm text-alerta">
      {estado.error}
    </p>
  )
}

/**
 * Crear un consentimiento (con su primer texto) o corregir su nombre. Con
 * `tipo`, edita: la clase y el efecto no se cambian despues, porque las
 * respuestas ya dadas se dieron sabiendo cuales eran.
 */
export function FormularioTipo({
  accion,
  tipo,
  efectosEnUso = [],
}: {
  accion: Accion
  tipo?: { nombre: string; descripcion: string | null }
  /** Lo que ya habilita otro consentimiento activo: no se ofrece dos veces. */
  efectosEnUso?: string[]
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const [clase, setClase] = useState<(typeof CLASES)[number]>('consentimiento')
  const [efecto, setEfecto] = useState<Efecto | ''>('')
  const libres = EFECTOS.filter((ef) => !efectosEnUso.includes(ef))
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Nombre"
        placeholder="Uso de imagen"
        defaultValue={tipo?.nombre}
        required
        errores={e.nombre}
      />
      <Campo
        id="descripcion"
        etiqueta="En una línea, para qué es (opcional)"
        maxLength={500}
        defaultValue={tipo?.descripcion ?? ''}
        errores={e.descripcion}
      />

      {!tipo && (
        <>
          <Seleccion
            id="clase"
            etiqueta="Qué es"
            value={clase}
            onChange={(ev) => setClase(ev.target.value as typeof clase)}
            ayuda={DESCRIPCION_CLASE[clase]}
            errores={e.clase}
          >
            {CLASES.map((c) => (
              <option key={c} value={c}>
                {NOMBRE_CLASE[c]}
              </option>
            ))}
          </Seleccion>

          {clase === 'consentimiento' && libres.length > 0 && (
            <Seleccion
              id="efecto"
              etiqueta="Qué habilita en el sistema"
              value={efecto}
              onChange={(ev) => setEfecto(ev.target.value as Efecto | '')}
              ayuda={
                efecto
                  ? DESCRIPCION_EFECTO[efecto]
                  : 'Nada: queda el registro de quién aceptó, y la escuela lo consulta cuando lo necesita.'
              }
              errores={e.efecto}
            >
              <option value="">Nada, solo queda registrado</option>
              {libres.map((ef) => (
                <option key={ef} value={ef}>
                  {NOMBRE_EFECTO[ef]}
                </option>
              ))}
            </Seleccion>
          )}

          <AreaTexto
            id="texto"
            etiqueta="El texto que la familia lee y acepta"
            rows={10}
            ayuda="Tal como lo aprobó la escuela. Queda registrado qué versión aceptó cada familia."
            required
            errores={e.texto}
          />
        </>
      )}

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">{tipo ? 'Guardar' : 'Crear'}</BotonEnvio>
    </form>
  )
}

/**
 * El texto de un consentimiento. Si nadie respondio la version vigente, se
 * corrige ahi mismo; si ya hay respuestas, se publica una version nueva.
 */
export function FormularioTexto({
  accion,
  texto,
  esVersionNueva,
}: {
  accion: Accion
  texto: string
  esVersionNueva: boolean
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      {esVersionNueva ? (
        <p className="text-sm text-texto-suave">
          Este texto ya tiene respuestas, así que no se reescribe: al guardar se publica
          una versión nueva. Lo que cada familia aceptó sigue valiendo, y a todas se les
          pide que la revisen y respondan de nuevo.
        </p>
      ) : (
        <p className="text-sm text-texto-suave">
          Todavía nadie lo respondió: puedes corregirlo sin crear una versión nueva.
        </p>
      )}
      <AreaTexto
        id="texto"
        etiqueta="El texto que la familia lee y acepta"
        rows={14}
        defaultValue={texto}
        required
        errores={estado.errores?.texto}
      />

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">
        {esVersionNueva ? 'Publicar la versión nueva' : 'Guardar el texto'}
      </BotonEnvio>
    </form>
  )
}

/** Lo que la familia firmo en papel, registrado por administracion. */
export function FormularioPapel({
  accion,
  hoy,
  soloAcepta,
}: {
  accion: Accion
  hoy: string
  /** Un compromiso pendiente: lo que se registra es que lo firmo. */
  soloAcepta?: boolean
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <p className="text-sm text-texto-suave">
        Para cuando la familia respondió en un documento firmado. Queda anotado que fue
        en papel, la fecha del documento y quién lo registró. Guarda el papel.
      </p>
      <Seleccion
        id="respuesta"
        etiqueta="Qué respondió la familia"
        defaultValue="si"
        errores={estado.errores?.respuesta}
      >
        <option value="si">Acepta</option>
        {!soloAcepta && <option value="no">No acepta, o retira su aceptación</option>}
      </Seleccion>
      <Campo
        id="fecha"
        etiqueta="Fecha del documento"
        type="date"
        max={hoy}
        defaultValue={hoy}
        required
        errores={estado.errores?.fecha}
      />

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">Registrar</BotonEnvio>
    </form>
  )
}
