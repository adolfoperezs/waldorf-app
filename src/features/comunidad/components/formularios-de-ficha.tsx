'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

function ErrorGeneral({ estado }: { estado: EstadoFormulario }) {
  if (!estado.error) return null
  return (
    <p role="alert" className="text-sm text-alerta">
      {estado.error}
    </p>
  )
}

/** Quien es un apoderado para los ninos, en palabras de la familia. */
export function FormularioParentesco({
  accion,
  nombre,
  relacion,
}: {
  accion: Accion
  nombre: string
  relacion: string | null
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="relacion"
        etiqueta={`Qué es ${nombre} para los niños`}
        placeholder="Madre, padre, abuela, tutor…"
        maxLength={60}
        defaultValue={relacion ?? ''}
        required
        errores={estado.errores?.relacion}
      />
      <ErrorGeneral estado={estado} />
      <BotonEnvio esperando="Guardando...">Guardar</BotonEnvio>
    </form>
  )
}

/**
 * Una persona sin cuenta: alguien que puede retirar a los ninos, alguien a
 * quien llamar en una emergencia, o las dos cosas.
 */
export function FormularioContacto({
  accion,
  contacto,
}: {
  accion: Accion
  contacto?: {
    nombre: string
    relacion: string
    telefono: string | null
    puede_retirar: boolean
    es_emergencia: boolean
  }
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Nombre y apellido"
        maxLength={120}
        defaultValue={contacto?.nombre}
        required
        errores={e.nombre}
      />
      <Campo
        id="relacion"
        etiqueta="Qué es para los niños"
        placeholder="Abuela, tío, vecina…"
        maxLength={60}
        defaultValue={contacto?.relacion}
        required
        errores={e.relacion}
      />
      <Campo
        id="telefono"
        etiqueta="Teléfono"
        type="tel"
        inputMode="tel"
        placeholder="+56 9 1234 5678"
        defaultValue={contacto?.telefono ?? ''}
        ayuda="Obligatorio si es contacto de emergencia."
        errores={e.telefono}
      />

      <fieldset className="space-y-1">
        <legend className="text-sm text-texto-suave">Para qué la anotas</legend>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="puedeRetirar"
            className="size-5"
            defaultChecked={contacto?.puede_retirar ?? true}
          />
          Puede retirar a los niños
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="esEmergencia"
            className="size-5"
            defaultChecked={contacto?.es_emergencia ?? false}
          />
          Es contacto de emergencia
        </label>
        {e.puedeRetirar && (
          <p role="alert" className="text-sm text-alerta">
            {e.puedeRetirar[0]}
          </p>
        )}
      </fieldset>

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">{contacto ? 'Guardar' : 'Agregar'}</BotonEnvio>
    </form>
  )
}
