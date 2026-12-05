'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/** Crear o corregir una festividad del anio. Con `festividad`, edita. */
export function FormularioFestividad({
  accion,
  anio,
  festividad,
}: {
  accion: Accion
  /** El anio escolar: la fecha tiene que caer dentro. */
  anio: { inicio: string; fin: string }
  festividad?: { nombre: string; descripcion: string | null; fecha: string }
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Nombre"
        placeholder="Fiesta de San Juan"
        defaultValue={festividad?.nombre}
        required
        errores={estado.errores?.nombre}
      />
      <Campo
        id="fecha"
        etiqueta="Fecha"
        type="date"
        min={anio.inicio}
        max={anio.fin}
        defaultValue={festividad?.fecha}
        required
        errores={estado.errores?.fecha}
      />
      <Campo
        id="descripcion"
        etiqueta="Qué se celebra (opcional)"
        maxLength={500}
        defaultValue={festividad?.descripcion ?? ''}
        errores={estado.errores?.descripcion}
      />

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <BotonEnvio esperando="Guardando...">
        {festividad ? 'Guardar la festividad' : 'Sumar la festividad'}
      </BotonEnvio>
    </form>
  )
}
