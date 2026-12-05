'use client'

import { useActionState } from 'react'
import type { EstadoRecordatorio } from '../lib/avance'
import { BotonEnvio } from '@/shared/ui/boton-envio'

type Accion = (previo: EstadoRecordatorio, formData: FormData) => Promise<EstadoRecordatorio>

/**
 * "Recordar ahora": pide a la base un correo para cada persona con cuenta de
 * las familias con pendientes, y dice a cuantas se les esta escribiendo.
 */
export function BotonRecordar({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, { ok: false })

  return (
    <form action={enviar} className="space-y-2">
      <BotonEnvio variante="suave" esperando="Preparando los correos...">
        Recordar ahora por correo
      </BotonEnvio>
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      {estado.ok && (
        <p role="status" className="text-sm text-salvia-700">
          {estado.encolados
            ? estado.encolados === 1
              ? 'Se le está escribiendo a 1 persona.'
              : `Se les está escribiendo a ${estado.encolados} personas.`
            : 'No había a quién escribir: nadie con cuenta tiene pendientes, o ya recibieron un recordatorio hoy.'}
        </p>
      )}
    </form>
  )
}
