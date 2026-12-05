'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/**
 * Una ronda de fichas: "este anio se revisa todo de nuevo". Desde su inicio
 * solo cuentan las confirmaciones nuevas; las anteriores no se borran.
 */
export function FormularioRonda({
  accion,
  ronda,
  hoy,
}: {
  accion: Accion
  ronda?: {
    nombre: string
    desde: string
    plazo: string | null
    recordar_cada_dias: number | null
  }
  /** El dia de hoy en la escuela: el inicio propuesto de una ronda nueva. */
  hoy: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Nombre"
        placeholder="Fichas 2027"
        maxLength={80}
        defaultValue={ronda?.nombre ?? ''}
        required
        errores={e.nombre}
      />
      <Campo
        id="desde"
        type="date"
        etiqueta="Cuentan las confirmaciones desde"
        ayuda="Lo que una familia confirmó antes de ese día queda guardado, pero se le pide revisarlo y confirmarlo de nuevo."
        defaultValue={ronda?.desde ?? hoy}
        required
        errores={e.desde}
      />
      <Campo
        id="plazo"
        type="date"
        etiqueta="Plazo (opcional)"
        ayuda="La fecha que verán las familias. Pasado el plazo se puede seguir confirmando."
        defaultValue={ronda?.plazo ?? ''}
        errores={e.plazo}
      />
      <Campo
        id="recordar_cada_dias"
        type="number"
        inputMode="numeric"
        min={2}
        max={30}
        etiqueta="Recordar por correo cada cuántos días (opcional)"
        ayuda="A cada persona con cuenta de una familia a la que le falte algo, mientras le falte. El primero sale pasados esos días desde el inicio. Vacío: la ronda no escribe sola."
        defaultValue={ronda?.recordar_cada_dias ?? ''}
        errores={e.recordar_cada_dias}
      />
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Guardando...">{ronda ? 'Guardar' : 'Abrir la ronda'}</BotonEnvio>
    </form>
  )
}
