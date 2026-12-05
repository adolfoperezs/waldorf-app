'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'
import { NOMBRE_TIPO_EVENTO, TIPOS_EVENTO } from '../schemas/ritmo'

type Accion = (
  previo: EstadoFormulario,
  formData: FormData,
) => Promise<EstadoFormulario>

export type EventoEditable = {
  titulo: string
  tipo: (typeof TIPOS_EVENTO)[number]
  /** Fecha y hora de la escuela, no del navegador. */
  fecha: string
  hora: string
  lugar: string | null
  descripcion: string | null
  requiere_inscripcion: boolean
  cupo: number | null
  publico: boolean
}

/** Crear o corregir un encuentro. Con `evento`, edita. */
export function FormularioEvento({
  accion,
  zonaHoraria,
  evento,
}: {
  accion: Accion
  zonaHoraria: string
  evento?: EventoEditable
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="titulo"
        etiqueta="Título"
        placeholder="Jornada de huerto"
        defaultValue={evento?.titulo}
        required
        errores={estado.errores?.titulo}
      />

      <Seleccion
        id="tipo"
        etiqueta="Tipo"
        defaultValue={evento?.tipo ?? 'jornada'}
        errores={estado.errores?.tipo}
      >
        {TIPOS_EVENTO.map((tipo) => (
          <option key={tipo} value={tipo}>
            {NOMBRE_TIPO_EVENTO[tipo]}
          </option>
        ))}
      </Seleccion>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          id="fecha"
          etiqueta="Fecha"
          type="date"
          defaultValue={evento?.fecha}
          required
          errores={estado.errores?.fecha}
        />
        <Campo
          id="hora"
          etiqueta="Hora"
          type="time"
          defaultValue={evento?.hora ?? '09:00'}
          ayuda={`Hora de la escuela (${zonaHoraria}).`}
          errores={estado.errores?.hora}
        />
      </div>

      <Campo
        id="lugar"
        etiqueta="Dónde"
        defaultValue={evento?.lugar ?? ''}
        errores={estado.errores?.lugar}
      />
      <Campo
        id="descripcion"
        etiqueta="Descripción"
        defaultValue={evento?.descripcion ?? ''}
        errores={estado.errores?.descripcion}
      />

      <div className="space-y-3">
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="requiereInscripcion"
            defaultChecked={evento?.requiere_inscripcion}
            className="size-5"
          />
          Hay que inscribirse
        </label>

        <Campo
          id="cupo"
          etiqueta="Cupo"
          type="number"
          min={1}
          defaultValue={evento?.cupo ?? ''}
          ayuda="Opcional."
          errores={estado.errores?.cupo}
        />

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="publico"
            defaultChecked={evento?.publico ?? true}
            className="size-5"
          />
          Visible para toda la comunidad
        </label>
        <p className="text-sm text-texto-suave">
          Si lo desmarcas, solo lo ve el equipo. Lo aplica la base de datos, no
          la interfaz.
        </p>
      </div>

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <BotonEnvio esperando="Guardando...">
        {evento ? 'Guardar el encuentro' : 'Crear el encuentro'}
      </BotonEnvio>
    </form>
  )
}
