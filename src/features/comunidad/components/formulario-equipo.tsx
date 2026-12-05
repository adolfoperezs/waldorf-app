'use client'

import { useActionState, useState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'
import {
  DESCRIPCION_TIPO_MAESTRO,
  NOMBRE_TIPO_MAESTRO,
  TIPOS_DE_EQUIPO,
} from '../schemas/comunidad'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>
type Tipo = (typeof TIPOS_DE_EQUIPO)[number]

/**
 * Sumar a alguien al equipo de un grupo, ademas de su maestra principal:
 * otra maestra del curso, un especialista o un reemplazo.
 */
export function FormularioEquipo({
  accion,
  maestros,
  hoy,
}: {
  accion: Accion
  maestros: { id: string; nombre: string }[]
  hoy: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const [tipo, setTipo] = useState<Tipo>('curso')

  if (maestros.length === 0) {
    return (
      <p className="text-texto-suave">
        Todavía no hay nadie del equipo pedagógico en la escuela. El administrador
        máster invita a las maestras desde Miembros.
      </p>
    )
  }

  return (
    <form action={enviar} className="space-y-5">
      <Seleccion
        id="perfilId"
        etiqueta="Quién"
        defaultValue={maestros[0].id}
        errores={estado.errores?.perfilId}
      >
        {maestros.map((maestro) => (
          <option key={maestro.id} value={maestro.id}>
            {maestro.nombre}
          </option>
        ))}
      </Seleccion>

      <Seleccion
        id="tipo"
        etiqueta="Cómo acompaña al grupo"
        value={tipo}
        onChange={(e) => setTipo(e.target.value as Tipo)}
        ayuda={DESCRIPCION_TIPO_MAESTRO[tipo]}
        errores={estado.errores?.tipo}
      >
        {TIPOS_DE_EQUIPO.map((t) => (
          <option key={t} value={t}>
            {NOMBRE_TIPO_MAESTRO[t]}
          </option>
        ))}
      </Seleccion>

      {tipo === 'especialidad' && (
        <Campo
          id="materia"
          etiqueta="Materia"
          placeholder="Música"
          required
          errores={estado.errores?.materia}
        />
      )}

      {tipo === 'reemplazo' && (
        <Campo
          id="hasta"
          etiqueta="Hasta cuándo"
          type="date"
          min={hoy}
          ayuda="Un reemplazo siempre tiene fecha de término. Ese día deja de ver al grupo."
          required
          errores={estado.errores?.hasta}
        />
      )}

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <BotonEnvio esperando="Guardando...">Sumar al equipo</BotonEnvio>
    </form>
  )
}
