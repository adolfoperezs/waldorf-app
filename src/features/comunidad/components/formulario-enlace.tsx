'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/** Un enlace a una carpeta que la escuela ya usa para este nino. */
export function FormularioEnlace({
  accion,
  enlace,
}: {
  accion: Accion
  enlace?: { titulo: string; url: string }
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="titulo"
        etiqueta="Qué es"
        placeholder="Carpeta de matrícula"
        maxLength={80}
        defaultValue={enlace?.titulo ?? ''}
        required
        errores={e.titulo}
      />
      <Campo
        id="url"
        type="url"
        inputMode="url"
        etiqueta="Dirección"
        placeholder="https://"
        ayuda="El enlace no protege la carpeta: compártela solo con las cuentas que deben verla, no con “cualquiera que tenga el enlace”."
        maxLength={500}
        defaultValue={enlace?.url ?? ''}
        required
        errores={e.url}
      />
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Guardando...">{enlace ? 'Guardar' : 'Agregar el enlace'}</BotonEnvio>
    </form>
  )
}
