'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { AreaTexto } from '@/shared/ui/area-texto'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/**
 * Un documento de la escuela para el asistente: el proyecto educativo, el
 * reglamento, una guia. Entra pegando el texto. No lleva datos de personas:
 * lo que se carga aqui sale de la escuela cada vez que alguien pregunta.
 */
export function FormularioDocumento({
  accion,
  documento,
}: {
  accion: Accion
  documento?: { titulo: string; contenido: string; activo: boolean }
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="titulo"
        etiqueta="Título"
        ayuda="El asistente lo cita por este nombre."
        placeholder="Proyecto educativo"
        maxLength={120}
        defaultValue={documento?.titulo ?? ''}
        required
        errores={e.titulo}
      />
      <AreaTexto
        id="contenido"
        etiqueta="Texto"
        ayuda="Pega el texto del documento. Sin nombres de niños ni de familias, ni nada de salud: son textos de la escuela, no fichas."
        rows={14}
        maxLength={60000}
        defaultValue={documento?.contenido ?? ''}
        required
        errores={e.contenido}
      />
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          name="activo"
          defaultChecked={documento?.activo ?? true}
          className="size-5 accent-primario"
        />
        <span>El asistente lo consulta</span>
      </label>
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Guardando...">{documento ? 'Guardar' : 'Cargar el documento'}</BotonEnvio>
    </form>
  )
}
